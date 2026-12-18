---
name: environment
description: Use when a change must be checked in a test environment before production, or the user asks whether it is in staging, QA, UAT or another environment (in any language).
argument-hint: "<ticket> [environment]"
---

# Environment

Follows the six parts of every stage. One skill for every environment a change is proved in before production: each is its own stage in `org.yaml`, `{ id: <environment id>, skill: dev-flow:environment, status, exit }`, so an org with QA, UAT and staging has three of them, in order, each with its tracker status and gate (G94).

## Entry

- Read the ticket via `dev-flow:tracker` and `dev-flow:git-host` `status` per repo. Select the requested stage id or the next applicable environment from that repo's progress. Skip repos outside this stage. Verify earlier stages and identify the revision to prove, including integration when required. For an allowed branch deployment use the reviewed branch SHA.
- Read the corresponding `environments` entry and apply confirmed repo exceptions for this environment only. If the target or route is unknown, stop that repo and ask. Check for an existing deployment of that revision before any trigger.
- When the entry checks pass, apply Stage start from `dev-flow:tracker`: the ticket moves to this stage.

## Work

1. Get the change there, by `deploy.on`:
   - `merge`: watch the deploy run on `branch` with `/loop` or the Monitor.
   - `release`: the release that carries the change.
   - `workflow`: `dev-flow:git-host` `deploy` with the workflow `name`, the ref and `inputs`, behind the `deploy` gate; follow the run.
   - `pr`: the environment's deploy config lives in another repo (GitOps). Open a worktree of `repo` with `dev-flow:git-host` `branch`, set the new version or image in `path` (`{repo}` is the changed repo; the version is the merge commit or tag the change's CI built), `open-pr`, and after the user merges it, wait until the environment reports that version (its health or version endpoint, or `dev-flow:observe`). Never apply to a cluster directly.
   - `local`: build the reviewed working tree for this environment with the repo's command from its `AGENTS.md` (the build the build stage started, when it is there) and run it on the emulator or simulator. Nothing is deployed, so this environment is proven before the merge, at review, without asking (G117).
   - `manual`: give the operator the runbook and revision and wait for confirmation. With `none`, obtain evidence from the external owner. For either, verify the revision, target and actual deploy time.
2. Verify that the target serves the intended revision. Run each applicable criterion's proof against this environment, its evidence files in the ticket's `proofs/` folder (`dev-flow:tracker`) named after the criterion and the environment (URLs and accounts come from the org's `CLAUDE.local.md`, under the environment's id). A proof behind a login (an app behind single sign-on) runs in a visible browser, the one the user's `local.md` names, else the one they choose when first asked, with a persistent profile in `${XDG_CACHE_HOME:-~/.cache}/dev-flow-kit/browser/<org>/<environment id>/<browser>`. With Playwright, that is a persistent context on the installed browser: the `chrome` or `msedge` channel, or Firefox or WebKit. The user logs in once, and later sessions reuse the profile until the identity provider's session ends. Wait for the redirect to the identity provider first, then for the return to the app: a wait for the app's URL alone matches the first page and closes the window before the user logs in. The profile holds live session cookies: never read, print, commit or publish it (G116).
3. Watch health for `watch.minutes` with `dev-flow:observe` for each adapter in `watch.observe`: new errors, error rate, latency against the time before the deploy. No `watch`: say so in the note. The note gives the watch's start and end times and each adapter's result; a watch cut short or an adapter not queried keeps the repo pending, never reported as done.
4. A criterion that can only be proved at a set time (a nightly job) stays pending with `Next check: <time> — <proof>` in the local ticket file and the tracker comment. A session's cron is only a reminder: it dies with the session.

## Exit proof

- The intended revision is present, all checks due here pass and any required watch completed without regression. Unknown evidence keeps this repo pending.

## Gate

- Apply this stage's `exit` from `org.yaml`. On a regression, stop and ask the user: fix forward or revert.

## Where we are

- Use `dev-flow:tracker` to `tick` newly proven criteria and `comment`, naming the environment: repo, revision, run or operator confirmation, criteria proved there, health summary. Then "what we learned and where it goes", and one friction idea for anything outside the change that blocked or slowed this stage (`dev-flow:tracker`, Friction ideas).

## Next

- The next applicable stage per repo in `stages`: another environment (`/dev-flow:environment <ticket> <id>`), `/dev-flow:release`, or `/dev-flow:done`.
