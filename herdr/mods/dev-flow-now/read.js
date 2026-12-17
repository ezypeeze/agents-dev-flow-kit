// What the Now panel reads, as shell and jq programs (G128): no Herdr import, so they can be run on their own.

// A long session's file runs to megabytes, mostly API requests: Claude Code's is filtered with grep to the small lines
// that matter; Codex's is read from its end.
// ponytail: a Codex call older than the rollout's last 3 MB is not seen; filter it like Claude Code's if that shows.
const TAIL = 3000000;

// The session file of the agent in a terminal: Claude Code writes `sessions/<pid>.json` with the session id; Codex keeps
// its rollout open, so its process names it. $1 claude|codex, $2 the terminal's foreground pid.
export const FIND = `c=\${CLAUDE_CONFIG_DIR:-$HOME/.claude}
for p in "$2" $(pgrep -P "$2" 2>/dev/null); do
  if [ "$1" = codex ]; then
    { lsof -p "$p" -Fn 2>/dev/null | sed -n 's/^n//p'; ls -l "/proc/$p/fd" 2>/dev/null | sed 's/.* -> //'; } | grep -m1 '/sessions/.*rollout-.*[.]jsonl$' && exit 0
  elif [ -f "$c/sessions/$p.json" ]; then
    id=$(jq -r .sessionId "$c/sessions/$p.json") && ls "$c"/projects/*/"$id.jsonl" 2>/dev/null | head -1 && exit 0
  fi
done
exit 0`;

// One JSON summary of a session file, or {"same":true} when its size has not changed. $1 file, $2 size seen last,
// $3 claude|codex, $4 the jq program. For Claude Code: the calls, background jobs, their ends and the session's name,
// then its last answer; the ids of finished calls go in as $done.
export const SUM = `s=$(wc -c < "$1" | tr -d ' '); [ "$s" != "$2" ] || { echo '{"same":true}'; exit 0; }
if [ "$3" = codex ]; then tail -c ${TAIL} "$1" | jq -nRc --argjson size "$s" --arg done "" "$4"; exit; fi
{ grep -F -e '"type":"call-started"' -e '"type":"custom-title"' -e backgroundTaskId -e '"isAsync":true' -e '<task-id>' "$1" | grep -v '^{"type":"api-request'
  grep -F '"type":"assistant"' "$1" | tail -1; } | jq -nRc --argjson size "$s" --arg done "$(grep -o '"tool_use_id":"[^"]*"' "$1" | sort -u)" "$4"`;

const SHORT = `def short: tostring | gsub("\\\\s+"; " ") | .[0:200];`;

export const CLAUDE = `${SHORT}
[inputs | fromjson?] as $e
| ($e | map(select(.type == "assistant")) | last) as $a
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
| ($calls | unique_by(.id) | sort_by(.ts)) as $calls
| ($calls | map(select(.id as $i | $done | index($i) | not)) | last) as $now
| {size: $size, model: $a.message.model, effort: $a.effort,
   name: ($e | map(select(.type == "custom-title") | .customTitle) | last),
   now: ($now | if . then del(.input) else null end),
   ask: (if $now.name == "AskUserQuestion" then $now.input.questions[0].question elif $now.name == "ExitPlanMode" then "Approve the plan?" else null end),
   recent: ($calls | .[-6:] | reverse | map(del(.input))),
   bg: ($bg | unique_by(.id) | sort_by(.ts) | .[-6:] | map(.id as $i | . + {status: (($ends | map(select(.id == $i)) | last | .status) // "running")}))}`;

export const CODEX = `${SHORT}
[inputs | fromjson?] as $e
| ($e | map(select(.type == "turn_context")) | last | .payload) as $tc
| ($e | map(select(.payload.type? == "function_call_output") | .payload.call_id)) as $done
| ($e | map(select(.payload.type? == "function_call") | {ts: .timestamp, id: .payload.call_id, name: .payload.name,
    text: (.payload.arguments | (fromjson? // .) | (.cmd? // .command? // .agent_type? // .path? // .) | short)})) as $calls
| {size: $size, model: $tc.model, effort: $tc.effort,
   now: ($calls | map(select(.id as $i | $done | index($i) | not)) | last),
   recent: ($calls | .[-6:] | reverse),
   bg: ($e | map(select(.payload.type? == "function_call" and .payload.name == "spawn_agent")
     | (.payload.arguments | fromjson? // {}) as $x
     | {id: .payload.call_id, kind: "agent", name: ($x.agent_type // $x.task_name // "subagent"), ts: .timestamp, status: "started"}) | .[-4:])}`;

// The ticket of a key in an org: its front matter, criteria and stages, and the build ledger's last word per slice.
// $1 org folder, $2 its worktrees root, $3 the key.
export const TICKET = `cd "$1" 2>/dev/null && f=.tickets/$3.md && [ -f "$f" ] || exit 0
m=$(yq --front-matter=extract -o=json -I0 '{"title": .title, "status": .status}' "$f" 2>/dev/null) && [[ $m == {* ]] || m='{}'
st=$(yq -o=json -I0 '[.stages[] | {"id": .id, "status": .status}]' .claude/org.yaml 2>/dev/null) && [[ $st == "["* ]] || st='[]'
cr=$(grep -E '^- \\[[ xX]\\] C[0-9]+ ' "$f" | head -20 | jq -Rsc '[split("\\n")[] | select(length > 0)
  | capture("^- \\\\[(?<x>.)\\\\] (?<id>C[0-9]+) (?<text>.*)$") | {id, ok: (.x != " "), text: (.text | sub(" Proof:.*$"; "") | .[0:140])}]')
sl=$( { grep -E '^- Slice ' "$2/$3/progress.md" 2>/dev/null || true; } | jq -Rsc '[split("\\n")[] | select(length > 0)
  | capture("^- Slice (?<s>[^:]+): (?<w>[a-z0-9 /]+)") | {slice: .s, word: (.w | sub(" +$"; ""))}] | group_by(.slice) | map(last)')
jq -nc --argjson m "$m" --argjson st "$st" --argjson cr "\${cr:-[]}" --argjson sl "\${sl:-[]}" --arg k "$3" '$m + {key: $k, stages: $st, criteria: $cr, slices: $sl}'`;

// The last lines of each running job's output file, after a line "@@<file>".
export const TAILS = `for f; do printf '@@%s\\n' "$f"; tail -n 4 "$f" 2>/dev/null | cut -c1-160; done`;
