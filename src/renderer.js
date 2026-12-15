import { campaignData, boardData, issueData } from "./github.js";
import { AdventureMap } from "./map.js";
import { ProfileView } from "./profile.js";
import { SiteView } from "./site.js";
import { ImmersiveView } from "./immersive.js";
import { PixelPortraits } from "./portraits.js";

const owned = "data-ghrpg-owned";
const rename = {
  Repositories: "Campaigns",
  Issues: "Quests",
  "Pull requests": "Quest submissions",
  "Pull Requests": "Quest submissions",
  Actions: "Guild Workshop",
  Branches: "Alternate timelines",
  Releases: "Achievements",
  Contributors: "Party members",
  Milestones: "Chapters",
  Stars: "Reputation"
};
const label = (settings, plain, rpg) => settings.terminology ? rpg : plain;

function element(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined) node.textContent = value;
  return node;
}

function panel(title, extraClass = "") {
  const section = element("section", `ghrpg-panel ${extraClass}`.trim());
  section.setAttribute("aria-label", title);
  section.append(element("h2", "ghrpg-title", title));
  return section;
}

function link(text, path) {
  const anchor = element("a", "", text);
  if (path?.startsWith("/") && !path.startsWith("//") && !path.includes("\\")) anchor.href = path;
  return anchor;
}

function list(parent, items) {
  items.forEach((item, index) => {
    if (index) parent.append(" · ");
    parent.append(item.path ? link(item.label, item.path) : item.label);
  });
}

function field(parent, key, value) {
  const group = element("div", "ghrpg-field");
  group.append(element("dt", "", key));
  const content = element("dd");
  if (Array.isArray(value)) list(content, value);
  else content.textContent = value;
  group.append(content);
  parent.append(group);
}

function campaign(data, page, settings) {
  const root = panel(label(settings, "Repository overview", "Adventure Campaign"), "ghrpg-campaign-panel");
  const content = element("div", "ghrpg-body");
  content.append(element("h3", "", data.name));
  const fields = element("dl", "ghrpg-fields ghrpg-campaign-fields");
  const prefix = `/${page.slug}`;
  if (data.hasIssues) field(fields, label(settings, "Open issues", "Open quests"), [
    { label: data.open === null ? "View open issues" : String(data.open), path: `${prefix}/issues?q=is%3Aissue+is%3Aopen` }
  ]);
  field(fields, label(settings, "Contributors", "Party members"), [{ label: data.party || "View contributors", path: `${prefix}/graphs/contributors` }]);
  if (data.hasIssues) field(fields, label(settings, "Milestones", "Chapters"), [
    ...data.chapters.map(item => ({ ...item, label: item.progress === null ? item.label : `${item.label} (${item.progress}% of issues closed)` })),
    { label: "All milestones", path: `${prefix}/milestones` }
  ]);
  field(fields, label(settings, "Release history", "Achievements"), [...data.releases, { label: "All releases", path: `${prefix}/releases` }]);
  field(fields, "Recent activity", [...data.commits.slice(0, 1), { label: "Commit history", path: data.history }]);
  if (data.stars) field(fields, label(settings, "Stars", "Reputation"), [{ label: data.stars, path: `${prefix}/stargazers` }]);
  if (data.forks) field(fields, "Forks", [{ label: data.forks, path: `${prefix}/forks` }]);
  content.append(fields);
  if (data.hasIssues && !data.chapters.some(chapter => chapter.progress !== null)) {
    content.append(element("p", "ghrpg-muted", "Milestone progress uses the share of issues closed when GitHub shows both counts."));
  }
  root.append(content);
  return root;
}

function questMetadata(data, settings) {
  const root = panel(label(settings, "Issue details", "Quest Details"));
  const fields = element("dl", "ghrpg-fields ghrpg-campaign-fields ghrpg-body");
  if (data.status) field(fields, "Status", data.status);
  if (data.categories.length) field(fields, "Category", data.categories.map(([plain, rpg]) => label(settings, plain, rpg)).join(" · "));
  field(fields, "Difficulty", data.difficulty ?? "Unspecified");
  if (data.assignees.length) field(fields, label(settings, "Assignees", "Assigned adventurers"), data.assignees);
  if (data.milestones.length) field(fields, label(settings, "Milestone", "Chapter"), data.milestones);
  if (settings.xp && !data.closed) field(fields, "Estimated local reward", `${settings.rates.issue} XP for a verified closure`);
  root.append(fields);
  return root;
}

