---
name: git-host
description: Branches, pull requests, CI status, review comments, merges, deploys and releases through one contract, whatever the git host is (GitHub, Bitbucket, a local repo, an adapter the org adds, or one discovered with auto). Stage skills call it by operation. Use whenever a work branch, PR, CI run, merge, deploy or release is involved, or a repo's flow must be discovered.
---

# Git host

The contract is fixed; the adapter is the org's. Never open, merge, deploy or release another way: with `auto`, only through the confirmed host's CLI or MCP, on the confirmed target.

`$DEVFLOW_ORG_CONFIG` is the org's `org.yaml`; when it is unset, use `.claude/org.yaml` in the session's folder or the nearest folder above it. With none, say so in one line, propose `/dev-flow:onboard org`, and stop: never guess a tracker, a host or a gate.

1. Resolve the flow **for the repo being acted on**, including a separate deploy repo. Use `git.base`, `git.branch` and `git.merge` as defaults. Read confirmed exceptions in the org's instructions by relative path, and the base checkout's instructions and runbook (including client-local instructions). Use the base checkout for a worktree. Record the base, review method, required checks, applicable stages in order, deploy mechanism and proof per environment, and completion point. Keep the org's gates and client restrictions binding. Ask about conflicting policy before acting.
2. With a pinned `git.adapter`, use the org's `.claude/adapters/git-host/<adapter>.md` first, then this skill's `adapters/<adapter>.md`. With `auto`, inspect the remote without exposing credentials. Use plain Git for a local repo or a confirmed versioning-only remote. For hosted operations verify the host, project and branch with a read-only query via the connected CLI or MCP. Prefer a matching org recipe, then a kit recipe. Otherwise inspect the tool's help or schema and perform the operation through that tool. Check its result. A missing login or ambiguous target blocks the affected action.
3. Check CI configuration, branch rules and actual runs for the intended revision. A Git remote alone says nothing about review, CI or delivery. Use local review or manual checks only where confirmed. Missing, inaccessible, skipped or stale required checks stay pending. On resume, refresh the revision and the relevant runs before relying on earlier evidence.
4. For a ticket spanning repos, keep one progress row per repo in the stage note: revision, evidence, next applicable stage or completion, and pending approvals. Advance each independently through the applicable entries in `stages`. Respect dependencies and each stage's exit gate. Recheck existing branches, requests and runs before retrying a write.

| Operation | Input | Output |
|---|---|---|
| `branch` | absolute repo path, ticket key, type, slug | the worktree path and branch |
| `open-pr` | worktree path, title, body | the PR URL |
| `status` | repo and revision, branch or request | review evidence, required check results for that revision, integration and delivery state |
| `comments` | PR | review comments, unresolved first |
| `merge` | request or reviewed branch | the integrated revision |
| `deploy` | repo, environment, ref | the deploy run, or what the user must run |
| `release` | repo, bump | the release run or tag |

## Rules for every operation

- `branch`: use the confirmed local base for a repo without a remote. Otherwise fetch first, then `git -C "<repo>" worktree add "$DEVFLOW_WORKTREES/<ticket>/<repo name>" -b <branch> origin/<base>`, with the branch from the `branch` pattern (`{type}`, `{ticket}`, `{slug}`: lowercase, hyphens, under 40 characters). Paths are always absolute (G46).
- For local review, report the reviewed commit and diff against the base. Push only when the repo requires it and the gate allows it. For hosted review, `open-pr` creates a pull or merge request and pushes the work branch first. Title and body are in `language.prs` of `org.yaml` (missing means `en`); the body follows the repo's own PR template when it has one (`.github/pull_request_template.md` or similar), else `<org folder>/.claude/templates/pr.md`, else `templates/pr.md` in this skill's folder, and always lists the criteria with their proof.
- Commits, wherever they are made: subject and body in `language.commits`, rules from `<org folder>/.claude/templates/commit.md`, else the plugin's `templates/org/templates/commit.md` (`../../templates/` from this skill's folder); the repo's own history style wins.
- `merge` is always ask (G32), uses the agreed merge type and requires the current diff to be clear of review markers, no unresolved review comment on the PR (`comments`) and every required check to pass. Check again immediately before merging, including hosts outside the guard.
- `deploy` runs the environment's `deploy.name` workflow on `ref` with `deploy.inputs`, behind the `deploy` gate; an adapter with no way to run it tells the user the exact workflow, ref and inputs, and waits.
- `release` runs only the trigger in `release.trigger`, with `release.inputs` (`{bump}` is the computed bump), behind the `release` gate.
- Follow the commit, push, PR, merge, deploy and release gates even with a discovered tool. For an ask without a matching native rule, show the target and action and get a yes before executing. Stop on an unknown gate.
