---
name: repo-context
description: Create or normalise one repository's agent-context docs - a thin AGENTS.md index (120 lines max), a CLAUDE.md that only contains "@AGENTS.md", numbered evidence-backed references in docs/references/NN-topic.md including a required "how to prove" reference, and a local-only mode (CLAUDE.local.md plus .git/info/exclude) for client repos. Use when asked to document a repo for coding agents, generate or fix AGENTS.md or CLAUDE.md, restructure docs/references, make agent context more token-efficient, or when onboarding a repo.
---

# Repo context

Build a low-token context layer for coding agents in one repository. The index is the fast path: an agent loads it on every task in the repo, so it holds only stable, high-frequency facts and a table of references. Everything else lives in `docs/references/NN-topic.md`, loaded only when the task needs it.

The output contract:

1. `AGENTS.md`: the thin index, fixed skeleton (below).
2. `CLAUDE.md`: the single line `@AGENTS.md`, nothing else. Two instruction files drift apart; the import means there is only ever one.
3. `docs/references/NN-topic.md`: numbered, kebab-case, one file per context, each linked from the index. One of them is always the **how to prove** reference.

In local-only mode the index is `CLAUDE.local.md` instead, and nothing is tracked (below).

## Scope of one run

One repository per run. The argument is a repo path; with none, use the repo of the working directory (`git rev-parse --show-toplevel`).

Decline an org or project folder above the repos: its `AGENTS.md` is a map of what lies below, written by the `onboard` skill, not this one. Offer to run per repo instead.

Do not branch, commit, push or open a PR: the user sequences docs changes. Leave edits unstaged; renames are the exception, since `git mv` stages them to keep the rename. Say so in the report.

## Local-only mode (client repos)

Use it when `yq '.client' "$DEVFLOW_ORG_CONFIG"` prints `true`, or when the user says the docs must stay out of git.

- Never create or change a tracked file: the repo's own `AGENTS.md`, `CLAUDE.md` and `docs/` stay as they are, and are input you read.
- The index goes in `CLAUDE.local.md` at the repo root (Claude Code reads it natively; there is no `AGENTS.local.md`), with the same skeleton. References go in `docs/references/NN-topic.md` under names no tracked file uses.
- **Before** creating each file, add its exact path to `.git/info/exclude` (`/CLAUDE.local.md`, `/docs/references/NN-topic.md`). Never a committed `.gitignore`.
- Rename with plain `mv`, never `git mv`. Never touch the repo's other uncommitted work.
- The report says that nothing is tracked, so there is no diff to review.

## Safety and confirmation

1. Before discovery (tracked mode only), check `git status --porcelain -- AGENTS.md CLAUDE.md docs/`. If it is dirty, stop and report: a docs diff is only reviewable against a clean tree.
2. Existing documentation is the user's. Keep useful custom material, reconcile contradictions only where the repo gives evidence, and confirm the plan of renames, creations and updates before writing.
3. If `CLAUDE.md` holds anything other than `@AGENTS.md`, show it and ask before replacing it. Real guidance in it moves to `AGENTS.md` or a reference first.
4. No secrets in documentation: no tokens, passwords, keys, connection strings or secret values. Name the variable and the mechanism, never the value. No internal hostnames or IPs in a tracked file.
5. Claim only what the repo proves. An unverifiable fact is left out and reported, not softened into prose.

## Discovery

Breadth first, then targeted reads. Prefer `Glob` and `Grep` for discovery and narrow `Read` calls for evidence; never dump large files into context. For a large repo, an `Explore` subagent can do the breadth pass.

