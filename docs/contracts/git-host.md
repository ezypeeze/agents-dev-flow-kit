# Git host contract (G62, G74)

Use `dev-flow:git-host` per repo. Resolve the host via `git.adapter: auto` or use the pinned recipe ([adapter contract](adapter.md)). Read Git defaults from the org and confirmed differences from the repo instructions. Local review records the reviewed SHA, diff and agreed checks. Only hosted review needs `open-pr`.

| Operation | Input | Output | Notes |
|---|---|---|---|
| `branch` | absolute repo path, ticket key, type, slug | the worktree path and branch | `git -C <repo> worktree add "$DEVFLOW_WORKTREES/<ticket>/<repo>" -b <branch> origin/<base>`, after a fetch, or the local base without a remote (G46). |
| `open-pr` | worktree path, title, body | the PR URL | Pushes the work branch first. The title and body follow the org's rules. |
| `status` | repo and revision, request or branch | review, checks, integration and delivery evidence | Read only. |
| `comments` | PR URL | review comments, unresolved first | Read only. |
| `merge` | request or reviewed branch | the integrated revision | Always behind the `merge` gate (`ask`, G32), with the org's merge type. Require all checks for this revision and a clear diff. |
| `deploy` | repo, environment, ref | the run, or what the user must run | Runs the environment's `deploy.name` workflow with `deploy.inputs`, behind the `deploy` gate (G98). |
| `release` | repo, bump | the run or tag | Runs the `release.trigger` of `org.yaml` (G76), with `release.inputs`, behind the `release` gate. |

Every operation follows its org gate. Check the actual diff for review markers before push or merge, including commands outside the guard. Use native ask rules where covered and explicit confirmation otherwise.
