#!/usr/bin/env bash
# Codex SessionStart (G104-G106): the global rules and the user's local notes, then what Codex has no setting for: the
# DEVFLOW_ values and, in a client org, the client rules. Codex reads the org's AGENTS.md itself (the org folder is its
# project root). Then the kit's own notices.
kit=$(cd "$(dirname "$0")/../.." && pwd -P)
cat "$kit/plugins/dev-flow/rules.md" "${XDG_CONFIG_HOME:-$HOME/.config}/agents-dev-flow-kit/local.md" 2>/dev/null
d=$(jq -r '.cwd // empty' 2>/dev/null); [ -d "$d" ] || d=$(pwd -P)
start=$d
while [ "$d" != / ] && [ ! -f "$d/.claude/org.yaml" ]; do d=$(dirname "$d"); done
vals=$(for f in "${CLAUDE_CONFIG_DIR:-$HOME/.claude}/settings.json" "$d/.claude/settings.local.json"; do # the org's last, so it wins
  jq -r '.env // {} | to_entries[] | select(.key | startswith("DEVFLOW_")) | "export \(.key)=\(.value | @sh)"' "$f" 2>/dev/null; done)
[ -n "$vals" ] && printf 'The kit'"'"'s values: run them first in any shell command that uses a DEVFLOW_ variable.\n%s\n' "$vals"
if [ "$d" != / ]; then
  [ "$(yq .client "$d/.claude/org.yaml" 2>/dev/null)" = true ] && cat "$kit/plugins/dev-flow-client/rules.md"
fi
cd "$start" 2>/dev/null && CLAUDE_PLUGIN_ROOT=$kit/plugins/dev-flow exec "$kit/plugins/dev-flow/hooks/changelog.sh"
