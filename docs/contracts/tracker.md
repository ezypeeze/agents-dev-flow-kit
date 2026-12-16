# Tracker contract (G61, G74)

Use `dev-flow:tracker` with a pinned recipe or `tracker.adapter: auto` ([adapter contract](adapter.md)). Resolve a URL or scoped key independently of the Git host. A multi-repo ticket keeps its source. Verify the destination before writes and move it only when every applicable repo is ready. Keep machine-specific values in `CLAUDE.local.md`.

| Operation | Input | Output | Notes |
|---|---|---|---|
| `read` | ticket key | title, description, acceptance criteria (C1..Cn) with their state, comments newest first, links (parent, child, "Needed by", "Waits for"), current stage | Never writes to the tracker. Like `move`, it keeps the local ticket file's `key`, `title`, `status` and `url` in step (G112, G113). A link or a tracker id as input gives the org's own key. |
| `move` | ticket key, stage id from `org.yaml` | the new stage | Maps the stage id to its `status` in `org.yaml`; reads the allowed transitions first and never guesses a name. |
| `comment` | ticket key, text | where it was written | The "where we are" comment of each stage (G17). |
| `tick` | ticket key, criterion id, proof | the criterion's new state | Proof is a command, output or link that could have failed (G33). |
| `create` | title, description, list or type, optional parent | the new key | Findings outside the ticket go to the org's ideas list (G17). |

## Client mode

When `client: true` in `org.yaml` (G42), the tracker belongs to the client:

- `read` works as above.
- `comment` and `tick` write to `<org folder>/.tickets/<KEY>.md` (never versioned), never to the client's tracker.
- `move` and `create`, and a comment the user explicitly asks for, write to the client's tracker only with the user's OK; the `tracker_write` gate is `ask`.

## Gates

Writes follow the `tracker_write` gate of `org.yaml`. For ask gates use the native permission prompt or get explicit confirmation in the session before writing.
