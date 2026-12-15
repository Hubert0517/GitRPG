import { pixelIcon, areaScene } from "./pixel.js";
import { siteZone } from "./site.js";

const owned = "data-ghrpg-owned";
const part = "data-ghrpg-immersive-part";
const make = (tag, name, text) => {
  const node = document.createElement(tag);
  if (name) node.className = name;
  if (text !== undefined) node.textContent = text;
  return node;
};
const destinations = [
  ["/issues", "Quest Board", "Issues", "scroll"],
  ["/pulls", "Quest Submissions", "Pull requests", "sword"],
  ["/explore", "World Atlas", "Explore", "mountain"],
  ["/notifications", "Messenger Hall", "Notifications", "standard"]
];

export function archiveKind(path, folder = false) {
  if (folder) return "chest";
  const name = path.split("/").at(-1).toLowerCase();
  if (/^(readme|license|changelog|contributing)(\.|$)|\.(md|mdx|rst|txt)$/.test(name)) return "book";
  if (/\.(png|jpe?g|gif|webp|svg|ico|avif|bmp)$/.test(name)) return "crystal";
  if (/^(\.|dockerfile|makefile)|\.(json|ya?ml|toml|ini|lock|xml|env|cfg)$/.test(name)) return "rune";
  return "scroll";
}

function nativePath(link) {
  try {
    const url = new URL(link.href, location.href);
    return url.origin === location.origin ? url.pathname : "";
  } catch {
    return "";
  }
}

function hero(settings, mode) {
  const section = make("section", "ghrpg-guild-hall");
  section.setAttribute(owned, "");
  section.setAttribute("aria-label", settings.terminology ? "Guild Hall" : "GitHub home shortcuts");
  const head = make("div", "ghrpg-hall-head");
  if (settings.intensity !== "off") {
    const art = areaScene("lodge", mode, settings.intensity);
    art.className = "ghrpg-hall-landscape";
    head.append(art);
  }
  const copy = make("div", "ghrpg-hall-copy");
  copy.append(make("p", "ghrpg-hall-kicker", "GITRPG"),
    make("h2", "", settings.terminology ? "Guild Hall" : "GitHub home"),
    make("p", "", "Continue your work. Discover your next adventure."));
  head.append(copy);
  const nav = make("nav", "ghrpg-hall-destinations");
  nav.setAttribute("aria-label", "GitRPG shortcuts");
  for (const [path, rpg, plain, sprite] of destinations) {
    const link = make("a", "ghrpg-hall-link");
    link.href = path;
    if (settings.intensity !== "off") link.append(pixelIcon(sprite, 32));
    const words = make("span", "");
    words.append(make("strong", "", settings.terminology ? rpg : plain),
      make("small", "", settings.terminology ? plain : "Open in GitHub"));
    link.append(words);
    nav.append(link);
  }
  section.append(head, nav);
  return section;
}

const campaignTabs = [
  ["code", "", "Archive", "Code", "chest"],
  ["issues", "/issues", "Quest Board", "Issues", "scroll"],
  ["pulls", "/pulls", "Quest Submissions", "Pull requests", "sword"],
  ["actions", "/actions", "Guild Workshop", "Actions", "rune"],
  ["projects", "/projects", "Campaign Planner", "Projects", "standard"],
  ["wiki", "/wiki", "Lore Library", "Wiki", "book"],
  ["discussions", "/discussions", "Guild Tavern", "Discussions", "lodge"],
  ["security", "/security", "Guild Defence", "Security", "fortress"],
  ["insights", "/pulse", "Campaign Records", "Insights", "castle"],
  ["settings", "/settings", "Configuration", "Settings", "rune"]
];

function campaignNavigation(page) {
  const prefix = "/" + page.slug;
  const links = [...document.querySelectorAll("a[data-tab-item], .UnderlineNav a[href], .AppHeader-localBar a[href]")]
    .filter(link => !link.closest("[data-ghrpg-owned]"));
  const tabs = [];
  for (const [key, suffix, rpg, plain, sprite] of campaignTabs) {
    const native = links.find(link => {
      const path = nativePath(link);
      return path === prefix + suffix || key === "insights" && path === prefix + "/graphs/contributors";
    });
    if (native) tabs.push({ key, path: nativePath(native), rpg, plain, sprite });
  }
  return tabs;
}