1. Inventory the existing docs: `AGENTS.md`, `CLAUDE.md`, `CLAUDE.local.md`, `README`, `docs/references/*`, nested `*/AGENTS.md` (input and output); the spec folders `docs/functional/` and `docs/technical/` with any ADR folder; and every other doc (`docs/**`, `*.md` at the root), whoever wrote it.
2. Inventory the root: manifests, solution or workspace files, lockfiles, build files, Makefiles, CI definitions, container and deployment files, migrations, scripts.
3. Detect the stack from the files (`.sln`/`.csproj`, `package.json` with its lockfile's package manager, `pyproject.toml`, `go.mod`, `Cargo.toml`, Gradle or Maven, framework configs). Adapt to the ecosystem you find, not the one you expect.
4. Trace structure from entry points and package boundaries. Follow local dependencies (project references, workspace packages, path dependencies, submodules) and read far enough to say what each *does*. A dependency name is not documentation.
5. Collect runnable commands from package scripts, Makefiles, task runners, project files and CI workflows. What is literally in the repo wins over what usually works.
6. Identify tests, linters, formatters, analyzers, build targets, migrations and deploy scripts: exact command and scope. **Run** the commands the how-to-prove reference will list, where that is safe and local; a command you did not see work is marked unverified.
7. Read history only where the current files leave a convention or ownership question open. Old commits are not current truth.
8. Skip `.git`, `node_modules`, `vendor`, `bin`, `obj`, `dist`, `build`, coverage output, caches, generated files and large assets.
9. Look for the invariants: a single write path, one handler, a centralised boundary, a "do not add another X" rule. They are the most valuable facts here and rarely written down: you find them by noticing that every call site routes through one place.

## Evidence rules

Every documented fact points at a path, a command or an observed result. Where prose and executable configuration disagree, the configuration wins and the conflict is reported.

- State what the repo does as narrowly as the code supports. Tell required commands from optional ones. Cite paths for entry points and configuration files.
- Document only dependencies that change architecture, local development, testing, deployment or integrations.
- **No version numbers.** Never write a pinned package, SDK or tool version: it drifts on every bump. Name the runtime family where it shapes the code (`.NET`, `Node`, `Vue 3`) and stop. Strip the versions already in a doc you touch. The exception is a version the user must type to run something and cannot read off a manifest.
- Record unverified or failed validation as such. Never present a command you did not see work as working.

## Spec folders and other docs

- **Spec** (`docs/functional/`: vision, glossary, journeys, requirements, acceptance; `docs/technical/`: architecture, data model, security, quality, `adr/`): what the product must do and why. Index each folder in the References table when it exists. Never generate a spec from code (it would copy today's bugs), and never rewrite one to match the code: a contradiction is a bug or an unrecorded decision, so it goes to the user as a question, with both sides.
- **Every other doc**, by people or other agents alike: test the claims you can (commands, paths, ports, variable names, scripts, versions) against the repo, and report each wrong one as "claim, file:line, the proof it is wrong". Fix only this skill's own files; the others after the user's yes in tracked mode, and only in the report in local-only mode.

## Workflow

1. Resolve the repo root, pick the mode and run the safety checks.
2. Inventory the existing docs and the current `docs/references/` numbering.
3. Run discovery.
4. Choose the reference set from `references/topic-catalog.md`, gating every candidate on real evidence. `how-to-prove` is always in the set.
5. Plan the numbering (below). Show the user a table of renames, creations and updates, and confirm.
6. Write the references, then the index, then `CLAUDE.md` (tracked mode), in the org's `language.docs` (`org.yaml`) when it sets one, else in the language the repo's docs already use.
7. Rename, then rewrite every inbound link (below).
8. Run the validation (below) and fix what it finds.
9. Report: files created, renamed and updated, commands verified, facts still unknown, and any inbound link you changed outside this repo.

## Numbering

Numbers are addresses other files hardcode, so they are stable.

- Two digits, zero-padded, then a kebab-case slug: `03-testing.md`.
- **Never renumber an existing file** to tidy the sequence: other docs and skills point at it, and a shift breaks them silently.
- New topics take the next free number; reuse a gap left by a deleted file before extending the range.
- Renaming an unnumbered `architecture.md` to `01-architecture.md` is a rename, not a renumber: it is the point of the migration.
- Order roughly by how often a file is needed: orientation and setup low, specialised topics high. Do not restructure existing numbering to enforce it.

## The index

Fixed section order. Leave out any section the repo gives no evidence for; never invent content to fill one. End it with the line `<!-- dev-flow docs: <version> -->`, the `version` in `.claude-plugin/plugin.json` two folders above this skill's folder: session start compares it with the kit's changelog and says when a release changed the docs layout (B16).

```markdown
# AGENTS.md: <repo-name>

<One paragraph: what this repo is, what it serves, what lives in it.>
This file is a thin index; depth lives in [`docs/references/`](docs/references/). Load only what the task needs.

## Commands
## Structure
## References
## Invariants worth knowing before you edit
## Configuration
## Keeping docs in sync
## Boundaries
```

**Commands**: a fenced block of the commands an agent actually runs, each with a short trailing comment, plus the post-edit ritual if there is one (a formatter CI verifies, a codegen step). The full proof recipe is the how-to-prove reference; link it.

**Structure**: a directory tree, one line per meaningful directory, then the entry point paths. Say what a directory is *for*, not what its name already says.

**References**: a table, one row per numbered file.

```markdown
| Doc | Read when… |
|-----|------------|
| [01-architecture.md](docs/references/01-architecture.md) | Adding a service, tracing a request, changing a project boundary |
| [04-how-to-prove.md](docs/references/04-how-to-prove.md) | Before saying a change works: lint, tests, run, smoke check |
```

The "Read when…" column is the whole mechanism: an agent picks a file from this table without opening any, so each cell is a task trigger, never a restatement of the title. "Writing C#: style, test tooling, formatting" earns its row; "about conventions" wastes it.

**No nested `AGENTS.md` inside a repo.** One index per repo; every deeper context is a numbered reference. A second instruction file next to the code drifts from the index. Fold a nested one into the reference that owns the topic (or a new `NN-<component>.md`) and delete it. If it was already deleted from the working tree, recover it with `git show HEAD:<path>` and fold that in: it usually holds hand-written rules and known defects the code does not state.

**Invariants worth knowing before you edit**: the section that justifies the file. The rules that stop an agent adding a second write path, a parallel abstraction or a fallback beside the service that owns it. Each is a rule plus its reason; where the code has a known exception, say so, or it reads as permission to add more.

**Configuration**: keys by name, grouped by app, where dev secrets live, and what breaks when a key is missing. Names and consequences, never values.

**Keeping docs in sync**: one or two lines telling the next agent to update the matching reference and this index in the same PR as a change of behaviour, command, structure or boundary.

**Boundaries**: what not to touch unasked: generated directories, migration scripts, runtime resource files, ignored secret files.

The index never repeats a reference: it is loaded on every task, so every line is a standing cost. It stays at 120 lines or fewer; a section that wants to grow past a screen has become a reference.

## Reference files

```markdown
# <Topic>

Scope: <one sentence naming what this document covers>

<sections that fit the topic>
```

Extensive enough to answer follow-up questions without rescanning the repo, and no further. Exact paths and commands in backticks. Cross-link other references where a reader needs one. Never paste source files, lockfiles, generated output or secrets.

No empty, speculative or issue-tracking files: a `known-issues.md` or `unknowns.md` rots into a lie within weeks; open an issue instead. A topic that yields only a paragraph stays in the index. When you find such a file, propose removing it and say which links you would fix; do not delete it unasked.

## Renaming and link rewriting

The step that gets skipped, and skipping it is how the convention breaks things. After each rename, search the org folder (two levels above `$DEVFLOW_ORG_CONFIG`) and the repo's siblings for the old path, not just the repo:

```bash
rg -l 'docs/references/<old-name>\.md' <org folder>
```

Inbound links live where you would not guess: the org and project `AGENTS.md`, sibling references, the org's own skills under `.claude/skills/`. Rewrite every hit, and report those outside the repo, since they land in another git repository.

## Validation

Run from the repo root, with `INDEX=AGENTS.md` (or `CLAUDE.local.md` in local-only mode):

```bash
[ "$(wc -l < "$INDEX")" -le 120 ] || echo "FAIL: $INDEX over 120 lines"
[ "$INDEX" != AGENTS.md ] || [ "$(tr -d '[:space:]' < CLAUDE.md)" = @AGENTS.md ] || echo "FAIL: CLAUDE.md is not only @AGENTS.md"
for f in docs/references/*.md; do b=${f##*/}
  [[ $b =~ ^[0-9]{2}-[a-z0-9]+(-[a-z0-9]+)*\.md$ ]] || echo "FAIL: $f is not NN-kebab-case.md"
  grep -qF "docs/references/$b" "$INDEX" AGENTS.md 2>/dev/null || echo "FAIL: $f is not in the index"; done
ls docs/references/*how-to-prove.md >/dev/null 2>&1 || echo "FAIL: no how-to-prove reference"
rg -n '\bv?[0-9]+\.[0-9]+\.[0-9]+\b' "$INDEX" docs/references/ # remove pinned versions unless a user must type one
```

In local-only mode, a failure on a tracked file of the repo is not yours: judge only the files you wrote. Then open every relative link in the files you wrote and check that it resolves, and confirm by hand:

1. Commands are copied from the repo, not remembered, and the how-to-prove ones were run or are marked unverified.
2. No secret values and no pinned versions anywhere in the output.
3. Every "Read when…" cell describes a task, not a title.
4. The index does not restate a reference.
5. Nothing was renumbered.

Report what changed, what you verified, what failed and what remains unknown. If confirmation was needed and not given, finish with the proposed plan instead of the edit.
