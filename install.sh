#!/usr/bin/env bash
# The one command (G72): checks the machine, installs the kit for Claude Code and Codex (G104), hands each org to onboard,
# asks for local MCP tokens and applies each org's config. Run again, it applies only the difference.
#   install.sh              ask what is missing, apply what reality lacks, prune what the kit dropped
#   install.sh --check      report what would change; exit 1 if anything would
#   install.sh --uninstall  remove everything it created and restore what it replaced
# Rotate an MCP secret: change the variable .mcp.json names (G111); one in local_mcp: claude mcp remove -s local <name> in the org folder, then run again.
set -euo pipefail

NAME=agents-dev-flow-kit
KIT=""; [ -z "${BASH_SOURCE[0]:-}" ] || KIT=$(cd "$(dirname "$0")" && pwd -P) # empty from bash -c, even inside a clone (G107)
CONF=${CLAUDE_CONFIG_DIR:-$HOME/.claude}
SDIR=${XDG_CONFIG_HOME:-$HOME/.config}/$NAME; STATE=$SDIR/state.json
HERDR=${HERDR_APP_HOME:-$HOME/.config/herdr-app} CODEX=${CODEX_HOME:-$HOME/.codex}
REPO=${DEVFLOW_REPO:-ezypeeze/agents-dev-flow-kit} # the kit's GitHub repo; a fork sets its own. DEVFLOW_REF picks a branch or tag; empty is the default.
SCHEMA=$KIT/plugins/dev-flow/schema/org.schema.json
MODE=${1:---apply} CHANGES=0 ORG="" NEW_ORGS=()

die() { echo "install.sh: $*" >&2; exit 1; }
say() { echo "  $*" >&2; }
case $MODE in --apply | --check | --uninstall) ;; *) die "unknown option $MODE (see the top of this file)" ;; esac
cxclone() { codex plugin marketplace list --json 2>/dev/null | jq -r --arg n "$NAME" '.marketplaces[] | select(.name == $n) | .root' || true; }
cxsrc() { awk -v h="[marketplaces.$NAME]" '/^\[/ { f = ($0 == h) } f && /^(source|ref) = / { gsub(/"/, "", $3); a[$1] = $3 } END { print a["source"] " " a["ref"] }' "$CODEX/config.toml" 2>/dev/null || true; }
clone() { jq -r --arg n "$NAME" '.[$n].installLocation // empty' "${CLAUDE_CODE_PLUGIN_CACHE_DIR:-$CONF/plugins}/known_marketplaces.json" 2>/dev/null || true; }
prompt() { # question, default: one line from the user, or the default when there is no input
  local a; printf '%s [%s] ' "$1" "$2" >&2; read -r a || a=""; echo "${a:-$2}"; }

