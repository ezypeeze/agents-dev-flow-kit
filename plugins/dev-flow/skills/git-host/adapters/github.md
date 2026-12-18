# GitHub adapter

With the authenticated `gh` CLI (`gh auth status` first; if it fails, tell the user to run `gh auth login`). Run `gh` from inside the worktree or pass `-R <owner>/<repo>`.

| Operation | Recipe |
|---|---|
| `branch` | The common rule in `SKILL.md`. |
| `open-pr` | `git -C <wt> push -u origin <branch>`, then `gh pr create --base <base> --head <branch> --title "<title>" --body-file <file>` (write the body to a temp file). Add `--draft` when the org's `AGENTS.md` says PRs open as drafts. |
| `status` | `gh pr view <pr> --json state,mergeable,mergeStateStatus,reviewDecision,url` and `gh pr checks <pr>`; wait with `gh pr checks <pr> --watch` or `/loop`. Right after `open-pr` or a rerun the checks are not registered yet and `--watch` returns at once: first wait until `gh pr checks <pr>` lists them and the run is `in_progress` (every 15 s, up to 3 min). Never cap a watch with `timeout`. |
| `comments` | `gh pr view <pr> --comments` and `gh api repos/{owner}/{repo}/pulls/<n>/comments` (line comments). |
| `merge` | `gh pr merge <pr> --squash` (or `--merge` for `merge-commit`, `--rebase` for `rebase`), without `--delete-branch`, which fails in a worktree when the base is checked out elsewhere; then `git -C <wt> push origin --delete <branch>`. |
| `deploy` | `gh workflow run <deploy.name> --ref <ref>` with `-f <k>=<v>` per `deploy.inputs`, then `gh run list --workflow <deploy.name> --limit 1` and `gh run watch <id>`. |
| `release` | `trigger.workflow`: `gh workflow run <file> --ref <base>` with `-f <k>=<v>` per `release.inputs` (default `-f bump=<bump>`), then follow it with `gh run watch`. `trigger.tag`: the next version from the last tag and the bump, `gh release create v<version> --target <base> --generate-notes`. |
