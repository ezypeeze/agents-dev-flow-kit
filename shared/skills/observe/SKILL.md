---
name: observe
description: Check an environment's health after a deploy or on request - new errors, error rate, latency and traffic against the time before - through the org's observability services (Sentry, Grafana, Cloudflare, an org adapter, or one discovered with auto). Use in environment and release watches, when investigating errors, or when the user asks "is it healthy", "any errors" (in any language).
---

# Observe

Read-only. Never change a dashboard, an alert or a service.

`$DEVFLOW_ORG_CONFIG` is the org's `org.yaml`; when it is unset, use `.claude/org.yaml` in the session's folder or the nearest folder above it. With none, say so in one line, propose `/dev-flow:onboard org`, and stop: never guess a tracker, a host or a gate.

1. Read the services: `yq '.observe' "$DEVFLOW_ORG_CONFIG"` (each `adapter` and optional `server`) and, for a watch, the environment's `watch` (`observe` list and `minutes`). Projects, dashboards, zones and URLs are in the org's `CLAUDE.local.md`.
2. For a watch, use only its listed sources. Resolve `auto` from the repo's runbook, instrumentation and connected read-only tools. Confirm service, environment and version. Follow the pinned or matching recipe in the org's `.claude/adapters/observe/` first, then this skill's `adapters/`. Without a recipe in auto mode, inspect the available query tools and use the read-only one for the confirmed target.
3. Compare equal windows before and after the actual deployment time. Report missing access, an ambiguous service, missing data or an incomplete watch as **unknown**. A required watch stays pending until verified.

## Report

One table per environment: signal, before, after, verdict (ok, worse, new, unknown). Summarize health, regressions with links or missing evidence. A watch repeats this with `/loop` every few minutes until `minutes` have passed, and stops early on a clear regression.

## Thresholds

Unless the org's `AGENTS.md` says otherwise: any new error group with more than a few events is "new"; an error rate or p95 latency more than 50% above the before window is "worse"; traffic dropping by more than half is "worse".
