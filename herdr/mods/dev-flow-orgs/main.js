// The kit's sidebar (G8, G25): one row per org, the shown org's spaces with their agents and terminals, then the other orgs'
// agents at the bottom. The orgs are the folders the user gave install.sh (its state.json); a pane belongs to the
// org whose folder or worktree root holds its working directory. Tab names and icons are Herdr's own tab bar;
// naming an agent's tab renames its session (G112).
import { View, div, image, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, checking, closeOverlay, exec, hc, home, openOverlay, panes, props, readTextFile, run, setAgentOrder, spaces, terminals, theme, watchFolder } from "herdr";
import { Cockpit } from "./cockpit.js";

const rank = { blocked: 4, done: 3, working: 2, idle: 1 };
const urgency = (status) => rank[status] ?? 0;
const top = (statuses) => statuses.reduce((a, b) => (urgency(b) > urgency(a) ? b : a), null);
const inside = (path, root) => Boolean(path && root) && (path === root || path.startsWith(`${root.replace(/\/$/, "")}/`));
// Drops a status glyph from a terminal title, as Herdr's own lists do.
const clean = (s) => (s ?? "").replace(/^[^\p{L}\p{N}\p{Ps}\p{Pi}]+/u, "").trim();

// A name the person gave, else the agent's live title (a Claude session's name), else its program's name.
function label(a, tab) {
  if (a.pane_name) return a.pane_name;
  if (tab?.named) return tab.name;
  const live = a.app === "codex" ? clean(a.title).split(" | ")[0].trim() : clean(a.title); // Codex titles read `name | folder`
  const path = /^[~/]/.test((a.title ?? "").replace(/^[^\p{L}\p{N}~/]+/u, ""));
  const telling = live && !path && !live.includes("@") && live !== a.program?.name && live.toLowerCase() !== a.program?.key;
  return telling ? live : a.program?.name ?? a.tab_name;
}

// Agents whose `/rename <name>` names the session and shows in the terminal's title.
const renames = new Set(["claude-code", "codex"]);

// The icons a terminal can take for its task, kept on the terminal itself as a herdr-core label.
const MOD = "dev-flow-orgs", LABEL = "dev-flow.icon";
const icons = ["server", "tests", "build", "database", "logs", "git", "deploy", "debug", "container", "web", "cloud", "monitor"];
const iconPath = (name) => `mods/${MOD}/icons/${name}.svg`;

export default class Orgs extends View {
  init(_props, cx) {
    this.orgs = [];
    this.names = new Map(); // tab id -> the name last seen on it
    this.pending = new Map(); // tab id -> the name its session still has to take
    if (checking() || props()?.terminal) return;
    if (props()?.cockpit) this.cockpit = new Cockpit();
    else cx.timer.every(1000, () => this.syncNames());
    // ponytail: the board polls every 15 s while the window shows; watch each .tickets folder if that feels slow.
    if (this.cockpit) cx.timer.every(15000, async (cx) => { await this.cockpit.refresh(this.orgs); cx.notify(); });
    cx.spawn(async (cx) => {
      const r = await exec("sh", ["-c", 'printf %s "${XDG_CONFIG_HOME:-$HOME/.config}/agents-dev-flow-kit"']).catch(() => null);
      const dir = r?.stdout || `${home()}/.config/agents-dev-flow-kit`;
      for (;;) {
        await this.load(`${dir}/state.json`);
        await this.cockpit?.refresh(this.orgs);
        cx.notify();
        try { await watchFolder(dir); } catch { return; } // no state folder yet: the list stays as loaded
      }
    });
  }

  async load(file) {
    try {
      const state = JSON.parse((await readTextFile(file)) ?? "{}"), orgs = state.orgs ?? {}; this.free = state.free || null;
      this.orgs = Object.entries(orgs).map(([name, o]) => ({ name, folder: o.folder, worktrees: o.worktrees, roots: [o.folder, o.worktrees].filter(Boolean) }));
    } catch { /* install.sh is writing it: keep the last good list */ }
  }

  // A name given to a tab while its agent runs goes to the session, and the tab goes back to following the session's
  // title, so a rename on either side shows on both. Tabs named before, or with several agents, keep Herdr's name.
  syncNames() {
    const all = agents(), seen = new Map();
    for (const tab of spaces().flatMap((s) => s.tabs)) {
      const name = tab.named ? tab.name.replace(/\p{Cc}+/gu, " ").trim() : "";
      const before = this.names.get(tab.id);
      seen.set(tab.id, name);
      const own = all.filter((a) => a.tab === tab.id);
      const agent = own.length === 1 && renames.has(own[0].app) ? own[0] : null;
      if (!name || !agent) this.pending.delete(tab.id);
      else if (before !== undefined && before !== name) this.pending.set(tab.id, name);
      if (this.pending.has(tab.id) && !this.sending && (agent.status === "idle" || agent.status === "done")) this.rename(tab.id, agent.address);
    }
    this.names = seen;
    for (const id of this.pending.keys()) if (!seen.has(id)) this.pending.delete(id);
  }

