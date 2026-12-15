# Local adapter

A repo with no git host: the "PR" is the branch itself, reviewed in the editor.

| Operation | Recipe |
|---|---|
| `branch` | The common rule in `SKILL.md`, with `<base>` instead of `origin/<base>` when there is no remote. |
| `open-pr` | No PR: report the branch, `git -C <wt> log --oneline <base>..<branch>` and `git -C <wt> diff --stat <base>...<branch>`. Push only if a remote exists. |
| `status` | `git -C <wt> status --porcelain`, commits ahead and behind the base; the repo's own test command stands in for CI. |
| `comments` | The review comments in the code (`rg -n 'DF:'`). |
| `merge` | From the base checkout: `git switch <base>` and `git merge --squash <branch>` then `git commit` (or `git merge --no-ff <branch>` for `merge-commit`). |
| `release` | `git tag v<version> <base>`; push the tag only if a remote exists. |
