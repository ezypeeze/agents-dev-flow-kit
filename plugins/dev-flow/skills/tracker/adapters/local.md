# Local adapter

Tickets are markdown files in `<org folder>/.tickets/<KEY>.md` (the org folder is the folder of `$DEVFLOW_ORG_CONFIG`'s parent `.claude/`). Client orgs use the same file format for their local notes. The folder is never versioned (G42, G79).

```markdown
---
key: T-12
title: Short title
status: Build            # a stage's status from org.yaml
parent: T-3              # optional
---

## Description

What and why.

## Acceptance criteria

- [ ] C1 Observable result. Proof: how it is checked.
- [x] C2 … Proof: … ✓ `npm test -- users` passed, 2026-12-07

## Log

- 2026-12-07 build: what was done, where we are.
```

| Operation | Recipe |
|---|---|
| `read` | Read the file; criteria are the `- [ ]` / `- [x]` lines; the log is newest last. In client mode, read the client's tracker too and merge. |
| `move` | Set `status` in the frontmatter. |
| `comment` | Append a dated line to "Log". |
| `tick` | Change `- [ ]` to `- [x]` on the criterion and append the proof and date. |
| `create` | Next key: the highest `T-<n>` in the folder plus one (client mode: the client's key). Write the file from the template above. |
