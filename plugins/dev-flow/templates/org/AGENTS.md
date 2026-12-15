# Org: {{name}}

Sessions for this org start in this folder.

- Stages, gates, git, tracker, environments and release: `$DEVFLOW_ORG_CONFIG` (this folder's `.claude/org.yaml`). Gates there are binding.
- Tickets go through `dev-flow:tracker`, branches, PRs and releases through `dev-flow:git-host`, health through `dev-flow:observe`; never call the tracker or the git host another way.
- Worktrees: `$DEVFLOW_WORKTREES/<ticket>/<repo>`, always absolute paths.
- Tickets, PRs and commits use the templates in `.claude/templates/` and the languages in `org.yaml` (`language`).
- <!-- Who owns the tracker and what the agent may write there. -->
- What must stay on this machine (accounts, IDs, URLs, reviewers) is in `CLAUDE.local.md`.

## Repository exceptions

<!-- By relative repo path, link the runbook or record confirmed differences in ticket routing, review, checks, environment delivery and completion. Org gates always apply. -->

## Conventions

<!-- Written by onboard from the user's answers. -->
