#!/usr/bin/env bash
# PreToolUse guard for Bash (G10): only what permission rules cannot express. Exit 2 blocks the
# command and tells Claude why. Refuses: a command that reads secrets (.env files, ~/.ssh, ~/.aws,
# ~/.claude.json); a commit with no repo identity, with a review comment left or with a leak; a push
# or merge whose change still has a review comment.
set -uo pipefail
input=$(cat)
cmd=$(jq -r '.tool_input.command // empty | if type == "array" then join(" ") else . end' <<<"$input") # Codex may send an array
dir=$(jq -r '.cwd // empty' <<<"$input")
[ -n "$cmd" ] || exit 0
no() { echo "dev-flow guard: $*" >&2; exit 2; }

# The review marker, split so this file does not match itself (G19).
mark='(//|#|/\*|<!--|--|;|\*)[[:space:]]*D''F:'
left() { grep -E "^\+" | grep -vE '^\+\+\+ ' | grep -qE "$mark"; }

# Secrets, per command (G24, G118): split on ; && || and new lines, never a pipe. Templates, copies into a worktree (G14), git add, git commit and a diff of names or counts, an exclusion and a grep or rg filter on a pipe pass (G124); a heredoc fed to a commit or a PR is text.
case $cmd in *.claude.json*) no "the home folder's .claude.json holds local MCP tokens and is never touched (G38)" ;; esac
readers='(^|[;&|(`[:space:]])((cat|less|more|head|tail|bat|grep|rg|sed|awk|strings|xxd|od|base64|source|diff|jq|yq|printenv|env)([[:space:]]|$)|\.[[:space:]])'; gitc='git([[:space:]]+-C[[:space:]]+[^[:space:]]+)?[[:space:]]+' nl=$'\n'; quiet="^[[:space:](]*${gitc}(add|commit|diff[[:space:]].*--(stat|numstat|name-only|name-status|shortstat))([[:space:]]|$)"
# A jq or yq program in single quotes right after its flags, holding jq syntax ('del(.env?) | keys'), is no file unless it loads one; it goes before the line is split, as it may hold a ;.
prog="s/((^|[|[:space:](])(jq|yq)([[:space:]]+-[^[:space:]'\"]+)*)[[:space:]]+'[^']*[][|(){};?,[:space:]][^']*'/\1 _/g"
chk() { local s; s=$(sed -E -e 's/\.env\.(example|sample|template|dist)//g' -e "s/(-g|--glob)[= ]+['\"]?![^[:space:]'\"]*['\"]?|--exclude(-dir)?=['\"]?[^[:space:]'\"]*['\"]?|['\"]?:(\((top,)?exclude\)|!)[^[:space:]'\"]*['\"]?//g" -e "s/[|][[:space:]]*(grep|rg)(([[:space:]]+-[a-eg-zA-Z]+)*)[[:space:]]+('[^']*'|\"[^\"]*\"|[^[:space:]|'\"]+)[[:space:]]*([|]|$)/|\5/g" <<<"$1"); [[ $s =~ $quiet ]] && ! [[ $s =~ (\$\(|\`|[[:space:]](-p|--patch|-u|-U[0-9]*|--patch-with-stat)([[:space:]]|$)) ]] && return; [[ $s =~ $readers ]] && [[ $s =~ (\.env([^[:alnum:]_-]|$)|\.ssh/|\.aws/|agents-dev-flow-kit/browser/) ]] && no "that command would print a secret file (.env, ~/.ssh, ~/.aws, a browser login profile); refer to keys by name (G24)"; }
while IFS= read -r line; do if [ -n "${end:-}" ]; then [ "${line#"${line%%[![:space:]]*}"}" = "$end" ] && end=""; continue; fi
  [[ $line =~ (${gitc}commit|gh[[:space:]]+(pr|issue)[[:space:]]+(create|edit|comment)).*\<\<-?[[:space:]]*[\'\"]?([A-Za-z_][A-Za-z0-9_]*) ]] && end=${BASH_REMATCH[5]}; s=$line; [[ $s =~ (load|include|import) ]] || s=$(sed -E "$prog" <<<"$s"); s=${s//&&/$nl}; s=${s//||/$nl}; while IFS= read -r x; do chk "$x"; done <<<"${s//;/$nl}"
done <<<"$cmd"

# The repo the command works in: git -C <path>, a leading cd <path>, or the session's folder.
if [[ $cmd =~ git[[:space:]]+-C[[:space:]]+\"?([^\"[:space:]]+) ]]; then dir=${BASH_REMATCH[1]}
elif [[ $cmd =~ ^cd[[:space:]]+\"?([^\"[:space:]\&\;]+) ]]; then dir=${BASH_REMATCH[1]}; fi
dir=${dir/#\~/$HOME}
g() { git -C "$dir" "$@" 2>/dev/null; }
base() { # The branch the work merges into: the org's git.base when this repo has it, else the remote's default, else main.
  local b; b=$([ -f "${DEVFLOW_ORG_CONFIG:-}" ] && yq '.git.base // ""' "$DEVFLOW_ORG_CONFIG" 2>/dev/null)
  if [ -n "$b" ] && g rev-parse -q --verify "origin/$b" >/dev/null; then echo "origin/$b"; return; fi
  b=$(g rev-parse --abbrev-ref origin/HEAD) || b=origin/main
  echo "$b"
}

if [[ $cmd =~ git([[:space:]]+-C[[:space:]]+[^[:space:]]+)?[[:space:]]+commit([[:space:]]|$) ]]; then
  [ -n "$(g config user.email)" ] ||
    no "this repo has no user.email; ask the user which identity to commit with, never let git invent one"
  g diff --cached | left && no "the staged change still has a review comment; resolve every one first (G19)"
  if command -v gitleaks >/dev/null; then
    (cd "$dir" && gitleaks git --staged --no-banner >/dev/null 2>&1) ||
      no "gitleaks found a secret in the staged change; run gitleaks git --staged -v to see it"
  fi
fi

# Deny rules say this for Claude Code; Codex rules are prefixes and cannot (G104).
[[ $cmd =~ git[[:space:]].*--no-verify ]] && no "hooks are never skipped with --no-verify"
if [[ $cmd =~ git([[:space:]]+-C[[:space:]]+[^[:space:]]+)?[[:space:]]+push([[:space:]]|$) ]]; then
  [[ $cmd =~ [[:space:]](--force|-f|--force-with-lease)([[:space:]=]|$) ]] && no "force-push is never allowed; push a new commit instead"
  g diff "$(base)...HEAD" | left && no "the branch still has a review comment against $(base); resolve them first (G19)"
fi

if [[ $cmd =~ gh[[:space:]]+pr[[:space:]]+merge([[:space:]]+([^-][^[:space:]]*))? ]]; then
  (cd "$dir" && gh pr diff ${BASH_REMATCH[2]:+"${BASH_REMATCH[2]}"} 2>/dev/null) | left &&
    no "the PR still has a review comment; resolve them before the merge (G19)"
elif [[ $cmd =~ bkt[[:space:]].*pr[[:space:]]+merge ]]; then
  g diff "$(base)...HEAD" | left && no "the branch still has a review comment; resolve them before the merge (G19)"
fi
exit 0
