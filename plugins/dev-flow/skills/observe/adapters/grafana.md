# Grafana adapter

Through `mcp-grafana`, a local server in the org's `.mcp.json` (default `grafana`), run with `--disable-write`. Its service-account token has the least privilege (Viewer, `datasources:read` and `datasources:query`) and comes from an environment variable that `.mcp.json` names (G111). Data sources, dashboards and the queries that matter are in the org's `CLAUDE.local.md` or `AGENTS.md`. Pick tools by purpose from the server's list; the names are to be confirmed against the live server.

- Metrics: error rate, p95 latency and request rate for the environment's services, before and after the deploy, through the data source's query tool.
- Logs: error-level lines after the deploy, grouped by message, when a log data source exists.
- Never create or edit dashboards, alerts or annotations.
