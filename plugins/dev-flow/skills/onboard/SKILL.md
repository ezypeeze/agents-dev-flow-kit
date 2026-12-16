---
name: onboard
description: Set up an org, a project or a repo for the kit - discover repos, stacks, git hosts, trackers and services, grill the user on the flow and gates one question at a time, and write the org's files after a yes. Use when install.sh opens it ("/dev-flow:onboard org|project|repo"), or when the user says "onboard", "set up this org", "add a project", "document this repo".
---

# Onboard

Scopes: `org` (this folder is an org), `project` (a folder inside the org that groups repos), `repo` (one repo). `org --reconfigure` starts from the existing `.claude/org.yaml` and asks only what should change; when that file fails the schema (a kit release changed it), it shows the errors and fixes them first. The machine (tools, logins, tokens) belongs to `install.sh`, never to this skill.

**Without asking:** read the folder, run read-only commands (remote metadata with credentials redacted, `git log`, `git branch -r`, manifests, `gh auth status`, `bkt auth status`). **Only after showing the diff and getting a yes:** write each group of files. **Never:** install anything, log in on the user's behalf, ask for or handle a token, or push (G77). Paths starting `../../` are relative to this skill's folder: the plugin's `templates/` and `schema/`.

**Start from what exists (every scope).** A folder often has work done before: the kit's files from an earlier onboard, a draft folder the user points to, or another tool's setup (an `AGENTS.md` or `CLAUDE.md`, `.mcp.json`, `.cursor/` or `.codex/` rules, PR and ticket templates, a runbook). Read them first. A fact they state is an answer: do not ask it again, only confirm it in the findings table when it conflicts with what discovery sees. When a file already exists, change it in place: keep its content, structure and language, and propose only the lines that are missing, wrong or point at a tool that is gone (a removed CLI, hook or path); never replace it with the template. Show those edits as a diff. Content that belongs elsewhere (a machine value in a versioned file, a client fact in a shared place) is moved, never dropped.

## org

1. **Discover**, and show the findings as one short table before any question:
   - Repos: folders with `.git` one or two levels down; projects: folders without `.git` that hold repos.
   - Per repo: host from the remote (redact credentials, confirm aliases with a read-only lookup), default branch (`git symbolic-ref refs/remotes/origin/HEAD`), branch names in use (`git branch -r`), merge style (`git log --merges` against squash subjects), stack (`package.json`, `*.csproj`, `app.json`, `pyproject.toml`, `go.mod`), CI (`.github/workflows/`, `bitbucket-pipelines.yml`, `.gitlab-ci.yml`, `azure-pipelines.yml`, `Jenkinsfile`), release and deploy workflows (a `workflow_dispatch` and its inputs), services from dependencies and config (a Sentry SDK, `wrangler.toml`, Grafana or Prometheus config).
   - Show one row per repo with ticket source, review method, required checks, delivery per environment, health source and who finishes the work. Check runbooks and recent runs. A remote can be used only for versioning. Missing files or access leave a question open.
   - Deploy config: repos that only hold what is deployed where (`Chart.yaml`, `values-*.yaml`, `kustomization.yaml`, an Argo CD `Application`, Terraform), one folder or file per environment; they are `deploy.on: pr` targets.
   - Secrets: where the apps read them (a `.env*` file, a vault or key store named in config or CI, a cloud secret manager) and which CLIs reach them (`az`, `gcloud`, `vault`, `aws`), from config and CI only, never by running them.
   - Tracker hints: ticket keys in branch names and commit subjects (`[A-Z]+-[0-9]+`), tracker links in PR bodies.
   - Knowledge sources: links to a Confluence space, a Notion workspace or another team wiki in READMEs, docs and PR bodies.
2. **MCP servers**, owned here end to end so the user never wires one by hand. For every tool the work touches (the tracker, the git host, each observability service and knowledge source, a cloud or deploy tool with an MCP server):
   - List what already reaches it: the org's `.mcp.json` and `local_mcp`, `claude mcp list` and `codex mcp list` run in the org folder (names only). Reuse a server that works.
   - For a missing one, look up the vendor's official MCP server in its docs now, never from memory, and propose it with its cost (most are free with an existing account) and the free alternative.
   - Ask only what discovery cannot settle, one question at a time: the site or workspace URL, the account, the least privilege it needs.
   - After the yes, write every server in `.mcp.json`. A server that needs a token names a variable and never holds the value: `"env": {"<the server's variable>": "${<ORG>_<TOOL>_TOKEN}"}`, or a header for a remote one (G111). Tell the user where to get the token with the least privilege, to add `export <ORG>_<TOOL>_TOKEN=…` to their shell profile in an editor, never in the session, and to start the agent from a new terminal. `env` in `.claude/settings*.json` does not reach `.mcp.json`. An org that has `local_mcp` keeps working; on reconfigure offer to move it, and then give `claude mcp remove -s local <name>`, since a local entry wins over `.mcp.json`. Set `server` in `org.yaml` to each server's exact name for the tracker, each `observe` entry and each knowledge source, so the ask rules match the tools the agent calls.
   - Tell the user to run `/mcp` in Claude Code to sign in to each remote server, and give the `codex mcp add` line for each one when they use Codex.
