# agents-dev-flow-kit

A generic Claude Code kit, shipped as a plugin marketplace: global instructions, the `dev-flow` and `dev-flow-client` plugins (stage skills, adapter skills, agents, the guard), templates, Herdr mods and `install.sh`, which sets up a machine and hands each org to the `onboard` skill. The kit holds no org data: each org's config lives in its own folder (G71).

Read `docs/DECISIONS.md` before changing anything, then `docs/PLAN.md` for the current phase.

## Rules for this repo

- Everything here is in English and generic. Never name the user, an org, a client, an employer or a person, and never write a machine path: write "the user", "an org", "a client org", `<org folder>`. `scripts/check.sh` enforces it.
- No CLI of our own and no daemon: native features first, and a script or a mod only for what nothing native does (G2, G18, G127). Eval scaffolds stay under 100 lines and CI tests (`.github/scripts/`) under 150.
- No secrets, credentials, internal hostnames or IPs, personal data or security flaws anywhere in the repo.
- Run `scripts/check.sh` (it runs `gitleaks`) before every commit; the pre-commit hook does.
- Conventional commits; the PR title becomes the squash commit, so it is one too. A change the user must run `install.sh` for is scoped `install` (`feat(install): …`): its changelog line tells installed machines to run it again (G66, G92). A change to how repo docs are laid out (`repo-context`) is scoped `repos`: session start then tells each repo to run `/dev-flow:onboard repo` (B16).
- Never edit `CHANGELOG.md` or a `version` by hand: release-please writes both in its release PR (G92).
- Work branches start from `develop` and their PRs target `develop`; `main` only takes `develop` when the user asks for a release (G95). That PR is squashed, so its body carries a `BEGIN_COMMIT_OVERRIDE` … `END_COMMIT_OVERRIDE` block with one conventional commit per line from `git log --no-merges --format=%s develop ^main ^<head commit of the last release PR>` (a squash hides from git what was released) and, when the user names a version, `Release-As: <version>` as the block's last line: outside the block release-please ignores it (G107). Right after the release, `release.yml` opens a PR that brings `main` back into `develop` and merges itself when its checks pass; if it conflicts, solve it on its branch and merge it with a merge commit, never a squash (G108, G109).
- When native Claude Code behaviour contradicts the plan, stop and show both.
