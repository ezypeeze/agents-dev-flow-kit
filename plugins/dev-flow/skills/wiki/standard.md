# The recommended wiki standard

Recommended, never imposed: a wiki's own rules win. Use it to start a new wiki, and as the yardstick when you suggest improvements to an existing one. It follows the "LLM wiki" pattern (https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f), with the kit's rules on facts added.

## Three layers

| Layer | What | Who writes it |
|---|---|---|
| Sources | What facts come from: documents, meeting notes, exported pages, the team's sources (`knowledge`), the user's words. A wiki may keep files in `raw/`. | Nobody edits them; they are the ground truth. |
| Pages | Markdown notes compiled from the sources: one per entity (a client, a system, a product), concept, decision or topic, plus an overview. | The agent, with the user's direction. |
| Schema | `AGENTS.md` at the wiki's root: layout, page kinds, properties, language, link style, how to ingest, answer and lint. | The user and the agent, together, over time. |

## Files

- **`index.md`**: the catalog. One line per page, grouped by kind: link, one-line summary. Updated on every write; read first on every search.
- **`log.md`**: append-only, newest last. One entry per ingest, saved answer or lint pass: `## [YYYY-MM-DD] ingest | <title>`, then one or two lines. `rg '^## \[' log.md | tail -5` shows the latest.
- **One folder per org** when the wiki serves several (`$DEVFLOW_WIKI_ORG`), each with its own `index.md`, and the root index pointing to them.
- **Page names** are the entity or topic, in the wiki's language (`Acme.md`, `Monthly invoicing.md`); no dates in names except for dated records (a decision, a meeting).

## A page

```markdown
---
type: entity            # entity, concept, decision, overview
created: 2026-12-08
sources: ["[[raw/2026-12-07 call notes]]", "https://…"]
verified: 2026-12-08
questions: ["How does Acme get invoiced?"]
---
# Acme

One paragraph: what it is and why it matters. Then the facts, each traceable to a source.
Links to related pages: [[Monthly invoicing]], [[Billing system]].
```

Keys are in the wiki's language when its notes use one (`fontes`, `verificado`, `perguntas`).

## Operations

- **Ingest:** read the source, say its main points, then write or update every page it touches (often several), the index and the log.
- **Answer:** read the index, then the pages; answer with links to them. An answer worth keeping becomes a page, after a yes.
- **Lint** (see `tidy.md`): contradictions, claims a newer source replaced, pages nothing links to, topics mentioned without a page, missing links, gaps a source could fill.

## On top of the pattern

- One fact, one page: update, never duplicate. Values that change are linked, not copied.
- No secrets, credentials, internal hostnames or IPs, personal data or security flaws.
- When the wiki is a git repo, each change is a commit, so any change can be undone.
