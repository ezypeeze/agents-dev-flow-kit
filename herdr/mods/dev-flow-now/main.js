// The Now panel (G128): what the focused agent is doing, live, beside the panes. It reads the agent's own session file
// (Claude Code's transcript, Codex's rollout), the ticket's local file and the build's ledger; it calls no tracker or API.
import { View, div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, checking, exec, focused, hc, home, readTextFile, run, setShared, shared, terminals, theme, watchFolder, window } from "herdr";

import { CLAUDE, CODEX, FIND, SUM, TAILS, TICKET } from "./read.js";

const MONO = "JetBrains Mono";
const LABEL = "dev-flow.ticket";

const clean = (s) => String(s ?? "").replace(/^[^\p{L}\p{N}]+/u, "").trim();
// The agent's name as its tab shows it: a name given to its pane, else its session's (the terminal title; Codex adds
// ` | <folder>`).
const nameOf = (a) => a.pane_name ?? clean(a.title).split(" | ")[0];
const inside = (path, root) => Boolean(path && root) && (path === root || path.startsWith(`${root.replace(/\/$/, "")}/`));
const ago = (ts) => {
  const s = Math.max(0, Math.round((Date.now() - (typeof ts === "number" ? ts : Date.parse(ts))) / 1000));
  if (!Number.isFinite(s)) return "";
  return s < 60 ? `${s}s` : s < 3600 ? `${Math.floor(s / 60)}m` : `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
};
const model = (m) => !m ? null : /opus/.test(m) ? "Opus · strong" : /sonnet/.test(m) ? "Sonnet · standard" : /haiku/.test(m) ? "Haiku · light" : m;

export default class Now extends View {
  init(_props, cx) {
    this.orgs = [];
    this.agent = null; // the address shown: the focused agent, kept while focus sits elsewhere (this panel, a shell)
    this.src = new Map(); // address -> { pid, file }
    this.sum = new Map(); // file -> the session's summary
    this.tails = new Map(); // output file -> its last lines
    this.ticket = null;
    if (checking()) return;
    // Files and Changes have no place in this layout: Now takes their column, so sheet-tabs offers no button for them.
    if ((shared("workspace.panels") ?? []).length) setShared("workspace.panels", []);
    cx.spawn(async (cx) => {
      const r = await exec("sh", ["-c", 'printf %s "${XDG_CONFIG_HOME:-$HOME/.config}/agents-dev-flow-kit"']).catch(() => null);
      const dir = r?.stdout || `${home()}/.config/agents-dev-flow-kit`;
      for (;;) {
        try { const o = JSON.parse((await readTextFile(`${dir}/state.json`)) ?? "{}").orgs ?? {}; this.orgs = Object.entries(o).map(([name, x]) => ({ name, ...x })); } catch { /* being written */ }
        cx.notify();
        try { await watchFolder(dir); } catch { return; }
      }
    });
    cx.timer.every(2000, async (cx) => { await this.refresh(); cx.notify(); });
  }

  orgOf(path) {
    let best = null;
    for (const o of this.orgs) for (const r of [o.folder, o.worktrees]) if (inside(path, r) && r.length > (best?.depth ?? -1)) best = { o, depth: r.length };
    return best?.o ?? null;
  }

  async refresh() {
    if (this.busy || window()?.visible === false) return;
    this.busy = true;
    try {
      const f = focused(), all = agents();
      const hit = all.find((a) => a.address === f?.agent || a.address === f?.terminal);
      if (hit) this.agent = hit.address;
      const a = all.find((x) => x.address === this.agent);
      if (!a) return;
      const kind = a.app === "codex" ? "codex" : a.app === "claude-code" ? "claude" : null;
      if (!kind) return;
      const g = JSON.parse((await hc(["get", a.address])).stdout || "{}"), pid = g.foreground?.pid ?? g.pid;
      let s = this.src.get(a.address);
      if (!s || s.pid !== pid || !s.file) {
        const r = await exec("bash", ["-c", FIND, "find", kind, String(pid)]);
        s = { pid, file: r.stdout.trim() || null, cwd: g.foreground?.cwd ?? g.cwd };
        this.src.set(a.address, s);
      }
      if (s.file) {
        const last = this.sum.get(s.file);
        const r = await exec("bash", ["-c", SUM, "sum", s.file, String(last?.size ?? -1), kind, kind === "codex" ? CODEX : CLAUDE]);
        const out = JSON.parse(r.stdout.trim().split("\n").pop() || "{}");
        if (!out.same && out.size !== undefined) this.sum.set(s.file, out);
        const live = (this.sum.get(s.file)?.bg ?? []).filter((b) => b.status === "running" && b.out);
        if (live.length) {
          const t = await exec("bash", ["-c", TAILS, "tails", ...live.map((b) => b.out)]);
          for (const part of t.stdout.split("@@").slice(1)) { const [file, ...lines] = part.split("\n"); this.tails.set(file, lines.filter((l) => l.trim())); }
        }
      }
      // The ticket: the label the cockpit sets, else a session named after a ticket file of the agent's org.
      const org = this.orgOf(s.cwd);
      const label = terminals().find((t) => t.address === a.address)?.labels?.[LABEL];
      const key = label?.split("/")[1] ?? (this.sum.get(s.file)?.name || nameOf(a) || null);
      if (org && key && (!this.ticket || this.ticket.key !== key || !this.ticketAt || Date.now() - this.ticketAt > 10000)) {
        const r = await exec("bash", ["-c", TICKET, "ticket", org.folder, org.worktrees ?? `${org.folder}/.worktrees`, key]);
        this.ticket = r.stdout.trim() ? { ...JSON.parse(r.stdout.trim()), org: org.name } : null;
        this.ticketAt = Date.now();
      } else if (!org || !key) this.ticket = null;
    } catch { /* a session file being written: keep the last good view */ } finally { this.busy = false; }
  }

  render() {
    const t = theme();
    const a = agents().find((x) => x.address === this.agent);
    const label = (s) => div().text_size(11).font_medium().text_color(t.dim).child(s);
    const section = (title, ...kids) => v_flex().gap(6).pt(14).child(label(title)).children(kids);
    const shell = (body) => v_flex().id("dev-flow-now").size_full().text_size(12.5).text_color(t.foreground).child(body);
    if (!a) return shell(v_flex().p(16).gap(6).child(label("NOW")).child(div().text_color(t.muted).child("Focus an agent to see what it is doing.")));

    const s = this.src.get(a.address), sum = s?.file ? this.sum.get(s.file) : null, x = this.ticket;
    const bg = sum?.bg ?? [], running = bg.filter((b) => b.status === "running");
    const [word, color] = a.status === "blocked" ? ["Waiting for you", t.blocked] : a.status === "working" ? ["Working", t.working]
      : running.length ? [`Waiting on ${running.length} job${running.length > 1 ? "s" : ""}`, t.working] : a.status === "done" ? ["Done", t.done] : ["Idle", t.muted];
    const chips = [model(sum?.model), sum?.effort && `effort ${sum.effort}`, a.since && `${word.toLowerCase()} ${ago(a.since)}`].filter(Boolean);
    const chip = (c, i) => div().id(`chip-${i}`).px(7).py(2).rounded(5).border_1().border_color(t.border).text_size(11.5).text_color(t.muted).child(c);
    const dot = (c) => div().size(7).flex_none().rounded(4).bg(c);
    const mono = (s, c = t.muted) => div().font_family(MONO).text_size(11).text_color(c).truncate().child(s);

    const head = v_flex().p(14).gap(8).border_b_1().border_color(t.border)
      .child(h_flex().items_center().child(div().flex_1().child(label("NOW"))).child(div().px(9).py(3).rounded(999).text_size(12).font_medium().text_color(color).border_1().border_color(color).child(word)))
      .child(div().text_size(15).font_medium().truncate().child(nameOf(a) || a.program?.name || a.tab_name))
      .when(chips.length > 0, (el) => el.child(h_flex().gap(6).flex_wrap().children(chips.map(chip))));

    const waiting = a.status === "blocked" && v_flex().id("waiting").mt(12).p(12).gap(8).rounded(8).border_1().border_color(t.blocked)
      .child(div().text_size(11).font_medium().text_color(t.blocked).child("WAITING FOR YOU"))
      .child(div().child(sum?.ask ?? "The agent waits for you in its session."))
      .child(div().id("go").h(28).px(10).rounded(6).flex().items_center().justify_center().bg(t.blocked).text_color(t.background).font_medium().cursor_pointer()
        .on_click(() => run("pane.focus", { pane: a.pane })).child("Go to the session"));

    const stageAt = x ? x.stages.findIndex((st) => [st.status, st.id].some((n) => n && n.toLowerCase() === String(x.status ?? "").toLowerCase())) : -1;
    const ticket = x && v_flex().pt(14).gap(8)
      .child(h_flex().gap(8).items_baseline().child(div().font_family(MONO).text_size(12).text_color(t.accent).child(x.key)).child(div().flex_1().font_medium().truncate().child(x.title ?? "")))
      .when(x.stages.length > 0, (el) => el.child(h_flex().gap(3).children(x.stages.map((st, i) => v_flex().flex_1().min_w(0).gap(3)
        .child(div().h(4).rounded(2).bg(i < stageAt ? t.accent : i === stageAt ? t.foreground : t.border))
        .child(div().text_size(10.5).truncate().text_color(i === stageAt ? t.foreground : t.dim).child(st.id))))))
      .children(x.criteria.map((c) => h_flex().gap(8).items_start()
        .child(div().w(14).flex_none().font_family(MONO).text_color(c.ok ? t.done : t.dim).child(c.ok ? "✓" : "○"))
        .child(div().flex_1().min_w(0).text_color(t.muted).child(`${c.id} ${c.text}`))));

    const now = sum?.now ? h_flex().gap(8).child(div().flex_1().min_w(0).truncate().child(`${sum.now.name} · ${sum.now.text ?? ""}`)).child(mono(ago(sum.now.ts), t.dim))
      : div().text_color(t.muted).child(a.status === "working" ? "Thinking" : "Nothing running");

    const job = (b) => v_flex().id(`job-${b.id}`).rounded(8).border_1().border_color(t.border)
      .child(h_flex().px(10).py(6).gap(8).items_center()
        .child(dot(b.status === "running" ? t.working : b.status === "completed" ? t.done : t.ansi1 ?? t.blocked))
        .child(div().flex_1().min_w(0).truncate().font_medium().child(`${b.kind === "agent" ? "Agent · " : ""}${b.name}`))
        .child(mono(b.status === "running" ? ago(b.ts) : b.status, t.dim)))
      .when(b.status === "running" && (this.tails.get(b.out)?.length ?? 0) > 0, (el) => el.child(v_flex().px(10).py(6).gap(1).border_t_1().border_color(t.border)
        .children(this.tails.get(b.out).map((l) => mono(l)))));

    const slices = x?.slices?.length > 0 && section("BUILD SLICES", ...x.slices.map((sl) => h_flex().gap(8)
      .child(div().w(14).flex_none().font_family(MONO).text_color(/^done/.test(sl.word) ? t.done : t.accent).child(/^done/.test(sl.word) ? "✓" : "…"))
      .child(div().flex_1().min_w(0).truncate().text_color(t.muted).child(sl.slice)).child(mono(sl.word, t.dim))));

    const recent = (sum?.recent ?? []).map((r, i) => h_flex().id(`recent-${i}`).gap(8).items_baseline()
      .child(div().w(34).flex_none().font_family(MONO).text_size(11).text_color(t.dim).child(ago(r.ts)))
      .child(div().w(60).flex_none().truncate().text_size(11).text_color(t.accent).child(r.name.replace(/^mcp__(?:plugin_[^_]+_)?([^_]+)__.*$/, "$1")))
      .child(div().flex_1().min_w(0).font_family(MONO).text_size(11.5).text_color(t.muted).truncate().child(r.text ?? "")));

    return shell(v_flex().size_full()
      .child(head)
      .child(v_flex().id("now-body").flex_1().min_h(0).px(14).pb(14).overflow_y_scrollbar()
        .when(Boolean(waiting), (el) => el.child(waiting))
        .when(Boolean(ticket), (el) => el.child(ticket))
        .when(!x && !this.orgOf(s?.cwd), (el) => el.child(div().pt(14).text_color(t.muted).child("Free zone: no org, no ticket.")))
        .child(section("DOING NOW", now))
        .when(bg.length > 0, (el) => el.child(section("IN THE BACKGROUND", ...[...running, ...bg.filter((b) => b.status !== "running").reverse().slice(0, 3)].map(job))))
        .when(Boolean(slices), (el) => el.child(slices))
        .when(recent.length > 0, (el) => el.child(section("RECENT", ...recent)))));
  }
}
