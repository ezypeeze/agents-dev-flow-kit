# Trello adapter

Through the official Trello MCP server, named in the org's `.mcp.json` (default `trello`, or `tracker.server`). If it is not connected, tell the user to run `/mcp` and authenticate it. The exact tool names are the server's: list them from the session's tools before the first call and pick by purpose; they are still to be confirmed against the live server (G37), so report any operation the server cannot do instead of working around it.

Card keys are a board prefix and a number (`<PREFIX>-<n>`); `tracker.boards` lists the prefixes, and the board is found by prefix. A card link (`https://trello.com/c/<shortLink>/<n>-<title>`) or a card id gives the card: its key is its board's prefix and its number (`idShort`), and its link is the card's `url`.

| Operation | Recipe |
|---|---|
| `read` | Find the card by key on its board; read its description, its "Acceptance criteria" checklist (items C1..Cn and their state), its comments and its attachments or links ("Needed by", "Waits for" lines in the description). The current stage is the card's list. |
| `move` | Move the card to the list named by the stage's `status`. |
| `comment` | Add a comment to the card. |
| `tick` | Mark the checklist item C<n> complete, then comment "C<n> ✓ <proof>". |
| `create` | Create the card on the right board's list (`ideas` for findings outside a ticket); add the "Acceptance criteria" checklist when criteria are known; for a child on another board, add "Needed by" / "Waits for" lines to both cards. |

A "waiting on the user" label, when the org uses one (its `AGENTS.md` says so), is set when the agent stops waiting on the user and removed when answered.