# 1. Machine: the tools the kit needs, with the command that installs what is missing.
tools() {
  local t miss=()
  for t in "$@"; do command -v "$t" >/dev/null || miss+=("$t"); done
  [ ${#miss[@]} -gt 0 ] || return 0
  if [[ " ${miss[*]} " == *" claude "* ]]; then say "Claude Code is missing: brew install --cask claude-code, or its install docs"; fi
  miss=("${miss[@]/claude/}"); [ -n "${miss[*]// /}" ] || return 1
  if command -v brew >/dev/null; then
    local cmd="brew install ${miss[*]}"
    [ "$MODE" = --apply ] && [ "$(prompt "Missing: ${miss[*]}. Run: $cmd?" y)" = y ] && $cmd && return 0
    say "missing: ${miss[*]} (install with: $cmd)"
  else say "missing: ${miss[*]} (install with your package manager; yq v4 from github.com/mikefarah/yq; check-jsonschema with pipx)"; fi
  return 1
}
tools jq yq git || die "jq, yq and git are needed to go on"
yq --version 2>&1 | grep -q mikefarah || die "yq must be v4 from github.com/mikefarah/yq (the Python yq reads YAML differently)"
# shellcheck disable=SC2046 # Claude Code is needed only when Codex is not there
tools $(command -v codex >/dev/null || echo claude) gitleaks check-jsonschema || true
# One command from a download (G92): add the marketplace and run the copy Claude Code keeps updated.
if [ ! -f "$SCHEMA" ]; then
  ref=${DEVFLOW_REF-$(jq -r '.ref // empty' "$STATE" 2>/dev/null || true)} us=$CONF/settings.json old="" # no DEVFLOW_REF: the branch kept from before
  if command -v claude >/dev/null; then # it refuses a source other than the one its settings name, so that entry changes first (G107)
    jq -e --arg n "$NAME" '.extraKnownMarketplaces[$n].source.source == "github"' "$us" >/dev/null 2>&1 && { old=$(cat "$us")
      new=$(jq --arg n "$NAME" --arg r "$REPO" --arg f "$ref" '.extraKnownMarketplaces[$n].source = {source: "github", repo: $r} + if $f != "" then {ref: $f} else {} end' "$us"); echo "$new" > "$us"; }
    claude plugin marketplace add "$REPO${ref:+#$ref}" >&2 && claude plugin marketplace update "$NAME" >&2 && r=$(clone) || { [ -z "$old" ] || echo "$old" > "$us"; die "could not add the marketplace"; }
    [ "$MODE" = --check ] || { jq -r --arg n "@$NAME" '.plugins | to_entries[] | select(.key | endswith($n)) | .key as $k | .value[] | [$k, .scope, (.projectPath // "."), .gitCommitSha] | @tsv' "${CLAUDE_CODE_PLUGIN_CACHE_DIR:-$CONF/plugins}/installed_plugins.json" 2>/dev/null || true; } | while IFS=$'\t' read -r p s d c; do [ "$c" = "$(git -C "$r" rev-parse HEAD)" ] || (cd "$d" && claude plugin uninstall -s "$s" "$p" && claude plugin install -s "$s" "$p") </dev/null >&2 || echo "run: claude plugin uninstall -s $s $p, then install it again" >&2; done # same version, another commit: Claude Code keeps its copy (G119)
  elif command -v codex >/dev/null; then
    cxadd() { codex plugin marketplace add "$REPO" ${ref:+--ref "$ref"} >&2; }
    cxadd || { [ -n "$(cxclone)" ] && codex plugin marketplace remove "$NAME" >&2 && cxadd; } || die "could not add the marketplace"; r=$(cxclone) # another branch: remove first
  else die "install Claude Code (https://code.claude.com/docs) or Codex first"; fi
  [ -z "$(command -v codex)" ] || [ -z "$(cxclone)" ] || codex plugin marketplace upgrade "$NAME" >&2 || true # also with Claude Code: an add fetches nothing, and the upgrade moves the installed plugin too (G119)
  exec bash "$r/install.sh" "$@"
fi
mkdir -p "$SDIR"
[ -f "$STATE" ] || echo '{"orgs":{},"managed":[],"backups":{}}' > "$STATE"

st() { jq -r "$1 // empty" "$STATE"; }
st_set() { local tmp; tmp=$(mktemp); jq "$@" "$STATE" > "$tmp"; cat "$tmp" > "$STATE"; rm -f "$tmp"; }
jset() { # Edits a JSON file in place; creates it as {} when missing.
  local f=$1 tmp; shift; tmp=$(mktemp)
  [ -s "$f" ] || { mkdir -p "$(dirname "$f")"; echo '{}' > "$f"; }
  jq "$@" "$f" > "$tmp"; cat "$tmp" > "$f"; rm -f "$tmp"
}
get() { jq -r "$2" <<<"$1"; }
str() { jq -n --arg v "$1" '$v'; }
answer() { # jq path in the state, question, default: asks once, then never again
  local ans
  [ "$(jq --argjson p "$1" 'getpath($p) != null' "$STATE")" = true ] && return 0
  [ -t 0 ] || [ -n "$3" ] || return 0 # with no terminal, an empty answer would be kept as the user's
  if [ "$MODE" = --check ]; then say "would ask: $2"; CHANGES=$((CHANGES + 1)); return 0; fi
  ans=$(prompt "$2" "$3"); ans=${ans/#\~/$HOME}
  st_set --argjson p "$1" --arg v "$ans" 'setpath($p; $v)'
}
adapter() { # org folder, type, name: the org's own adapter first, then the kit's (G98)
  # Discovery has only the kit's plain Git and file permissions. Provider rules come from extra_ask.
  if [ "$3" = auto ] && [[ $2 = git-host || $2 = tracker ]]; then echo "$KIT/plugins/dev-flow/skills/$2/adapters/local.yaml"; return; fi
  local p=$1/.claude/adapters/$2/$3.yaml; [ -f "$p" ] || p=$KIT/plugins/dev-flow/skills/$2/adapters/$3.yaml; echo "$p"; }
adapters() { # The adapter files an org.yaml uses: git host, tracker, then each observe and knowledge source.
  local f=${1%/.claude/org.yaml} o
  adapter "$f" git-host "$(yq .git.adapter "$1")"; adapter "$f" tracker "$(yq .tracker.adapter "$1")"
  for o in $(yq '.observe // [] | .[].adapter | select(. != "auto")' "$1"); do adapter "$f" observe "$o"; done
  for o in $(yq '.knowledge // [] | .[].adapter' "$1"); do adapter "$f" wiki "$o"; done
}
valid() { # Is this org.yaml valid against the schema, with every adapter it names?
  local y=$1 a
  [ -f "$y" ] && command -v check-jsonschema >/dev/null || return 1
  check-jsonschema -q --schemafile "$SCHEMA" "$y" >/dev/null 2>&1 || return 1
  while IFS= read -r a; do [ -f "$a" ] || return 1; done < <(adapters "$y")
}
candidates() { # Onboarded org folders not yet added, then folders with two or more git repos one or two levels down.
  { find "$HOME" -maxdepth 6 \( -name Library -o -name node_modules -o \( -name '.?*' ! -name .claude \) \) -prune -o -path '*/.claude/org.yaml' -print 2>/dev/null | sed 's|/\.claude/org\.yaml$||'
  find "$HOME" -maxdepth 7 \( -name Library -o -name node_modules -o \( -name '.?*' ! -name .git \) \) -prune \
    -o -type d -name .git -print 2>/dev/null | sed 's|/[^/]*/\.git$||' | awk '{ print; sub(/\/[^\/]*$/, ""); print }' |
    sort | uniq -c | awk '$1 >= 2 { sub(/^ *[0-9]+ /, ""); print }'; } | awk '!s[$0]++' | grep "^$HOME/." | grep -vxF -e "$(jq -r '.orgs[].folder' "$STATE")" || true
}
onboard() { # Opens the agent in the org folder on the onboard skill, Claude Code first; the user leaves with /exit (G78).
  local a=claude p="/dev-flow:onboard $3"; command -v claude >/dev/null || { a=codex; p="\$dev-flow:onboard $3"; }
  command -v "$a" >/dev/null && [ -t 0 ] || { say "$1: open your agent in $2 and run /dev-flow:onboard $3 (\$dev-flow:onboard in Codex)"; return 0; }
  echo "Opening $a on $p in $2. Leave with /exit to come back here." >&2
  (cd "$2" && "$a" "$p") || true
}

# 3. Orgs: which ones, and where.
add_orgs() {
  local c=() f o i=0
  while IFS= read -r f; do c+=("$f"); done < <(candidates)
  for f in ${c[@]+"${c[@]}"}; do i=$((i + 1)); say "$i) $f$([ -f "$f/.claude/org.yaml" ] && echo " (onboarded)")"; done
  while f=$(prompt "Org folder: a number above, a path, or empty to stop" ""); [ -n "$f" ]; do
    if [[ $f =~ ^[0-9]+$ ]]; then f=${c[$((f - 1))]:-}; fi
    f=${f/#\~/$HOME}; [ -d "$f" ] || { say "no folder $f"; continue; }
    f=$(cd "$f" && pwd -P)
    o=$(basename "$f" | tr '[:upper:]_ ' '[:lower:]--')
    o=$(prompt "Name of this org" "$o")
    st_set --arg o "$o" --arg f "$f" '.orgs[$o] = {folder: $f}'
    NEW_ORGS+=("$o")
  done
}
folders() { # Changes an answer given before (G100): the shared folders, then one org's own.
  local o p q
  st_set 'del(.git_folders)' # asked again below, for the folders as they are now
  for p in wiki notes; do st_set --arg p "$p" --arg v "$(prompt "Shared $p folder (empty for none)" "$(st ".$p")" | sed "s|^~|$HOME|")" '.[$p] = $v'; done
  o=$(prompt "Change one org's worktrees, own wiki or own notes? Its name, or empty for none ($(jq -r '.orgs | keys | join(", ")' "$STATE"))" "")
  [ -n "$o" ] && [ -n "$(st ".orgs[\"$o\"].folder")" ] || return 0
  for p in worktrees wiki notes; do q=$(prompt "$o: $p folder (empty: the shared one)" "$(st ".orgs[\"$o\"].$p")" | sed "s|^~|$HOME|")
    st_set --arg o "$o" --arg p "$p" --arg v "$q" '.orgs[$o][$p] = $v'; done
}
git_store() { # A synced folder (Drive, iCloud, Dropbox, OneDrive) keeps its history outside, where sync cannot break it.
  local g=(); case $1 in */Library/CloudStorage/* | */Library/Mobile\ Documents/* | */Dropbox/* | */OneDrive*) g=(--separate-git-dir "$SDIR/git/$(basename "$1")-$(cksum <<< "$1" | cut -d' ' -f1).git") ;; esac
  mkdir -p "$1" "$SDIR/git" && git init -q ${g[@]+"${g[@]}"} "$1" &&
    { git -C "$1" add -A && git -C "$1" commit -qm "Start the history" 2>/dev/null || say "$1: in git; commit its current state once git knows who you are"; }
}
stages() { # org, org.yaml: stages that name this kit's old name (G103) change after a yes; a skill of the kit that is not there is said
  local y=$2 new n; new=$(sed -E "s/(skill['\"]?: *['\"]?)dev-kit:/\1dev-flow:/g" "$y")
  if [ "$new" != "$(cat "$y")" ]; then
    say "$1: its stages name skills by the kit's old name, dev-kit, so they do not load:"; diff "$y" <(echo "$new") >&2 || true
    if [ "$MODE" = --check ]; then CHANGES=$((CHANGES + 1)); elif [ "$(prompt "Change them in $y? (y/n)" n)" = y ]; then echo "$new" > "$y"; fi
  fi
  for n in $(yq '.stages[].skill | select(test("^dev-flow(-client)?:"))' "$y"); do [ -f "$KIT/plugins/${n%%:*}/skills/${n#*:}/SKILL.md" ] || say "$1: a stage names $n, which this kit does not have"; done
  # A remote tracker's stages with no status (onboard leaves it out while the server is not connected): a move cannot reach it.
  n=$(yq '[.stages[] | select(.status == null) | .id] | join(" ")' "$y"); [ -z "$n" ] || [[ $(yq '.tracker.adapter // "local"' "$y") =~ ^(local|auto)$ ]] ||
    say "$1: the stages $n have no tracker status, so moving a ticket cannot reach its tracker: once its server is connected, run install.sh and pick reconfigure"
}
no_server() { # org folder: the MCP servers its tracker, health and knowledge sources need that its files do not set up (G110)
  local y=$1/.claude/org.yaml k a s
  yq '([.tracker | {"k": "tracker"} * .] + [.observe // [] | .[] | {"k": "observe"} * .] + [.knowledge // [] | .[] | {"k": "wiki"} * .])[] | select(.adapter != "auto") | .k + " " + .adapter + " " + (.server // "")' "$y" |
    while read -r k a s; do [ -n "$s" ] || s=$(yq '.requires.mcp // ""' "$(adapter "$1" "$k" "$a")")
      [ -z "$s" ] || jq -e --arg s "$s" '.mcpServers[$s]' "$1/.mcp.json" >/dev/null 2>&1 || [ -n "$(yq ".local_mcp // [] | .[] | select(.name == \"$s\")" "$y")" ] || echo "$s"; done | sort -u | paste -sd ' ' -
}
first_commit() { # org, folder: its own repo starts with a commit (G79), only with an identity the user set and nothing secret
  local why="" g=(git -C "$2"); [ -e "$2/.git" ] && ! "${g[@]}" rev-parse -q --verify HEAD >/dev/null || return 0
  if [ -z "$("${g[@]}" config user.name)" ] || [ -z "$("${g[@]}" config user.email)" ]; then
    say "$1: the git repo of its config has no commit yet. Set who commits there (git -C \"$2\" config user.name and user.email), then run install.sh again"; return 0; fi
  CHANGES=$((CHANGES + 1)); say "apply: first commit of the config of $1 in $2"; [ "$MODE" = --apply ] || return 0
  "${g[@]}" add -A
  if "${g[@]}" ls-files -s | grep -q ^160000; then why="it would add a repo inside the org: ignore it in .gitignore"
  elif ! command -v gitleaks >/dev/null || ! (cd "$2" && gitleaks git --staged --no-banner >/dev/null 2>&1); then why="gitleaks is missing or found a secret (git add -A, then gitleaks git --staged -v)"
  elif ! "${g[@]}" commit -qm "Start the history of the org's config" >&2; then why="git commit failed"; fi
  [ -z "$why" ] || { "${g[@]}" rm -rqf --cached . >/dev/null; say "$1: no first commit: $why"; }
}
orgs() {
  local o q f k
  answer '["wiki"]' "Wiki folder, DEVFLOW_WIKI (empty for none):" ""
  answer '["notes"]' "Notes folder, DEVFLOW_NOTES (empty for none):" ""
  if [ "$MODE" = --apply ]; then
    if [ "$(jq '.orgs | length' "$STATE")" -eq 0 ]; then q=org
    else q=$(prompt "Add an org or a project, reconfigure or remove an org, or change folders? (org/project/reconfigure/remove/folders/no)" no); fi
    case $q in
      org) add_orgs ;;
      folders) folders ;;
      remove) o=$(prompt "Remove which org from the kit? Its folder and files stay. ($(jq -r '.orgs | keys | join(", ")' "$STATE"))" "")
        [ -n "$(st ".orgs[\"$o\"].folder")" ] && [ "$(prompt "Undo everything the kit applied for $o? (y/n)" n)" = y ] && st_set --arg o "$o" 'del(.orgs[$o])' ;;
      project | reconfigure) o=$(prompt "Which org? ($(jq -r '.orgs | keys | join(", ")' "$STATE"))" "")
        f=$(st ".orgs[\"$o\"].folder"); [ -n "$f" ] || die "no org $o"
        if [ "$q" = project ]; then onboard "$o" "$f" project; else onboard "$o" "$f" "org --reconfigure"; fi ;;
    esac
  fi
  command -v check-jsonschema >/dev/null || say "check-jsonschema is missing, so no org.yaml can be validated or applied"
  for o in $(jq -r '.orgs | keys[]' "$STATE"); do
    f=$(st ".orgs[\"$o\"].folder")
    if [ ! -d "$f" ]; then # a moved or deleted org folder: never retried forever, never dropped without a yes
      [ "$MODE" = --apply ] && [ -t 0 ] || { say "$o: its folder $f is gone (run install.sh in a terminal to move or remove it)"; continue; }
      q=$(prompt "$o: $f is gone. Its new folder, 'remove' to drop $o from the kit, or empty to keep it as it is" ""); q=${q/#\~/$HOME}
      [ "$q" = remove ] && { st_set --arg o "$o" 'del(.orgs[$o])'; continue; }
      [ -n "$q" ] && [ -d "$q" ] || { say "$o: kept as it is"; continue; }
      q=$(cd "$q" && pwd -P); st_set --arg o "$o" --arg f "$f" --arg n "$q" '.orgs[$o] |= (.folder = $n | .worktrees |= (if (. // "") | startswith($f) then $n + .[($f | length):] else . end))'; f=$q
    fi
    if ! valid "$f/.claude/org.yaml"; then # an org.yaml a new kit release no longer accepts is reconfigured, not redone
      [ "$MODE" = --apply ] && onboard "$o" "$f" "org$([ -f "$f/.claude/org.yaml" ] && echo ' --reconfigure')"
      if ! valid "$f/.claude/org.yaml"; then
        say "$o: no valid $f/.claude/org.yaml yet (schema or a missing adapter), so it is not applied (run again to onboard it)"
        [ -f "$f/.claude/org.yaml" ] && command -v check-jsonschema >/dev/null &&
          check-jsonschema --schemafile "$SCHEMA" "$f/.claude/org.yaml" >&2 || true
        continue
      fi
    fi
    stages "$o" "$f/.claude/org.yaml"; q=$(no_server "$f")
    [ -z "$q" ] || { say "$o: no MCP server in .mcp.json or local_mcp for: $q. Its stages cannot reach them"
      [ "$MODE" = --check ] || [ "$(prompt "Open onboard to set them up? (y/n)" y)" != y ] || onboard "$o" "$f" "org --reconfigure"; }
    q=$(jq -r '[.mcpServers // {} | .. | strings | scan("\\$\\{(\\w+)\\}")[0] | select(startswith("CLAUDE_") | not)] | unique[]' "$f/.mcp.json" 2>/dev/null | while IFS= read -r r; do [ -n "${!r:-}" ] || echo "$r"; done | paste -sd ' ' - || true) # names only, never a value (G111)
    [ -z "$q" ] || say "$o: .mcp.json needs $q, not exported in this shell. Export it in your shell profile, then open a new terminal"
    answer "[\"orgs\",\"$o\",\"worktrees\"]" "Worktree root for $o:" "$f/.worktrees"
    answer "[\"orgs\",\"$o\",\"git\"]" "Keep $o's config in a git repo in its folder (G79)? (y/n)" y
    # shellcheck disable=SC2046 # one word per CLI name: the org's own needs, then its adapters'
    tools $(adapters "$f/.claude/org.yaml" | cat - <(echo "$f/.claude/org.yaml") | while IFS= read -r a; do yq '.requires.cli // [] | .[]' "$a"; done | sort -u) || true
  done
  while IFS= read -r f; do # offered once per wiki and notes folder, never forced; later changes on request (G101)
    k="[\"git_folders\",$(str "$f")]"; [ "$(jq --argjson k "$k" 'getpath($k) == null' "$STATE")" = true ] || continue
    answer "$k" "Keep $f in git, so every change can be undone (recommended)? (y/n)" y
    [ "$MODE" = --apply ] && [ "$(jq -r --argjson k "$k" 'getpath($k)' "$STATE")" = y ] && [ ! -e "$f/.git" ] && git_store "$f"
  done < <(jq -r "$INUSE"' | .[]' "$STATE")
}

# Desired state: one JSON item per line, tagged with its org. link: symlink; file: exact content; seed: a file
# created once and then the user's; json: a key's value; arr: one member of an array; git: a git repo;
# mcp: a local-scope MCP server in an org folder.
item() { jq -nc --arg o "$ORG" "$@" '$ARGS.named + {org: $o} | del(.o)'; }
L() { item --arg k link --arg p "$1" --arg t "$2"; }
F() { item --arg k file --arg p "$1" --arg c "$2"; }
S() { item --arg k seed --arg p "$1" --arg c "$2"; }
V() { item --arg k json --arg f "$1" --argjson path "$2" --argjson v "$3"; }
A() { item --arg k arr --arg f "$1" --argjson path "$2" --arg v "$3"; }
J() { item --arg k arr --arg f "$1" --argjson path "$2" --argjson v "$3"; } # a JSON member, such as a hook
B() { item --arg k block --arg p "$1" --arg c "$2"; } # the kit's block in a file the user also edits (G120)
# A file with the kit's block set to $2, or taken out when $2 is empty; the whole file an older install.sh wrote becomes the block.
blk() { { cat "$1" 2>/dev/null || true; } | C=$2 awk 'BEGIN { b = "# BEGIN dev-flow: written by install.sh from .mcp.json; your own lines go outside (G120)"; e = "# END dev-flow"; c = ENVIRON["C"]; if (c != "") c = b "\n" c "\n" e } NR == 1 && /^# Written by install\.sh from \.mcp\.json/ { old = 1; next } old && /^\[/ { old = /^\[mcp_servers\./ } old { next } $0 == b { skip = 1; if (c != "") print c; c = ""; next } skip { if ($0 == e) skip = 0; next } { print } END { if (c != "") print c }'; }
T() { item --arg k line --arg f "$1" --arg l "$2" ${3:+--arg t "$3"}; } # one TOML key at the top of a file, or in its table $3

ask_rules() { # Gates x adapters (G73). An auto git host or tracker takes every kit adapter's rules, so no write goes unasked (G102).
  local y=$1 g t a srv r ghs trs
  ghs=("$(adapters "$y" | sed -n 1p)"); trs=("$(adapters "$y" | sed -n 2p)")
  [ "$(yq .git.adapter "$y")" = auto ] && ghs=("$KIT"/plugins/dev-flow/skills/git-host/adapters/*.yaml)
  [ "$(yq .tracker.adapter "$y")" = auto ] && trs=("$KIT"/plugins/dev-flow/skills/tracker/adapters/*.yaml)
  for g in $(yq '.gates | to_entries | .[] | select(.value == "ask") | .key' "$y"); do
    r=$(for a in "${ghs[@]}"; do yq ".actions.$g // [] | .[]" "$a"; done
      for a in "${trs[@]}"; do srv=$(yq '.tracker.server // ""' "$y"); [ -n "$srv" ] && [ ${#trs[@]} -eq 1 ] || srv=$(yq '.requires.mcp // ""' "$a")
        yq ".actions.$g // [] | .[]" "$a" | while IFS= read -r t; do if [ "$t" = "*" ]; then echo "mcp__$srv"; else echo "mcp__${srv}__$t"; fi; done
      done)
    if [ -n "$r" ]; then echo "$r"; else say "$(yq .name "$y"): gate $g is ask, but no adapter rule enforces it (extra_ask can)"; fi
  done
  yq '.extra_ask // [] | .[]' "$y"
}

cxrules() { # "forbidden|prompt <rule>" lines as Codex prefix rules (G106): a deny keeps only a trailing *, the guard does the
  # rest; an ask with a * inside asks for its whole prefix, which asks more, never less.
  sed -nE 's/^forbidden Bash\(([^*]+[^ *]) ?\*?\)$/forbidden \1/p; s/^prompt Bash\(([^*]*[^ *-])[ -]*(\*.*)?\)$/prompt \1/p' | sort -u |
    while read -r a d; do jq -rn --arg a "$a" --arg d "$d" '"prefix_rule(pattern=\($d | split(" ") | tojson), decision=\"\($a)\")"'; done
}
codex_items() { # Codex (G104): the same plugin, and what a Codex plugin cannot carry, where Codex reads it.
  local a d r m
  item --arg k cx --arg src "$(get "$SRC" '.source.repo // .source.path')" --arg ref "$(get "$SRC" '.source.ref // ""')"
  m=$(yq -o=json -I0 . "$1/providers/codex/models.yaml") # an agent's model goes by level to Codex's own model (G130)
  for a in "$1"/plugins/dev-flow/agents/*.md; do
    F "$CODEX/agents/$(basename "$a" .md).toml" "$(yq --front-matter=extract -o=json . "$a" | jq -r --arg b "$(awk 'f >= 2; /^---$/ { f++ }' "$a")" --argjson m "$m" \
      '($m.models[$m.levels[.model // ""] // ""]) as $x | "name = \(.name | tojson)\ndescription = \(.description | tojson)\n"
        + (if $x then "model = \($x | tojson)\n" else "" end) + (if .effort then "model_reasoning_effort = \(.effort | tojson)\n" else "" end)
        + "developer_instructions = \($b | tojson)"')"; done
  for d in "PreToolUse:Bash|shell|exec_command:$1/plugins/dev-flow/hooks/guard.sh" "SessionStart::$1/providers/codex/session.sh"; do
    J "$CODEX/hooks.json" "[\"hooks\",\"${d%%:*}\"]" "$(jq -nc --arg m "$(cut -d: -f2 <<< "$d")" --arg c "\"${d#*:*:}\"" '{matcher: $m, hooks: [{type: "command", command: $c, timeout: 30}]}')"; done
  T "$CODEX/config.toml" 'project_root_markers = [".claude/org.yaml"]' # an org folder is the project root: its AGENTS.md, .codex/ and rules apply (G106)
  T "$CODEX/config.toml" 'terminal_title = ["thread-title"]' tui # a tab shows only the session's name (G115)
  r=$(jq -r '(.permissions.deny // [] | map("forbidden " + .)) + (.permissions.ask // [] | map("prompt " + .)) | .[]' "$KIT/providers/claude/settings/user.json" | cxrules)
  F "$CODEX/rules/dev-flow.rules" "$r"
}
INUSE='[.wiki, .notes, (.orgs[] | .wiki, .notes)] | map(select(. != null and . != "")) | unique'
desired() {
  [ "$MODE" = --uninstall ] && return 0
  local us=$CONF/settings.json root=$KIT kind r o f y sl d ign cxr; cxr=$(cxclone)
  # Links point into the marketplace clone Claude Code keeps updated, once it exists (G52).
  r=$(clone); [ -d "$r/.claude-plugin" ] && root=$r
  [ -n "$(st .wiki)" ] && V "$us" '["env","DEVFLOW_WIKI"]' "$(str "$(st .wiki)")"
  [ -n "$(st .notes)" ] && V "$us" '["env","DEVFLOW_NOTES"]' "$(str "$(st .notes)")"
  V "$us" "[\"extraKnownMarketplaces\",\"$NAME\"]" "$SRC"
  V "$us" "[\"enabledPlugins\",\"dev-flow@$NAME\"]" true
  for kind in deny ask; do
    jq -r ".permissions.$kind // [] | .[]" "$KIT/providers/claude/settings/user.json" |
      while IFS= read -r r; do A "$us" "[\"permissions\",\"$kind\"]" "$r"; done
  done
  # The pre-commit hook of each working clone the kit ran from, kept when it runs from another copy; none in an agent's own clone (G107).
  { echo "$KIT"; jq -r '.managed[] | select(.k == "link") | .p | select(endswith("/.git/hooks/pre-commit")) | sub("/.git/hooks/pre-commit$"; "")' "$STATE"; } | sort -u |
    while IFS= read -r d; do [ ! "$d" -ef "$r" ] && [ ! "$d" -ef "$cxr" ] && [ -d "$d/.git" ] && L "$d/.git/hooks/pre-commit" "$d/.githooks/pre-commit"; done || true
  [ "$(st .codex)" = y ] && codex_items "$root"
  # Herdr (optional, G70): each mod folder and layout linked into Herdr's home, where Herdr looks for them.
  if [ "$(st .herdr)" = y ] && [ -d "$HERDR" ]; then
    for d in "$root"/herdr/mods/* "$root"/herdr/layouts/*.json; do [ -e "$d" ] && L "$HERDR/${d#"$root"/herdr/}" "$d"; done
  fi
  for o in $(jq -r '.orgs | keys[]' "$STATE"); do
    ORG=$o f=$(st ".orgs[\"$o\"].folder") y=$f/.claude/org.yaml sl=$f/.claude/settings.local.json
    # An org whose config is not valid now keeps what was applied before, so a typo prunes nothing.
    if ! valid "$y"; then jq -c --arg o "$o" '.managed[] | select(.org == $o)' "$STATE"; continue; fi
    [ -f "$f/AGENTS.md" ] && F "$f/CLAUDE.md" "@AGENTS.md"
    ign=$(cat "$KIT/plugins/dev-flow/templates/org/gitignore")
    for d in "$f"/*/; do
      d=${d%/}; { [ -f "$d/AGENTS.md" ] && [ ! -e "$d/.git" ]; } || continue
      F "$d/CLAUDE.md" "@AGENTS.md"; d=$(basename "$d")
      ign+=$'\n'"!/$d/"$'\n'"/$d/*"$'\n'"!/$d/AGENTS.md"$'\n'"!/$d/CLAUDE.md"
    done
    [ "$(st ".orgs[\"$o\"].git")" = y ] && { item --arg k git --arg p "$f"; S "$f/.gitignore" "$ign"; }
    V "$sl" '["env","DEVFLOW_WORKTREES"]' "$(str "$(st ".orgs[\"$o\"].worktrees")")"
    V "$sl" '["env","DEVFLOW_ORG_CONFIG"]' "$(str "$y")"
    [ "$(yq '.wiki_org // ""' "$y")" = "" ] || V "$sl" '["env","DEVFLOW_WIKI_ORG"]' "$(str "$(yq .wiki_org "$y")")"
    for d in wiki notes; do r=$(st ".orgs[\"$o\"].$d"); [ -z "$r" ] || V "$sl" "[\"env\",\"DEVFLOW_$(tr '[:lower:]' '[:upper:]' <<< "$d")\"]" "$(str "$r")"; done # the org's own folders win (G99)
    [ "$(yq .client "$y")" = true ] && V "$f/.claude/settings.json" "[\"enabledPlugins\",\"dev-flow-client@$NAME\"]" true
    ask_rules "$y" | sort -u | while IFS= read -r r; do A "$f/.claude/settings.json" '["permissions","ask"]' "$r"; done
    yq '.extra_deny // [] | .[]' "$y" | while IFS= read -r r; do A "$f/.claude/settings.json" '["permissions","deny"]' "$r"; done
    if [ "$(st .codex)" = y ]; then # Codex reads these from the org folder, its project root (G106)
      r=$({ ask_rules "$y" 2>/dev/null | sed 's/^/prompt /'; yq '.extra_deny // [] | .[]' "$y" | sed 's/^/forbidden /'; } | cxrules)
      [ -z "$r" ] || F "$f/.codex/rules/dev-flow.rules" "$r"
      r=$(jq -rf "$KIT/providers/codex/mcp.jq" "$f/.mcp.json" 2>/dev/null || true)
      [ -z "$r" ] || B "$f/.codex/config.toml" "$r"
    fi
    yq -o=json -I=0 '.local_mcp // [] | .[]' "$y" |
      while IFS= read -r r; do item --arg k mcp --arg dir "$f" --argjson m "$r"; done
  done
  return 0
}

desc() { jq -r '"\(.k) \(.p // .f // .dir // .src)" + (if .t then " -> \(.t)" elif .path then " \(.path | join(".")) = \(.v | tostring)" elif .m then " \(.m.name)" else "" end)' <<<"$1"; }

ok() { # Is the item true on disk right now?
  local i=$1 p
  case $(get "$i" .k) in
    link) p=$(get "$i" .p); [ -L "$p" ] && [ "$(readlink "$p")" = "$(get "$i" .t)" ] ;;
    file) p=$(get "$i" .p); [ -f "$p" ] && [ ! -L "$p" ] && [ "$(cat "$p")" = "$(get "$i" .c)" ] ;;
    block) p=$(get "$i" .p); [ -f "$p" ] && [ "$(blk "$p" "$(get "$i" .c)")" = "$(cat "$p")" ] ;;
    seed) [ -e "$(get "$i" .p)" ] ;;
    git) [ -e "$(get "$i" .p)/.git" ] ;;
    json) p=$(get "$i" .f); [ -f "$p" ] && jq -e --argjson i "$i" 'getpath($i.path) == $i.v' "$p" >/dev/null ;;
    arr) p=$(get "$i" .f); [ -f "$p" ] && jq -e --argjson i "$i" '(getpath($i.path) // []) | index([$i.v]) != null' "$p" >/dev/null ;;
    mcp) command -v claude >/dev/null && (cd "$(get "$i" .dir)" && claude mcp get "$(get "$i" .m.name)") >/dev/null 2>&1 ;;
    line) grep -qxF -- "$(get "$i" .l)" "$(get "$i" .f)" 2>/dev/null ;;
    cx) [ -n "$(cxclone)" ] && [[ "$(cxsrc)" == *"$(get "$i" .src)"*" $(get "$i" .ref)" ]] && grep -qF "[plugins.\"dev-flow@$NAME\"]" "$CODEX/config.toml" 2>/dev/null ;; # codex plugin list fetches remote catalogs
  esac
}

