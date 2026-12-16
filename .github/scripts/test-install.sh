#!/usr/bin/env bash
# install.sh in a sandbox HOME (G40, G65, G72): a run, a second run that changes nothing, a clean --check,
# a manual change that --check finds, and --uninstall back to the start. Runs on a copy of the kit with no .git.
set -uo pipefail
src=$(cd "$(dirname "$0")/../.." && pwd)
t=$(mktemp -d); trap 'rm -rf "$t"' EXIT
mkdir -p "$t/kit" && (cd "$src" && git ls-files -z | xargs -0 tar -cf -) | tar -xf - -C "$t/kit"
export HOME=$t/sandbox XDG_CONFIG_HOME=$t/sandbox/.config CLAUDE_CONFIG_DIR=$t/sandbox/.claude HERDR_APP_HOME=$t/none CODEX_HOME=$t/sandbox/.codex
# A stand-in codex (G104) that records its calls; the user's own hook must survive the kit's.
mkdir -p "$t/bin" "$CODEX_HOME" && export PATH=$t/bin:$PATH && echo '{"hooks":{"Stop":[{"hooks":[]}],"PreToolUse":[{"matcher":"x"}]}}' > "$CODEX_HOME/hooks.json"
printf '#!/usr/bin/env bash\nc=$CODEX_HOME/config.toml; case "$*" in "plugin marketplace list --json") [ -f "$c" ] && echo "{\\"marketplaces\\":[{\\"name\\":\\"agents-dev-flow-kit\\",\\"root\\":\\"/m\\"}]}" ;;\n"plugin marketplace add"*) printf "[marketplaces.agents-dev-flow-kit]\\nsource = \"%%s\"\\nref = \"%%s\"\\n" "$4" "${6:-}" > "$c" ;; "plugin add"*) echo "[plugins.\\"dev-flow@agents-dev-flow-kit\\"]" >> "$c" ;; "plugin remove"*) rm -f "$c" ;; esac\n' > "$t/bin/codex" && chmod +x "$t/bin/codex"
s=$CLAUDE_CONFIG_DIR/settings.json
mkdir -p "$CLAUDE_CONFIG_DIR" && echo '{"theme":"dark"}' > "$s" && echo '# mine' > "$CLAUDE_CONFIG_DIR/CLAUDE.md"
fail() { echo "install test: $*"; exit 1; }
i() { "$t/kit/install.sh" "$@" < /dev/null > "$t/out.log" 2>&1; }

i || { cat "$t/out.log"; fail "the first run failed"; }
[ "$(cat "$CLAUDE_CONFIG_DIR/CLAUDE.md")" = "# mine" ] || fail "the user's own global instructions were changed (G105)"
jq -e '.enabledPlugins["dev-flow@agents-dev-flow-kit"] and .theme == "dark" and (.permissions.deny | length > 0)' "$s" > /dev/null ||
  fail "the user settings were not merged"
