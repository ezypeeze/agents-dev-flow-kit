// The Now panel (G128): what the focused agent is doing, live, beside the panes, and what matters in its ticket's stage.
// It reads the agent's session transcript, the ticket's local files, its
// worktree and the build's ledger; it calls no tracker or API.
import { View, div } from "gpui-kit";
import { TextView, h_flex, v_flex } from "gpui-base";
import { agents, checking, exec, focused, hc, home, readTextFile, setShared, shared, terminals, theme, watchFolder, window } from "herdr";
import { CLAUDE, FIND, OPEN, SUM, TAILS, TICKET, USAGE, WORK } from "./read.js";

const MONO = "JetBrains Mono";
const LABEL = "dev-flow.ticket";

const clean = (s) => String(s ?? "").replace(/^[^\p{L}\p{N}]+/u, "").trim();
// The agent's name as its tab shows it: a name given to its pane, else its session's (the terminal title).
const nameOf = (a) => a.pane_name ?? clean(a.title);
const inside = (path, root) => Boolean(path && root) && (path === root || path.startsWith(`${root.replace(/\/$/, "")}/`));
const ago = (ts) => {
  const s = Math.max(0, Math.round((Date.now() - (typeof ts === "number" ? ts : Date.parse(ts))) / 1000));
  if (!Number.isFinite(s)) return "";
  return s < 60 ? `${s}s` : s < 3600 ? `${Math.floor(s / 60)}m` : `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
};
// Models by level (G126): light, standard, strong.
const LEVELS = [[/opus/, "strong"], [/sonnet/, "standard"], [/haiku/, "light"]];
const model = (m) => {
  if (!m) return null;
  const level = LEVELS.find(([re]) => re.test(m))?.[1];
  const name = /^claude-/.test(m) ? m.replace(/^claude-(\w+).*$/, (_, n) => n[0].toUpperCase() + n.slice(1)) : m;
  return level ? `${name} · ${level}` : name;
};
const short = (p) => (p ?? "").replace(home(), "~");
const base = (p) => (p ?? "").split("/").pop();
const kilo = (n) => n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n);

export default class Now extends View {
  init(_props, cx) {
    this.orgs = [];
    this.editor = "";
    this.agent = null; // the address shown: the focused agent, kept while focus sits elsewhere (this panel, a shell)
    this.src = new Map(); // address -> { pid, file, cwd }
    this.sum = new Map(); // file -> the session's summary
    this.tails = new Map(); // output file -> its last lines
    this.ticket = null;
    this.work = null; // { key, at, branch, files, df, proofs, mocks }
    this.doc = null; // { path, ts, text }: the newest document the session wrote
    this.open = false; // the document shown whole
    this.usage = new Map(); // file -> output tokens per model, read once the ticket is done
    if (checking()) return;
    // Files and Changes have no place in this layout: Now takes their column, so sheet-tabs offers no button for them.
    if ((shared("workspace.panels") ?? []).length) setShared("workspace.panels", []);
    cx.spawn(async (cx) => {
      const r = await exec("sh", ["-c", 'printf %s "${XDG_CONFIG_HOME:-$HOME/.config}/dev-flow-kit"']).catch(() => null);
      const dir = r?.stdout || `${home()}/.config/dev-flow-kit`;
      for (;;) {
        try {
          const st = JSON.parse((await readTextFile(`${dir}/state.json`)) ?? "{}");
          this.orgs = Object.entries(st.orgs ?? {}).map(([name, x]) => ({ name, ...x }));
          this.editor = st.editor ?? "";
        } catch { /* being written */ }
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
      if (hit && hit.address !== this.agent) { this.agent = hit.address; this.open = false; this.ticket = this.work = this.doc = null; this.loading = true; } // the last agent's view is dropped, not shown on the new one
      const a = all.find((x) => x.address === this.agent);
      if (!a) return;
      if (a.app !== "claude-code") return;
      const g = JSON.parse((await hc(["get", a.address])).stdout || "{}"), pid = g.foreground?.pid ?? g.pid;
      let s = this.src.get(a.address);
      if (!s || s.pid !== pid || !s.file) {
        const r = await exec("bash", ["-c", FIND, "find", String(pid)]);
        s = { pid, file: r.stdout.trim() || null, cwd: g.foreground?.cwd ?? g.cwd };
        this.src.set(a.address, s);
      }
      const sum = s.file ? await this.summary(s.file) : null;
      // The ticket: the last one a stage ran on in the session (a child ticket built in its parent's session keeps the
      // parent's name), else the label the cockpit sets, else a session named after a ticket file of the agent's org.
      const org = this.orgOf(s.cwd);
      const label = terminals().find((t) => t.address === a.address)?.labels?.[LABEL];
      const key = sum?.key ?? label?.split("/")[1] ?? (sum?.name || nameOf(a) || null);
      const wt = org && key ? `${org.worktrees ?? `${org.folder}/.worktrees`}/${key}` : "";
      if (org && key && (this.ticket?.key !== key || Date.now() - (this.ticketAt ?? 0) > 10000)) {
        const r = await exec("bash", ["-c", TICKET, "ticket", org.folder, org.worktrees ?? `${org.folder}/.worktrees`, key]);
        this.ticket = r.stdout.trim() ? { ...JSON.parse(r.stdout.trim()), org: org.name, folder: org.folder, wt } : null;
        this.ticketAt = Date.now();
      } else if (!org || !key) this.ticket = null;
      const id = this.ticket ? `${this.ticket.org}/${key}` : s.cwd;
      if (this.work?.id !== id || Date.now() - this.work.at > 5000) {
        const r = await exec("bash", ["-c", WORK, "work", this.ticket ? `${this.ticket.folder}/.tickets/${key}` : "", this.ticket ? wt : "", s.cwd ?? ""]);
        this.work = { id, at: Date.now(), ...parseWork(r.stdout) };
      }
      const doc = sum?.docs?.[0];
      // Front matter is dropped: rendered, its closing `---` turns the lines above it into a heading.
      if (doc && (this.doc?.path !== doc.path || this.doc.ts !== doc.ts)) this.doc = { ...doc, text: ((await readTextFile(doc.path).catch(() => null)) ?? "").replace(/^---\r?\n[\s\S]*?\r?\n---[ \t]*(\r?\n|$)/, "") };
      else if (!doc) this.doc = null;
      if (this.stage() === "done" && !this.usage.has(s.file)) {
        this.usage.set(s.file, JSON.parse((await exec("bash", ["-c", USAGE, "usage", s.file])).stdout || "[]"));
      }
    } catch { /* a session file being written: keep the last good view */ } finally { this.busy = false; this.loading = false; }
  }

  async summary(file) {
    const last = this.sum.get(file);
    const r = await exec("bash", ["-c", SUM, "sum", file, String(last?.size ?? -1), CLAUDE]);
    const out = JSON.parse(r.stdout.trim().split("\n").pop() || "{}");
    if (!out.same && out.size !== undefined) this.sum.set(file, out);
    const sum = this.sum.get(file);
    const live = (sum?.bg ?? []).filter((b) => b.status === "running" && b.out);
    if (live.length) {
      const t = await exec("bash", ["-c", TAILS, "tails", ...live.map((b) => b.out)]);
      for (const part of t.stdout.split("@@").slice(1)) { const [f, ...lines] = part.split("\n"); this.tails.set(f, lines.filter((l) => l.trim())); }
    }
    return sum;
  }

  // The kit's stage the ticket is in, by the skill its org runs there (an org names its stages its own way).
  stage() {
    const x = this.ticket;
    if (!x) return null;
    const st = x.stages.find((s) => [s.status, s.id].some((n) => n && n.toLowerCase() === String(x.status ?? "").toLowerCase()));
    return st?.skill?.replace(/^.*:/, "") ?? st?.id ?? null;
  }

  render() {
    const t = theme();
    const a = agents().find((x) => x.address === this.agent);
    const label = (s, c = t.dim) => div().text_size(11).font_medium().text_color(c).child(s);
    const section = (title, ...kids) => v_flex().gap(6).pt(14).child(label(title)).children(kids);
    const shell = (body) => v_flex().id("dev-flow-now").size_full().text_size(12.5).text_color(t.foreground).child(body);
    if (!a) return shell(v_flex().p(16).gap(6).child(label("NOW")).child(div().text_color(t.muted).child("Focus an agent to see what it is doing.")));
    // Focus moved to another agent and its first read is not done: say so now, as the timer may take 2 s to notice.
    const f = focused(), next = f && agents().find((x) => x.address === f.agent || x.address === f.terminal);
    if (this.loading || (next && next.address !== this.agent)) return shell(v_flex().p(16).gap(6).child(label("NOW")).child(div().text_color(t.muted).child(`Loading ${nameOf(next ?? a) || "the agent"}…`)));

    const s = this.src.get(a.address), sum = s?.file ? this.sum.get(s.file) : null, x = this.ticket, w = this.work ?? {}, stage = this.stage();
    const bg = sum?.bg ?? [], running = bg.filter((b) => b.status === "running");
    // Waiting: a question or a permission the agent stopped on, or a turn that ended asking something.
    const asks = a.status === "blocked" || (a.status !== "working" && /\?\s*$/.test(sum?.last ?? ""));
    const [word, color] = asks ? ["Waiting for you", t.blocked] : a.status === "working" ? ["Working", t.working]
      : running.length ? [`Waiting on ${running.length} job${running.length > 1 ? "s" : ""}`, t.working] : a.status === "done" ? ["Done", t.done] : ["Idle", t.muted];
    const chips = [model(sum?.model), sum?.effort && `effort ${sum.effort}`, a.since && `${word.toLowerCase()} ${ago(a.since)}`].filter(Boolean);
    const chip = (c, i) => div().id(`chip-${i}`).px(7).py(2).rounded(5).border_1().border_color(t.border).text_size(11.5).text_color(t.muted).child(c);
    const dot = (c) => div().size(7).flex_none().rounded(4).bg(c);
    const mono = (v, c = t.muted) => div().font_family(MONO).text_size(11).text_color(c).truncate().child(v);
    const mark = (ok, c = ok ? t.done : t.dim, m = ok ? "✓" : "○") => div().w(14).flex_none().font_family(MONO).text_color(c).child(m);
    const button = (id, text, onClick, strong) => div().id(id).h(26).px(10).rounded(6).flex().items_center().cursor_pointer().font_medium().text_size(12)
      .when(strong, (el) => el.bg(t.blocked).text_color(t.background)).when(!strong, (el) => el.border_1().border_color(t.border).hover((h) => h.bg(t.hover)))
      .on_click(onClick).child(text);
    const openFile = (p, editor = "") => exec("sh", ["-c", OPEN, "open", p, editor]).catch(() => {});

    const stageAt = x ? x.stages.findIndex((st) => [st.status, st.id].some((n) => n && n.toLowerCase() === String(x.status ?? "").toLowerCase())) : -1;
    const head = v_flex().p(14).gap(8).border_b_1().border_color(t.border)
      .child(h_flex().items_center().child(div().flex_1().child(label("NOW"))).child(div().px(9).py(3).rounded(999).text_size(12).font_medium().text_color(color).border_1().border_color(color).child(word)))
      .child(div().text_size(15).font_medium().truncate().child(nameOf(a) || a.program?.name || a.tab_name))
      .when(chips.length > 0, (el) => el.child(h_flex().gap(6).flex_wrap().children(chips.map(chip))))
      .when(Boolean(x), (el) => el.child(h_flex().gap(8).items_baseline().child(div().font_family(MONO).text_size(12).text_color(t.accent).child(x.key)).child(div().flex_1().min_w(0).font_medium().truncate().child(x.title ?? "")))
        .when(x.stages.length > 0, (el) => el.child(h_flex().gap(3).children(x.stages.map((st, i) => v_flex().flex_1().min_w(0).gap(3)
          .child(div().h(4).rounded(2).bg(i < stageAt ? t.accent : i === stageAt ? t.foreground : t.border))
          .child(div().text_size(10.5).truncate().text_color(i === stageAt ? t.foreground : t.dim).child(st.id)))))))
      .when(!x, (el) => el.child(div().text_color(t.muted).child(this.orgOf(s?.cwd) ? "No ticket in this session." : "Free zone: no org, no ticket.")));

    // Review (G19, G45): the user reads the worktree's diff in their editor and leaves DF: comments.
    const reviewHere = stage === "review" && x && this.editor;
    const df = (w.df ?? []).map((d, i) => h_flex().id(`df-${i}`).gap(8).cursor_pointer().on_click(() => openFile(`${x?.wt}/${d.at.replace(/:\d+$/, "")}`, this.editor))
      .child(mono(d.at, t.foreground)).child(div().flex_1().min_w(0).truncate().text_color(t.muted).child(d.text)));
    const waiting = asks && v_flex().id("waiting").mt(12).p(12).gap(8).rounded(8).border_1().border_color(t.blocked)
      .child(label("WAITING FOR YOU", t.blocked))
      .child(div().child(sum?.ask ?? (sum?.last?.trim() || "The agent waits for you in its session.")))
      .when(Boolean(reviewHere), (el) => el.child(h_flex().child(button("editor", `Open in ${this.editor}`, () => openFile(x.wt, this.editor), true))))
      .when(Boolean(reviewHere) && df.length > 0, (el) => el.child(label(`DF: ${df.length} TO RESOLVE`, t.blocked)).children(df));

    const crit = (title = "CRITERIA") => x?.criteria?.length > 0 && section(title, ...x.criteria.map((c) => h_flex().gap(8).items_start()
      .child(mark(c.ok)).child(div().flex_1().min_w(0).text_color(t.muted).child(`${c.id} ${c.text}`))));
    // A running job's last lines, from its output file.
    const tail = (b) => (b.status === "running" ? this.tails.get(b.out) : null) ?? [];
    const job = (b) => v_flex().id(`job-${b.id}`).rounded(8).border_1().border_color(t.border)
      .child(h_flex().px(10).py(6).gap(8).items_center()
        .child(dot(b.status === "running" ? t.working : b.status === "completed" ? t.done : t.ansi1 ?? t.blocked))
        .child(div().flex_1().min_w(0).truncate().font_medium().child(`${b.kind === "agent" ? "Agent · " : ""}${b.name}`))
        .child(mono(b.status === "running" ? ago(b.ts) : b.status, t.dim)))
      .when(tail(b).length > 0, (el) => el.child(v_flex().px(10).py(6).gap(1).border_t_1().border_color(t.border)
        .children(tail(b).map((l) => mono(l)))));
    const jobs = bg.length > 0 && section("IN THE BACKGROUND", ...[...running, ...bg.filter((b) => b.status !== "running").reverse().slice(0, 3)].map(job));
    const slices = x?.slices?.length > 0 && section("BUILD SLICES", ...x.slices.map((sl) => h_flex().gap(8)
      .child(mark(/^done/.test(sl.word), /^done/.test(sl.word) ? t.done : t.accent, /^done/.test(sl.word) ? "✓" : "…"))
      .child(div().flex_1().min_w(0).truncate().text_color(t.muted).child(sl.slice)).child(mono(sl.word, t.dim))));
    const files = w.files?.length > 0 && section(`UNCOMMITTED CHANGES${w.branch ? ` · ${w.branch}` : ""}`, ...w.files.slice(0, 12).map((fl, i) => h_flex().id(`file-${i}`).gap(8)
      .child(div().flex_1().min_w(0).font_family(MONO).text_size(11.5).truncate().text_color(t.muted).child(`${w.repos > 1 ? `${fl.repo}/` : ""}${fl.path}`))
      .child(mono(fl.add === "-" ? "new" : `+${fl.add}`, t.done)).child(mono(fl.del === "-" ? "" : `−${fl.del}`, t.ansi1 ?? t.blocked))));
    const branch = !x && w.branch && !w.files?.length && section("THIS FOLDER", mono(`${w.branch} · no uncommitted changes`));
    const listOf = (title, items, sub) => items?.length > 0 && section(title, ...items.map((p, i) => h_flex().id(`${title}-${i}`).gap(8).items_start().cursor_pointer()
      .hover((h) => h.bg(t.hover)).on_click(() => openFile(p.path))
      .child(v_flex().flex_1().min_w(0).child(div().font_family(MONO).text_size(11.5).truncate().child(base(p.path))).when(Boolean(sub?.(p)), (el) => el.child(div().text_size(11.5).text_color(t.dim).truncate().child(sub(p)))))
      .child(mono("Open", t.accent))));
    const proofs = listOf("PROOFS", w.proofs?.slice(-5), (p) => p.last);
    const mocks = listOf("MOCKS", w.mocks);
    const pr = sum?.pr && section("PULL REQUEST", h_flex().id("pr").gap(8).cursor_pointer().on_click((_e, cx) => cx.open_url(sum.pr.url))
      .child(div().font_family(MONO).text_color(t.accent).child(`${base(sum.pr.repo)} #${sum.pr.n}`)).child(mono("Open", t.accent)));
    const doc = this.doc && section("TO READ", v_flex().rounded(8).border_1().border_color(t.border)
      .child(h_flex().px(10).py(6).gap(8).bg(t.surface).child(div().flex_1().min_w(0).truncate().font_medium().child(base(this.doc.path))).child(mono(ago(this.doc.ts), t.dim)))
      .child(div().px(10).py(4).when(!this.open && stage !== "plan", (el) => el.max_h(150).overflow_hidden()).child(TextView.markdown("doc", this.doc.text)))
      .child(h_flex().px(10).py(6).gap(6).border_t_1().border_color(t.border)
        .when(stage !== "plan", (el) => el.child(button("more", this.open ? "Show less" : "Show all", (_e, cx) => { this.open = !this.open; cx.notify(); })))
        .child(button("doc-open", "Open", () => openFile(this.doc.path, this.editor)))));
    const used = this.usage.get(s?.file);
    const total = used?.reduce((n, u) => n + u.out, 0) ?? 0;
    const summary = stage === "done" && section("SUMMARY", ...[
      x?.criteria?.length > 0 && ["Criteria", `${x.criteria.filter((c) => c.ok).length} of ${x.criteria.length} proved`],
      sum?.pr && ["PR", `${base(sum.pr.repo)} #${sum.pr.n}`],
      total > 0 && ["Output", `${kilo(total)} tokens in this session · ${used.map((u) => `${model(u.model)?.split(" · ")[0]} ${Math.round((100 * u.out) / total)}%`).join(", ")}`],
      w.exists && ["Worktree", `${short(x?.wt)} is left: /dev-flow:tidy removes it`],
    ].filter(Boolean).map(([k, v]) => h_flex().gap(10).child(div().w(70).flex_none().text_color(t.dim).child(k)).child(div().flex_1().min_w(0).child(v))));

    // What each stage shows first; a session with no ticket shows its folder, its jobs and what it wrote.
    const parts = {
      define: [doc, crit("CRITERIA"), mocks, jobs],
      plan: [doc, jobs, crit("CRITERIA")],
      build: [jobs, slices, crit("CRITERIA"), files, proofs, mocks],
      review: [reviewHere && !asks && section("REVIEW", h_flex().child(button("editor", `Open in ${this.editor}`, () => openFile(x.wt, this.editor))), ...df),
        pr, files, crit("CRITERIA"), proofs, mocks, jobs],
      environment: [jobs, crit("TO PROVE HERE"), pr, proofs],
      handoff: [pr, crit("CRITERIA"), proofs, jobs],
      release: [jobs, pr, crit("CRITERIA")],
      done: [summary, pr],
    }[stage] ?? [jobs, files, branch, doc, crit("CRITERIA"), pr, proofs, mocks];

    const now = sum?.now ? h_flex().gap(8).child(div().flex_1().min_w(0).truncate().child(`${sum.now.name} · ${sum.now.text ?? ""}`)).child(mono(ago(sum.now.ts), t.dim))
      : div().text_color(t.muted).child(a.status === "working" ? "Thinking" : "Nothing running");
    const recent = (sum?.recent ?? []).slice(0, 4).map((r, i) => h_flex().id(`recent-${i}`).gap(8).items_baseline()
      .child(div().w(34).flex_none().font_family(MONO).text_size(10.5).text_color(t.dim).child(ago(r.ts)))
      .child(div().w(56).flex_none().truncate().text_size(11).text_color(t.accent).child(r.name.replace(/^mcp__(?:plugin_[^_]+_)?([^_]+)__.*$/, "$1")))
      .child(div().flex_1().min_w(0).font_family(MONO).text_size(11).text_color(t.muted).truncate().child(r.text ?? "")));

    return shell(v_flex().size_full()
      .child(head)
      .child(v_flex().id("now-body").flex_1().min_h(0).px(14).pb(14).overflow_y_scrollbar()
        .when(Boolean(waiting), (el) => el.child(waiting))
        .children(parts.filter(Boolean)))
      .child(v_flex().px(14).py(10).gap(4).border_t_1().border_color(t.border).bg(t.surface)
        .child(label("DOING NOW")).child(now)
        .when(recent.length > 0, (el) => el.child(div().pt(6).child(label("RECENT"))).children(recent))));
  }
}

// WORK's lines, as the panel's lists (see read.js).
function parseWork(out) {
  const w = { files: [], df: [], proofs: [], mocks: [], repos: 0, branch: "", exists: false };
  const repos = new Set();
  for (const line of out.split("\n")) {
    const [k, ...v] = line.split("\t");
    if (k === "B") w.branch = v[0];
    else if (k === "F") { repos.add(v[0]); w.files.push({ repo: v[0], add: v[1], del: v[2], path: v[3] }); }
    else if (k === "D") w.df.push({ at: v[0], text: v[1] });
    else if (k === "P") w.proofs.push({ path: v[0], last: v[1] });
    else if (k === "M") w.mocks.push({ path: v[0] });
    else if (k === "W") w.exists = true;
  }
  w.repos = repos.size;
  return w;
}
