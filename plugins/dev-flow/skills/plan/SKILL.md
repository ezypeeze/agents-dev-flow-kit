---
name: plan
description: Use when a defined ticket needs a plan before any code, or the user asks to plan a ticket, how it will be done, or to see the steps before building (in any language).
argument-hint: "<ticket>"
effort: xhigh
---

# Plan

Follows the six parts of every stage. Native plan mode is this stage's ask gate: stay read-only until the user approves the plan (G55).

## Entry

- Enter plan mode with EnterPlanMode first, unless the session is already in it: it keeps the stage read-only, and ExitPlanMode, the gate below, shows the plan in a panel the user can comment on (G122). Where plan mode is refused (some Claude Code surfaces open plans in a sidebar without it), write the plan to the ticket's folder as `plan.md` first, present that file as the surface says, and stay read-only by yourself; its approval is the gate.
- `dev-flow:tracker` `read`: the ticket needs C1..Cn. If it has none, stop and propose `/dev-flow:define`.
- Read the ticket's folder (`dev-flow:tracker`): its mocks, and a `plan.md` an earlier session left, which this one revises rather than replaces.
- Read each repo's `AGENTS.md` and `docs/references/` (how to run, test and prove), its spec when it keeps one (`docs/functional/`, `docs/technical/`), then the files the change touches.
- Check every fact the user's request or the ticket states (a function that exists, a field an API returns) against those files before planning on it. A false one goes first in what you present, with the file that proves it.
- A solution the user prescribes is one option, judged like any other: when it is worse or wrong (a bug, a security hole, more code for the same result), plan the better one and say why, with the user's as the alternative; follow the user's only when they still choose it after seeing why.
- When the entry checks pass, apply Stage start from `dev-flow:tracker`: the ticket moves to this stage.

## Work

1. Slice the work: one slice per repo, or per independent part. For each slice: files, the change, the risks, which criteria it serves, and its interfaces: what it consumes from other slices and what it produces for them (an endpoint and its payload, a function signature, an event, a package version), with exact names. Parallel builders see only their own slice; the interfaces are how they agree. When the repo keeps a spec, name the spec files the slice changes (a requirement, a journey, an ADR), so they change in the same PR.
2. Resolve each repo's flow with `dev-flow:git-host`. Include its review method, required checks, applicable stages, delivery owner and completion evidence in the plan. Map every criterion to its proof: the command or check, in which repo, against which environment. A proof must be able to pass on the finished change in its worktree: a secret scan runs on what is staged (`gitleaks git --staged`), not on a working tree where build copies gitignored secrets. A before-and-after proof takes "before" from the last published build or the environment that already runs it, when one exists, not from a new build of the base: a mobile build costs minutes (G123).
3. Review focus: up to five inputs or conditions no criterion's proof exercises and that are likeliest to break for a real user (an empty list, a slow network, a second tab, a duplicate request, a missing permission), one line each with the behaviour a user would expect. Give each one a test in the slice that owns it, or say why not.
4. Name the one-way doors (contracts, schemas, public APIs, data migrations) and handle them with skill `decide`.
5. Order the slices; mark the ones that can run in parallel builders. A change that breaks many places at once (a rename across repos, a contract other code depends on) becomes expand, migrate, contract: add the new beside the old, move each repo or caller in its own slice, then remove the old after every migrate, each step green on its own.
6. Size it: when it spans several repos or many criteria, say the saved workflow fits (`/dev-flow:wide-build`, typed by the user at build time) and what it costs compared with plain subagents.

## Exit proof

- A plan where every criterion has a slice and a proof, every slice its interfaces, a review focus, and no open one-way door.

## Gate

- Present the plan with ExitPlanMode; the user's approval is the gate. Then apply `exit` from `org.yaml`.

## Where we are

- Write the approved plan, whole and as approved, to the ticket's folder as `plan.md` (`dev-flow:tracker`): build reads it there, so it can start in a fresh session. Then `dev-flow:tracker` `comment`: the plan in short (slices, proofs, decisions). Then "what we learned and where it goes", and one friction idea for anything outside the change that blocked or slowed this stage (`dev-flow:tracker`, Friction ideas).

## Next

- `/dev-flow:build <ticket>`.
