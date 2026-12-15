---
name: tidy
description: List the worktrees of closed tickets and merged PRs under $DEVFLOW_WORKTREES and remove them after the user's OK. Use when the user says "tidy", "clean up worktrees", or when worktrees pile up (in any language).
---

# Tidy

1. List the worktrees: `fd -t d -d 2 . "$DEVFLOW_WORKTREES"` gives `<ticket>/<repo>`; for each, the base checkout from `git -C <worktree> rev-parse --git-common-dir`.
2. For each, find out whether it can go: its branch's PR through `dev-flow:git-host` `status` (merged or closed), or the ticket through `dev-flow:tracker` `read` (in a done status); and `git -C <worktree> status --porcelain` (uncommitted work) and `git -C <worktree> log @{u}..` (unpushed commits).
3. Show one table: worktree, branch, PR or ticket state, uncommitted, unpushed, verdict (remove or keep, and why).
4. After the user's OK, for each one to remove: `git -C <base checkout> worktree remove <worktree>` and `git -C <base checkout> branch -d <branch>` (never `-D` and never `--force` without the user saying so for that one), then remove the empty ticket folder.
5. Finish with `git -C <base checkout> worktree prune` for each base checkout touched, and report what was removed and what was kept.
