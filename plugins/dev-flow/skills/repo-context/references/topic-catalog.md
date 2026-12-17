# Reference topic catalog

Candidate `docs/references/` topics. A menu, not a checklist: a repo gets a file only when the **earned when** line is met by something you actually found. The one exception is `how-to-prove`, which every repo gets. A small library and a web storefront end up with different sets; if two repos in different stacks produce identical file lists, the analysis was shallow.

Avoid both failure modes equally: thin files nobody needs, and three unrelated contexts stuffed into `01-architecture.md` because splitting felt like work.

Slugs are a shared vocabulary: reuse these instead of inventing a synonym, so an agent moving between repos finds the same names.

## Required

### `how-to-prove`
**Always earned.** Other skills and agents read it to prove a change works in this repo: the builder before it reports, the verifier for each criterion, the onboard skill's repo scope.
**Contents**
- Lint and format: the exact command, whether it fixes or only checks, and whether CI enforces it.
- Type check or build: the command and what a clean result looks like, and the gitignored files it needs that a fresh worktree lacks (by path, never their contents), so the build stage copies them.
- Tests: the fast loop and the full suite, how to run one test, and what each suite needs running (containers, an emulator, seeded data).
- Run it locally: the command, the port or device, what must be running first, and how to sign in with dev credentials (by name, never the values).
- A smoke check that shows a change working: a URL with the expected status or text, a CLI call with its expected output, or a screen to open and what it shows.
- What CI runs on a PR, so a local green predicts a CI green.
- What cannot be proven locally and where it is proven instead (staging, a device, a client environment).

Mark every command you did not see work as unverified. Keep it true when commands, ports, dependencies or dev credentials change.
**Keep out** deployment and release steps (that is `deployment`).

## Orientation

### `architecture`
**Earned when** the repo has more than one project, module or deployable, or a request flows through layers worth tracing. Almost always.
**Contents** the projects or modules and what each owns, the boundaries between them, entry points with paths, the runtime flow of a typical request or job, and which local or internal packages it depends on and why.
**Keep out** per-endpoint detail, config keys, style rules.

### `local-setup`
**Earned when** getting a working dev environment takes more than one command, or needs services, containers, seeded data or credentials.
**Contents** prerequisites, the dependency services and how to start them, environment and secret file handling, migrations and seeding, hot reload, debugging, ports.
**Keep out** CI and production deployment, and the proof commands (they live in `how-to-prove`; link it).

### `conventions`
**Earned when** the repo has a style config, analyzers, an `.editorconfig`, or observable house patterns a new file must match.
**Contents** the language or runtime family and its enabled features, naming and file layout, test tooling and naming, commit and PR conventions.
**Keep out** version numbers of anything.

## Behaviour

### `domain-models`
**Earned when** the repo owns a domain vocabulary: entities with lifecycles, state machines, enums that encode business rules.
**Contents** the entities and their relationships, states and legal transitions, the invariants the domain enforces, where each type is defined.
**Keep out** storage shape (`database-schema`) and transport shape (`api-endpoints`).

### `database-schema`
**Earned when** there are migrations, an ORM mapping, collection or table definitions, or indexes that matter.
**Contents** the stores in use, collections or tables and their purpose, indexes and why each exists, the migration mechanism and its commands, how data is seeded or imported locally.
**Keep out** example rows, credentials.

### `api-endpoints`
**Earned when** the repo exposes HTTP, GraphQL, gRPC or an MCP surface.
**Contents** the surfaces and their base paths, how routes or resolvers are organised and where they live, authentication and authorisation scopes, validation, pagination and error shape, notable operations. Group by area; the schema is the source of truth for shapes.
**Keep out** a transcription of the schema.

### `messaging-events`
**Earned when** there is a broker, a queue, a pub/sub topic, an outbox or scheduled jobs.
**Contents** the broker and its topology, message contracts and envelopes, producers and consumers, retry, idempotency and ordering guarantees, cron jobs and their schedules, what a missing binding or credential breaks and where it is declared.
**Keep out** secret plumbing beyond naming the requirement.

### `services-layer`
**Earned when** business logic sits in a service tier distinct from transport and persistence, and its rules are not obvious.
**Contents** the services and what each owns, their call convention, transaction and locking behaviour, which one is the single write path for what, how errors are represented.
**Keep out** anything already in `architecture`: split it out only when `architecture` has become too broad to load.

## Operations

### `testing`
**Earned when** the test suites need more than `how-to-prove` can say in a few lines.
**Contents** test layout and what each suite covers, fixtures, factories and test data, integration test infrastructure (containers, in-memory hosts, fake auth), coverage, what is deliberately not covered.
**Keep out** the commands already in `how-to-prove`; link it.

### `deployment`
**Earned when** there are container files, deploy manifests, release workflows or environment stacks.
**Contents** how artifacts are built and published, the environments and what differs between them, the deploy mechanism, release and versioning ownership (which parts CI owns and a human must not do by hand), rollback.

### `infrastructure`
**Earned when** the repo declares infrastructure: compose or stack files, Terraform, cluster manifests, reverse proxies, DNS.
**Contents** the components and their relationships, networks and volumes, how secrets are mounted, health checks, where each definition lives.

### `observability`
**Earned when** logging, tracing, metrics or error reporting is deliberately configured.
**Contents** the stack (log sink, tracing exporter, error reporter), what is instrumented, correlation ids, health endpoints, where to look when something breaks and which dashboard or query answers which question.

### `configuration`
**Earned when** the app is configured by more than a couple of keys, or has profiles, feature flags or a layered configuration chain.
**Contents** the sources and their precedence, keys grouped by app or feature with what each does and what breaks without it, the secret mechanism and which files are ignored, per-environment differences.
**Keep out** every value, and any secret even redacted.

### `caching-and-performance`
**Earned when** there is deliberate caching, a rendering strategy (ISR, SSR), CDN behaviour, or a performance budget the code is shaped around.
**Contents** cache layers and their keys, invalidation, TTL ownership, rendering strategy per route, image and asset handling, the budgets and how they are measured.

### `dependencies`
**Earned when** the dependency set itself carries architectural weight: internal packages, vendored SDKs, a platform integration nothing works without.
**Contents** the dependencies that shape architecture, local development, testing, deployment or integrations, and the boundary each sits behind.
**Keep out** version numbers, and any dependency you would describe as "the usual".

## Per-unit files

For when one document would become too broad to load for one task.

### `package-<name>`
**Earned when** the repo publishes or hosts several packages with their own APIs and consumers. One file per significant package: its public surface, extension points, how a consumer wires it up, its own conventions.

### `<integration-name>`
**Earned when** an integration with an external system has its own entry points, contracts, sync cadence and failure modes: an ERP sync, an identity provider, a payment gateway, an image pipeline. Name the file after the integration, not "integration".
**Contents** what the external system is, the contract, the sync or call flow, mapping rules, failure and retry behaviour, configuration keys by name.

### `<feature-name>`
**Earned when** one feature spans several layers and is the subject of recurring work: a publication lifecycle, faceted navigation, push notifications, an import or export pipeline. Document the flow end to end across layers instead of making a reader assemble it from four other files.
