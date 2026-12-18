#!/usr/bin/env bash
# The guard's cases (G85), run by CI: each command must be blocked (2) or allowed (0).
set -uo pipefail
guard=$(cd "$(dirname "$0")/../.." && pwd)/plugins/dev-flow/hooks/guard.sh
t=$(mktemp -d); trap 'rm -rf "$t"' EXIT
export GIT_CONFIG_GLOBAL=$t/gitconfig GIT_CONFIG_NOSYSTEM=1
FAIL=0 mark='D''F:' dot='.en''v'
run() { # expected exit, command, optional folder
  jq -n --arg c "$2" --arg d "${3:-$t/repo}" '{tool_input: {command: $c}, cwd: $d}' | bash "$guard" >/dev/null 2>&1
  local got=$?; [ "$got" = "$1" ] || { echo "guard: expected $1, got $got: $2"; FAIL=1; }
}
git init -q --bare -b main "$t/origin.git" && git clone -q "$t/origin.git" "$t/repo" 2>/dev/null && cd "$t/repo" || exit 1
git config user.email ci@example.com && git config user.name ci
echo a > a.txt && git add a.txt && git commit -qm init && git push -q origin main && git remote set-head origin main

# Secret files: printing one is refused; templates and copies into a worktree are fine.
run 2 "cat $dot"; run 2 "grep KEY $dot.local"; run 2 "head ~/.ssh/id_ed25519"; run 2 "ls ~/.claude.json"; run 2 "git diff -- $dot"; run 2 "git diff --stat -p -- $dot"; run 2 "git commit -m \"\$(cat $dot)\""; run 2 "echo $dot | xargs cat"; run 2 $'bash <<EOF\ncat '"$dot"$'\nEOF'; run 2 "cat ~/.cache/dev-flow-kit/browser/o/s/chrome/Cookies"; run 2 "cat $dot | grep KEY"; run 2 "ls | grep -f $dot"; run 2 "grep KEY $dot | head -1"; run 2 "jq . $dot"; run 2 "jq -n --rawfile s '$dot' '\$s | length'"; run 2 "yq -n 'load_str(\"$dot\") | length'"; run 2 "bash -c 'cat $dot' | jq '. | length'"
run 0 "cat $dot.example"; run 0 "cp ../base/$dot $dot"; run 0 "ls -la"; run 0 "git add $dot.development a.txt && git diff --cached --stat"; run 0 $'git commit -F - <<\'EOF\'\nfix: load environment files\n\nthe diff of '"$dot"$' handling\nEOF\ngit status'; run 0 "rg -n sentry -g '!$dot*' ."; run 0 "git diff -- . ':(exclude)$dot*'"; run 0 "ls -a | rg '^\\$dot' | head -3"; run 0 "grep -rn x --exclude=$dot* ."; run 0 "jq -c 'del($dot?) | with_entries(select(.key | test(\"a\";\"i\")))' s.json"

# Force-push and skipped hooks are refused, also where a deny rule misses them (git -C <dir>).
run 2 "git push origin main --force"; run 2 "git push -f"; run 2 "git -C $t/repo push --force"; run 2 "git commit --no-verify -m x"; run 0 "git push --follow-tags"

# Commits: a review comment, a leak and a repo with no identity are refused.
echo "x = 1  # $mark rename" > b.py && git add b.py
run 2 "git commit -m wip"; run 2 "git -C $t/repo commit -m wip" /
git rm -q --cached b.py && rm b.py
key="ghp_$(LC_ALL=C tr -dc 'A-Za-z0-9' < /dev/urandom | head -c 36)"
printf 'token = "%s"\n' "$key" > c.txt && git add c.txt
if command -v gitleaks >/dev/null; then run 2 "git commit -m leak"; fi
git rm -q --cached c.txt && rm c.txt
echo b > a.txt && git add a.txt && run 0 "git commit -m ok"
git init -q "$t/anon" && run 2 "git commit -m x" "$t/anon"

# Push and merge while the branch holds a review comment, then after it is resolved.
git switch -qc feat && echo "// $mark split" > d.js && git add d.js && git commit -qm d
run 2 "git push -u origin feat"; run 2 "bkt pr merge 7"
# The repo named through a variable or a relative cd is checked too; a folder with no repo, or a PR diff gh cannot read, is refused.
export WT=$t; run 2 "cd \$WT/repo && git push -u origin feat" /; run 2 "cd \${WT}/anon && git commit -m x" /; run 2 "cd repo && git push" "$t"
run 2 "git push" "$t"; run 2 "gh pr merge 7"
git rm -q d.js && git commit -qm resolved && run 0 "git push -u origin feat"

[ "$FAIL" -eq 0 ] && echo "guard tests: passed"
exit "$FAIL"
