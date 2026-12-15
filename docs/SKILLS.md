# Changing a skill

How to change a skill, an agent or a workflow in this kit so that the change is proven and not just written (B9). The evals and how to run them are in `providers/claude/plugins/dev-flow/evals/README.md`.

## Prove it like code

1. **Watch it fail first.** Write or pick the eval case that shows the problem and run it on the current skills. A case that already passes cannot prove your change was needed. Keep it anyway as a guard against regressions, and say so in the PR (G96 is an example).
2. **Then change the skill and run it again.** One run is a sample, and a sample lies. Run a discipline change (a rule the model must keep, such as "never commit") 3 times, before and after.
3. **Run the neighbours.** Run the stage's own case and the trigger cases once each, so a change in one place does not break another.
4. **Report the numbers in the PR:** before, after, runs, and cost.

## Match the form to the failure

| The model… | Write… |
|---|---|
| skips a step | a rule in the step, with why it matters |
| produces the wrong shape | a recipe or an example of the right shape |
| leaves something out | a slot in the template or in the output format |
| repeats a mechanical mistake | a check (lint, hook, `scripts/check.sh`), not prose |

## Writing rules

- **The description says when to use the skill, never how** (B8). An agent that reads a summary of the workflow in the description follows the summary instead of reading the skill. Keep it under 1,536 characters: the skill listing cuts it there.
- **Put the most important instructions first.** After compaction, Claude Code keeps only the first 5,000 tokens of an invoked skill. `scripts/check.sh` fails a `SKILL.md` of 20,000 bytes or more. Move detail to a file read at the step that needs it (adapters, references, templates).
- **Every step can be checked.** Each step ends in something you can see: a file, a line in the ticket, a command's result. A step that changes nothing the model would not do anyway is a no-op: delete it.
- **Name actions in shared skills.** Where a Claude Code tool is the action (AskUserQuestion, ExitPlanMode, SendMessage), name it. A port to another agent maps those names (B14).
- **Generic and in English.** No user, org, client or person, and no machine path. `scripts/check.sh` enforces it.
