---
name: tracker
description: Read and write the org's tickets through one contract - read, move, comment, tick a criterion, create - whatever the tracker is (Jira, Trello, local files, an adapter the org adds, or one discovered with auto). Stage skills call it by operation. Use whenever a ticket is read or written, or the user names a ticket key, URL or card.
---

# Tracker

The contract is fixed; the adapter is the org's. Never call a tracker's tools or API any other way: with `auto`, only the confirmed tracker's CLI or MCP.

`$DEVFLOW_ORG_CONFIG` is the org's `org.yaml`; when it is unset, use `.claude/org.yaml` in the session's folder or the nearest folder above it. With none, say so in one line, propose `/dev-flow:onboard org`, and stop: never guess a tracker, a host or a gate.

1. Read `tracker`, `client` and stage statuses. With `tracker.adapter: auto`, resolve an explicit ticket URL first. Otherwise use the confirmed repo or project convention and verify the key against the intended tracker. Ask when a bare number matches multiple projects or the destination for a new issue is unclear. Never infer the tracker from the Git remote. Keep the original issue URL or scoped key across all repos and stages. Use local files only for confirmed local tickets or client notes. Use a filesystem-safe, source-qualified key for ambiguous numbers in local notes and worktree paths.
2. For a pin use its recipe. For discovery prefer a matching recipe. Look in the org's `.claude/adapters/tracker/` then this skill's `adapters/`. Without a recipe in auto mode, verify the project and issue via an authenticated read, inspect the available CLI help or MCP tools, then use the operation below. Confirm writes by reading back. Use `tracker.criteria` or the ticket's own format.
3. For mixed flows, record per-repo progress on the original ticket or client-local note. Tick a shared criterion only after every required repo and environment has proved it. Only move a shared ticket when all applicable repos satisfy the transition. Use confirmed status mappings for this tracker. Where the tracker only supports open and closed, log intermediate stages and close only at done.

| Operation | Input | Output |
|---|---|---|
| `read` | ticket key | title, description, criteria C1..Cn with their state, comments newest first, links (parent, child, "Needed by", "Waits for"), current stage |
| `move` | ticket key, stage id | the new status: the stage's `status` in `org.yaml`; read the allowed transitions first, never guess a name. For a tracker with intermediate transitions and no mapped `status`: show the transitions, ask, and suggest `/dev-flow:onboard org --reconfigure` |
| `comment` | ticket key, text | where it was written |
| `tick` | ticket key, criterion id, proof | the criterion's new state; the proof is a command, output or link that could have failed, with secrets, tokens, auth headers, cookies and personal data written as `<REDACTED>` |
| `create` | title, description, list or type, optional parent | the new key; findings outside a ticket go to `ideas`; the text names behaviour, not file paths or line numbers |

## The local ticket file

After every `read` and `move`, in every org, keep `<org folder>/.tickets/<KEY>.md` (format in `adapters/local.md`) in step: the cockpit board reads it (G112). Create it when missing, with only the frontmatter `key`, `title`, `status` and `url`; change only those lines in one that exists.

- `key` is the org's own key, the one the adapter's recipe names, even when the ticket came as a link or a tracker id (the cockpit starts a session that way when it does not know the key yet, and names the session after the file's key).
- `url` is the ticket's link in the tracker, when it has one: the cockpit finds the ticket by it.

- `status` is the `status` of the ticket's stage in `org.yaml`, or the stage's `id` when it has none. When the tracker's status maps to no stage, keep the file's value; in a new file use the stage being run, else leave it out. It follows the work's stage even when the client's tracker is not moved.
- In an own org with a remote tracker it is a cache: nothing else goes in it, and the tracker wins when they differ. It is a local file, so no `tracker_write` gate applies.
- Write `status` only after a `read` of the tracker that succeeded in the same turn: another session may have moved the ticket. When the read fails, retry it alone in its own response; if it fails again, say so and leave the file as it is.

## The ticket's folder

`<org folder>/.tickets/<KEY>/`, beside the local ticket file and, like it, kept out of git by the org's `.gitignore`, holds what a stage leaves for the next one, so any stage can start in a fresh session (after `/clear`, or in another agent) from the ticket key alone (G129):

- `plan.md`: the approved plan, whole, written by `plan`.
- `mocks/`: define's mocks of the screens the ticket changes, one HTML file per state.
- `proofs/`: the criteria's evidence files (a command's output, a screenshot), named `<criterion id>-<what>.<ext>`.

It holds no secret, token or personal data (`<REDACTED>`, as in any ticket text). `tidy` removes worktrees, never this folder.

## Stage start

A stage that starts on a ticket moves it to that stage (G114), so the board shows where the work is: once the stage's entry checks pass, `move` the ticket to the stage's id when it stands in an earlier stage, in the `ideas` list or in a status that maps to no stage. Never move it back from a later stage, and never at the start of the last stage (it moves when it closes). In client mode only the local ticket file's `status` changes. The `tracker_write` gate applies as to any `move`.

## Writing

- No secret, token, auth header, cookie or personal data (an email address included, the user's own too) in any text written to a ticket: write `<REDACTED>`.
- Every text written to a ticket (title, description, criteria, comments, the local ticket file) is in `language.tickets` of `org.yaml` (a BCP 47 tag; missing means `en`), whatever language the session speaks.
- `create`, and define when it fills a ticket, follow the org's ticket template: `<org folder>/.claude/templates/ticket.md`, else the plugin's `templates/org/templates/ticket.md` (`../../templates/` from this skill's folder). On a client's tracker follow the format its issues already use.

## Client mode

When `client: true` the tracker belongs to the client (G42):

- `read` works as above.
- `comment` and `tick` go to the local ticket file `<org folder>/.tickets/<KEY>.md` (format in `adapters/local.md`), never to the client's tracker.
- `move`, `create`, and a comment the user explicitly asks for, write to the client's tracker only after showing the user the exact text and getting a yes. Never offer a comment there: a stage's notes go to the local file without asking.

## Friction ideas

What made a stage slow or unprovable, said once so the flow gets better in any org (B18). Only from evidence in this ticket: a command that failed for a reason outside the change, a step left unproven, a workaround. Never a guess, never style.

- One line: `- [proposed] Friction: <what blocked> — <the smallest fix> — <what it unblocks> (<ticket>, <date>)`.
- Each stage's closing note ends with `Friction: <the idea added, or none>`, so a stage that skipped this shows it. A failed command, a wait or a workaround in the stage is evidence enough; "none" means none of those happened.
- Where: `ideas` from `org.yaml` (a list or board in an own org, through `create`); in client mode, or with no `ideas`, the local file `<org folder>/.claude/ideas.md`, created when missing. A client's ideas are proposals the user takes to the team, never our PRs.
- Before adding, read the list: skip what is already there; never repeat a `[declined]` one unless its cause changed, and then say what changed. The user changes the state (`[accepted]`, `[declined]`); nothing reminds them.

## Gates

Writes follow the `tracker_write` gate of `org.yaml`; when it is `ask`, the adapter's write tools are ask rules (G73; with `auto`, every kit tracker adapter's), so the permission prompt is the confirmation. A tool no rule covers needs an `extra_ask` rule; until the org adds one, get a yes in the session before the write. Never paste a token or key into a command.
