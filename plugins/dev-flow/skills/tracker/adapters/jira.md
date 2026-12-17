# Jira adapter

Through the official Atlassian (Rovo) MCP server, named in the org's `.mcp.json` (default `atlassian`, or `tracker.server`). The site and cloud ID are in the org's `CLAUDE.local.md`; if missing, `getAccessibleAtlassianResources` lists them. If the server is not connected, tell the user to run `/mcp` and authenticate it.

The server gives some operations a tool of their own and runs the rest through `executeRead`, `executeWrite` or `executeDestructive` with `{name, cloudId, inputs}`; `discover` with a plain query ("list the transitions of an issue") names the operation and its executor. The names below were checked against the live server on 2026-12-17; when one is missing, use `discover` before guessing.

| Operation | Recipe |
|---|---|
| `read` | `getJiraIssue` with the key (fields: summary, description, status, issuelinks, parent, subtasks, comment); `listJiraIssueComments` for the comments. Criteria: the "Acceptance criteria" section of the description, numbered C1..Cn in order. In client mode, merge with the ticks in the local ticket file. |
| `move` | `executeRead` `listJiraIssueTransitions`, pick the transition whose target status equals the stage's `status`, then `transitionJiraIssue`. If none matches, show the user the available ones. |
| `comment` | `addOrEditJiraIssueComment` (an older server: `addCommentToJiraIssue`; client mode: local file instead). |
| `tick` | Jira has no checkbox for criteria: write "C<n> ✓ <proof>" in a comment (client mode: tick it in the local file). |
| `create` | `createJiraIssue` with project, issue type, summary, description; link a parent with the parent field. Search first with `searchJiraIssuesUsingJql` to avoid duplicates. |

A file the user asks to attach: `executeWrite` `uploadAttachmentToJiraIssue` with the issue and the local `filePath` returns an `uploadCommand`; run it in the shell, then call the operation once more with the `fileId` it printed. Either attach it or embed it inline in a body, never both: inlining attaches it too. No operation the agent may run deletes an attachment: ask the user to delete a stale one.
