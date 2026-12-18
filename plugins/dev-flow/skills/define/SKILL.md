---
name: define
description: Use when a ticket starts or has no acceptance criteria yet, or the user asks to define a ticket, opens a new one, or asks what it must do to count as done (in any language).
argument-hint: "<ticket>"
---

# Define

The first stage of the org's flow (`stages` in `$DEVFLOW_ORG_CONFIG`). Every stage follows the same six parts.

## Entry

- Read the ticket with `dev-flow:tracker` `read`. If there is no ticket and the user wants one, `create` it in the right place (on a client tracker only with the user's OK).
- Search `$DEVFLOW_WIKI` and `$DEVFLOW_NOTES` for the topic before asking anything. If the ticket contradicts a note, stop and show the user both.
- When the entry checks pass, apply Stage start from `dev-flow:tracker`: the ticket moves to this stage.

## Work

1. Restate the problem in two or three sentences: who has it, what they see today, what they should see.
2. Read the code it touches (an Explore subagent when it spans repos), and the repo's spec when it keeps one (`docs/functional/`, `docs/technical/`), so every question is grounded.
3. Check every fact the user or the ticket states (a function that exists, what an API returns, a limit) against the code before using it; a false one is said first, with the file or command that proves it. Keep the problem apart from any solution the ticket or the user prescribes. When that solution is worse than another or wrong, say so with why and a concrete alternative, and recommend the better one; the user chooses.
4. Grill the user, one question at a time, only where the answer changes the outcome (what only a third party knows, such as a client team, becomes a short questionnaire draft in `language.tickets`: most important first, each question with why it matters, saved in the ticket for the user to send); recommended option first, each option with its pros, cons and an example. Decide the details yourself as the expert.
5. Write the acceptance criteria as C1..Cn: each observable, each with how it will be proved (a command, a screen, a query) and each able to fail.
6. Note what is out of scope and the open questions.
7. When the ticket changes what a user sees, mock it: one self-contained HTML file per screen state that applies (the usual one, empty, error, loading), in the ticket's folder `mocks/` (`dev-flow:tracker`), with an `index.html` that links them. A mock looks like the app as it is on its repo's latest default branch (`develop` or `main`, after a fetch; read files with `git show origin/<branch>:<path>`, never from an old local checkout): reuse its components, styles, design tokens and copy, so it shows the change and not a redesign (skill `design-fixes` for brand and contrast). Open the index for the user, and name the mock a screen criterion is proved against.
8. Write it into the ticket in durable terms (behaviour and interfaces, no file paths or line numbers: tickets wait and paths age; the plan keeps them), with the org's ticket template and in its `language.tickets` (rules in `dev-flow:tracker`), even when the conversation is in another language.

## Exit proof

- The ticket holds the problem, the out-of-scope list and C1..Cn, each with its proof method; a ticket that changes a screen has its mocks. In client mode the criteria are read from the issue and copied to the local ticket file.

## Gate

- Apply this stage's `exit` gate from `org.yaml`: on `go`, `move` the ticket to the next stage and report, with the same list of what you decided; on `ask`, show the criteria, the mocks' paths, and every detail you decided without asking, one line each so the user can overrule it, and wait for the user's yes; the ticket then moves at the next stage's Stage start, not here. A detail that is a one-way door (dropping data, removing an API that released clients still call, a schema or a contract) is not yours to call reversible: run it through `decide`. Show it in the plan panel: EnterPlanMode, then ExitPlanMode with the criteria and that list; its approval is the yes; where plan mode is refused, ask in the session.

## Where we are

- `dev-flow:tracker` `comment`: what was decided, the criteria, the open questions. Then "what we learned and where it goes", and one friction idea for anything outside the change that blocked or slowed this stage (`dev-flow:tracker`, Friction ideas) (skill `wiki` for business facts, the repo's `AGENTS.md` for how-to).

## Next

- Propose the next stage from `stages` (usually `/dev-flow:plan <ticket>`).