3. **Grill**, one question at a time with AskUserQuestion, recommended option first, each with its pros, cons and an example; skip what the discovery already settled:
   - Does the tracker and the code belong to a client (`client`)?
   - The stages and their order, starting from the template (define, plan, build, review, then `handoff` for a client org, one `environment` stage per environment a change is proved in before production, its id the environment's id (an org may have none, one, or QA, UAT and staging), and `release` when there is a production release, then done); each stage's `status` name, read from the tracker (its lists or statuses), never guessed. A tracker MCP written in this session is not connected until the next one: leave `status` out, list it as open, and say to run `/dev-flow:onboard org --reconfigure` after `/mcp`.
   - Keep common stages and environment defaults in the org config. Confirm exceptions such as local review, a manual test, QA only, production by an operator or completion at accepted handoff. Record only stable differences by relative repo path in the org instructions or link the repo's existing runbook. Keep machine values local.
   - Gates: default `ask` for everything except commit and push; `merge` is always ask.
   - Git: base branch, branch pattern (must contain `{ticket}`), merge type.
   - Environments (how a change reaches each: `merge`, `release`, a `workflow` with its inputs, a `pr` to a deploy-config repo with the `path` per environment, `manual` or `none`; what to watch and for how long) and release (versioning, bump, trigger and its inputs).
   - Secrets: confirm the stores found; propose `extra_deny` for the commands that print a secret (for example a vault CLI's read or a key store's `secret show`) and `extra_ask` for the ones that only list, and the CLIs the work needs in `requires.cli`.
   - Knowledge (G99): the org's folder name in the user's wiki and notes (`wiki_org`; offer the folder that already carries the org's name), and the team's sources to read (`knowledge`), each with a kit or org adapter. An org's own wiki or notes folder is a machine path: `install.sh` asks it (`folders`), never this skill.
   - Where findings and friction ideas outside a ticket go (`ideas`; in a client org, the local `.claude/ideas.md`), and any `extra_ask` (for example `Bash(ssh *)` for a server).
   - The language of each artifact (`language`: tickets, prs, commits, code_comments, docs), as one question: all English (recommended for code, PRs and commits), tickets in the user's language and the rest English, or per artifact. Read the language the tracker's tickets, the PRs and the commit history already use, and offer that first.
4. **Write**, one group at a time, each as a diff with a yes:
   - `.claude/org.yaml` from `../../templates/org/org.yaml`; validate it with `check-jsonschema --schemafile ../../schema/org.schema.json .claude/org.yaml` and fix until it passes.
   - `AGENTS.md` from `../../templates/org/AGENTS.md` (who owns the tracker, branch and PR conventions, the `bkt` context name for Bitbucket) and `CLAUDE.md` holding only `@AGENTS.md`.
   - `.mcp.json`.
   - `.claude/templates/ticket.md`, `pr.md` and `commit.md` from `../../templates/org/templates/`, written in each artifact's language (headings included) and fitted to the org: the tracker's fields, how criteria are proved in its stacks, the release and rollback story of its environments. Skip `pr.md` in repos that already carry a PR template; in a client org skip `ticket.md`, since tickets follow the client's format.
   - `CLAUDE.local.md` for what must stay on the machine: tracker site and IDs, accounts, reviewers, URLs, dashboards. It is never versioned.
   - CLI context the org's work needs (a vault address, a cloud profile or project, a cluster context name): as `env` in `.claude/settings.local.json`, never versioned; never a token.
   - For each of git, tracker and observe, preserve pins on reconfigure unless the user approves a change. Prefer an existing recipe for a uniform setup. Use `adapter: auto` for mixed tools or when no recipe exists. List actual CLIs under `requires.cli`. Include concrete CLI and MCP permission patterns for every discovered ask operation in `extra_ask`, preserving coverage when changing a pin. Check them after installation. An uncovered ask requires an explicit yes in the session.
   - Offer a custom recipe only for special behaviour. Knowledge sources still need one. Follow `docs/contracts/adapter.md` for the pair of files.
   - `.gitignore` from `../../templates/org/gitignore` plus three lines per project, only if the user keeps the org's config in git (G79).
5. **Hand back**: list what was written and what is open, then say "Leave with /exit to return to install.sh, which validates the file, asks for tokens and applies it." If this session was not opened by `install.sh`, say to run the install command from the kit's README again.

## project

Write the project folder's `AGENTS.md` from `../../templates/project/AGENTS.md` (what the project is, how its repos relate, where its docs are) and its `CLAUDE.md` shim, after a yes; add the project's lines to the org's `.gitignore` when it exists.

## repo

Check this repo against the org defaults as in org discovery. Confirm changed conventions, including individual environments migrating to automation. Update only this repo's exceptions with approval. Run skill `repo-context` on the repo: `AGENTS.md`, the `CLAUDE.md` shim and `docs/references/`, including "How to prove". After a kit release that changed the docs layout (the session-start line says so), it migrates by moving and renaming files and rewriting links, never rewriting their content, and updates the version line. In a client org (`client: true`) use its local-only mode. Write only after a yes; never commit.
