import { classes } from "./settings.js";
import { progression, terrain, variation } from "./model.js";
import { profileData, campaignData, boardData, issueData } from "./github.js";

const owned = "data-ghrpg-owned";
const tileAttribute = "data-ghrpg-tile";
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

function profile(data, page, settings, ledger) {
  const root = panel(label(settings, "Profile overview", "Adventurer Profile"), "ghrpg-profile");
  const sheet = element("div", "ghrpg-sheet");
  const identity = element("div", "ghrpg-identity");
  identity.append(element("h3", "", data.name), element("p", "ghrpg-handle", `@${page.owner}`));
  if (page.self) {
    const character = label(settings, classes[settings.character], settings.character);
    identity.append(element("p", "ghrpg-class", character));
  }
  sheet.append(identity);
  const stats = element("dl", "ghrpg-fields");
  field(stats, "Languages on public pins", data.languages.join(" · ") || "Unavailable");
  field(stats, label(settings, "Stars on public pins", "Reputation · stars on public pins"),
    data.stars.length ? data.stars.map(star => ({ ...star, label: `${star.path.split("/").at(-2)} ${star.label}` })) : "Unavailable");
  if (page.self) {
    field(stats, label(settings, "Assigned issues", "Current quests"), [{ label: "Open assignments", path: "/issues/assigned" }]);
  }
  if (data.party.length) field(stats, label(settings, "People in visible activity", "Party members in visible activity"), data.party);
  if (data.organizations.length) field(stats, "Organizations in visible activity", data.organizations);
  sheet.append(stats);
  if (settings.xp && page.self) {
    const progress = progression(ledger, page.owner);
    const progressSection = element("div", "ghrpg-progress");
    progressSection.append(element("strong", "", `Level ${progress.level}`), element("p", "", `${progress.xp} XP · local estimate`));
    const meter = element("progress");
    meter.max = 100;
    meter.value = progress.xp % 100;
    meter.setAttribute("aria-label", "XP toward next level");
    progressSection.append(meter, element("p", "ghrpg-muted", `${100 - meter.value} XP to next level`));
    sheet.append(progressSection);
    field(stats, "Local achievements", progress.earned.join(" · ") || "None recorded yet");
  }
  root.append(sheet);
  if (data.activities.length) {
    const details = element("details", "ghrpg-details");
    details.append(element("summary", "", label(settings, "Recent activity", "Recent adventures")));
    const items = element("ul");
    for (const activity of data.activities) items.append(element("li", "", activity));
    details.append(items);
    root.append(details);
  }
  return root;
}

function campaign(data, page, settings) {
  const root = panel(label(settings, "Repository overview", "Adventure Campaign"));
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
  field(fields, "Recent commits", [...data.commits, { label: "Commit history", path: data.history }]);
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
  #tiles = new Map();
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

    const signature = data => JSON.stringify(data, (key, value) => key === "anchor" ? undefined : value);
    const profileInfo = page.type === "profile" ? profileData(page) : null;
    this.#mount("profile", profileInfo?.anchor, profileInfo && signature([profileInfo, page, settings, progression(ledger, page.owner)]),
      () => profile(profileInfo, page, settings, ledger));
    const campaignInfo = page.type === "campaign" ? campaignData(page) : null;
    this.#mount("campaign", campaignInfo?.anchor, campaignInfo && signature([campaignInfo, settings.terminology]),
      () => campaign(campaignInfo, page, settings));
    const issue = page.type === "issue" ? issueData(settings) : null;
    this.#mount("issue", issue?.anchor, issue && signature([issue, settings]),
      () => questMetadata(issue, settings));
    const board = page.type === "board" ? boardData(page, settings) : null;
    this.#mount("board", board?.anchor, String(settings.terminology), () => panel(label(settings, "Issue Board", "Quest Board"), "ghrpg-board"));
    this.#updateRows(board?.rows ?? [], settings);
    this.#updateMap(page.type === "profile" ? calendar : null, settings, toggleMap);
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

  #updateMap(calendar, settings, toggle) {
    const active = settings.map && !!calendar;
    const tiles = active ? calendar.cells : [];
    const current = new Set(tiles.map(tile => tile.cell));
    for (const [cell, title] of this.#tiles) {
      if (current.has(cell)) continue;
      cell.removeAttribute(tileAttribute);
      if (title && cell.title === title) cell.removeAttribute("title");
      this.#tiles.delete(cell);
    }
    for (const { cell, date, level, label: tip } of tiles) {
      const value = `${level}-${variation(date)}`;
      if (cell.getAttribute(tileAttribute) !== value) cell.setAttribute(tileAttribute, value);
      if (this.#tiles.has(cell)) continue;
      const title = !cell.hasAttribute("title") && !cell.hasAttribute("aria-describedby") && tip ? `${date} · ${tip}` : "";
      if (title) cell.title = title;
      this.#tiles.set(cell, title);
    }
    this.#mount("map", calendar?.anchor, `${active}:${settings.terminology}`, () => {
      const title = active ? label(settings, "Contribution terrain", "Adventure Map") : "Contribution Graph";
      const root = panel(title, "ghrpg-mapbar");
      const button = element("button", "ghrpg-button", active ? "Show original graph" : "Show terrain map");
      button.type = "button";
      button.addEventListener("click", toggle);
      root.append(button);
      if (active) {
        const legend = element("ul", "ghrpg-legend");
        for (const [level, name] of terrain.entries()) {
          const item = element("li");
          const icon = element("span");
          icon.setAttribute(tileAttribute, `${level}-0`);
          icon.setAttribute("aria-hidden", "true");
          item.append(icon, settings.terminology ? name : ["None", "Low", "Medium", "High", "Very high"][level]);
          legend.append(item);
        }
        root.append(legend);
      }
      return root;
    });
  }

  clear() {
    for (const { node } of this.#views.values()) node.remove();
    this.#views.clear();
    for (const [node, { original, applied }] of this.#renamed) if (node.data === applied) node.data = original;
    this.#renamed.clear();
    for (const [cell, title] of this.#tiles) {
      cell.removeAttribute(tileAttribute);
      if (title && cell.title === title) cell.removeAttribute("title");
    }
    this.#tiles.clear();
    for (const badge of this.#rows.values()) badge.remove();
    this.#rows.clear();
  }
}