backup() { # Moves aside a file the kit is about to replace, once, and remembers it.
  local p=$1 b="$1.devflow-backup"
  { [ -e "$p" ] || [ -L "$p" ]; } || return 0
  if [ -e "$b" ] || [ -L "$b" ]; then b="$b-$(date +%s)"; fi
  mv "$p" "$b"
  st_set --arg p "$p" --arg b "$b" '.backups[$p] = $b'
  say "backed up $p -> $b"
}

restore() {
  local b
  b=$(jq -r --arg p "$1" '.backups[$p] // empty' "$STATE")
  if [ -n "$b" ] && [ ! -e "$1" ] && [ ! -L "$1" ]; then mv "$b" "$1"; say "restored $1"; fi
  st_set --arg p "$1" 'del(.backups[$p])'
}

add_mcp() { # Asks each value with the input hidden for secrets; values never pass through an agent (G38).
  local i=$1 d name e v args=() cmd=()
  name=$(get "$i" .m.name); d=$(get "$i" .dir)
  command -v claude >/dev/null || { say "claude is not on PATH: skipped the MCP $name"; return 0; }
  echo "MCP $name for $(get "$i" .org): $(get "$i" .m.purpose)" >&2
  echo "  where to get it: $(get "$i" .m.how)" >&2
  for e in $(get "$i" '.m.env // [] | .[]'); do
    printf '  %s: ' "$e" >&2
    if [ "$(jq --arg e "$e" '.m.secret // [] | index([$e]) != null' <<<"$i")" = true ]; then
      read -rs v || v=""; echo >&2
    else read -r v || v=""; fi
    [ -n "$v" ] || { say "skipped $name: $e is empty"; return 0; }
    args+=(-e "$e=$v")
  done
  while IFS= read -r v; do cmd+=("$v"); done < <(get "$i" '.m.command[]')
  (cd "$d" && claude mcp add -s local "$name" ${args[@]+"${args[@]}"} -- "${cmd[@]}") >/dev/null
}

