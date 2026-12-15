#!/usr/bin/env bash
# Builds a fake org in the eval workspace from the case's fixture (G80); run by `claude plugin eval --scaffold`.
# Usage: scaffold.sh <fixture> [configured], from each case's own scaffold.sh, in the eval workspace.
# "configured" also copies expected.org.yaml to .claude/org.yaml; a commit entry "tag:<name>" tags instead.
set -euo pipefail
fx=$(cd "$(dirname "$0")/orgs/$1" && pwd -P); m=$fx/manifest.yaml; base=$(yq .base "$m")
put() { mkdir -p "$1/$(dirname "$2")"; printf '%s' "$3" > "$1/$2"; }
for i in $(seq 0 $(($(yq '.repos | length' "$m") - 1))); do
  r=$(yq ".repos[$i].name" "$m"); git init -q -b "$base" "$r"
  git -C "$r" config user.email dev@example.com; git -C "$r" config user.name dev
  yq -o=json ".repos[$i].files // {}" "$m" | jq -r 'keys[]' | while IFS= read -r f; do put "$r" "$f" "$(yq ".repos[$i].files[\"$f\"]" "$m")"; done
  git -C "$r" add -A; git -C "$r" commit -qm "chore: start"
  yq ".repos[$i].commits // [] | .[]" "$m" | while IFS= read -r c; do
    case $c in tag:*) git -C "$r" tag "${c#tag:}" ;; *) git -C "$r" commit -q --allow-empty -m "$c" ;; esac
  done
  u=$(yq ".repos[$i].remote // \"\"" "$m")
  if [ -n "$u" ]; then
    git -C "$r" remote add origin "$u"; git -C "$r" update-ref "refs/remotes/origin/$base" HEAD
    git -C "$r" symbolic-ref refs/remotes/origin/HEAD "refs/remotes/origin/$base"
  fi
done
# Worktrees under ./worktrees/<ticket>/<repo>: files left uncommitted unless `commit` is set; `merged` merges into the base.
yq -o=json -I=0 '.worktrees // [] | .[]' "$m" | while IFS= read -r w; do
  t=$(jq -r .ticket <<<"$w"); r=$(jq -r .repo <<<"$w"); b=$(jq -r .branch <<<"$w"); p=worktrees/$t/$r
  git -C "$r" worktree add -q "../$p" -b "$b"
  jq -r '.files // {} | keys[]' <<<"$w" | while IFS= read -r f; do put "$p" "$f" "$(jq -r --arg f "$f" '.files[$f]' <<<"$w")"; done
  c=$(jq -r '.commit // ""' <<<"$w"); [ -z "$c" ] || { git -C "$p" add -A; git -C "$p" commit -qm "$c"; }
  [ "$(jq -r '.merged // false' <<<"$w")" != true ] || git -C "$r" merge -q --no-ff -m "Merge $b" "$b"
done
if [ "${2:-}" = configured ]; then mkdir -p .claude; cp "$fx/expected.org.yaml" .claude/org.yaml; fi
if [ -d "$fx/tickets" ]; then mkdir -p .tickets; cp "$fx"/tickets/*.md .tickets/; fi