  // One at a time. herdr-core refuses an agent waiting on a dialog; a refused name stays pending for the next tick.
  async rename(id, address) {
    const name = this.pending.get(id);
    this.sending = true;
    try {
      const r = await hc(["send", address, `/rename ${name}`]);
      if (r.code !== 0 || this.pending.get(id) !== name) return;
      this.pending.delete(id);
      run("tab.rename", { id, name: "" });
    } catch { /* herdr-core did not answer: the next tick tries again */ } finally { this.sending = false; }
  }

  // The deepest root wins, so an org inside another org's folder keeps its own panes.
  orgOf(path) {
    let best = null, depth = -1;
    for (const o of this.orgs) for (const r of o.roots) if (inside(path, r) && r.length > depth) { best = o.name; depth = r.length; }
    return best;
  }

  // The popup that picks a terminal's icon; the last choice goes back to the program's own.
  picker({ terminal, current, overlay }) {
    const t = theme();
    const pick = (name) => { hc(["label", terminal, `${LABEL}=${name}`]).catch(() => null); closeOverlay(overlay); };
    const cell = (name) => div().id(`icon-${name}`).size(36).rounded(6).flex().items_center().justify_center().cursor_pointer()
      .when(name === current, (el) => el.bg(t.selected)).hover((s) => s.bg(t.hover)).tooltip(name).accessibility_label(name)
      .on_click(() => pick(name)).child(svg(iconPath(name)).size(18).text_color(t.foreground));
    return v_flex().p(8).gap(4).text_size(13)
      .children([0, 4, 8].map((i) => h_flex().gap(4).children(icons.slice(i, i + 4).map(cell))))
      .child(div().id("icon-none").px(8).py(5).rounded(6).cursor_pointer().text_color(t.muted).hover((s) => s.bg(t.hover)).on_click(() => pick("")).child("Program's icon"));
  }

