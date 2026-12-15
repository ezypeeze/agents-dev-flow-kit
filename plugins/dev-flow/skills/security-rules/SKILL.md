---
name: security-rules
description: Full security checklist for every stack - secrets, logging, input, injection, XSS, auth, sessions, crypto, errors, uploads, HTTP surface, deserialization, data. Use when reviewing code, touching a trust boundary (HTTP, GraphQL, queues, webhooks, uploads, auth), or editing Dockerfiles, .mcp.json or settings files.
---

# Security

Unlike style, security is not decided by the project's existing shape: when the existing pattern is insecure, flag it and ask before following it. The always-on core lives in the global `AGENTS.md`.

## Secrets
- Never in code, versioned config, test fixtures, docs, commit messages or terminal output. Read them from environment variables or the project's secret store; refer to keys by name.
- In agent and tool config (`.mcp.json`, `settings*.json`) reference secrets through environment variables (`${VAR}` expansion); never write the value. `gitleaks git --staged` before committing.

## Logging
- Never log passwords, tokens, API keys, cookies, `Authorization` headers, payment data, national ID or tax numbers, or full request bodies with personal data. Log an id or a masked value.

## Input
- Validate at every trust boundary: HTTP, GraphQL, queue messages, webhooks, uploaded files. Allow-lists over deny-lists; reject invalid input instead of sanitising to continue.
- Never trust client-sent prices, totals, profiles or user ids; derive them on the server.

## Injection
- Parameterised queries or the driver's filter builders; never build SQL, Mongo or LDAP queries by string concatenation.
- Never build shell commands from input; pass arguments as an array. No `eval` or dynamic code execution on input.
- Canonicalise file paths and check they stay inside the intended root. Allow-list outbound URLs built from input (SSRF).

## Output and XSS
- Trust the framework's escaping. Never render untrusted data through `innerHTML`, `v-html`, `dangerouslySetInnerHTML` or `Html.Raw`. Set the response content type explicitly.

## Authentication and authorization
- Deny by default; authorize every endpoint, resolver and sensitive field on the server. Check the caller owns the resource, not just that they are signed in (IDOR).
- Validate JWT signature, issuer, audience and lifetime, and pin accepted algorithms.

## Sessions and cookies
- Auth cookies are `HttpOnly`, `Secure` and `SameSite`. Never put tokens in URLs; on the web prefer cookies to `localStorage` for auth. Short-lived access tokens.

## Cryptography
- Platform libraries only; never hand-rolled crypto. Hash passwords with the framework hasher or Argon2, bcrypt or PBKDF2. Cryptographically secure random tokens. Constant-time secret comparison. Never disable TLS certificate validation, not even in tests.

## Errors
- Generic message to clients (ProblemDetails style); details in server logs. Never return stack traces or internal exception messages.

## Files and uploads
- Limit upload size. Check the file type by content, not extension or client content type. Store under generated names; never serve from a user-controlled path.

## HTTP surface
- List CORS origins explicitly; never `*` with credentials. Rate-limit auth and expensive endpoints. Verify webhook signatures before processing. CSRF protection for cookie-authenticated mutations.

## Deserialization
- Never polymorphic type-name handling on untrusted input (`TypeNameHandling.All`, `BinaryFormatter`, `pickle`).

## Data
- Least privilege for database and service accounts. Never real customer data in tests, fixtures or seeds.

## Agent behaviour
- Never weaken a control to make a build or test pass (disabled auth, widened CORS, skipped validation, `--no-verify`).
- Report every vulnerability you notice, even outside the task. Flag it; do not fix it silently.
- Write a flaw down only where it stays on the machine (the org folder's `CLAUDE.local.md`), never in a wiki, a public repo or a shared tracker.