function campaignRail(page, settings, tabs) {
  const nav = make("nav", "ghrpg-campaign-rail");
  nav.setAttribute(owned, "");
  nav.setAttribute("aria-label", "Campaign shortcuts");
  const header = make("div", "ghrpg-rail-head");
  if (settings.intensity !== "off") header.append(pixelIcon("castle", 34));
  const copy = make("div", "");
  copy.append(make("small", "", settings.terminology ? "CAMPAIGN" : "REPOSITORY"),
    make("strong", "", page.repository));
  header.append(copy);
  nav.append(header);
  const list = make("ul", "ghrpg-rail-links");
  for (const tab of tabs) {
    const item = make("li", "");
    const link = make("a", "ghrpg-rail-link");
    link.href = tab.path;
    if (tab.key === "code") link.setAttribute("aria-current", "page");
    if (settings.intensity !== "off") link.append(pixelIcon(tab.sprite, 22));
    const words = make("span", "");
    words.append(make("strong", "", settings.terminology ? tab.rpg : tab.plain));
    if (settings.terminology) words.append(make("small", "", tab.plain));
    link.append(words);
    item.append(link);
    list.append(item);
  }
  nav.append(list);
  return nav;
}

export class ImmersiveView {
  #hero;
  #rail;
  #icons = new Map();
  #marks = new Map();

