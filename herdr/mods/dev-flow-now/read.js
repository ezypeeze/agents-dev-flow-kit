// What the Now panel reads, as shell and jq programs (G128): no Herdr import, so they can be run on their own.

// The session file of the agent in a terminal: Claude Code writes `sessions/<pid>.json` with the session id.
// $1 the terminal's foreground pid.
export const FIND = `c=\${CLAUDE_CONFIG_DIR:-$HOME/.claude}
for p in "$1" $(pgrep -P "$1" 2>/dev/null); do
  [ -f "$c/sessions/$p.json" ] || continue
  id=$(jq -r .sessionId "$c/sessions/$p.json") && ls "$c"/projects/*/"$id.jsonl" 2>/dev/null | head -1 && exit 0
done
exit 0`;

// One JSON summary of a session file, or {"same":true} when its size has not changed. $1 file, $2 size seen last,
// $3 the jq program. A long transcript runs to megabytes, mostly API requests, so it is filtered with grep to the lines
// that matter: the calls, background jobs, their ends, the session's name, stage commands and PR links, then its last
// answer and last text (a grep can also catch an older answer that quotes a word above, so answers are ordered by
// time); the ids of finished calls go in as $done.
export const SUM = `s=$(wc -c < "$1" | tr -d ' '); [ "$s" != "$2" ] || { echo '{"same":true}'; exit 0; }
{ grep -F -e '"type":"call-started"' -e '"type":"custom-title"' -e '"type":"pr-link"' -e '<command-name>/dev-flow:' -e backgroundTaskId -e '"isAsync":true' -e '<task-id>' "$1" | grep -v '^{"type":"api-request'
  grep -F '"type":"assistant"' "$1" | tail -1; grep -F '"type":"assistant"' "$1" | grep -F '"type":"text"' | tail -1; } |
  jq -nRc --argjson size "$s" --arg done "$(grep -o '"tool_use_id":"[^"]*"' "$1" | sort -u)" "$3"`;

const SHORT = `def short: tostring | gsub("\\\\s+"; " ") | .[0:200];`;

export const CLAUDE = `${SHORT}
[inputs | fromjson?] as $e
| ($e | map(select(.type == "assistant")) | sort_by(.timestamp)) as $as | ($as | last) as $a
| ([$done | scan("tool_use_id.{3}([A-Za-z0-9_]+)") | .[0]]) as $done
| ($e | map(select(.type == "call-started") | {ts: .timestamp, id: .toolUseId, name, input,
    text: (.input | (.command? // .description? // .file_path? // .skill? // .pattern? // .prompt? // .) | short)})) as $calls
| ($e | map(select(.type == "queue-operation" and .operation == "enqueue") | .content | strings | select(test("<task-id>"))
    | {id: capture("<task-id>(?<i>[^<]+)</task-id>").i, status: ((capture("<status>(?<s>[^<]+)</status>").s)? // "completed")})) as $ends
| ($e | map(select(.type == "user" and (.toolUseResult | type) == "object") | .timestamp as $at | .toolUseResult as $r
    | (.message.content | if type == "array" then (.[0].tool_use_id? // "") else "" end) as $tu
    | ($calls | map(select(.id == $tu)) | first) as $c
    | if $r.backgroundTaskId then {id: $r.backgroundTaskId, kind: "shell", out: $r.backgroundOutputPath, name: ($c.input.description? // $c.text // "command"), ts: ($c.ts // $at)}
      elif ($r.agentId and $r.isAsync) then {id: $r.agentId, kind: "agent", name: ($r.description // "subagent"), ts: ($c.ts // $at)}
      else empty end)) as $bg
| ($ends + ($calls | map(select(.name == "TaskStop" or .name == "KillShell") | {id: (.input.task_id? // .input.shell_id?), status: "killed"}))) as $ends
| ($calls | unique_by(.id) | sort_by(.ts)) as $calls
| ($calls | map(select(.id as $i | $done | index($i) | not)) | last) as $now
| ($e | map(select(.type == "user" and (.message.content | type) == "string") | {ts: .timestamp}
    + ((.message.content | capture("<command-name>/(?<skill>dev-flow:[a-z-]+)</command-name>[^<]*<command-args>(?<args>[^<]*)"))? // empty))) as $typed
| ($typed + ($calls | map(select(.name == "Skill") | {ts, skill: (.input.skill? // ""), args: (.input.args? // "")}))
    | map(select(.skill | test("^dev-flow:(define|plan|build|wide-build|review|environment|handoff|release|done)$"))
      | . + {key: (.args | split(" ") | .[0] // "")} | select(.key | test("^[A-Z][A-Z0-9]*-[0-9]+$")))
    | sort_by(.ts) | last | .key?) as $key
| {size: $size, model: $a.message.model, effort: $a.effort, key: $key,
   name: ($e | map(select(.type == "custom-title") | .customTitle) | last),
   now: ($now | if . then del(.input) else null end),
   ask: (if $now.name == "AskUserQuestion" then $now.input.questions[0].question elif $now.name == "ExitPlanMode" then "Approve the plan?" else null end),
   last: ($as | map(.message.content | arrays | map(select(.type == "text") | .text) | join("\\n")) | map(select(length > 0)) | last // "" | .[-400:]),
   pr: ($e | map(select(.type == "pr-link")) | last | if . then {url: .prUrl, n: .prNumber, repo: .prRepository} else null end),
   docs: ($calls | map(select((.name == "Write" or .name == "Edit" or .name == "MultiEdit") and ((.input.file_path? // "") | endswith(".md"))
       and ((.input.file_path | split("/") | .[-2]) != ".tickets")) | {path: .input.file_path, ts})
     | reverse | unique_by(.path) | sort_by(.ts) | .[-4:] | reverse),
   recent: ($calls | .[-6:] | reverse | map(del(.input))),
   bg: ($bg | unique_by(.id) | sort_by(.ts) | .[-6:] | map(.id as $i | . + {status: (($ends | map(select(.id == $i)) | last | .status) // "running")}))}`;

