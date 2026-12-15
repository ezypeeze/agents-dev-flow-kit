# Notion adapter

Read-only. Through Notion's official hosted MCP server, named in the org's `.mcp.json` (default `notion`, or the source's `server`). If it is not connected, tell the user to run `/mcp` and authenticate it; it reads only the pages that the user's Notion login can see. Pick tools by purpose from the server's list; the names below are to be confirmed against the live server. Never call a tool that creates, updates, moves or comments.

| Operation | Recipe |
|---|---|
| `search` | `notion-search` with the terms. Return title, last edit and link. |
| `read` | `notion-fetch` with the link or the id (the 32 hex characters at the end of a page link). Return the title, the last edit, the content and the link. |
