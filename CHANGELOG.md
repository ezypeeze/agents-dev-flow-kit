# Changelog

Newest first. From 0.1.0 on, release-please writes each release from the conventional commits; an entry marked `install` (or `[install]` below) needs `install.sh` to run again (G66, G92).

## [1.0.0-beta.9](https://github.com/ezypeeze/dev-flow-kit/compare/v1.0.0-beta.8...v1.0.0-beta.9) (2026-12-18)


### Fixes

* **dev-flow:** read PR comments before merge and start the staging watch ([#116](https://github.com/ezypeeze/dev-flow-kit/issues/116)) ([1b3494f](https://github.com/ezypeeze/dev-flow-kit/commit/1b3494f185cfde4efd944cfd8d20cfd2a738afb8))
* **dev-flow:** repair the stage entries and guard paths the first tickets hit ([#114](https://github.com/ezypeeze/dev-flow-kit/issues/114)) ([1b3494f](https://github.com/ezypeeze/dev-flow-kit/commit/1b3494f185cfde4efd944cfd8d20cfd2a738afb8))
* **dev-flow:** stop subagents polling and keep proofs honest after fix rounds ([#115](https://github.com/ezypeeze/dev-flow-kit/issues/115)) ([1b3494f](https://github.com/ezypeeze/dev-flow-kit/commit/1b3494f185cfde4efd944cfd8d20cfd2a738afb8))

## [1.0.0-beta.8](https://github.com/ezypeeze/dev-flow-kit/compare/v1.0.0-beta.7...v1.0.0-beta.8) (2026-12-18)


### Features

* **dev-flow:** start a child ticket in a session of its own ([#110](https://github.com/ezypeeze/dev-flow-kit/issues/110)) ([f0fab4d](https://github.com/ezypeeze/dev-flow-kit/commit/f0fab4d981c6b19e02a6104f264b146b057cb1ab))
* **herdr:** show a loading state in Now when the focused agent changes ([#108](https://github.com/ezypeeze/dev-flow-kit/issues/108)) ([f0fab4d](https://github.com/ezypeeze/dev-flow-kit/commit/f0fab4d981c6b19e02a6104f264b146b057cb1ab))


### Fixes

* **herdr:** show the ticket a stage last ran on in the Now panel ([#109](https://github.com/ezypeeze/dev-flow-kit/issues/109)) ([f0fab4d](https://github.com/ezypeeze/dev-flow-kit/commit/f0fab4d981c6b19e02a6104f264b146b057cb1ab))
* **install:** install the plugins again after leaving the old marketplace ([#107](https://github.com/ezypeeze/dev-flow-kit/issues/107)) ([f0fab4d](https://github.com/ezypeeze/dev-flow-kit/commit/f0fab4d981c6b19e02a6104f264b146b057cb1ab))

## [1.0.0-beta.7](https://github.com/ezypeeze/dev-flow-kit/compare/v1.0.0-beta.6...v1.0.0-beta.7) (2026-12-18)


### ⚠ BREAKING CHANGES

* **install:** rename the kit to dev-flow-kit ([#103](https://github.com/ezypeeze/dev-flow-kit/issues/103))
* **install:** make the kit Claude Code only ([#102](https://github.com/ezypeeze/dev-flow-kit/issues/102))

### Features

* **dev-flow:** give each agent its own colour ([#104](https://github.com/ezypeeze/dev-flow-kit/issues/104)) ([33fda40](https://github.com/ezypeeze/dev-flow-kit/commit/33fda40b68868cbe5910850934aec5a00d26f8ab))
* **dev-flow:** plan at xhigh effort and recommend opusplan ([#90](https://github.com/ezypeeze/dev-flow-kit/issues/90)) ([fa4c5ee](https://github.com/ezypeeze/dev-flow-kit/commit/fa4c5ee58853704e7ea14a6d20ca869899957679))
* **dev-flow:** start any stage in a fresh session; define mocks screens ([#93](https://github.com/ezypeeze/dev-flow-kit/issues/93)) ([fa4c5ee](https://github.com/ezypeeze/dev-flow-kit/commit/fa4c5ee58853704e7ea14a6d20ca869899957679))
* **install:** add a stage-aware Now panel to Herdr ([#92](https://github.com/ezypeeze/dev-flow-kit/issues/92)) ([fa4c5ee](https://github.com/ezypeeze/dev-flow-kit/commit/fa4c5ee58853704e7ea14a6d20ca869899957679))
* **install:** make the kit Claude Code only ([#102](https://github.com/ezypeeze/dev-flow-kit/issues/102)) ([33fda40](https://github.com/ezypeeze/dev-flow-kit/commit/33fda40b68868cbe5910850934aec5a00d26f8ab))
* **install:** rename the kit to dev-flow-kit ([#103](https://github.com/ezypeeze/dev-flow-kit/issues/103)) ([33fda40](https://github.com/ezypeeze/dev-flow-kit/commit/33fda40b68868cbe5910850934aec5a00d26f8ab))


### Fixes

* **dev-flow:** apply what the first ticket sessions taught the stages ([#100](https://github.com/ezypeeze/dev-flow-kit/issues/100)) ([33fda40](https://github.com/ezypeeze/dev-flow-kit/commit/33fda40b68868cbe5910850934aec5a00d26f8ab))
* **dev-flow:** let the guard pass a jq program that names a secret key ([#97](https://github.com/ezypeeze/dev-flow-kit/issues/97)) ([33fda40](https://github.com/ezypeeze/dev-flow-kit/commit/33fda40b68868cbe5910850934aec5a00d26f8ab))
* **install:** match the Jira and Trello recipes to the live servers ([#99](https://github.com/ezypeeze/dev-flow-kit/issues/99)) ([33fda40](https://github.com/ezypeeze/dev-flow-kit/commit/33fda40b68868cbe5910850934aec5a00d26f8ab))

## [1.0.0-beta.6](https://github.com/ezypeeze/agents-dev-flow-kit/compare/v1.0.0-beta.5...v1.0.0-beta.6) (2026-12-17)


### Features

* **install:** add a free zone to the Herdr sidebar ([#86](https://github.com/ezypeeze/agents-dev-flow-kit/issues/86)) ([5c07823](https://github.com/ezypeeze/agents-dev-flow-kit/commit/5c078232ffeb5728705d87399a44be311d5fd71f))

## [1.0.0-beta.5](https://github.com/ezypeeze/agents-dev-flow-kit/compare/v1.0.0-beta.4...v1.0.0-beta.5) (2026-12-17)


### Fixes

* **dev-flow:** let the guard pass commands that only name a secret file ([#82](https://github.com/ezypeeze/agents-dev-flow-kit/issues/82)) ([6ca365d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/6ca365d89ea5d2388b9edc17f32210456e3f771b))

## [1.0.0-beta.4](https://github.com/ezypeeze/agents-dev-flow-kit/compare/v1.0.0-beta.3...v1.0.0-beta.4) (2026-12-17)


### Features

* **dev-flow:** build a ticket's proof once ([#78](https://github.com/ezypeeze/agents-dev-flow-kit/issues/78)) ([13cebb0](https://github.com/ezypeeze/agents-dev-flow-kit/commit/13cebb0b9cf1f46d00444cebc8efd5f11fca58f3))
* **dev-flow:** define lists what it decided without asking ([#77](https://github.com/ezypeeze/agents-dev-flow-kit/issues/77)) ([13cebb0](https://github.com/ezypeeze/agents-dev-flow-kit/commit/13cebb0b9cf1f46d00444cebc8efd5f11fca58f3))


### Fixes

* **install:** upgrade the Codex plugin when Claude Code is installed too ([#76](https://github.com/ezypeeze/agents-dev-flow-kit/issues/76)) ([13cebb0](https://github.com/ezypeeze/agents-dev-flow-kit/commit/13cebb0b9cf1f46d00444cebc8efd5f11fca58f3))

## [1.0.0-beta.3](https://github.com/ezypeeze/agents-dev-flow-kit/compare/v1.0.0-beta.2...v1.0.0-beta.3) (2026-12-16)


### Features

* **dev-flow:** show what waits for a yes in the plan panel ([#72](https://github.com/ezypeeze/agents-dev-flow-kit/issues/72)) ([4629dfc](https://github.com/ezypeeze/agents-dev-flow-kit/commit/4629dfcfc0a316f57589247459ee5fa72bb0385d))

## [1.0.0-beta.2](https://github.com/ezypeeze/agents-dev-flow-kit/compare/v1.0.0-beta.1...v1.0.0-beta.2) (2026-12-16)


### Features

* **dev-flow:** leave stack conventions to each org ([#66](https://github.com/ezypeeze/agents-dev-flow-kit/issues/66)) ([0aa8aac](https://github.com/ezypeeze/agents-dev-flow-kit/commit/0aa8aaca7ffecf91bdbb58d4952f8024855e103c))
* **herdr:** add the cockpit, a board of each org's tickets ([#61](https://github.com/ezypeeze/agents-dev-flow-kit/issues/61)) ([0aa8aac](https://github.com/ezypeeze/agents-dev-flow-kit/commit/0aa8aaca7ffecf91bdbb58d4952f8024855e103c))
* **herdr:** name sessions from Herdr and give terminals icons ([#60](https://github.com/ezypeeze/agents-dev-flow-kit/issues/60)) ([0aa8aac](https://github.com/ezypeeze/agents-dev-flow-kit/commit/0aa8aaca7ffecf91bdbb58d4952f8024855e103c))
* **install:** keep the user's lines in an org's Codex config ([#65](https://github.com/ezypeeze/agents-dev-flow-kit/issues/65)) ([0aa8aac](https://github.com/ezypeeze/agents-dev-flow-kit/commit/0aa8aaca7ffecf91bdbb58d4952f8024855e103c))
* **install:** open tickets from links, move them as stages start ([#62](https://github.com/ezypeeze/agents-dev-flow-kit/issues/62)) ([0aa8aac](https://github.com/ezypeeze/agents-dev-flow-kit/commit/0aa8aaca7ffecf91bdbb58d4952f8024855e103c))
* **install:** prove local builds before merge and keep browser logins ([#63](https://github.com/ezypeeze/agents-dev-flow-kit/issues/63)) ([0aa8aac](https://github.com/ezypeeze/agents-dev-flow-kit/commit/0aa8aaca7ffecf91bdbb58d4952f8024855e103c))
* **install:** take MCP tokens from environment variables ([#59](https://github.com/ezypeeze/agents-dev-flow-kit/issues/59)) ([0aa8aac](https://github.com/ezypeeze/agents-dev-flow-kit/commit/0aa8aaca7ffecf91bdbb58d4952f8024855e103c))


### Fixes

* **install:** refresh the marketplace before running its installer ([#67](https://github.com/ezypeeze/agents-dev-flow-kit/issues/67)) ([0aa8aac](https://github.com/ezypeeze/agents-dev-flow-kit/commit/0aa8aaca7ffecf91bdbb58d4952f8024855e103c))
* **install:** reinstall the plugin when a branch keeps the version ([#64](https://github.com/ezypeeze/agents-dev-flow-kit/issues/64)) ([0aa8aac](https://github.com/ezypeeze/agents-dev-flow-kit/commit/0aa8aaca7ffecf91bdbb58d4952f8024855e103c))
* **install:** reopen onboard when an MCP server is missing ([#58](https://github.com/ezypeeze/agents-dev-flow-kit/issues/58)) ([0aa8aac](https://github.com/ezypeeze/agents-dev-flow-kit/commit/0aa8aaca7ffecf91bdbb58d4952f8024855e103c))
* **install:** start each org's repo and catch stale stage skills ([#56](https://github.com/ezypeeze/agents-dev-flow-kit/issues/56)) ([0aa8aac](https://github.com/ezypeeze/agents-dev-flow-kit/commit/0aa8aaca7ffecf91bdbb58d4952f8024855e103c))
* **install:** switch branch and run from a clone safely ([#54](https://github.com/ezypeeze/agents-dev-flow-kit/issues/54)) ([0aa8aac](https://github.com/ezypeeze/agents-dev-flow-kit/commit/0aa8aaca7ffecf91bdbb58d4952f8024855e103c))


### Docs

* bring main back into develop after a release ([0aa8aac](https://github.com/ezypeeze/agents-dev-flow-kit/commit/0aa8aaca7ffecf91bdbb58d4952f8024855e103c))
* warn that codex plugin add enables a plugin everywhere ([#68](https://github.com/ezypeeze/agents-dev-flow-kit/issues/68)) ([0aa8aac](https://github.com/ezypeeze/agents-dev-flow-kit/commit/0aa8aaca7ffecf91bdbb58d4952f8024855e103c))

## [1.0.0-beta.1](https://github.com/ezypeeze/agents-dev-flow-kit/compare/v0.1.0...v1.0.0-beta.1) (2026-12-15)


### ⚠ BREAKING CHANGES

* replace `skill: dev-kit:staging` with `skill: dev-kit:environment` in each org's .claude/org.yaml.

### Features

* a build ledger, fix rounds through the builder and rulings ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* a debug skill that finds the cause before any fix ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* agents check the user's facts and solutions ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* check skill frontmatter and size, and hint the ticket argument ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* friction ideas from what blocked a stage, said once ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* **install:** a wiki per org and the team's knowledge sources ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* **install:** any org through data and org adapters ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* **install:** change folders, remove orgs and spot moved ones later ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* **install:** deny the common cloud and tool credential files ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* **install:** discover tools and verify delivery per repository ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* **install:** give Codex each org's instructions, MCP servers and rules ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* **install:** learn any wiki, tidy it safely, and keep its history ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* **install:** leave the user's global rules file alone and own MCP setup ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* **install:** rename the kit to agents-dev-flow-kit and dev-flow ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* **install:** reuse an org's existing files and pick a kit branch ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* **install:** support Codex through the same plugin ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* one environment stage for any number of test environments ([#16](https://github.com/ezypeeze/agents-dev-flow-kit/issues/16)) ([f70a42c](https://github.com/ezypeeze/agents-dev-flow-kit/commit/f70a42cd8798ab5694eb33e7897e1f18d207aa75))
* pick a model per agent and fix the session-start hint ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* red proofs before fixes, plan interfaces and a review focus ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* spec folders, stale-doc checks and repo-doc migrations ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* the verifier flags scope creep and tautological tests, and redacts evidence ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* trigger evals in plain Portuguese and descriptions as triggers ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* wide-build matches the build skill's rounds and diff files ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))


### Fixes

* **install:** check the Codex plugin without listing remote catalogs ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* **install:** create the Codex home before adding the plugin ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* **install:** first-run answers, org candidates and the changelog ([#11](https://github.com/ezypeeze/agents-dev-flow-kit/issues/11)) ([d6dc43e](https://github.com/ezypeeze/agents-dev-flow-kit/commit/d6dc43e4bef715cb66ce3351351a1bce4a4c0915))
* **install:** reconfigure an org.yaml a release no longer accepts ([#12](https://github.com/ezypeeze/agents-dev-flow-kit/issues/12)) ([bb51e17](https://github.com/ezypeeze/agents-dev-flow-kit/commit/bb51e17e15ae90a96e04631a09eeabaf6851b541))
* **install:** write the kit's repo address literally ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* leave where a wiki lives to the user ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))


### Docs

* add a backlog of ideas taken from superpowers ([#15](https://github.com/ezypeeze/agents-dev-flow-kit/issues/15)) ([7626b0a](https://github.com/ezypeeze/agents-dev-flow-kit/commit/7626b0ad7c253e0bb0314e13bc07eaa0add461de))
* backlog spec folders, repo-doc migrations and a stale hint ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* backlog the kit suggesting improvements from friction (B18) ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* close the backlog for the first release ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* how to change a skill, and plan, lesson, define and PR template tweaks ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))
* record that a repo's spec lives in the repo (B15) ([cffef0d](https://github.com/ezypeeze/agents-dev-flow-kit/commit/cffef0d64e57bc2b2e9ee46e6110dd24c00ccf6f))

## 0.1.0 (2026-12-07)

- Per-artifact languages in `org.yaml` (`language`: tickets, PRs, commits, code comments, docs) and ticket, PR and commit templates that onboard writes into the org's `.claude/templates/`; run `/dev-kit:onboard org --reconfigure` to add them to an existing org.
- [install] Herdr (optional): a `Dev kit` layout whose sidebar has one row per org, the shown org's spaces with their agents, and the other orgs' agents at the bottom; tabs keep Herdr's own names and icons.
- `/dev-kit:wide-build`: a saved workflow for wide tickets (a builder per slice, a review and fix round per slice, then the verifier); only the user starts it.
- The stage skills (define to done), the tracker, git-host and observe adapters, onboard, wiki, tidy, brainstorm, the carried skills, the verifier, architect and builder agents, the client rules and the evals.
- [install] The guard hook and the global deny and ask rules (force push, `--no-verify`, `~/.claude.json`, destructive git and `rm -rf`).
- [install] First skeleton: the `dev-kit` and `dev-kit-client` plugins, the org schema, adapter declarations and the one-command installer.