  render() {
    if (props()?.terminal) return this.picker(props());
    if (this.cockpit) return this.cockpit.render(props().cockpit);
    const t = theme();
    const sp = spaces();
    const tabs = new Map(sp.flatMap((s) => s.tabs).map((x) => [x.id, x]));
    const cwd = new Map(panes().map((p) => [p.pane, p.cwd]));
    const spaceOrg = new Map(sp.map((s) => [s.id, this.orgOf(s.folder)]));
    const list = agents().map((a) => ({ a, org: this.orgOf(cwd.get(a.pane)) ?? spaceOrg.get(a.space) ?? null }));
    const shown = sp.find((s) => s.active);
    const cur = shown ? spaceOrg.get(shown.id) ?? null : null;
    const mine = list.filter((x) => x.org === cur);
    const groups = sp.filter((s) => spaceOrg.get(s.id) === cur || mine.some((x) => x.a.space === s.id))
      .map((s) => ({ s, members: mine.filter((x) => x.a.space === s.id) }));
    const others = list.filter((x) => x.org !== cur).sort((x, y) => urgency(y.a.status) - urgency(x.a.status));
    setAgentOrder([...groups.flatMap((g) => g.members), ...others].map((x) => x.a.address));
    const loose = sp.filter((s) => !spaceOrg.get(s.id));
    const mark = (status) => status === "working"
      ? svg("mods/workspace-chrome/spinner.svg").size(11).flex_none().text_color(t.working).spin(900)
      : div().size(7).flex_none().rounded(4).when(status === "blocked" || status === "done", (el) => el.bg(t[status]));
    const icon = (p) => !p?.icon ? div().size(14).flex_none()
      : p.tint ? svg(p.icon).size(14).flex_none().text_color(t.muted) : image(p.icon).size(14).flex_none();
    const row = (id, active, onClick) => h_flex().id(id).h(28).px(8).gap(7).rounded(6).flex_none().items_center()
      .when(active, (el) => el.bg(t.selected)).hover((s) => s.bg(t.hover)).cursor_pointer().on_click(onClick);
    // A double-click asks for the name, as on Herdr's tab bar.
    const renamable = (el, command, args) => el.on_mouse_down("left", (e) => { if (e.click_count === 2) run(command, args); });
    const text = (s, color = t.foreground) => div().flex_1().min_w(0).truncate().text_color(color).child(s);
    const heading = (s) => div().h(28).px(8).pt(10).flex_none().text_size(11.5).font_medium().text_color(t.dim).truncate().child(s);
    // Beside other agents in one tab, the name goes to the agent's pane, so each row keeps its own.
    const alone = (a) => list.filter((y) => y.a.tab === a.tab).length === 1;
    const agentRow = (x, detail) => renamable(row(`agent-${x.a.address}`, x.a.focused, () => run("pane.focus", { pane: x.a.pane })),
      ...(alone(x.a) ? ["tab.rename", { id: x.a.tab }] : ["pane.rename", { pane: x.a.pane }]))
      .when(!detail, (el) => el.pl(24))
      .child(icon(x.a.program))
      .child(text(label(x.a, tabs.get(x.a.tab)), x.a.status === "idle" ? t.muted : t.foreground))
      .when(Boolean(detail), (el) => el.child(div().flex_none().max_w(90).truncate().text_size(11.5).text_color(t.dim).child(detail)))
      .child(mark(x.a.status));

    // A terminal without an agent: its icon, or a right-click on its row, opens the picker.
    const labels = new Map(terminals().map((x) => [x.address, x.labels?.[LABEL]]));
    const shells = (s) => panes().filter((p) => p.terminal && !p.status && s.tabs.some((x) => x.id === p.tab));
    const shellRow = (p) => {
      const tab = tabs.get(p.tab), single = tab?.panes === 1, chosen = icons.find((n) => n === labels.get(p.terminal));
      const pick = (_e, cx) => { cx.stop_propagation(); openOverlay({ mod: MOD, kind: "popup", width: 172, height: 166, props: { terminal: p.terminal, current: chosen } }); };
      return renamable(row(`terminal-${p.pane}`, p.focused, () => run("pane.focus", { pane: p.pane })),
        ...(single ? ["tab.rename", { id: p.tab }] : ["pane.rename", { pane: p.pane }])).pl(24).on_mouse_down("right", pick)
        .child(div().id(`pick-${p.pane}`).flex_none().tooltip("Choose an icon").on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click(pick)
          .child(chosen ? svg(iconPath(chosen)).size(14).text_color(t.foreground) : icon(p.program)))
        .child(text(p.name ?? (single && tab.named ? tab.name : p.program.name), t.muted));
    };

    // One space per org: its row shows the org's space, opening one in the org folder when there is none.
    const open = (o) => {
      const s = sp.find((s) => s.folder === o.folder) ?? sp.find((s) => spaceOrg.get(s.id) === o.name);
      run(s ? "space.select" : "space.new", s ? { id: s.id } : { name: o.name, folder: o.folder });
    };
    const orgRows = this.orgs.map((o) => row(`org-${o.name}`, o.name === cur, () => open(o))
      .child(text(o.name, sp.some((s) => spaceOrg.get(s.id) === o.name) ? t.foreground : t.muted))
      .child(mark(top(list.filter((x) => x.org === o.name).map((x) => x.a.status)))));
    // The shown org's cockpit: its tab when there is one, else a new one in the org's space.
    const board = panes().find((p) => p.mod === MOD && shown?.tabs.some((x) => x.id === p.tab));
    const cockpitRow = () => row("cockpit", Boolean(board && tabs.get(board.tab)?.active), () => run(...(board ? ["tab.select", { id: board.tab }] : ["tab.new", { space: shown.id, name: "Cockpit", mod: MOD, props: { cockpit: cur } }])))
      .mt(8).child(svg(iconPath("monitor")).size(14).flex_none().text_color(t.foreground)).child(text("Cockpit"));
    if (this.orgs.length) { // the free zone, tied to no org: opens its space, or makes one in the free folder
      const free = loose.find((s) => s.folder === this.free) ?? loose[0];
      orgRows.push(row("org-none", cur === null, () => run(...(free ? ["space.select", { id: free.id }] : ["space.new", { name: "Free", ...(this.free && { folder: this.free }) }])))
        .child(text("Free", loose.length ? t.foreground : t.muted)).child(mark(top(list.filter((x) => !x.org).map((x) => x.a.status)))));
    }

    // A space called after its org adds nothing under the org's heading: its rows come first, without one of its own.
    const inSpace = (g) => [...g.members.map((x) => agentRow(x, null)), ...shells(g.s).map(shellRow)];
    const plain = groups.filter((g) => g.s.name === cur);

    // ponytail: no rail view when the sidebar is folded to its narrow width; add one if the rail gets used.
    return v_flex().id("dev-flow-orgs").size_full().px(6).pb(6).gap(1).text_size(13).overflow_y_scrollbar()
      .when(Boolean(cur), (el) => el.child(cockpitRow()))
      .when(orgRows.length > 0, (el) => el.child(heading("Orgs")).children(orgRows))
      .child(heading(cur ?? (this.orgs.length ? "Free" : "Spaces")))
      .children(plain.flatMap(inSpace))
      .children(groups.filter((g) => !plain.includes(g)).flatMap((g) => [
        renamable(row(`space-${g.s.id}`, g.s.active, () => run("space.select", { id: g.s.id })), "space.rename", { id: g.s.id })
          .child(text(g.s.name)).child(mark(g.s.status)),
        ...inSpace(g),
      ]))
      .when(others.length > 0, (el) => el.child(heading("Other orgs"))
        .children(others.map((x) => agentRow(x, x.org ?? x.a.space_name))));
  }
}
