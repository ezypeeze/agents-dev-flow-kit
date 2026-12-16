#!/usr/bin/env bash
# The kit in the real Codex, offline and with no login (G104, G106): the plugin's skills load, an org folder is the
# project root, and the rules the installer writes mean to Codex's policy engine what they mean to Claude Code.
set -uo pipefail
src=$(cd "$(dirname "$0")/../.." && pwd)
t=$(mktemp -d); trap 'rm -rf "$t"' EXIT
mkdir -p "$t/kit" && (cd "$src" && git ls-files -z | xargs -0 tar -cf -) | tar -xf - -C "$t/kit"
export HOME=$t/sandbox XDG_CONFIG_HOME=$t/sandbox/.config CLAUDE_CONFIG_DIR=$t/sandbox/.claude CODEX_HOME=$t/sandbox/.codex HERDR_APP_HOME=$t/none
fail() { echo "codex test: $*"; exit 1; }
o=$HOME/org && mkdir -p "$o/.claude" "$o/.codex" "$o/repo/src" "$XDG_CONFIG_HOME/agents-dev-flow-kit" && git init -q "$o/repo" && echo ORG-MARK > "$o/AGENTS.md"
cp "$t/kit/plugins/dev-flow/evals/fixtures/orgs/mixed/expected.org.yaml" "$o/.claude/org.yaml"
echo '{"mcpServers":{"tracker":{"type":"http","url":"https://mcp.example.com/mcp","headers":{"Authorization":"Bearer ${T_B}","X-K":"${T_K}","X-S":"s"}},"tok":{"command":"sh","args":["-c","printf %s \"$OUT|$LIT\""],"env":{"OUT":"a\"`$(x)${T_A}","LIT":"l"}}}}' > "$o/.mcp.json"
jq -n --arg f "$o" '{orgs: {solo: {folder: $f, worktrees: ($f + "/.wt"), git: "n"}}, codex: "y", managed: [], backups: {}}' > "$XDG_CONFIG_HOME/agents-dev-flow-kit/state.json" && printf '# Written by install.sh from .mcp.json (G106): old\n[mcp_servers."old"]\ncommand = "x"\n\n[plugins."mine@m"]\nenabled = true\n' > "$o/.codex/config.toml" # an older whole file, then the user's own table (G120)
"$t/kit/install.sh" < /dev/null > "$t/out.log" 2>&1 || { cat "$t/out.log"; fail "the install failed"; }
(cd "$o/repo/src" && codex debug prompt-input hi 2>/dev/null) > "$t/prompt.txt"
n=$(grep -o 'dev-flow:[a-z-]*' "$t/prompt.txt" | sort -u | wc -l); k=$(find "$t/kit/plugins/dev-flow/skills" -mindepth 1 -maxdepth 1 -type d | wc -l)
[ "$n" -eq "$k" ] || { cat "$t/out.log"; fail "Codex loads $n of the plugin's $k skills"; }
grep -q ORG-MARK "$t/prompt.txt" || fail "a session in an org's repo does not get the org's AGENTS.md"
pol() { codex execpolicy check --rules "$1" -- "${@:2}" | jq -r '.decision // "allow"'; }
[ "$(pol "$o/.codex/rules/dev-flow.rules" gh pr merge 7)" = prompt ] || fail "an org's merge does not ask in Codex"
[ "$(pol "$o/.codex/rules/dev-flow.rules" gh pr view 7)" = allow ] || fail "an org's rules ask for a read"
[ "$(pol "$CODEX_HOME/rules/dev-flow.rules" rm -rf build)" = prompt ] || fail "the kit's ask rules do not reach Codex"
python3 -c 'import subprocess, sys, tomllib; d = tomllib.load(open(sys.argv[1], "rb")); m = d["mcp_servers"]; assert "old" not in m and d["plugins"] == {"mine@m": {"enabled": True}}; r, s = m["tracker"], m["tok"]; assert r["url"] and r["bearer_token_env_var"] == "T_B" and r["env_http_headers"] == {"X-K": "T_K"} and r["http_headers"] == {"X-S": "s"}; assert s["env_vars"] == ["T_A"] and subprocess.run([s["command"], *s["args"]], env={"PATH": "/usr/bin:/bin", "T_A": "v $1", **s["env"]}, capture_output=True, text=True).stdout == "a\"`$(x)v $1|l"' "$o/.codex/config.toml" &&
  (cd "$o/repo" && codex mcp list >/dev/null 2>&1) || fail "the org's MCP servers, or their variables (G111), are not in its Codex config"
echo "codex tests: passed"
