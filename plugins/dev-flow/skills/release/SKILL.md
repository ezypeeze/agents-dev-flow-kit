---
name: release
description: Use when merged tickets wait for production, or the user asks to release, ship or deploy to production (in any language).
---

# Release

Follows the six parts of every stage. Reads `release` and the production environment from `org.yaml`: the `environments` entry named by the release stage's argument, else the one with id `production`, `prod` or `prd` (G44, G76).

## Entry

- Read tickets through `dev-flow:tracker` and each repo's flow and status through `dev-flow:git-host`. Include only repos due for production. Verify earlier proofs, the approved revision and the production target. Check for an existing deployment or in-flight run before triggering anything.
- With `version: semver-tag`, fetch tags and list commits since the last version on the base. With `version: none`, compare against the last confirmed production revision and omit the bump. If the baseline is unknown, confirm the scope before triggering.
- When the entry checks pass, apply Stage start from `dev-flow:tracker`: the ticket moves to this stage.

## Work

1. Per repo, list the reviewed changes, the tickets they close, and any criterion accepted but not yet proved in a test environment.
2. Only for semver tags, suggest the bump with `bump: conventional`: a `!` or `BREAKING CHANGE` is major, a `feat` minor, anything else patch. Packages are listed apart and released only when an app needs them, with the bump the user chooses.
3. Ask per repo before initiating a release. For a configured workflow or tag trigger use `dev-flow:git-host` `release` and follow that run. For a manual trigger give the operator the approved revision and wait. With no separate trigger, follow the production route directly.
4. Follow production's effective `deploy.on` as in `dev-flow:environment`, respecting the deploy gate. Track automatic delivery by its revision. When the release already deploys, verify that deployment once. Run the required production checks and any configured `dev-flow:observe` watch.

## Exit proof

- Per repo, show the version actually installed, with the matching successful run or the operator's confirmation of the revision and target. Require a tag only for semver tagging. Every required check and watch must pass. Report unknown evidence as pending.

## Gate

- `release` is ask. Obtain explicit confirmation when there is no native prompt. In Claude Code, show it in the plan panel: EnterPlanMode, then ExitPlanMode with what goes to production, the version and how it will be proven; its approval is the yes; where plan mode is refused, ask in the session. In Codex, ask in the session. Apply the stage's `exit` only with its proof.

## Where we are

- Use `dev-flow:tracker` to `tick` newly proven criteria and `comment` on each released ticket: per-repo evidence and health summary. Move a ticket only when every applicable repo is ready. Then "what we learned and where it goes", and one friction idea for anything outside the change that blocked or slowed this stage (`dev-flow:tracker`, Friction ideas).

## Next

- `/dev-flow:done` for each released ticket.
