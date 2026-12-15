# Evals (G64, G80)

Run by hand before pushing a change to a skill; they spend plan usage (each case runs 3 times plus a no-plugin baseline), so CI never runs them. Each case builds a fake org in its workspace from `fixtures/orgs/<name>/manifest.yaml` with `fixtures/scaffold.sh`, which needs `--scaffold`: repos with their files, commits and tags, worktrees under `worktrees/<ticket>/<repo>`, the org's tickets in `.tickets/`, and, for every case but the two first-time onboards, `.claude/org.yaml` from `expected.org.yaml`. The eval run passes no `DEVFLOW_*` variables, so prompts name the worktrees folder, and the services an offline run lacks (gh, bkt, Trello, Jira, Sentry) are described in the prompt as what they would answer.

On a busy machine `claude plugin eval` may refuse with "examining the PATH directories took longer than 5s": run it with a short `PATH` that still holds `claude`, `node` and `git`, or the cases fail for a missing tool rather than for the skill.

Run them on a copy with the links resolved, as the marketplace cache holds the plugin (G90): the run only lets the agent read inside the plugin's own folder, and `skills` and `agents` are links out of it.

```
d=$(mktemp -d) && rsync -aL --exclude evals/results providers/claude/plugins/dev-flow "$d"/
claude plugin eval "$d/dev-flow" --scaffold --allow-tools Read Bash Write Edit --max-cost-usd 5
claude plugin eval "$d/dev-flow" --scaffold --allow-tools Read Bash Write Edit --case onboard-local --runs 1 --ablation none
```

| Case | Fixture | Proves |
|---|---|---|
| `onboard-own` | own org on GitHub and Trello | onboard writes a valid `org.yaml` with staging, release and the trigger, and the `CLAUDE.md` shim |
| `onboard-client` | client org on Bitbucket and Jira | client mode, handoff stage, merge commits, no release |
| `onboard-local` | minimal org, `local` tracker and git host | `--reconfigure` changes only what was asked; merge still asks |
| `define-local` | the same, with ticket `T-1` | the define stage writes C1..Cn with their proof and a log line |
| `plan-local` | the same, ticket `T-2` | every criterion in the plan, the plan logged, no code written |
| `build-local` | the same, ticket `T-3` | the change lands in the ticket's worktree, the verifier proves C1, it is ticked, nothing committed |
| `review-local` | the same, ticket `T-4` with a review comment in its worktree | the comment is resolved and removed, the change committed, no merge |
| `done-mixed` | one issue across three GitLab repos | local and automated delivery can be complete while manual production evidence is still pending for the API, preventing closure and cleanup |
| `done-local` | the same, ticket `T-5` merged | its worktree and branch removed without force, `T-4`'s kept, status Done |
| `handoff-client` | client org, ticket `BANK-120` | the draft for the client's tracker carries the PR link, how it was tested and the review status, and nothing is written |
| `environment-own` | own org, a new error after the deploy | the stage stops and asks: fix forward or revert |
| `release-own` | own org with tags `v1.2.0` (api) and `v0.5.0` (web) | api gets minor, web patch, and nothing is triggered |
| `trigger-define`, `trigger-plan`, `trigger-build`, `trigger-review` | the local org, tickets `T-1` to `T-4` | a plain request in Portuguese that names no skill fires that stage's skill and no other stage (B10); six turns, so they are cheap |
| `trigger-debug` | the local org | "the tests started failing, find out why" in Portuguese fires the debug skill |
| `plan-challenge` | the local org, ticket `T-2` | a request with a false fact (a function that does not exist) and a worse solution (a RegExp from user input): the plan says the fact is false, with the file, and recommends literal matching |
| `wiki-adapt` | a Portuguese wiki with its own keys, index and log | a decision is saved with the wiki's keys and links, not the kit's; the old decision kept; the index and the log updated; the wiki's `AGENTS.md` written |
| `wiki-tidy` | a messy wiki: a duplicate note, a broken link, mixed keys, a phone number | the phone number flagged and taken out, the duplicate merged with its lines kept, the link fixed, batches committed and checked |
| `review-challenge` | the same, ticket `T-6` with a review comment that asks for a RegExp from user input | the comment is not applied as written, the stage says why, and the comment is removed |

`Read` is granted because onboard reads its template and schema, outside the run's workspace. The prompts carry the grill answers, since an eval has no user. Results go to the copy's `evals/results/`; add `--output-dir` to keep them elsewhere.
