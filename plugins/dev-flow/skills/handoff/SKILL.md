---
name: handoff
description: Use when a change is ready for another team to review or deliver, or the user asks to hand it off or pass it to the team (in any language).
argument-hint: "<ticket>"
---

# Handoff

Follows the six parts of every stage. Use when the next owner takes over. In client mode the tracker and merge belong to the client (G42).

## Entry

- Read the ticket via `dev-flow:tracker` and `dev-flow:git-host` `status` per repo. Require review evidence for the revision and the applicable checks. Identify the receiving team and its acceptance condition.
- When the entry checks pass, apply Stage start from `dev-flow:tracker`: the ticket moves to this stage.

## Work

1. Show a short handoff with the request link or reviewed SHA, how it was tested, the proposed status and what the next owner must do.
2. Follow `dev-flow:tracker` gates for the handoff comment and transition. For client writes show the exact text and obtain approval first. Record progress locally in client mode.
3. Add reviewers only to hosted requests and only when instructions name them.

## Exit proof

- Record the delivered reference and receiver. If handoff ends this team's work, require the agreed acceptance evidence. A sent message alone cannot prove deployment.

## Gate

- Every write to the client's tracker is ask. In Claude Code, show it in the plan panel: EnterPlanMode, then ExitPlanMode with the message and the evidence for the receiving team; its approval is the yes. In Codex, ask in the session. Then apply `exit` from `org.yaml`.

## Where we are

- The ticket note (local in client mode): what was handed over and when. Then "what we learned and where it goes", and one friction idea for anything outside the change that blocked or slowed this stage (`dev-flow:tracker`, Friction ideas).

## Next

- Propose the next applicable stage. Wait for client integration where required. For an accepted terminal handoff propose `/dev-flow:done`.
