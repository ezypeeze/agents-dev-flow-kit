// The cockpit (G112): the shown org's tickets by stage, and what waits for the user in every org. Tickets are the local
// files the tracker skill keeps in <org folder>/.tickets/; nothing here calls a tracker.
import { div, image } from "gpui-kit";
import { h_flex, v_flex, Input, InputState } from "gpui-base";
import { agents, exec, hc, knownAgents, notify, run, spaces, terminals, theme, window } from "herdr";

const LABEL = "dev-flow.ticket";
const kinds = { claude: "claude-code", codex: "codex" };
const KEY = /^[A-Za-z0-9][\w.-]{0,63}$/;

// One JSON line for the stages, then one per ticket. $1 org, $2 its folder, $3 its worktrees, $4 one key (with or without a file).
// Claude Code takes a session id at start, so it is made from org and key; Codex logs each name it gives a session.
const READ = `cd "$2" || exit 1
[ -n "$4" ] || yq -o=json -I0 '{"stages": .stages}' .claude/org.yaml
for f in .tickets/\${4:-*}.md; do
  k=\${4:-$(basename "$f" .md)}; [ -n "$4" ] || [ -f "$f" ] || continue
  m=$(yq --front-matter=extract -o=json -I0 '{"title": .title, "status": .status}' "$f" 2>/dev/null) && [[ $m == {* ]] || m='{}'
  n=0; for w in "$3/$k"/*/; do [ -e "$w.git" ] && n=$((n + $(git --no-optional-locks -C "$w" status --porcelain 2>/dev/null | wc -l))); done
  h=$(printf %s "dev-flow:$1/$k" | git hash-object --stdin); u=\${h:0:8}-\${h:8:4}-5\${h:13:3}-8\${h:17:3}-\${h:20:12}
  c=$(compgen -G "\${CLAUDE_CONFIG_DIR:-$HOME/.claude}/projects/*/$u.jsonl" | head -1)
  x=$(jq -r --arg k "$k" 'select(.thread_name == $k).id' "\${CODEX_HOME:-$HOME/.codex}/session_index.jsonl" 2>/dev/null | tail -1)
  jq -nc --argjson m "$m" --arg k "$k" --arg u "$u" --arg c "$c" --arg x "$x" --argjson n "$n" '$m + {key: $k, id: $u, files: $n, claude: ($c != ""), codex: $x}'
done`;

export class Cockpit {
  constructor() {
    this.data = new Map(); // org name -> { stages, tickets }
    this.input = InputState.new({ placeholder: "Ticket key" });
  }

  async read(org, key = "") {
    const r = await exec("bash", ["-c", READ, "read", org.name, org.folder, org.worktrees ?? "", key]);
    return r.stdout.split("\n").filter(Boolean).map((l) => JSON.parse(l));
  }

  async refresh(orgs) {
    this.orgs = orgs;
    if (this.busy || window()?.visible === false) return;
    this.busy = true;
    for (const o of orgs) {
      try { const [head, ...tickets] = await this.read(o); this.data.set(o.name, { stages: head?.stages ?? [], tickets }); } catch { /* a file being written: keep the last good board */ }
    }
    this.busy = false;
  }

  // The running agent of a ticket: one started here (its label survives a rename), else one whose session has the key as its name.
  live(org, key, kind) {
    const labels = new Map(terminals().map((x) => [x.address, x.labels?.[LABEL]]));
    return agents().find((a) => a.app === kinds[kind] && (labels.get(a.address) === `${org}/${key}`
      || (!labels.get(a.address) && (a.title ?? "").replace(/^[^\p{L}\p{N}]+/u, "").split(" | ")[0].trim() === key)));
  }

  async open(org, key, kind, cx) {
    const now = this.live(org.name, key, kind);
    if (now) return run("pane.focus", { pane: now.pane });
    if (this.opening) return;
    this.opening = true;
    try {
      const [ticket] = await this.read(org, key);
      const agent = (await knownAgents()).find((a) => a.key === kind);
      if (!agent?.installed) throw new Error(`${kind} is not installed`);
      const first = `Read ticket ${key} with the dev-flow:tracker skill and write its local ticket file as the skill says. Then say in a few lines where it stands and what comes next. Start no work and change nothing else.`;
      const args = kind === "claude" ? (ticket.claude ? ["--resume", ticket.id] : ["--session-id", ticket.id, "-n", key, first])
        : ticket.codex ? ["resume", ticket.codex] : [first];
      const space = spaces().find((s) => s.folder === org.folder);
      const made = await exec("herdr-app", ["do", space ? "tab.new" : "space.new", JSON.stringify({ ...(space ? { space: space.id } : { name: org.name }), folder: org.folder, argv: [...agent.run, ...args] })]);
      if (made.code !== 0) throw new Error(made.stdout || made.stderr);
      const { tab, terminal } = JSON.parse(made.stdout);
      await hc(["label", terminal, `${LABEL}=${org.name}/${key}`]);
      this.opening = false;
      // Codex takes no name at start: name its tab once it runs (its first questions answered), and the sidebar passes
      // the name on to the session.
      for (let i = 0; kind === "codex" && !ticket.codex && i < 600; i++) {
        if (agents().some((a) => a.address === terminal)) { run("tab.rename", { id: tab, name: key }); break; }
        await cx.sleep(1000);
      }
    } catch (e) { notify({ title: `Could not open ${key}`, body: String(e.message ?? e), level: "error" }); } finally { this.opening = false; }
  }

