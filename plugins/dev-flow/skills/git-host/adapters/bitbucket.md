# Bitbucket adapter

With the authenticated `bkt` CLI (Bitbucket Cloud and Data Center). Each org has its own `bkt` context: pass `-c <context>` on every call, with the context named in the org's `AGENTS.md` or `CLAUDE.local.md`; never switch the global context. Add `--json` to read results.

| Operation | Recipe |
|---|---|
| `branch` | The common rule in `SKILL.md`. |
| `open-pr` | `git -C <wt> push -u origin <branch>`, then from the worktree `bkt -c <ctx> pr create --source <branch> --target <base> --title "<title>" --description "<body>"`, adding `--reviewer <user>` for each reviewer the org's local file names. |
| `status` | `bkt -c <ctx> pr view <id> --json` and `bkt -c <ctx> pr checks <id> --json`; on Cloud also `bkt -c <ctx> pr mergeability <id>`. |
| `comments` | `bkt -c <ctx> pr comments <id> --json`; open tasks with `bkt -c <ctx> pr task --help` for the listing form. |
| `merge` | `bkt -c <ctx> pr merge <id>` with `--strategy` for the org's merge type when it is not the repo's default. In client orgs the client team merges: never merge there. |
| `release` | Client orgs have `release: { version: none }`; for others, tag on the base: `git tag v<version> origin/<base>` and `git push origin v<version>`. |