export class Renderer {
  #views = new Map();
  #renamed = new Map();
  #map = new AdventureMap();
  #profile = new ProfileView();
  #site = new SiteView();
  #immersive = new ImmersiveView();
  #portraits = new PixelPortraits();
  #rows = new Map();

  #mount(key, anchor, signature, create) {
    let projected = this.#views.get(key);
    const restoreButtonFocus = key === "map" && projected?.node.contains(document.activeElement);
    if ((!anchor || projected?.anchor !== anchor || projected.signature !== signature || !projected.node.isConnected) && projected) {
      projected.node.remove();
      this.#views.delete(key);
      projected = null;
    }
    if (anchor?.parentElement && !projected) {
      const node = create();
      node.setAttribute(owned, "");
      anchor.before(node);
      this.#views.set(key, { anchor, signature, node });
      if (restoreButtonFocus) node.querySelector("button")?.focus({ preventScroll: true });
    }
  }

  update(page, settings, ledger, calendar, toggleMap) {
    for (const [node, value] of this.#renamed) {
      if (!node.isConnected || !settings.terminology) {
        if (node.data === value.applied) node.data = value.original;
        this.#renamed.delete(node);
      }
    }
    if (settings.terminology) {
      for (const link of document.querySelectorAll("a[data-tab-item], a[href$='/releases'], a[href$='/branches'], a[href$='/graphs/contributors'], a[href$='/milestones']")) {
        if (link.closest(".markdown-body, article, [data-ghrpg-owned], [contenteditable=true]")) continue;
        const parent = link.querySelector('[data-component="text"]') ?? link;
        for (const node of parent.childNodes) {
          if (node.nodeType !== Node.TEXT_NODE || !Object.hasOwn(rename, node.data.trim()) || this.#renamed.get(node)?.applied === node.data) continue;
          const original = node.data;
          const applied = original.replace(original.trim(), rename[original.trim()]);
          this.#renamed.set(node, { original, applied });
          node.data = applied;
        }
      }
    }

    this.#site.update(page, settings);
    this.#immersive.update(page, settings);
    const signature = data => JSON.stringify(data, (key, value) => key === "anchor" ? undefined : value);
    const pinAnchor = this.#profile.update(page, settings, ledger);
    const campaignInfo = page.type === "campaign" ? campaignData(page) : null;
    this.#mount("campaign", campaignInfo?.anchor, campaignInfo && signature([campaignInfo, settings.terminology]),
      () => campaign(campaignInfo, page, settings));
    const issue = page.type === "issue" ? issueData(settings) : null;
    this.#mount("issue", issue?.anchor, issue && signature([issue, settings]),
      () => questMetadata(issue, settings));
    const board = page.type === "board" ? boardData(page, settings) : null;
    this.#mount("board", board?.anchor, String(settings.terminology), () => panel(label(settings, "Issue Board", "Quest Board"), "ghrpg-board"));
    this.#updateRows(board?.rows ?? [], settings);
    this.#map.update(page.type === "profile" ? calendar : null, settings, toggleMap, pinAnchor);
    this.#portraits.update(settings);
  }

  #updateRows(rows, settings) {
    const visible = new Set(rows.map(row => row.target));
    for (const [target, badge] of this.#rows) {
      if (!visible.has(target) || !badge.isConnected) {
        badge.remove();
        this.#rows.delete(target);
      }
    }
    for (const row of rows) {
      const terms = row.categories.map(([plain, rpg]) => label(settings, plain, rpg));
      if (row.difficulty) terms.push(`Difficulty ${row.difficulty}`);
      let badge = this.#rows.get(row.target);
      if (!terms.length) {
        badge?.remove();
        this.#rows.delete(row.target);
        continue;
      }
      if (!badge) {
        badge = element("span", "ghrpg-quest-tag");
        badge.setAttribute(owned, "");
        row.target.append(badge);
        this.#rows.set(row.target, badge);
      }
      const value = terms.join(" · ");
      if (badge.textContent !== value) badge.textContent = value;
    }
  }

  clear() {
    for (const { node } of this.#views.values()) node.remove();
    this.#views.clear();
    for (const [node, { original, applied }] of this.#renamed) if (node.data === applied) node.data = original;
    this.#renamed.clear();
    this.#map.clear();
    this.#profile.clear();
    this.#site.clear();
    this.#immersive.clear();
    this.#portraits.clear();
    for (const badge of this.#rows.values()) badge.remove();
    this.#rows.clear();
  }
}
