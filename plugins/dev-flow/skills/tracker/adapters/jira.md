# Jira adapter

Through the official Atlassian (Rovo) MCP server, named in the org's `.mcp.json` (default `atlassian`, or `tracker.server`). The site and cloud ID are in the org's `CLAUDE.local.md`; if missing, `getAccessibleAtlassianResources` lists them. If the server is not connected, tell the user to run `/mcp` and authenticate it.

| Operation | Recipe |
|---|---|
| `read` | `getJiraIssue` with the key (fields: summary, description, status, issuelinks, parent, subtasks, comment). Criteria: the "Acceptance criteria" section of the description, numbered C1..Cn in order. In client mode, merge with the ticks in the local ticket file. |
| `move` | `getTransitionsForJiraIssue`, pick the transition whose target status equals the stage's `status`, then `transitionJiraIssue`. If none matches, show the user the available ones. |
| `comment` | `addCommentToJiraIssue` (client mode: local file instead). |
| `tick` | Jira has no checkbox for criteria: write "C<n> ✓ <proof>" in a comment (client mode: tick it in the local file). |
| `create` | `createJiraIssue` with project, issue type, summary, description; link a parent with the parent field. Search first with `searchJiraIssuesUsingJql` to avoid duplicates. |