apply() {
  local i=$1 p ref; ref=$(get "$i" '.ref // ""')
  case $(get "$i" .k) in
    link) p=$(get "$i" .p); mkdir -p "$(dirname "$p")"; backup "$p"; ln -s "$(get "$i" .t)" "$p" ;;
    file | seed) p=$(get "$i" .p); mkdir -p "$(dirname "$p")"; backup "$p"; get "$i" .c > "$p" ;;
    block) p=$(get "$i" .p); mkdir -p "$(dirname "$p")"; blk "$p" "$(get "$i" .c)" > "$p.tmp" && mv "$p.tmp" "$p" ;;
    git) git -C "$(get "$i" .p)" init -q ;;
    json) jset "$(get "$i" .f)" --argjson i "$i" 'setpath($i.path; $i.v)' ;;
    arr) jset "$(get "$i" .f)" --argjson i "$i" 'setpath($i.path; (getpath($i.path) // []) - [$i.v] + [$i.v])' ;;
    mcp) add_mcp "$i" ;;
    line) p=$(get "$i" .f); ref=$(get "$i" .l); h="[$(get "$i" '.t // ""')]"; mkdir -p "$(dirname "$p")"
      if { cat "$p" 2>/dev/null || true; } | awk -v h="$h" -v k="${ref%% *}" '/^\[/ { f = ($0 == h) } (f || h == "[]") && $1 == k { e = 1 } END { exit !e }'; then say "$p already sets ${ref%% *}: left as it is"; else { cat "$p" 2>/dev/null || true; } | awk -v h="$h" -v l="$ref" 'BEGIN { if (h == "[]") { print l; d = 1 } } { print } $0 == h && !d { print l; d = 1 } END { if (!d) printf "\n%s\n%s\n", h, l }' > "$p.tmp" && mv "$p.tmp" "$p"; fi ;;
    cx) mkdir -p "$CODEX"; [ -z "$(cxclone)" ] || [[ "$(cxsrc)" == *"$(get "$i" .src)"*" $ref" ]] || codex plugin marketplace remove "$NAME" >/dev/null # another source or branch
      { [ -n "$(cxclone)" ] || codex plugin marketplace add "$(get "$i" .src)" ${ref:+--ref "$ref"} >/dev/null; } && codex plugin add "dev-flow@$NAME" >/dev/null &&
      say "Codex: trust the kit's hooks once in /hooks" ;;
  esac
  return 0
}

