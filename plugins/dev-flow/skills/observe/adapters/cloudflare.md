# Cloudflare adapter

Through the official Cloudflare MCP server for GraphQL analytics (remote, OAuth), named in the org's `.mcp.json` (default `cloudflare`). Zones and hostnames per environment are in the org's `CLAUDE.local.md`. Pick tools by purpose from the server's list; the names are to be confirmed against the live server.

- Edge traffic: requests and the share of 5xx and 4xx responses per interval, before and after the deploy, for the environment's zone or hostname.
- Origin health: origin response time and errors where the plan exposes them.
- Read-only: never change DNS, rules, caching or Workers.
