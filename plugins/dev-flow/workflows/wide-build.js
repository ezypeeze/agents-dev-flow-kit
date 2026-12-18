export const meta = {
  name: 'wide-build',
  description: 'Build a wide ticket: one builder per slice in its worktree, review and up to three fix rounds per slice, then the verifier over every criterion. Nothing is committed.',
  whenToUse: 'The build stage of a ticket whose approved plan spans several repos or many criteria, when the user starts it (G55). Ordinary builds use subagents.',
  phases: [
    { title: 'Build', detail: 'one builder per slice, in its own worktree' },
    { title: 'Review', detail: 'each slice diff, written to a file, against its criteria and the repo rules; up to three fix rounds' },
    { title: 'Verify', detail: 'every criterion proved with a check that could fail' },
  ],
}

// args: { ticket, criteria: [{ id, text, proof }], slices: [{ repo, worktree, change, criteria: [ids] }] }
// The build skill creates the worktrees (absolute paths) and fills args from the approved plan.
if (typeof args === 'string' || !args) {
  throw new Error(`wide-build got ${args ? `"${args}"` : 'no args'}, not the plan. Load the dev-flow:build skill, do its Entry (worktrees, install, ledger), then call the Workflow tool again with name 'dev-flow:wide-build' and args as an object { ticket, criteria, slices, proofs } from the approved plan.md, never a placeholder script.`)
}
if (!Array.isArray(args.slices) || !args.slices.length || !Array.isArray(args.criteria)) {
  throw new Error('wide-build needs args { ticket, criteria: [{id, text, proof}], slices: [{repo, worktree, change, criteria}] }')
}
const bad = args.slices.filter(s => !s.worktree || !s.worktree.startsWith('/'))
if (bad.length) throw new Error(`worktree paths must be absolute: ${bad.map(s => s.repo).join(', ')}`)

const criteriaOf = s => args.criteria.filter(c => (s.criteria || []).includes(c.id))
  .map(c => `- ${c.id} ${c.text} Proof: ${c.proof}`).join('\n')

const REVIEW = {
  type: 'object',
  properties: {
    findings: {
      type: 'array',
      items: {
        type: 'object',
        properties: { file: { type: 'string' }, line: { type: 'integer' }, problem: { type: 'string' }, fix: { type: 'string' } },
        required: ['file', 'problem', 'fix'],
      },
    },
  },
  required: ['findings'],
}

const VERDICTS = {
  type: 'object',
  properties: {
    criteria: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          result: { type: 'string', enum: ['proven', 'failed', 'blocked'] },
          evidence: { type: 'string' },
          not_covered: { type: 'string' },
        },
        required: ['id', 'result', 'evidence'],
      },
    },
  },
  required: ['criteria'],
}

const brief = s => `Ticket ${args.ticket}, repo ${s.repo}. Worktree (absolute): ${s.worktree}

Slice: ${s.change}

Criteria this slice serves:
${criteriaOf(s)}`

// The ticket folder holds the worktrees, so a slice's diff file sits beside its worktree (B5).
const diffOf = s => `${s.worktree.replace(/\/[^/]+\/?$/, '')}/${s.repo}.diff`
const writeDiff = s => `First write the slice's diff to ${diffOf(s)}: \`git -C ${s.worktree} status --short\`, \`git -C ${s.worktree} diff --stat\` and \`git -C ${s.worktree} diff -U10\`, plus the content of every untracked file. Then read it from there.`
const review = (s, round) => agent(
  `${writeDiff(s)}\n\nReview that change against its slice and criteria and the repo's AGENTS.md. Report only real defects: wrong behaviour, a criterion not met, a broken rule of the repo, a security problem. Change no files except the diff file.\n\n${brief(s)}`,
  { label: `review:${s.repo}:${round}`, phase: 'Review', schema: REVIEW, effort: 'high' },
).then(r => (r ? r.findings : []))
const findingsText = fs => fs.map(f => `- ${f.file}${f.line ? `:${f.line}` : ''} ${f.problem} -> ${f.fix}`).join('\n')

// Up to three fix rounds per slice, as in the build skill (B3): rounds 1 and 2 by a builder with the
// findings, round 3 by a builder on opus with every finding so far. What is still open goes back as is.
const slices = await pipeline(
  args.slices,
  s => agent(brief(s), { label: `build:${s.repo}`, phase: 'Build', agentType: 'dev-flow:builder' }),
  async (built, s) => {
    const rounds = []
    let findings = await review(s, 0)
    for (let round = 1; findings.length && round <= 3; round++) {
      const all = rounds.flatMap(r => r.findings).concat(findings)
      const fixed = await agent(
        `${brief(s)}\n\nThe diff is in ${diffOf(s)}. Fix ${round === 3 ? 'every finding so far' : 'these review findings'} at the root cause, run the covering tests again, and report any \`Ruling:\` line:\n${findingsText(round === 3 ? all : findings)}`,
        { label: `fix:${s.repo}:${round}`, phase: 'Review', agentType: 'dev-flow:builder', ...(round === 3 ? { model: 'opus' } : {}) },
      )
      rounds.push({ round, findings, fixed })
      findings = await review(s, round)
    }
    if (findings.length) log(`${s.repo}: ${findings.length} finding(s) still open after ${rounds.length} round(s)`)
    return { built, rounds, open: findings, diff: diffOf(s) }
  },
)

// Barrier: criteria can span repos, so the verifier needs every slice done.
phase('Verify')
const where = args.slices.map(s => `- ${s.repo}: ${s.worktree} (diff: ${diffOf(s)})`).join('\n')
const verdict = await agent(
  `Ticket ${args.ticket}. Prove each criterion; work only in these worktrees:\n${where}\n\nCriteria:\n${args.criteria.map(c => `- ${c.id} ${c.text} Proof: ${c.proof}`).join('\n')}${args.proofs ? `\n\nWrite the evidence files in ${args.proofs}.` : ''}\n\nThe builders' reports, with their red runs:\n${args.slices.map((s, i) => `## ${s.repo}\n${String(slices[i]?.built ?? '').slice(0, 6000)}`).join('\n\n')}`,
  { label: 'verify', phase: 'Verify', schema: VERDICTS, agentType: 'dev-flow:verifier' },
)

const failed = verdict ? verdict.criteria.filter(c => c.result !== 'proven') : args.criteria
if (failed.length) log(`not proven: ${failed.map(c => c.id).join(', ')}`)
return {
  ticket: args.ticket,
  slices: args.slices.map((s, i) => ({ repo: s.repo, worktree: s.worktree, report: slices[i] })),
  criteria: verdict ? verdict.criteria : null,
}