# Drops the empty objects and arrays a removal leaves behind; a file left as {} is deleted below.
PRUNE='def prune($p): if ($p | length) > 0 and (getpath($p) == {} or getpath($p) == []) then delpaths([$p]) | prune($p[:-1]) else . end; '
remove() { # Undoes an item only if it is still what the kit made, then restores any backup.
  local i=$1 p
  case $(get "$i" .k) in
    link) p=$(get "$i" .p); [ "$(readlink "$p" 2>/dev/null)" = "$(get "$i" .t)" ] && rm "$p"; restore "$p" ;;
    file | seed) p=$(get "$i" .p); [ -f "$p" ] && [ "$(cat "$p")" = "$(get "$i" .c)" ] && rm "$p"; restore "$p" ;;
    block) p=$(get "$i" .p); [ ! -f "$p" ] || { blk "$p" "" > "$p.tmp" && mv "$p.tmp" "$p"; grep -q . "$p" || rm "$p"; } ;;
    git) say "kept the git repo in $(get "$i" .p): it holds the org's history" ;;
    json) p=$(get "$i" .f); [ ! -f "$p" ] || jset "$p" --argjson i "$i" "$PRUNE"'if getpath($i.path) == $i.v then delpaths([$i.path]) else . end | prune($i.path[:-1])' ;;
    arr) p=$(get "$i" .f); [ ! -f "$p" ] || jset "$p" --argjson i "$i" "$PRUNE"'if getpath($i.path) then setpath($i.path; getpath($i.path) - [$i.v]) else . end | prune($i.path)' ;;
    mcp) command -v claude >/dev/null && (cd "$(get "$i" .dir)" && claude mcp remove -s local "$(get "$i" .m.name)") >/dev/null 2>&1 ||
      say "remove the local MCP $(get "$i" .m.name) by hand" ;;
    line) p=$(get "$i" .f); [ ! -f "$p" ] || { grep -vxF -- "$(get "$i" .l)" "$p" > "$p.tmp" || true; mv "$p.tmp" "$p"; } ;;
    cx) codex plugin remove "dev-flow@$NAME" >/dev/null 2>&1; codex plugin marketplace remove "$NAME" >/dev/null 2>&1 || true ;;
  esac
  if [ -n "${p:-}" ] && [ -f "$p" ] && [ "$(jq -c . "$p" 2>/dev/null)" = "{}" ]; then rm "$p"; fi
  return 0
}

