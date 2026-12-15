---
name: brainstorm
description: Debate a new feature, solution or idea with the user and converge on a direction, without building anything. Use when the user says "brainstorm", "let's think about", "what if", or brings a problem with no ticket yet (in any language).
---

# Brainstorm

It never starts building (G43).

1. **Frame.** Restate the problem in two sentences and what is already known: search `$DEVFLOW_WIKI`, `$DEVFLOW_NOTES` and the repos (an Explore subagent for wide sweeps; `/deep-research` only when real outside research is needed). Say what you found and where.
2. **Widen.** Lay out two or three real options with their trade-offs (cost in time and money, risk, what it rules out later), and a recommendation. Include the option of doing nothing when it is real. The user's own idea is one of the options, judged by the same measures: when another is better, the recommendation says so and why.
3. **Grill.** Ask the user, one question at a time with AskUserQuestion, only where the answer changes the outcome: recommended option first, each option with its pros, cons and an example. Decide the details yourself.
4. **Converge.** Write the direction, why, and the open questions. One-way doors (contracts, schemas, public APIs, data migrations) go through skill `decide`.
5. **Place it.** Propose where the result goes and let the user choose: a new ticket in the org's tracker (`dev-flow:tracker` `create`; on a client tracker only with the user's OK), an idea note in `$DEVFLOW_NOTES` (skill `wiki`), or nothing.
