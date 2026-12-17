# Client org rules

This org's tracker and code belong to a client team (`client: true` in `$DEVFLOW_ORG_CONFIG`). These rules add to the global ones and win over any convenience.

- The client's tracker is their space, not the agent's notebook. Read it freely; write there only what the user would write (the handoff transition, the PR link, a comment the user asks for), after showing the exact text and getting a yes. Plans, "where we are" notes and criteria proofs go to the local ticket file `<org folder>/.tickets/<KEY>.md`, without asking; never offer to post them to the client's tracker.
- Never paste client code, issue text, names, hostnames, URLs or data into a public place or a request to an outside service. Knowledge about the client goes to the wiki the user set for this org (skill `wiki`, whose rules on secrets and personal data apply); where that wiki lives is the user's choice (G99). Machine-only values go in the org's `CLAUDE.local.md`, ticket work in `.tickets/`. The client's own sources (`knowledge`) are read freely and never written.
- Repo documentation is local-only: skill `repo-context` writes `CLAUDE.local.md` and lists its files in `.git/info/exclude`, so nothing new is committed to the client's repo unless the user asks.
- The merge belongs to the client team: hand over the PR or reviewed revision (`/dev-flow:handoff`), never merge.
- Follow the client's conventions for branches, commits, PR text and language, as the org's `AGENTS.md` records them; when one is unclear, ask the user rather than guess.
- When the client's policy requires or forbids something the kit does (AI attribution, tools, data handling), the client's policy wins; say so to the user.