# 2. Kit: the marketplace is the clone's GitHub remote; without one, the local clone (G52, G58).
url=$(git -C "$KIT" remote get-url origin 2>/dev/null || true)
case $url in
  # Also matches SSH host aliases such as git@github.com-work:owner/repo.git.
  *github.com*[:/]*/*) repo=${url%.git}; repo=${repo##*[:/]}; o=${url%.git}; o=${o%/*}; o=${o##*[:/]}
    [ -z "${DEVFLOW_REF+x}" ] || st_set --arg r "$DEVFLOW_REF" '.ref = $r' # remembered, so a later run keeps it
    SRC=$(jq -nc --arg r "$o/$repo" --arg f "$(st .ref)" '{source: ({source: "github", repo: $r} + if $f != "" then {ref: $f} else {} end), autoUpdate: true}') ;;
  *) SRC=$(jq -nc --arg p "$KIT" '{source: {source: "directory", path: $p}}')
    [ "$MODE" = --uninstall ] || say "no GitHub remote: the marketplace is the local clone, where symlinked skills do not load (G58)" ;;
esac

if [ "$MODE" != --uninstall ]; then
  orgs
  [ ! -d "$HERDR" ] || { answer '["herdr"]' "Install the kit's Herdr layout (orgs sidebar)? (y/n)" y; answer '["free"]' "Herdr's free zone (work tied to no org) opens in which folder? (empty: Herdr's default)" ""
  ed=$(for e in "${VISUAL:-}" "${EDITOR:-}" code cursor zed subl idea; do [ -n "$e" ] && command -v "${e%% *}" >/dev/null && echo "${e%% *}"; done | awk '!s[$0]++' | paste -sd, -)
  answer '["editor"]' "Herdr's Now panel opens a ticket's review in which editor command? (found: ${ed:-none}; empty: the system's default)" "${ed%%,*}"; }
  ! command -v codex >/dev/null || answer '["codex"]' "Set up Codex too (the plugin, agents, guard, session hook and command rules)? (y/n)" y
  if [ ! -f "$SDIR/local.md" ]; then
    if [ "$MODE" = --check ]; then say "would create $SDIR/local.md"; CHANGES=$((CHANGES + 1))
    else cp "$KIT/plugins/dev-flow/templates/local.md" "$SDIR/local.md"; say "created $SDIR/local.md: describe this machine there"; fi
  fi
fi

# 4 and 5. Prune what the kit no longer wants, then apply what is missing (tokens are asked here).
DES=$(mktemp); trap 'rm -f "$DES"' EXIT
desired > "$DES"
while IFS= read -r i <&3; do
  [ -n "$i" ] || continue
  grep -qxF -- "$i" "$DES" && continue
  [[ $i == *'"k":"cx"'* ]] && grep -q '"k":"cx"' "$DES" && continue # replaced in one step by apply: this may be the copy that runs (G107)
  CHANGES=$((CHANGES + 1)); say "remove: $(desc "$i")"
  [ "$MODE" = --check ] || remove "$i"
done 3< <(jq -c '.managed[]' "$STATE")
while IFS= read -r i <&3; do
  ok "$i" && continue
  o=$(get "$i" .org); [ -z "$o" ] || [ -d "$(st ".orgs[\"$o\"].folder")" ] || continue # a vanished org folder is never recreated (G100)
  CHANGES=$((CHANGES + 1)); say "apply: $(desc "$i")"
  [ "$MODE" = --check ] || apply "$i"
done 3< "$DES"
[ "$MODE" = --uninstall ] || for o in $(jq -r '.orgs | to_entries[] | select(.value.git == "y") | .key' "$STATE"); do
  f=$(st ".orgs[\"$o\"].folder"); if valid "$f/.claude/org.yaml"; then first_commit "$o" "$f"; fi
done

# What changed in the kit since this machine last applied it (G66).
total=$(grep -c '^[-*] ' "$KIT/CHANGELOG.md" || true); seen=$(st .changelog) # empty on a first install
if [ -n "$seen" ] && [ "$total" -gt "$seen" ] && [ "$MODE" != --uninstall ]; then
  echo "Changes since the last install:" >&2; grep '^[-*] ' "$KIT/CHANGELOG.md" | head -n $((total - seen)) | sed 's/^/  /' >&2
  [ "$MODE" = --check ] && CHANGES=$((CHANGES + 1))
fi

# 6. Summary, and the offer to document the repos of the orgs added now.
case $MODE in
  --check) if [ "$CHANGES" -eq 0 ]; then echo "Nothing to change."; else echo "$CHANGES change(s) to apply: run install.sh."; fi
    [ "$CHANGES" -eq 0 ] ;;
  --uninstall)
    if command -v claude >/dev/null; then claude plugin marketplace remove "$NAME" >/dev/null 2>&1 || true; fi
    rm -f "$STATE"; echo "Uninstalled. $SDIR/local.md is kept." ;;
  *) st_set --slurpfile d "$DES" --argjson n "$total" '.managed = $d | .changelog = $n'
    if [ "$CHANGES" -eq 0 ]; then echo "Nothing to change."; else echo "Applied $CHANGES change(s)."; fi
    for o in $(jq -r '.orgs | keys[]' "$STATE"); do
      f=$(st ".orgs[\"$o\"].folder")
      if valid "$f/.claude/org.yaml"; then echo "  $o: applied ($f)"; else echo "  $o: not onboarded yet"; fi
    done
    for o in ${NEW_ORGS[@]+"${NEW_ORGS[@]}"}; do
      f=$(st ".orgs[\"$o\"].folder"); r=()
      while IFS= read -r d; do r+=("${d%/.git}"); done < <(find "$f" -mindepth 2 -maxdepth 3 -name .git -prune)
      [ ${#r[@]} -gt 0 ] && valid "$f/.claude/org.yaml" || continue
      [ "$(prompt "Document the ${#r[@]} repos of $o now (about 10 min each)? (y/n)" n)" = y ] || continue
      for d in "${r[@]}"; do onboard "$o" "$d" repo; done
    done ;;
esac
