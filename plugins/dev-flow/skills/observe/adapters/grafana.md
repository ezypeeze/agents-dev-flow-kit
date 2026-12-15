# Grafana adapter

Through `mcp-grafana`, a local server registered by `install.sh` in the org folder's local scope with a service-account token of the least privilege (Viewer, `datasources:query`, G38). Server name in the org's `local_mcp` (default `grafana`). Data sources, dashboards and the queries that matter are in the org's `CLAUDE.local.md` or `AGENTS.md`. Pick tools by purpose from the server's list; the names are to be confirmed against the live server.

- Metrics: error rate, p95 latency and request rate for the environment's services, before and after the deploy, through the data source's query tool.
- Logs: error-level lines after the deploy, grouped by message, when a log data source exists.
- Never create or edit dashboards, alerts or annotations.
