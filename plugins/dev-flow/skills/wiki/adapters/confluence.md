# Confluence adapter

Read-only. Through the official Atlassian (Rovo) MCP server, the one the Jira adapter uses, named in the org's `.mcp.json` (default `atlassian`, or the source's `server`). The site and cloud ID are in the org's `CLAUDE.local.md`; if missing, `getAccessibleAtlassianResources` lists them. If the server is not connected, tell the user to run `/mcp` and authenticate it. Pick tools by purpose from the server's list; the names below are to be confirmed against the live server. Never call a tool that creates, edits or comments.

| Operation | Recipe |
|---|---|
| `search` | `searchConfluenceUsingCql` with `text ~ "<terms>"`, limited to the spaces the org's `CLAUDE.local.md` names when it names any; newest first. Return title, space, last update and link. |
| `read` | A link: take the page id from `/pages/<id>/`. Then `getConfluencePage` with the id, as markdown. Return the title, the last update, the body and the link. |
