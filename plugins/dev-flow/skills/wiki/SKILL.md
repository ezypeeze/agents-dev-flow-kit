---
name: wiki
description: Find and save knowledge in the user's wiki ($DEVFLOW_WIKI) and private notes ($DEVFLOW_NOTES), whatever their structure, language and properties, and read the team's own sources (Confluence, Notion) by search, link or id; audit and tidy a messy wiki without losing content. Use before planning or deciding (search first), when a fact, decision or correction worth reusing comes up, at the end of every stage ("what we learned and where it goes"), and when the user asks to organise, clean up or start a wiki.
---

# Wiki and notes

Two stores, each optional (the variable is empty when the user has none):

| Store | What goes there | Who reads it |
|---|---|---|
| `$DEVFLOW_WIKI` | Confirmed knowledge about a business or a client: domain, glossary, decisions and why, people's roles, systems. `$DEVFLOW_WIKI_ORG` names the org's folder in it. | The user, agents, and possibly external assistants. |
| `$DEVFLOW_NOTES` | Everything else the user says: ideas, drafts, things to confirm, people by name, a watch list. | The user and agents only. |

An org may have its own wiki or notes folder, a machine path the installer asks (`install.sh`, then `folders`) and sets in that org's settings, so the variables above always name the right folder (G99, G100). Where a folder lives (local, synced, shared) is the user's choice and responsibility: never question it, only keep the rules below.

- **No wiki or notes set** (the variable is empty) and the user wants one: say it is set by running the install command from the kit's README again and choosing `folders`; until then, keep what must not be lost in the session's answer.
- **No `$DEVFLOW_WIKI_ORG` in an org session**: never write at the wiki's root. Offer the folder that carries the org's name, or a new one, and say `/dev-flow:onboard org --reconfigure` records it as `wiki_org`.

How to build, run, test and prove a repo is never here: it lives in the repo's `AGENTS.md` and `docs/references/`. How the kit or an org works goes through skill `save-lesson`.

## Learn the wiki first

Every wiki is different: folders, templates, language, properties, link style. Before the first write to a store in a session, learn how it works, and follow it:

1. Its own rules: an `AGENTS.md` or `CLAUDE.md` at its root (the wiki's schema), else a README or a rules or conventions file in the top two levels (any name or language), and its templates folder. When they exist, they win over this skill on form; this skill's rules on what never goes in a wiki still hold.
2. Without rules, read `index.md` (or the nearest catalog) and about twenty notes across its folders, and note: the folder layout, file names, the language, the frontmatter keys with how often each appears and their closed values, the link style (`[[wikilink]]` or `[text](path)`), and whether it keeps a log.
3. When the wiki has no rules file, write what you learned as its `AGENTS.md`, after the user's yes (one given up front counts; otherwise offer it in the same answer), so the next session reads it instead of guessing. Keep it short: layout, page kinds, properties, language, links, index and log, how to save.

The kit needs three things from a note: where a fact came from, when it was last checked, and the questions it answers (so a search finds it). Use the wiki's own keys for them (`fontes`, `verificado`, `perguntas` are the same as `sources`, `verified`, `questions`); when the wiki has none, propose adding them once, in its language, never note by note. A new wiki with no conventions gets the recommended standard (`standard.md`).

## Search first

- Start from the store's index when it has one, then `rg -il '<term>' "$DEVFLOW_WIKI" "$DEVFLOW_NOTES"` and read the hits.
- Then the team's sources: `search` in each one `org.yaml` lists under `knowledge`.
- If the work contradicts a note, stop and show the user both versions, with where each came from; never pick one silently.

## Team sources

The team's own knowledge (a Confluence space, a Notion workspace) is read, never written: what the agent learns goes to the wiki or the notes, with a link to the page. `org.yaml` lists the sources (`knowledge: [{ adapter: confluence }]`). For each, read the org's `<org folder>/.claude/adapters/wiki/<adapter>.md` when it exists, else `adapters/<adapter>.md` in this skill's folder. An adapter has two operations: `search <terms>` and `read <link or id>`; its `.yaml` says which links (`match`, regular expressions) and which ids (`id`) it reads.

A note may point at a page by a link, by `<adapter>:<id>` (`confluence:123456`), or by a bare id:
1. A link: the source whose `match` fits it reads it.
2. `<adapter>:<id>`: that source reads it.
3. A bare id: the source whose `id` fits it, when only one does; else ask the user which one.
4. No source fits, or its server is not connected: say which page could not be read and which adapter or `/mcp` login would read it. Never fetch a private link with a web fetch tool: it fails without the login and sends the address outside.

When you write a reference, write the link, so a person can open it.

## Write

- One owner per fact: update the note that already covers it instead of adding a second one; fix the wrong line rather than appending a correction.
- Values that change (versions, counts, prices, statuses) never go in the wiki; link to where they live.
- In the wiki never write secrets, credentials, connection strings, internal hostnames or IPs, personal data or security flaws. Those stay on the machine (the org's `CLAUDE.local.md`).
- Write as the wiki writes (what you learned above): its folders, template, language, keys and link style.
- When the wiki keeps an index, add or update the note's line; when it keeps a log, append an entry in its format.
- A new fact that contradicts a note: fix the note and say what changed and why (in the log when there is one); never drop the old claim silently.
- A good answer worth keeping (an analysis, a comparison) can become a note, after the user's yes.
- Unconfirmed facts go to the notes, marked as to confirm; they move to the wiki when the user confirms them.

## Improve a wiki

When the user asks to organise, clean up, standardise or start a wiki, follow `tidy.md`. When you notice a wiki is hard to use while working in it (no index, duplicates, broken links, mixed properties), say so once in one line with the smallest fix and the offer, and carry on; never tidy unasked, and never insist.

## Save

- If the store is a git repo: `git -C "<store>" add <file>` and `git -C "<store>" commit -m "<what and why>"`; never push without the user's OK.
- Otherwise the file on disk is the save. Tell the user in one line what was written and where.

## History

Git is recommended for every wiki and notes folder, so any change can be undone; the installer offers it once per folder, and the user may say no. They change it whenever they ask, in any session:
- **Start:** a folder that a sync service keeps (Google Drive, iCloud, Dropbox, OneDrive) gets its history outside it, where sync cannot break it: `git init --separate-git-dir "$HOME/.config/agents-dev-flow-kit/git/<folder name>.git" "<store>"`; any other folder, a plain `git init`. Then one commit of what is there.
- **Stop:** stop committing. The history is deleted only when the user asks for that explicitly, after you show what goes (the `.git` folder, or the separate one).
- A `.git` file that points at a missing folder (the store synced from another machine): say so and offer to start the history on this one.
- Never bring it up again once the user said no, unless they ask.

**A remote** (`git -C "<store>" remote`): the history may be shared with the user's other machines or with other people.
- Before the first write in a session: `git -C "<store>" pull --ff-only`, so you write on what others pushed. If it cannot fast-forward, or the tree has changes not yours, stop and show the user; never merge or rebase their history on your own.
- After a save: push only with the user's OK. An OK for every save ("push always") is a standing rule the user gives once: record it in the wiki's `AGENTS.md`, and follow it until they take it back.
- Never force-push or rewrite history. Something that must not stay in a pushed history (a secret, personal data): tell the user it is also on the remote and that removing it there is their call.
- Adding or removing a remote happens when the user asks: `git remote add`, then the first push with their OK.
