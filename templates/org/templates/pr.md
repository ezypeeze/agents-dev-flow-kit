<!-- dev-flow pull request template. Written in the org's language.prs. A repo's own PR template wins over this one. -->
<!-- Title: a conventional commit subject, e.g. "feat(orders): export notes as markdown" -->

## What

The change in one or two sentences, in the user's terms.

## Why

The problem it solves. Ticket: <link>

## How it was proved

| Criterion | Proof |
|---|---|
| C1 … | `command`: red before the fix → green after |

Lint, type check and tests: `<commands>`, green.

## Risk and rollback

Door: one-way or two-way (as `decide` names them). Blast radius: what could break and who would notice.
How to undo it: revert, flag, migration down.

## For the reviewer

Where to start reading, decisions taken, screenshots or a recording for UI changes.