  update(page, settings) {
    if (!settings.immersive) {
      this.clear();
      return;
    }
    const zone = siteZone(location.pathname, page);
    if (zone === "auth") {
      this.clear();
      return;
    }
    const root = document.documentElement;
    root.dataset.ghrpgImmersive = "";
    const wanted = new Map();
    const marked = new Map();
    const main = document.querySelector('main, [role="main"]');
    const home = zone === "dashboard" && Boolean(document.querySelector('meta[name="user-login"]')?.content) ? main : null;
    const mode = root.dataset.ghrpgTheme ?? "light";
    const sig = [settings.terminology, settings.intensity, mode].join(":");
    if (this.#hero && (!home || this.#hero.anchor !== home || this.#hero.sig !== sig || !this.#hero.node.isConnected)) {
      this.#hero.node.remove();
      this.#hero = null;
    }
    if (home && !this.#hero) {
      const node = hero(settings, mode);
      home.prepend(node);
      this.#hero = { anchor: home, node, sig };
    }
    if (home) {
      for (const node of document.querySelectorAll(".dashboard-sidebar, .dashboard-feed, #dashboard-repos-filter-left, [data-testid=feed-container]")) {
        marked.set(node, "hall-panel");
      }
    }

    const archive = zone === "archive" && page.slug && (!page.view || page.view === "tree");
    const shell = archive ? document.querySelector("#repo-content-pjax-container") : null;
    const tabs = shell ? campaignNavigation(page) : [];
    const railSignature = JSON.stringify([page.slug, settings.terminology, settings.intensity, tabs]);
    if (this.#rail && (!shell || tabs.length < 2 || this.#rail.anchor !== shell
        || this.#rail.signature !== railSignature || !this.#rail.node.isConnected)) {
      this.#rail.node.remove();
      this.#rail.anchor.removeAttribute("data-ghrpg-campaign-shell");
      this.#rail = null;
    }
    if (shell && tabs.length >= 2 && !this.#rail) {
      const node = campaignRail(page, settings, tabs);
      shell.prepend(node);
      this.#rail = { anchor: shell, node, signature: railSignature };
    }
    if (this.#rail) {
      // Only use the two-column shell for a known GitHub code-view mount.
      // Unknown markup falls back to a horizontal rail; no native nodes move.
      const app = shell.querySelector(':scope > react-app[app-name="code-view"]');
      const safe = app && [...shell.children].every(node =>
        node === app || node === this.#rail.node || node.matches("script, style, template, [hidden]"));
      const mode = safe ? "sidebar" : "inline";
      if (shell.getAttribute("data-ghrpg-campaign-shell") !== mode) shell.setAttribute("data-ghrpg-campaign-shell", mode);
    }
    if (archive) {
      const prefix = "/" + page.slug + "/";
      for (const row of document.querySelectorAll("tr.react-directory-row, .js-navigation-item")) {
        if (row.closest("article, .markdown-body, [data-ghrpg-owned]")) continue;
        const links = [...row.querySelectorAll("a[href]")];
        const link = links.find(a => {
          const path = nativePath(a);
          return path.startsWith(prefix + "tree/") || path.startsWith(prefix + "blob/");
        });
        if (!link) continue;
        const path = nativePath(link);
        const kind = archiveKind(path, path.startsWith(prefix + "tree/"));
        marked.set(row, "inventory-row");
        if (settings.intensity === "off") continue;
        for (const icon of row.querySelectorAll('svg.octicon-file-directory-fill[aria-hidden="true"], svg.octicon-file[aria-hidden="true"], svg.octicon-file-directory[aria-hidden="true"]')) {
          wanted.set(icon, { kind, placement: "before" });
        }
      }
      for (const table of document.querySelectorAll("table:has(tr.react-directory-row)")) {
        if ([...table.querySelectorAll("tr.react-directory-row")].some(row => marked.has(row))) marked.set(table, "inventory");
      }
    }

    if (["quests", "globalIssues", "pulls"].includes(zone)) {
      const expected = zone === "pulls" ? "pull" : "issues";
      for (const link of document.querySelectorAll('a[data-testid="issue-listitem-title-link"], a[data-testid="pull-request-listitem-title-link"], a.Link--primary[data-hovercard-type="issue"], a.Link--primary[data-hovercard-type="pull_request"], a[id^="issue_"][id$="_link"]')) {
        const path = nativePath(link);
        const pieces = path.split("/").filter(Boolean);
        if (pieces.length !== 4 || pieces[2] !== expected || !/^\d+$/.test(pieces[3])) continue;
        if (page.slug && pieces.slice(0, 2).join("/") !== page.slug) continue;
        const row = link.closest("[data-listview-item-title-container], .js-issue-row, .Box-row") ?? link.closest("h3");
        if (row) marked.set(row, "quest-row");
        if (settings.intensity !== "off") wanted.set(link, { kind: expected === "pull" ? "sword" : "scroll", placement: "inside" });
      }
      for (const surface of document.querySelectorAll('[data-testid="issues-list-surface"], [data-testid="issue-body"], #issue-body, .gh-header, #discussion_bucket')) {
        marked.set(surface, "quest-surface");
      }
    }
    if (zone === "actions") {
      for (const surface of document.querySelectorAll(".workflow-list, .Box:has(.Box-header)")) marked.set(surface, "workshop");
    }

    for (const [target, old] of this.#icons) {
      const spec = wanted.get(target);
      if (!spec || spec.kind !== old.kind || !old.node.isConnected) {
        old.node.remove();
        this.#icons.delete(target);
      }
    }
    for (const [target, spec] of wanted) {
      if (this.#icons.has(target)) continue;
      const node = pixelIcon(spec.kind, 20);
      node.className = "ghrpg-inventory-art";
      node.setAttribute(owned, "");
      if (spec.placement === "inside") target.prepend(node);
      else {
        node.classList.add("ghrpg-replaces-native-icon");
        target.before(node);
      }
      this.#icons.set(target, { node, kind: spec.kind });
    }
    for (const node of this.#marks.keys()) if (!marked.has(node)) node.removeAttribute(part);
    for (const [node, value] of marked) if (node.getAttribute(part) !== value) node.setAttribute(part, value);
    this.#marks = marked;
  }

  clear() {
    this.#hero?.node.remove();
    this.#hero = null;
    this.#rail?.node.remove();
    this.#rail?.anchor.removeAttribute("data-ghrpg-campaign-shell");
    this.#rail = null;
    for (const { node } of this.#icons.values()) node.remove();
    this.#icons.clear();
    for (const node of this.#marks.keys()) node.removeAttribute(part);
    this.#marks.clear();
    delete document.documentElement.dataset.ghrpgImmersive;
  }
}
