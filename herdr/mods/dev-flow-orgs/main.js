// The kit's sidebar (G8, G25): one row per org, the shown org's spaces with their agents, then the other orgs'
// agents at the bottom. The orgs are the folders the user gave install.sh (its state.json); a pane belongs to the
// org whose folder or worktree root holds its working directory. Tab names and icons are Herdr's own tab bar.
import { View, div, image, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, checking, exec, home, panes, readTextFile, run, setAgentOrder, spaces, theme, watchFolder } from "herdr";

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
  const live = clean(a.title);
  const path = /^[~/]/.test((a.title ?? "").replace(/^[^\p{L}\p{N}~/]+/u, ""));
  const telling = live && !path && !live.includes("@") && live !== a.program?.name && live.toLowerCase() !== a.program?.key;
  return telling ? live : a.program?.name ?? a.tab_name;
}

export default class Orgs extends View {
  init(_props, cx) {
    this.orgs = [];
    if (checking()) return;
    cx.spawn(async (cx) => {
      const r = await exec("sh", ["-c", 'printf %s "${XDG_CONFIG_HOME:-$HOME/.config}/agents-dev-flow-kit"']).catch(() => null);
      const dir = r?.stdout || `${home()}/.config/agents-dev-flow-kit`;
      for (;;) {
        await this.load(`${dir}/state.json`);
        cx.notify();
        try { await watchFolder(dir); } catch { return; } // no state folder yet: the list stays as loaded
      }
    });
  }

  async load(file) {
    try {
      const orgs = JSON.parse((await readTextFile(file)) ?? "{}").orgs ?? {};
      this.orgs = Object.entries(orgs).map(([name, o]) => ({ name, folder: o.folder, roots: [o.folder, o.worktrees].filter(Boolean) }));
    } catch { /* install.sh is writing it: keep the last good list */ }
  }

  // The deepest root wins, so an org inside another org's folder keeps its own panes.
  orgOf(path) {
    let best = null, depth = -1;
    for (const o of this.orgs) for (const r of o.roots) if (inside(path, r) && r.length > depth) { best = o.name; depth = r.length; }
    return best;
  }

  render() {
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
    const text = (s, color = t.foreground) => div().flex_1().min_w(0).truncate().text_color(color).child(s);
    const heading = (s) => div().h(28).px(8).pt(10).flex_none().text_size(11.5).font_medium().text_color(t.dim).truncate().child(s);
    const agentRow = (x, detail) => row(`agent-${x.a.address}`, x.a.focused, () => run("pane.focus", { pane: x.a.pane }))
      .when(!detail, (el) => el.pl(24))
      .child(icon(x.a.program))
      .child(text(label(x.a, tabs.get(x.a.tab)), x.a.status === "idle" ? t.muted : t.foreground))
      .when(Boolean(detail), (el) => el.child(div().flex_none().max_w(90).truncate().text_size(11.5).text_color(t.dim).child(detail)))
      .child(mark(x.a.status));

    // One space per org: its row shows the org's space, opening one in the org folder when there is none.
    const open = (o) => {
      const s = sp.find((s) => s.folder === o.folder) ?? sp.find((s) => spaceOrg.get(s.id) === o.name);
      run(s ? "space.select" : "space.new", s ? { id: s.id } : { name: o.name, folder: o.folder });
    };
    const orgRows = this.orgs.map((o) => row(`org-${o.name}`, o.name === cur, () => open(o))
      .child(text(o.name, sp.some((s) => spaceOrg.get(s.id) === o.name) ? t.foreground : t.muted))
      .child(mark(top(list.filter((x) => x.org === o.name).map((x) => x.a.status)))));
    if (this.orgs.length && loose.length) {
      orgRows.push(row("org-none", cur === null, () => run("space.select", { id: loose[0].id }))
        .child(text("Other spaces", t.muted)).child(mark(top(list.filter((x) => !x.org).map((x) => x.a.status)))));
    }

    // ponytail: no rail view when the sidebar is folded to its narrow width; add one if the rail gets used.
    return v_flex().id("dev-flow-orgs").size_full().px(6).pb(6).gap(1).text_size(13).overflow_y_scrollbar()
      .when(orgRows.length > 0, (el) => el.child(heading("Orgs")).children(orgRows))
      .child(heading(cur ?? (this.orgs.length ? "Other spaces" : "Spaces")))
      .children(groups.flatMap((g) => [
        row(`space-${g.s.id}`, g.s.active, () => run("space.select", { id: g.s.id }))
          .child(text(g.s.name)).child(mark(g.s.status)),
        ...g.members.map((x) => agentRow(x, null)),
      ]))
      .when(others.length > 0, (el) => el.child(heading("Other orgs"))
        .children(others.map((x) => agentRow(x, x.org ?? x.a.space_name))));
  }
}
