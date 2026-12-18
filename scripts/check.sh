#!/usr/bin/env bash
# The kit's checks (G67, G82), run by the pre-commit hook (--staged) and by CI (whole history).
#   scripts/check.sh [--staged]
# Names come from outside the repo: $DEVFLOW_DENYLIST (one word per line), the org names in the
# installer's state and the git author names, so the check itself names no one.
set -uo pipefail
cd "$(dirname "$0")/.." || exit 1
FAIL=0
bad() { echo "check: $*" >&2; FAIL=1; }
need() { command -v "$1" >/dev/null || bad "needs $1 on PATH"; }
for t in shellcheck jq yq check-jsonschema gitleaks git; do need "$t"; done

FILES=() SCRIPTS=() ORGS=() LINKS=()
while IFS= read -r f; do
  if [ -L "$f" ]; then LINKS+=("$f"); elif [ -f "$f" ]; then FILES+=("$f"); fi
done < <(git ls-files -co --exclude-standard)
while IFS= read -r f; do SCRIPTS+=("$f"); done < <(printf '%s\n' "${FILES[@]}" | grep -E '\.sh$|^\.githooks/' | grep -v '^herdr/')

# Shell: shellcheck, and the line budgets of eval scaffolds and CI tests (G87, G92). Scripts and Herdr mods have none (G127): their size is shown.
[ ${#SCRIPTS[@]} -eq 0 ] || shellcheck -S warning "${SCRIPTS[@]}" || bad "shellcheck failed"
lines() { printf '%s\n' "${SCRIPTS[@]}" | grep -E "$@" | tr '\n' '\0' | xargs -0 cat /dev/null | wc -l; }
n=$(lines -v '/evals/|^\.github/scripts/')
[ "$(lines '/evals/')" -lt 100 ] || bad "eval scaffolds are over their budget of 100 lines"
[ "$(lines '^\.github/scripts/')" -lt 150 ] || bad "CI test scripts are over their budget of 150 lines"
h=$(printf '%s\n' "${FILES[@]}" | grep '^herdr/' | grep -v '\.gitkeep$' | tr '\n' '\0' | xargs -0 cat /dev/null | wc -l)
echo "check: scripts have $n lines, herdr mods $h"

# Parse every JSON and YAML file, and every skill's and agent's frontmatter; validate the schema and every org.yaml (G81).
for f in "${FILES[@]}"; do
  case $f in
    *.json) jq empty "$f" 2>/dev/null || bad "$f is not valid JSON" ;;
    *.yaml | *.yml) yq 'true' "$f" >/dev/null 2>&1 || bad "$f is not valid YAML" ;;
    plugins/dev-flow/skills/*/SKILL.md | plugins/dev-flow/agents/*.md) fm=$(yq --front-matter=extract '(.name // "") + "|" + (.description // "")' "$f" 2>/dev/null)
      [[ $? -eq 0 && $fm != "|"* && $fm != *"|" && ${#fm} -lt 1500 ]] || bad "$f needs a frontmatter that parses, with a name and a description under 1,536 characters"
      [ "$(wc -c < "$f")" -lt 20000 ] || bad "$f is 20000 bytes or more (compaction keeps about 5,000 tokens of a skill): move detail to a file read at its step" ;;
  esac
done
check-jsonschema -q --check-metaschema plugins/dev-flow/schema/org.schema.json || bad "the org schema is not valid"
while IFS= read -r f; do ORGS+=("$f"); done < <(printf '%s\n' "${FILES[@]}" | grep -E '(^|/)(expected\.)?org\.yaml$')
[ ${#ORGS[@]} -eq 0 ] || check-jsonschema -q --schemafile plugins/dev-flow/schema/org.schema.json "${ORGS[@]}" || bad "an org.yaml fails the schema"

# Every symlink resolves to a file inside the repo (G58).
root=$(pwd -P)
for l in ${LINKS[@]+"${LINKS[@]}"}; do
  t=$(r=$(readlink "$l") && cd "$(dirname "$l")" && realpath "$r" 2>/dev/null) || { bad "$l is a broken link"; continue; }
  [[ $t == "$root"/* ]] || bad "$l points outside the repo"
done

# No names, machine paths or emails anywhere in the repo (G71, G82).
words=$(mktemp); trap 'rm -f "$words"' EXIT
{ [ -f "${DEVFLOW_DENYLIST:-$HOME/.config/dev-flow-kit/denylist.txt}" ] && cat "${DEVFLOW_DENYLIST:-$HOME/.config/dev-flow-kit/denylist.txt}"
  state=${XDG_CONFIG_HOME:-$HOME/.config}/dev-flow-kit/state.json
  [ -f "$state" ] && jq -r '.orgs | keys[]' "$state"
  git log --format='%an' 2>/dev/null; git config user.name
} | tr ' ' '\n' | sed 's/[[:space:]]//g' | awk 'length($0) >= 3' | sort -u > "$words"
if [ -s "$words" ]; then
  # The repo's own GitHub address (owner/name) is public and may appear, so it is taken out before the check, with its old name (the changelog's links).
  slug=$(git remote get-url origin 2>/dev/null | sed -E 's#\.git$##; s#.*[:/]([^/]+/[^/]+)$#\1#')
  grep -nIiwF -f "$words" -- "${FILES[@]}" | sed "s#${slug:-^\$}##g; s#${slug%%/*}/agents-dev-flow-kit##g" | grep -iwF -f "$words" && bad "a name from the denylist, the state or the git authors is in the repo"
fi
grep -nIE '/(Users|home)/[A-Za-z0-9._-]+' -- "${FILES[@]}" && bad "a machine path is in the repo"
grep -nIoE '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}' -- "${FILES[@]}" | grep -viE ':(git@|noreply|[^@]*@users\.noreply\.github\.com|[^@]*@example\.)' &&
  bad "an email address is in the repo"

# Secrets: the staged change before a commit, the whole history otherwise.
if [ "${1:-}" = --staged ]; then gitleaks git --staged --no-banner -v >/dev/null || bad "gitleaks found a secret in the staged change"
else gitleaks git --no-banner >/dev/null 2>&1 || bad "gitleaks found a secret in the history (run: gitleaks git -v)"; fi
if [ -d .github/workflows ] && command -v actionlint >/dev/null; then actionlint || bad "actionlint failed"; fi

[ "$FAIL" -eq 0 ] && echo "check: all passed"
exit "$FAIL"