  render(cur) {
    const t = theme(), org = this.orgs?.find((o) => o.name === cur), board = this.data.get(cur);
    if (!org || !board) return div().p(16).text_size(13).text_color(t.muted).child(this.orgs?.length ? "Reading the tickets" : "No orgs yet: run install.sh");
    const go = (o, key, kind) => (_e, cx) => cx.spawn((cx) => this.open(o, key, kind, cx));
    const button = (o, x, kind) => {
      const word = this.live(o.name, x.key, kind) ? "Open" : x[kind] ? "Resume" : "Start", on = word !== "Start";
      return h_flex().id(`${x.key}-${kind}`).h(24).px(7).gap(5).rounded(5).items_center().border_1().border_color(t.border).cursor_pointer()
        .when(on, (el) => el.bg(t.selected)).hover((s) => s.bg(t.hover)).accessibility_label(`${word} ${kind} for ${x.key}`).on_click(go(o, x.key, kind))
        .child(image(`icons/${kind}.svg`).size(13)).child(div().text_size(11).text_color(on ? t.foreground : t.muted).child(word));
    };
    const stageOf = (b, x) => b.stages.find((s) => [s.status, s.id].some((n) => n && n.toLowerCase() === String(x.status ?? "").toLowerCase()));
    const last = (s) => s?.id === "done" || /(^|:)done$/.test(s?.skill ?? "");
    const status = (o, x) => Object.keys(kinds).map((k) => ({ kind: k, s: this.live(o.name, x.key, k)?.status })).find((y) => y.s === "blocked" || y.s === "working");
    const need = (o, b, x) => status(o, x)?.s === "blocked" ? { kind: status(o, x).kind, text: "Waiting for your answer" }
      : x.files && /(^|:)review$/.test(stageOf(b, x)?.skill ?? "") ? { kind: x.codex && !x.claude ? "codex" : "claude", text: `${x.files} changed files to review` } : null;
    const needs = this.orgs.flatMap((o) => { const b = this.data.get(o.name); return (b?.tickets ?? []).map((x) => ({ o, x, n: need(o, b, x) })).filter((y) => y.n && !last(stageOf(b, y.x))); });
    const card = (x) => {
      const n = need(org, board, x), s = status(org, x);
      return v_flex().id(`card-${x.key}`).p(10).gap(7).rounded(8).border_1().border_color(n ? t.accent : t.border)
        .child(h_flex().items_center().child(div().flex_1().text_size(11.5).text_color(t.dim).child(x.key)).when(s?.s === "working", (el) => el.child(div().text_size(11).text_color(t.working).child("Working"))))
        .child(div().text_size(13).child(x.title || x.key)).when(Boolean(n), (el) => el.child(div().text_size(11.5).text_color(s?.s === "blocked" ? t.blocked : t.accent).child(n.text)))
        .child(h_flex().gap(6).child(button(org, x, "claude")).child(button(org, x, "codex")));
    };
    const lost = board.tickets.filter((x) => !stageOf(board, x));
    const columns = [...board.stages.filter((s) => !last(s)).map((s) => ({ name: s.status || s.id, list: board.tickets.filter((x) => stageOf(board, x) === s) })), ...(lost.length ? [{ name: "No stage", list: lost }] : [])];
    const fresh = (kind) => h_flex().id(`new-${kind}`).h(28).px(8).gap(5).rounded(6).items_center().border_1().border_color(t.border).cursor_pointer().hover((s) => s.bg(t.hover)).accessibility_label(`Open the ticket with ${kind}`)
      .on_click((e, cx) => { const key = this.input.value().trim(); if (!KEY.test(key)) return notify({ title: "Type a ticket key first", level: "info" }); go(org, key, kind)(e, cx); this.input.set_value(""); }).child(image(`icons/${kind}.svg`).size(14));
    return v_flex().id("cockpit").size_full().p(16).gap(14).text_color(t.foreground)
      .child(h_flex().gap(8).items_center().child(div().flex_1().text_size(15).font_medium().child(cur))
        .child(Input.new(this.input).w(190).h(28).px(9).rounded(6).border_1().border_color(t.border).text_size(12.5)).child(fresh("claude")).child(fresh("codex")))
      .when(needs.length > 0, (el) => el.child(v_flex().gap(5).child(div().text_size(12).text_color(t.muted).child(`Needs you (${needs.length})`))
        .child(h_flex().flex_wrap().gap(8).children(needs.map(({ o, x, n }) => h_flex().id(`need-${o.name}-${x.key}`).h(30).px(10).gap(7).items_center().rounded(6).bg(t.selected).text_size(12.5).cursor_pointer().hover((s) => s.bg(t.hover))
          .on_click(go(o, x.key, n.kind)).child(div().text_color(t.muted).child(o.name === cur ? x.key : `${o.name} ${x.key}`)).child(div().child(n.text)))))))
      .child(h_flex().flex_1().min_h(0).gap(10).items_start().children(columns.map((c) => v_flex().id(`stage-${c.name}`).flex_1().min_w(0).max_w(340).h_full().gap(8).overflow_y_scrollbar()
        .child(h_flex().gap(6).text_size(12).child(div().truncate().child(c.name)).child(div().text_color(t.dim).child(String(c.list.length)))).children(c.list.map(card)))));
  }
}
