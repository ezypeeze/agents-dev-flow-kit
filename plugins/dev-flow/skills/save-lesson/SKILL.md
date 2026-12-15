---
name: save-lesson
description: Propose where a durable lesson goes (the exact file, section and text) and write it only after the user says yes - the kit through a branch and a PR, an org's own files in its folder, a repo's AGENTS.md or docs/references. Use when the user says "save this", "remember this", "lesson" (in any language), or at the end of a task that taught something lasting about how to work, an org or a repo.
---

# Save a lesson

Scope: how to work (the kit's rules, skills and agents), how an org works, and how to build, run, test and prove a repo. Business or client knowledge (what and why) is not proposed here: write it in the session with the `wiki` skill. Private, unconfirmed or personal notes go in `$DEVFLOW_NOTES`.

## Where it goes

Pick the most specific place that serves every case the lesson covers.

| The lesson is about | It goes in |
|---|---|
| This user or this machine (habits, stack, tool quirks) | `~/.config/agents-dev-flow-kit/local.md` |
| How any user should work with the agent, or a kit skill, agent, adapter or contract | the kit repo: `plugins/dev-flow/rules.md` (the global rules), `plugins/dev-flow/skills/<name>/`, `plugins/dev-flow/agents/`, `docs/contracts/` |
| How one org works (stages, gates, git, tracker, its own skills) | the org folder: `AGENTS.md`, `.claude/org.yaml` (`$DEVFLOW_ORG_CONFIG`), `.claude/skills/` |
| Something about an org that must stay on the machine (accounts, IDs, URLs, a security flaw) | the org folder's `CLAUDE.local.md` |
| Several repos of one project | the project folder's `AGENTS.md` |
| A mechanical mistake that repeats (a format, an import, a forbidden call) | a check in the repo first (a lint rule, a hook, a CI step), proposed with its diff; a line in `AGENTS.md` only when no tool can catch it |
| Building, running, testing or proving one repo | the repo's `AGENTS.md` or `docs/references/NN-topic.md` (skill `repo-context`); in a client repo, its local-only `CLAUDE.local.md` |

The org folder is the folder two levels above `$DEVFLOW_ORG_CONFIG`.

## Steps

1. Read the target file first. Never put the same fact in two places: correct the wrong line before adding a new one. A repo or folder with its own doc rules follows them.
2. Show the file, the section and the exact text. Write only after the user's yes.
3. Never put secrets, credentials, connection strings, internal hostnames or IPs, personal data or security flaws anywhere shared. The kit is public: it never names the user, an org, a client or a person, and holds no machine paths.
4. After the yes, land it by destination:
   - **Kit:** in the user's own clone of the kit, or their fork (ask for its path if you do not know it; never edit the marketplace copy under `~/.claude/plugins/`, which Claude Code overwrites). Follow that clone's `AGENTS.md` for the base branch and the PR: a work branch `docs/<slug>` from its integration branch, `scripts/check.sh` until it prints "check: all passed", commit, push, open the PR. The merge is the user's.
   - **Org folder:** write the file. The org folder is its own git repo, so the change shows in `git -C <org folder> diff`; commit it there with the user's yes. `CLAUDE.local.md` is never committed.
   - **Repo:** while the ticket's PR is open, add it as one more commit there. Otherwise give it a worktree and a PR of its own: `git -C <repo> worktree add "$DEVFLOW_WORKTREES/docs-<slug>/<repo>" -b docs/<slug> origin/<base>`, then `dev-flow:git-host` `open-pr`; in a client repo, local-only files are written and never committed.
   - **Local file:** write it; nothing to commit.
5. With nothing durable to propose, say nothing.
