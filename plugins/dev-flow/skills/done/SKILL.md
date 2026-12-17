---
name: done
description: Use when a ticket is merged, released or accepted by the client, or the user asks to close or finish it (in any language).
argument-hint: "<ticket>"
---

# Done

Follows the six parts of every stage.

## Entry

- Read the original ticket via `dev-flow:tracker`, the plan, latest notes and `dev-flow:git-host` `status` for **every** repo in scope. Report readiness per repo. Require all criteria due by its agreed endpoint and verify the proof against the current revision. Integration needs a merged request or evidence in the base. An accepted handoff needs the receiver's confirmation. Delivery needs the revision on the target, applicable checks and any required health watch.
- If any required proof is missing, report exactly what remains and stop before cleanup or closure. QA alone cannot prove production.

## Work

1. Check all remaining worktrees for uncommitted work before removing any. Stop on dirty work. Keep unmerged branches and their worktrees after a handoff, including work another team still needs.
2. For each clean, integrated worktree, use `git -C <base checkout> worktree remove <worktree>` and `git -C <base checkout> branch -d <branch>`. Keep and report any branch Git refuses to delete. Remove only the ticket's generated ledger and diff files once their rulings are recorded and all worktrees are gone. Remove the empty folder.
3. File lessons with their owner: `wiki` for business facts, repo docs for how to build and prove, `save-lesson` for kit conventions.

## Exit proof

- Each repo has reached its agreed endpoint. List retained worktrees and why. Confirm final ticket status after the gated transition.

## Gate

- Apply `exit` from `org.yaml`.

## Where we are

- First, list what the user corrected or the agent had to work out during the ticket (a naming or delivery convention, a proof harness the repo does not document) and propose each with skill `save-lesson` (the org's or the repo's `AGENTS.md`, or the repo's how-to-prove reference; local-only in a client org), so the next ticket does not learn it again.
- `dev-flow:tracker` `move` to the done status and `comment` a closing note: each repo's actual outcome (integrated, handed off or deployed) and where the learnings went. Tell the user once how many friction ideas this ticket added and where; no question, no reminder.

## Next

- Nothing for this ticket; propose the next one from the org's tracker if the user asks.