[ ! -e "$CODEX_HOME/AGENTS.md" ] && [ -f "$CODEX_HOME/config.toml" ] && python3 -c 'import sys,tomllib; [tomllib.load(open(f,"rb"))["developer_instructions"] for f in sys.argv[1:]]' "$CODEX_HOME"/agents/*.toml &&
  jq -e '(.hooks.PreToolUse | length == 2) and .hooks.Stop and (.hooks.SessionStart[0].hooks[0].command | test("session.sh"))' "$CODEX_HOME/hooks.json" >/dev/null &&
  grep -qF 'prefix_rule(pattern=["git","push","--force"], decision="forbidden")' "$CODEX_HOME/rules/dev-flow.rules" || { cat "$t/out.log"; fail "Codex was not set up"; }
{ i && grep -q "Nothing to change" "$t/out.log"; } || { cat "$t/out.log"; fail "a second run changed something"; }
i --check || { cat "$t/out.log"; fail "--check is not clean after a run"; }
jq 'del(.permissions.deny[0])' "$s" > "$t/s.json" && cp "$t/s.json" "$s"
i --check && fail "--check missed a removed deny rule"
# An org with its own git-host adapter (G98) and an extra deny rule: both reach the org's settings.
o=$t/sandbox/org && mkdir -p "$o/.claude/adapters/git-host" "$o/r1/.git" "$o/r2/.git"
sed 's/adapter: local, base/adapter: forge, base/' "$t/kit/plugins/dev-flow/evals/fixtures/orgs/local-only/expected.org.yaml" > "$o/.claude/org.yaml"
printf 'extra_deny: ["Bash(vault kv get *)"]\nknowledge: [{ adapter: confluence }]\n' >> "$o/.claude/org.yaml"
printf 'requires: { cli: [] }\nactions: { merge: ["Bash(forge merge *)"] }\n' > "$o/.claude/adapters/git-host/forge.yaml"
st=$XDG_CONFIG_HOME/agents-dev-flow-kit/state.json; sj() { jq "$@" "$st" > "$t/st.json" && cp "$t/st.json" "$st"; }
sj --arg f "$o" '.orgs.solo = {folder: $f, worktrees: ($f + "/.wt"), git: "n", wiki: ($f + "/w")}'
{ i && grep -q "solo: no MCP server.*: atlassian\." "$t/out.log" && grep -q "onboard org --reconfigure" "$t/out.log"; } || { cat "$t/out.log"; fail "the run with an org failed, or did not send its missing server to onboard (G110)"; }
jq -e '(.permissions.ask | index("Bash(forge merge *)")) and (.permissions.deny | index("Bash(vault kv get *)"))' "$o/.claude/settings.json" > /dev/null ||
  { cat "$t/out.log"; fail "the org adapter's ask rule or the extra deny rule is missing"; }
grep -qF 'prefix_rule(pattern=["forge","merge"], decision="prompt")' "$o/.codex/rules/dev-flow.rules" && ! grep -q forge "$CODEX_HOME/rules/dev-flow.rules" &&
  grep -qxF 'project_root_markers = [".claude/org.yaml"]' "$CODEX_HOME/config.toml" && awk '/^\[/ { f = ($0 == "[tui]") } f && $0 == "terminal_title = [\"thread-title\"]" { e = 1 } END { exit !e }' "$CODEX_HOME/config.toml" || fail "the org's Codex rules are not in its folder (G106), or a Codex tab shows more than the session's name (G115)"
jq -e --arg w "$o/w" '.env.DEVFLOW_WIKI == $w' "$o/.claude/settings.local.json" > /dev/null || fail "the org's own wiki is not in its settings (G99)"
# The org's own repo (G79) and the kit's old name in its stages (G103): told, not touched, with no identity and no yes; then one commit.
echo '{"mcpServers":{"atlassian":{"type":"http","url":"https://example.com"},"g":{"command":"g","env":{"A":"${T_UNSET}","B":"${T_SET}","C":"${T_DEF:-d}"}}}}' > "$o/.mcp.json"; export T_SET=hush; y=$o/.claude/org.yaml; sj '.orgs.solo.git = "y"'; sed 's/dev-flow:define/dev-kit:define/' "$y" > "$t/y" && cp "$t/y" "$y"; export GIT_CONFIG_NOSYSTEM=1; go() { git -C "$o" "$@"; }
{ i && ! grep -q "no MCP server" "$t/out.log" && grep -q "solo: .mcp.json needs T_UNSET, not" "$t/out.log" && ! grep -q hush "$t/out.log" && grep -q "old name" "$t/out.log" && grep -q dev-kit:define "$y" && grep -q "user.email" "$t/out.log" && ! go rev-parse -q --verify HEAD; } || { cat "$t/out.log"; fail "the old name, the missing identity or the unset variable (G111) was not just reported"; }
go config user.name t; go config user.email t@example.com; printf '\ny\n' | "$t/kit/install.sh" > "$t/out.log" 2>&1; { grep -q dev-flow:define "$y" && ! grep -q dev-kit: "$y" && [ "$(go rev-list --count HEAD)" = 1 ] && [ -z "$(go status --porcelain)" ]; } ||
  { cat "$t/out.log"; fail "a yes did not rename the stage, or the org's first commit is missing"; }
# Switch the same org to discovery. No provider files are required, and explicit rules still apply.
cp "$t/kit/plugins/dev-flow/evals/fixtures/orgs/mixed/expected.org.yaml" "$o/.claude/org.yaml"
i || { cat "$t/out.log"; fail "discovery run failed"; }
jq -e '.permissions.ask | index("Bash(git merge *)") and index("Bash(glab mr merge *)") and
  index("Bash(gh issue comment *)") and index("Bash(gh pr merge *)") and (index("Bash(forge merge *)") == null)' "$o/.claude/settings.json" >/dev/null ||
  { cat "$t/out.log"; fail "discovery rules were not applied"; }
i --check || fail "discovery did not converge"
# Tracker and observe discovery must not displace a pinned Git host's rules.
yq -i '.git.adapter = "forge"' "$o/.claude/org.yaml"
i || fail "mixed discovery failed"
jq -e '.permissions.ask | index("Bash(forge merge *)") and (index("Bash(git merge *)") == null)' "$o/.claude/settings.json" >/dev/null ||
  fail "discovery replaced a pinned Git host"
# A missing pinned recipe is still an error, even with other providers discovered.
yq -i '.tracker.adapter = "missing"' "$o/.claude/org.yaml"
{ i && grep -q "missing adapter" "$t/out.log"; } || fail "install failed or applied an unknown pinned tracker"
jq -e '.permissions.ask | index("Bash(forge merge *)")' "$o/.claude/settings.json" >/dev/null || fail "lost prior rules"
# G100: a vanished org folder is reported, not looped on or dropped, with no terminal; a removed org is undone.
mv "$o" "$o.gone"; { i && grep -q "solo: its folder .* is gone" "$t/out.log" && [ ! -e "$o" ] && jq -e '.orgs.solo' "$st" > /dev/null; } ||
  { cat "$t/out.log"; fail "a vanished org folder was not just reported"; }
mv "$o.gone" "$o"; sj 'del(.orgs.solo)'; i || { cat "$t/out.log"; fail "the run after removing an org failed"; }
[ ! -e "$o/.claude/settings.local.json" ] && ! grep -q forge "$o/.claude/settings.json" 2>/dev/null || fail "removing an org left its settings"
i --uninstall || { cat "$t/out.log"; fail "--uninstall failed"; }
[ "$(cat "$CLAUDE_CONFIG_DIR/CLAUDE.md")" = "# mine" ] || fail "--uninstall changed the user's global instructions"
jq -e '. == {"theme":"dark"}' "$s" > /dev/null || { cat "$s"; fail "--uninstall did not restore the settings"; }
jq -e '. == {"hooks":{"Stop":[{"hooks":[]}],"PreToolUse":[{"matcher":"x"}]}}' "$CODEX_HOME/hooks.json" > /dev/null && [ ! -e "$CODEX_HOME/config.toml" ] &&
  [ ! -e "$CODEX_HOME/rules/dev-flow.rules" ] || fail "--uninstall did not undo Codex"
# The README's one command, run inside a clone with no DEVFLOW_REF (G107): it takes the published kit, on the branch the state
# remembers, though this stand-in claude, like the real one, refuses a source its settings do not name.
mkdir -p "$t/b2" "${st%/*}" "$CLAUDE_CONFIG_DIR/plugins" "$t/pub" && echo 'echo "published $*"' > "$t/pub/install.sh"; m='.extraKnownMarketplaces["agents-dev-flow-kit"]'
printf '#!/usr/bin/env bash\n[ "$3" = update ] && exit 0\n[ "$4" = "o/k#next" ] && jq -e '\''%s.source.ref == "next" and %s.autoUpdate'\'' "$CLAUDE_CONFIG_DIR/settings.json" >/dev/null && echo "{\\"agents-dev-flow-kit\\":{\\"installLocation\\":\\"%s\\"}}" > "$CLAUDE_CONFIG_DIR/plugins/known_marketplaces.json"\n' "$m" "$m" "$t/pub" > "$t/b2/claude" && chmod +x "$t/b2/claude"
echo '{"orgs":{},"managed":[],"backups":{},"ref":"next"}' > "$st"; jq "$m"' = {source: {source: "github", repo: "o/k", ref: "old"}, autoUpdate: true}' "$s" > "$t/s.json" && cp "$t/s.json" "$s"
one() { (cd "$t/kit" && PATH=$1:$PATH DEVFLOW_REPO=o/k bash -c "$(cat install.sh)" < /dev/null > "$t/out.log" 2>&1); grep -q "^published" "$t/out.log" || { cat "$t/out.log"; fail "the one command did not switch branch ($2)"; }; }
one "$t/b2" "Claude Code"
# A working clone keeps its pre-commit hook when the installer later runs from another copy (G107).
git init -q "$t/kit" && i && cp -R "$t/kit" "$t/kit2" && rm -rf "$t/kit2/.git" && "$t/kit2/install.sh" < /dev/null > "$t/out.log" 2>&1
[ -L "$t/kit/.git/hooks/pre-commit" ] || { cat "$t/out.log"; fail "a run from another copy removed the clone's pre-commit hook"; }
echo "install tests: passed"
