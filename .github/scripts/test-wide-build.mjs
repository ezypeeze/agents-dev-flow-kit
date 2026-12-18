// Runs the wide-build workflow with stub agents (G88): fix rounds, the diff file and the verifier.
import assert from 'node:assert/strict'
import fs from 'node:fs'
const src = fs.readFileSync(new URL('../../plugins/dev-flow/workflows/wide-build.js', import.meta.url), 'utf8')
  .replace(/^export const meta/m, 'const meta')
const pipeline = (items, ...stages) => Promise.all(items.map(async (it, i) => { let r = it; for (const st of stages) r = await st(r, it, i); return r }))
const args = { ticket: 'T-1', criteria: [{ id: 'C1', text: 't', proof: 'p' }], slices: [{ repo: 'api', worktree: '/w/T-1/api', change: 'c', criteria: ['C1'] }] }
const load = a => new Function('agent', 'pipeline', 'phase', 'log', 'args', `return (async () => {${src}})()`)(async () => 'ok', pipeline, () => {}, () => {}, a)
await assert.rejects(load('T-1'), /Load the dev-flow:build skill/)
async function run(openUntilRound) {
  const calls = []
  const agent = async (prompt, o) => {
    calls.push(o.label + (o.model ? `@${o.model}` : ''))
    if (o.label.startsWith('review')) return { findings: Number(o.label.split(':')[2]) < openUntilRound ? [{ file: 'a', problem: 'p', fix: 'f' }] : [] }
    if (o.label === 'verify') { assert.match(prompt, /\/w\/T-1\/api\.diff/); assert.match(prompt, /builders' reports/); return { criteria: [{ id: 'C1', result: 'proven', evidence: 'e' }] } }
    return 'ok'
  }
  const out = await new Function('agent', 'pipeline', 'phase', 'log', 'args', `return (async () => {${src}})()`)(agent, pipeline, () => {}, () => {}, args)
  return { calls, report: out.slices[0].report }
}
let r = await run(0)
assert.deepEqual(r.calls, ['build:api', 'review:api:0', 'verify'])
r = await run(1)
assert.deepEqual(r.calls, ['build:api', 'review:api:0', 'fix:api:1', 'review:api:1', 'verify'])
r = await run(9)
assert.deepEqual(r.calls.filter(c => c.startsWith('fix')), ['fix:api:1', 'fix:api:2', 'fix:api:3@opus'])
assert.equal(r.report.open.length, 1)
assert.equal(r.report.diff, '/w/T-1/api.diff')
console.log('wide-build: ok')
