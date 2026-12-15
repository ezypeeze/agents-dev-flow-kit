# Sentry adapter

Through the official Sentry MCP server (remote, OAuth), named in the org's `.mcp.json` (default `sentry`). The organization and project slugs per environment are in the org's `CLAUDE.local.md`. Pick tools by purpose from the server's list; the names are to be confirmed against the live server.

- New errors: issues first seen after the deploy time in the environment, with their event count and the release they appeared in.
- Error volume: events per interval before and after.
- For each new issue: title, culprit, first and last seen, link. Read the stack trace only when the user asks or when it points at the ticket's change.
