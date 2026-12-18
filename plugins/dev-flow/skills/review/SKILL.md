---
name: review
description: Use when the user has read a built ticket's diff, left review comments or asks to address them, or asks for the ticket's PR (in any language).
argument-hint: "<ticket>"
---

# Review

Follows the six parts of every stage. The user reviews before anything is committed (G45).

## Entry

- `dev-flow:tracker` `read` and the build's "where we are" note. Resolve each repo through `dev-flow:git-host`. For a fresh review start from the uncommitted change. On resume, match existing commits and requests to the reviewed diff and continue at the first missing proof.
- Check build's exit proof first: when a criterion due at build has no passing evidence, or step 4 of build (`/simplify`, `/code-review`) did not run, go back to build and say why. A yes given before the diff was put to the user is not the diff read.
- When build's exit proof holds, apply Stage start from `dev-flow:tracker`: the ticket moves to this stage before the user reads the diff, so the board and the Now panel show the review, with its button to open the worktrees (G137).
- For a new or changed diff, ask the user to read the working-tree diff against the base in the editor and leave comments that start with `DF:` after the language's comment token. Wait for "done".

## Work

1. Show the user the rulings in `$DEVFLOW_WORKTREES/<ticket>/progress.md` first, when it exists: decisions taken while building that the user can still undo. The diff read is the user's (G45): never offer to skip it or to go on without it.
2. Review feedback from a bot, a linter or someone outside the team is checked before it is applied: confirm it against the code and the criteria, apply what is right, and answer what is not with the proof. Find every review comment: `rg -n 'DF:' <worktree>` in each worktree. Resolve each one (change the code, or answer the user when it is a question), then delete the comment. A comment that is wrong or would make the code worse (a bug, a broken criterion, a security hole) is not applied as written: answer it with the proof and a better change, and apply the user's version only when they still want it. Re-run the applicable checks and any criterion the change touches.
3. When the plan named spec files, check the diff changes them; a missing update is a finding to fix before the commit. Commit per logical change, by the commit rules of `dev-flow:git-host` (the org's language and template, the repo's history style first); only when the `commit` gate allows and the repo has a `user.email`.
4. For hosted review, use `dev-flow:git-host` `open-pr` with the criteria and proof. For local review, record the branch, reviewed SHA and diff summary. Follow the push gate if the repo requires a push.
5. Check `status` for that SHA, and read the PR's review comments (`dev-flow:git-host` `comments`): the user may review on the host. Resolve each as in step 2 before asking for the merge. Wait for required CI and record agreed manual results where applicable. When CI is explicitly absent, record the alternative check and its result. A required check with no matching result blocks integration.
6. For an own repo that requires integration now, first prove each environment with `deploy.on: local` (`/dev-flow:environment <ticket> <id>`, without asking, G117), then request approval for `merge`. For client work or an external owner, leave integration to them. Record deferred integration separately from review.

## Exit proof

- All review comments resolved, the reviewed revision with its request link or local review evidence, and passing results for the required checks.

## Gate

- `merge` is always ask. Show it in the plan panel: EnterPlanMode, then ExitPlanMode with the PR, its criteria with their proofs, and the checks; its approval is the yes; where plan mode is refused, ask in the session. Then apply `exit` from `org.yaml`.

## Where we are

- `dev-flow:tracker` `comment`: the revision, review evidence, checks, integration state and next step per repo. Then "what we learned and where it goes", and one friction idea for anything outside the change that blocked or slowed this stage (`dev-flow:tracker`, Friction ideas).

## Next

- After a merge whose next stage is an environment with `deploy.on: merge`, start `/dev-flow:environment <ticket> <id>` at once: it only watches and reads, and the user should not have to ask. A release is never run from here: it goes through `/dev-flow:release` and its gate, also for a package.
- Propose each repo's next applicable stage, such as `/dev-flow:handoff`, `/dev-flow:environment <ticket> <id>`, `/dev-flow:release` or `/dev-flow:done`.
