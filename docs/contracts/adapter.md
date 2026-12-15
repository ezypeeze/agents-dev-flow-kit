# Adding an adapter (G74, G98)

For git hosts, trackers and observability, choose discovery or pin a recipe independently. A knowledge source still needs a named adapter for link and page ID matching.

## Discovery

Use `adapter: auto` to select tools from the repo, issue or service at runtime. Confirm the target with a read-only operation. A matching recipe can guide the agent. Otherwise use authenticated CLI help or the connected MCP tool schema. Missing access keeps the operation pending.

The installer uses the kit's plain Git permission patterns and an empty tracker action list for discovery. It skips discovery entries in the observe file check. Declare the CLIs in `requires.cli` and include the actual provider rules in `extra_ask` (for example `Bash(glab mr merge *)` or the full MCP write tool name). Review these rules before switching a pin to auto because the installer prunes old managed rules. An agent must ask in session before any gated write without native coverage. A named adapter still requires its metadata file.

## Where it goes

| | Path | When |
|---|---|---|
| Org adapter | `<org folder>/.claude/adapters/<type>/<name>.md` and `.yaml` | First choice: only this org uses it, or it is not yet proven. Versioned with the org's config (G79). |
| Kit adapter | `plugins/dev-flow/skills/<type>/adapters/<name>.md` and `.yaml` | When it is generic and worth sharing: a PR to the kit (`docs/SKILLS.md`). |

`<type>` is `tracker`, `git-host`, `observe` or `wiki` (a knowledge source). The org's adapter wins over the kit's adapter of the same name. `org.yaml` names it like any other adapter: `git: { adapter: gitlab }`, `tracker: { adapter: linear }`, `observe: [{ adapter: argocd }]`, `knowledge: [{ adapter: confluence }]`. `install.sh` rejects a missing pin.

## The two files

**`<name>.md`: the recipe.** It has one table with a row per operation of the contract:
- tracker: `read`, `move`, `comment`, `tick`, `create` (`tracker.md`);
- git host: `branch`, `open-pr`, `status`, `comments`, `merge`, `deploy`, `release` (`git-host.md`);
- observe: the signals of its report (`plugins/dev-flow/skills/observe/SKILL.md`).
- knowledge source: `search` and `read` (`plugins/dev-flow/skills/wiki/SKILL.md`), read-only. Its `.yaml` adds `match`, the links it reads as regular expressions, and `id`, the form of a bare page id, so a link or an id in a note reaches the right source (G99).

Above the table it says:
- how to check the tool is ready: `<cli> auth status`, or the MCP server being connected. When it is not, the recipe tells the user what to run; it never logs in for them;
- where the org keeps its values. Site, project and IDs go in the org's `CLAUDE.local.md`, never in the recipe;
- for each operation the tool cannot do, what the user does instead. For example, a deploy the host cannot trigger: "tell the user the exact workflow, ref and inputs, and wait".

Copy the closest kit adapter and change it.

**`<name>.yaml`: what it needs and what must ask.**

```yaml
# For an MCP tracker, tool names are relative to the server; install.sh prefixes mcp__<server>__.
requires: { cli: [glab] }        # or { mcp: <server> }; install.sh checks the CLIs
actions:                         # one key per gate; its patterns become ask rules when that gate is ask
  commit: ["Bash(git commit *)"]
  push: ["Bash(git push *)"]
  pr: ["Bash(glab mr create *)"]
  merge: ["Bash(glab mr merge *)"]
  deploy: ["Bash(glab ci run *)"]
  release: ["Bash(glab release create *)"]
```

- **`actions`:** the keys are gate names (`commit`, `push`, `pr`, `merge`, `tracker_write`, `deploy`, `release`). A read-only adapter has `actions: {}`.
- **Gates:** `merge` is always ask (G32), so include the merge commands the team uses.
- **Tracker adapters** list MCP tool names, or `"*"` for every tool of the server.
- **Git-host and observe adapters** list full permission rules.

## Checks before using it

1. `check-jsonschema --schemafile plugins/dev-flow/schema/org.schema.json <org folder>/.claude/org.yaml` passes, and the install command from the README applies the org without "a missing adapter".
2. The org's `.claude/settings.json` holds the ask rules you expect for the gates set to `ask`.
3. One read-only operation works in a session, such as tracker `read` or git-host `status`. Then one write behind an ask gate prompts.

## What stays generic in the kit

- **The guard** checks review comments (`DF:`) before `git push`, `gh pr merge` and Bitbucket merges. A merge through another host relies on its ask rule and the review stage.
- **Org-specific deploy targets** need no adapter: workflows (`deploy.on: workflow`, with `inputs`), GitOps deploy repos (`deploy.on: pr`, with `repo` and `path`) and hand-run steps (`manual`) are data in `org.yaml`.
- **Secret stores:** their read commands go in `extra_deny` and their CLIs in `requires.cli`.