// The ticket of a key in an org: its front matter, criteria and stages, and the build ledger's last word per slice.
// $1 org folder, $2 its worktrees root, $3 the key.
export const TICKET = `cd "$1" 2>/dev/null && f=.tickets/$3.md && [ -f "$f" ] || exit 0
m=$(yq --front-matter=extract -o=json -I0 '{"title": .title, "status": .status}' "$f" 2>/dev/null) && [[ $m == {* ]] || m='{}'
st=$(yq -o=json -I0 '[.stages[] | {"id": .id, "status": .status, "skill": .skill}]' .claude/org.yaml 2>/dev/null) && [[ $st == "["* ]] || st='[]'
cr=$(grep -E '^- \\[[ xX]\\] C[0-9]+ ' "$f" | head -20 | jq -Rsc '[split("\\n")[] | select(length > 0)
  | capture("^- \\\\[(?<x>.)\\\\] (?<id>C[0-9]+) (?<text>.*)$") | {id, ok: (.x != " "), text: (.text | sub(" Proof:.*$"; "") | .[0:140])}]')
sl=$( { grep -E '^- Slice ' "$2/$3/progress.md" 2>/dev/null || true; } | jq -Rsc '[split("\\n")[] | select(length > 0)
  | capture("^- Slice (?<s>[^:]+): (?<w>[a-z0-9 /]+)") | {slice: .s, word: (.w | sub(" +$"; ""))}] | group_by(.slice) | map(last)')
jq -nc --argjson m "$m" --argjson st "$st" --argjson cr "\${cr:-[]}" --argjson sl "\${sl:-[]}" --arg k "$3" '$m + {key: $k, stages: $st, criteria: $cr, slices: $sl}'`;

// The work on disk, one tab-separated line each: B branch; F repo, lines added, removed, path (uncommitted changes:
// builders leave theirs for the user's review, G45); D a review comment (DF: after a comment token, G19) in a changed file, as repo/path:line and its text;
// P a proof and its last line; M a mock; W when the worktree exists. $1 the ticket's folder (.tickets/<KEY>, mocks/ and proofs/), $2 the ticket's
// worktree (one checkout per repo), $3 the session's folder when there is no worktree.
export const WORK = `roots=()
if [ -d "$2" ]; then printf 'W\n'; for r in "$2"/*/; do [ -e "$r.git" ] && roots+=("\${r%/}"); done
elif r=$(git -C "$3" rev-parse --show-toplevel 2>/dev/null); then roots+=("$r"); fi
[ \${#roots[@]} -gt 0 ] && printf 'B\\t%s\\n' "$(git -C "\${roots[0]}" branch --show-current 2>/dev/null)"
for r in "\${roots[@]}"; do n=\${r##*/}
  { git -C "$r" diff --numstat HEAD 2>/dev/null; git -C "$r" ls-files --others --exclude-standard 2>/dev/null | sed 's/^/-\\t-\\t/'; } | head -40 |
  while IFS=$'\\t' read -r a d p; do printf 'F\\t%s\\t%s\\t%s\\t%s\\n' "$n" "$a" "$d" "$p"
    [ -f "$r/$p" ] && grep -nE '(//|#|--|/[*]|<!--|;) ?DF:' "$r/$p" 2>/dev/null | head -5 | while IFS=: read -r l t; do printf 'D\\t%s/%s:%s\\t%s\\n' "$n" "$p" "$l" "$(printf %s "$t" | cut -c1-120)"; done
  done
done
for p in "$1"/proofs/* "$2"/proof*.log; do [ -f "$p" ] || continue
  case $p in *.log|*.txt|*.md|*.json) t=$(grep -v '^[[:space:]]*$' "$p" | tail -1 | tr -d '\\033' | sed 's/\\[[0-9;]*[A-Za-z]//g' | cut -c1-120) ;; *) t= ;; esac; printf 'P\\t%s\\t%s\\n' "$p" "$t"; done | head -12
for p in "$1"/mocks/*; do [ -f "$p" ] && printf 'M\\t%s\\n' "$p"; done | head -8
exit 0`;

// Output tokens per model in a Claude Code session, each answer counted once (its lines share the message id).
export const USAGE = `grep -F '"type":"assistant"' "$1" | jq -nRc '[inputs | fromjson? | {id: .message.id, m: .message.model, o: (.message.usage.output_tokens // 0)}]
  | unique_by(.id) | group_by(.m) | map({model: .[0].m, out: (map(.o) | add)}) | sort_by(-.out)'`;

// The last lines of each running job's output file, after a line "@@<file>".
export const TAILS = `for f; do printf '@@%s\\n' "$f"; tail -n 4 "$f" 2>/dev/null | cut -c1-160; done`;

// Opens a file or folder with the system's handler, or with the editor the user chose ($2).
export const OPEN = `if [ -n "$2" ]; then exec "$2" "$1"; elif [ "$(uname)" = Darwin ]; then exec open "$1"; else exec xdg-open "$1"; fi`;
