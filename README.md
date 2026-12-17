# agents-dev-flow-kit

A generic kit that turns an AI coding agent into a ticket-driven development workflow for any number of orgs: your own business, client work, or both. It has no CLI of its own and no org data in the repo.

> **Supported agents:** Claude Code and Codex. Both install the same plugin from this repo's marketplace (`plugins/dev-flow`); what one agent needs beyond it lives under `providers/<agent>/`, and the installer sets up each agent you have.

- **Stage skills**: `define`, `plan`, `build`, `review`, `handoff`, `environment`, `release` and `done`, each with an entry check, an exit proof and a gate. `environment` is one stage per environment a change is proved in before production (staging, QA, UAT, as many as the org has).
- **Other skills**: `brainstorm` (no code), `decide` (one-way doors), `debug` (cause before fix), `tidy`, `save-lesson`, `wiki`, `repo-context`, `onboard`, and conventions loaded by topic (`comments`, `dependencies`, `design-fixes`, `security-rules`); stack conventions come from each org (G121).
- **Tool discovery**: use `adapter: auto` independently for Git, tickets and observability, or pin an existing recipe. Each repo can follow its own review and delivery process. See [Mixed workflows](#mixed-workflows).
- **Agents**: `builder`, which works in a ticket's worktree and never commits; `verifier`, which proves each acceptance criterion with a check that could fail; `architect`, for one-way doors.
- **Safety**: a guard hook and global `deny` and `ask` rules. Secret files are never printed, a review comment blocks commit, push and merge, and every merge asks you first.
- **Onboard**: discovers an org's repos, hosts, trackers and services, asks you about the flow and the gates, and writes the org's files: `org.yaml`, `AGENTS.md`, `.mcp.json`, and templates for tickets, PRs and commits, each in its own language.

## Install

| Supported | |
|---|---|
| Systems | macOS and Linux (tested on macOS and Ubuntu); Windows through WSL 2 only, which is Linux |
| Shell | `bash` 3.2 or later (the one macOS ships is enough) |
| Agents | Claude Code, Codex, or both |
| Tools | `git`, `jq` and `yq` v4 ([mikefarah/yq](https://github.com/mikefarah/yq); the Python `yq` that some Linux distributions ship is a different tool). The installer offers to install `gitleaks` and `check-jsonschema` when they are missing, with Homebrew where it is present |

```sh
bash -c "$(curl -fsSL https://raw.githubusercontent.com/ezypeeze/agents-dev-flow-kit/main/install.sh)"
```

The command adds the marketplace to Claude Code (or to Codex when Claude Code is not installed) and runs the installer from the copy the agent keeps updated. A fork installs itself with `DEVFLOW_REPO=<owner>/agents-dev-flow-kit` before `bash`; `DEVFLOW_REF=<branch or tag>` installs that branch or tag (for example to try `develop`), and the installer keeps it until it runs with `DEVFLOW_REF=` (empty). The installer then:

1. checks your tools;
2. enables the `dev-flow` plugin, which brings the global rules to every session through a hook, without touching your own `CLAUDE.md` or `AGENTS.md`;
3. asks for your wiki and notes folders (both optional, see below) and which folders are your orgs;
4. opens Claude in each org folder on `/dev-flow:onboard org`;
5. names any variable an org's `.mcp.json` needs for a token and your shell does not export, and asks, with hidden input, for the tokens of servers in `local_mcp`;
6. applies everything.

### Codex

When Codex is installed, the installer asks once whether to set it up too. It then:

- installs the same `dev-flow` plugin with `codex plugin`, so the skills are `$dev-flow:define`, `$dev-flow:onboard` and so on;
- writes the agents as `~/.codex/agents/*.toml`, and adds the guard and a session-start hook to `~/.codex/hooks.json` (trust them once in `/hooks`); the hook gives each session the global rules, the client rules and the `DEVFLOW_` values;
- makes each org folder Codex's project root (`project_root_markers` in `~/.codex/config.toml`), so a session in any repo or worktree of an org reads the org's `AGENTS.md` and its `.codex/` folder, as Claude Code reads the org's `.claude/`;
- writes, in each org folder, `.codex/config.toml` with the org's MCP servers (from `.mcp.json`) and `.codex/rules/dev-flow.rules` with the org's gates; the kit's own deny and ask rules go to `~/.codex/rules/dev-flow.rules`. Codex asks once to trust each org folder: say yes, or its `.codex/` is not read.

What still differs: Codex rules are command prefixes, so a deny rule with a wildcard in the middle is the guard's job, and an ask rule with one asks for its whole prefix (more often, never less); an MCP tool call cannot be made to ask, so a tracker write asks in the session; servers in `local_mcp` are set up for Claude Code only (those in `.mcp.json` reach both, tokens included); a repo outside any org reads only the `AGENTS.md` files from the folder the session starts in down; and a wide build runs as subagents, since Codex has no workflow tool. Evals run in Claude Code; CI checks Codex with the real CLI.


Run it again at any time. It only applies what is missing, and `--check` reports what would change. Run again, it asks what to do: add an org (folders already onboarded from a session come first) or a project, reconfigure or remove an org, or change folders (the shared wiki and notes, and an org's worktrees and own wiki or notes). Removing an org undoes what the kit applied there and keeps the org's own files; an org whose folder moved or vanished is asked about, never dropped silently. A new repo needs nothing from the installer: its first session says to run `/dev-flow:onboard repo`. `--uninstall` removes everything it created and restores the files it replaced.

## Updates

Releases follow [semver](https://semver.org) and are listed in [CHANGELOG.md](CHANGELOG.md). With auto-update on, which the installer turns on, Claude Code picks up a new release at your next session; in Codex, run `codex plugin marketplace upgrade`. When a release changes something the installer applies, its changelog entry is marked `install`. One line at session start then tells you to run the installer again.

## Use

Start a session in an org folder and name a stage: `/dev-flow:define DOM-12`, `/dev-flow:build DOM-12`, and so on. Each stage ends by proposing the next one. `/dev-flow:wide-build` runs a ticket that spans several repos as a workflow. It costs more tokens, so only you start it.

The plan stage runs at `xhigh` effort. In Claude Code, set `"model": "opusplan"` in `~/.claude/settings.json` so the plan runs on Opus and the other stages on Sonnet: the plan stage enters plan mode, and `opusplan` switches model there. It does not switch in `claude -p`, where there is no plan mode. In Codex, the plan stage hands its draft to the `planner` agent, which runs on the strongest model at `xhigh`; `providers/codex/models.yaml` names the Codex model of each level, and `install.sh` writes it into the agents.

## Wiki and notes

Agents search two folders of markdown before they plan or decide, and save there what is worth reusing (skill `wiki`). Both are optional; the installer asks for them.

| | Wiki (`DEVFLOW_WIKI`) | Notes (`DEVFLOW_NOTES`) |
|---|---|---|
| Holds | Confirmed knowledge about a business or a client: domain, glossary, decisions and why, systems | Everything else: ideas, drafts, things to confirm, people by name |
| Read by | You, agents, and possibly external assistants (a synced or shared folder) | You and agents only |
| Never holds | Secrets, personal data, security flaws, values that change | Secrets |

Any folder works, with any structure, language and properties: a plain folder, an Obsidian vault, a synced drive. Agents first learn how a wiki is organised (its rules file, or its notes) and write the same way, and they can write what they learned as the wiki's `AGENTS.md`. For a new wiki, or when you ask them to tidy a messy one, they recommend a standard based on the [LLM wiki pattern](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) (sources, compiled pages, a schema file, `index.md` and an append-only `log.md`), audit before they change anything, and apply your choices in batches that keep every line. Git is recommended for both, so any change can be undone: the installer offers it once per folder, and you can start or stop it later just by asking an agent. A folder kept by a sync service (Google Drive, iCloud, Dropbox, OneDrive) keeps its history outside it, in the kit's config folder, since sync breaks a `.git` folder. With a remote, agents pull before they write and push only with your OK, which you can give once for every save. Each org has its folder inside both, named by `wiki_org` in its `org.yaml`. An org can instead have its own wiki or notes folder, which wins in that org's sessions. Where each folder lives is your choice and your responsibility: the kit only points to it. To add, change or drop a folder later, run the installer again and choose `folders`.

**Team sources.** A team's own wiki (Confluence, Notion) is read, never written: list it under `knowledge` in `org.yaml`. Agents search it, and a link or a page id in a note opens through the source that reads it. Another tool is one more adapter (see Extend).

## Mixed workflows

Run `/dev-flow:onboard org --reconfigure` for an existing org, then rerun the installer. Keep common defaults in `org.yaml`. Set `git.adapter` and/or `tracker.adapter` to `auto` where tools vary. For a discovered health source, use `observe: [{ adapter: auto }]` and reference it in the environment's `watch.observe: [auto]`. Named adapters keep their existing validation and permissions.

Onboard confirms exceptions by repo path in the org instructions or links an existing runbook. For example, these three repos could share one Git host:

| Repo | Review and checks | Completion evidence |
|---|---|---|
| Legacy app | Local diff and smoke test, Git for versioning only | Operator confirms the installed SHA and smoke result |
| API | Merge request and required CI for the reviewed SHA | Automatic QA, then confirmed manual production deployment and health watch |
| Worker | Merge request and required CI | Pipeline revision matches the live function version and the watch passes |

If only QA becomes automatic, update that repo's QA instructions. Keep production and the other repos as configured. A shared ticket keeps its original tracker and closes only when all repos meet their own completion conditions.

Discovery uses authenticated tools already available. List CLI prerequisites in `requires.cli` and provider write permissions in `extra_ask`. Check the generated rules after changing a pin. An uncovered ask requires confirmation in the session. See the [mixed fixture](plugins/dev-flow/evals/fixtures/orgs/mixed/) and [permission details](docs/contracts/adapter.md).

## Extend

The kit should fit an org that works differently, through data and adapters, without code changes:

- **Flow and gates:** the stages, their order, each gate (`go` or `ask`) and the languages are in the org's `.claude/org.yaml`. The schema is `plugins/dev-flow/schema/org.schema.json`. Keys starting with `x-` are yours.
- **Custom recipes**: add a pair of files under `<org folder>/.claude/adapters/<type>/` for recurring tool-specific behaviour or a new team knowledge source. See [adapter contracts](docs/contracts/adapter.md).
- **Deploys:** a merge, a release, a CI workflow you dispatch with inputs, a PR to a GitOps deploy repo, or a manual step, set per environment in `environments`.
- **Secrets:** add `extra_deny` rules for the commands that print secrets, and `requires.cli` for the CLIs your work needs. Machine-only values (URLs, IDs, a vault address) go in the org's `CLAUDE.local.md` or `.claude/settings.local.json`, which are never versioned.
- **Your own stage or skill:** put it in `<org folder>/.claude/skills/`, and name it in `stages` (the contract is in `docs/contracts/stage.md`).

## Repository layout

| Path | What it holds |
|---|---|
| `plugins/dev-flow/` | The plugin both agents install: the global rules (`rules.md`), skills, agents, hooks (the guard), the `org.yaml` schema, the templates onboard starts from, evals and workflows |
| `plugins/dev-flow-client/` | The client rules, enabled in a client org |
| `providers/claude/`, `providers/codex/` | What one agent needs beyond the plugin: Claude Code's user settings; Codex's session hook |
| `herdr/` | Optional mods for the Herdr terminal |
| `docs/` | Decisions (`DECISIONS.md`), the build plan, how to change a skill (`SKILLS.md`), and the tracker, git-host, stage and adapter contracts |
| `install.sh`, `scripts/check.sh` | The installer, and the checks run by the pre-commit hook and CI |

## Develop

- Read [`AGENTS.md`](AGENTS.md) and [`docs/DECISIONS.md`](docs/DECISIONS.md) first.
- Work on a branch from `develop` and open a PR to `develop`; `main` only takes `develop` at a release. Both are protected, and the `check` job must pass: gitleaks, actionlint, `scripts/check.sh`, `claude plugin validate --strict`, and the guard, installer and workflow tests.
- Changing a skill, an agent or a workflow: [`docs/SKILLS.md`](docs/SKILLS.md).
- Use [Conventional Commits](https://www.conventionalcommits.org). Scope a change that needs the installer to run again as `install`, for example `feat(install): …`.
- Releases are cut by release-please. It keeps a release PR open with the next version and the changelog. Merging that PR tags the release.
- To test a plugin change before you push it, run `claude --plugin-dir plugins/dev-flow`. To run the evals, see [`plugins/dev-flow/evals/README.md`](plugins/dev-flow/evals/README.md); they cost plan usage, so they never run in CI.
