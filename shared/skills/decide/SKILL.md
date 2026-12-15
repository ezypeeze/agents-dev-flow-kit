---
name: decide
description: Handle a technical decision the right way - one-way doors (contracts, schemas, event topics, public APIs, data migrations, anything hard to undo) stop for the user with 2-3 options and a recommendation; two-way doors are decided by the agent and recorded. Use whenever a design choice comes up while planning or building.
---

# Decide

1. **Classify.** **One-way** (hard or costly to undo): a contract other code depends on (API, GraphQL schema, event topic or payload), a database schema or data migration, a public package API, a new external service or a dependency with a cost, anything that changes stored data. **Two-way:** everything else.
2. **Two-way:** decide as the expert, do it, and record one line, `Ruling: <what> — <why> — <what it costs if wrong>` with the date and the evidence, in the build ledger (`$DEVFLOW_WORKTREES/<ticket>/progress.md`) while building, and in the ticket's "where we are" note through `dev-flow:tracker`, or in the commit body when there is no ticket. Do not ask.
3. **One-way:** run the `architect` agent to lay out 2-3 options. For each: what it costs now, what it costs to reverse, what we lose, the risks. The recommended one comes first, marked "(Recommended)". Add a diagram only when the shapes matter.
4. **Stop for the user:** ask one question in the session (AskUserQuestion), recommendation first (a preference the user stated is one of the options, never the default; hold the recommendation unless the user brings new proof), and keep working on whatever does not depend on the answer.
5. **After the answer:** record it as in step 2. A decision about one repo also goes in the PR body and the commit, and as an ADR when the repo keeps an ADR folder (`docs/technical/adr/` or its own), in that folder's format and only when it is hard to reverse, surprising without context and a real trade-off; one that crosses systems becomes a wiki note (skill `wiki`; show the text first).
