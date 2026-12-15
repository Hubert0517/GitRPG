import { pixelIcon, areaScene } from "./pixel.js";
import { brandIcon } from "./brand.js";

const mark = "data-ghrpg-site-part";
const owned = "data-ghrpg-owned";
const zones = {
  dashboard: ["Guild Hall", "Your development home", "lodge"],
  explore: ["World Atlas", "Discover projects and developers", "mountain"],
  search: ["Guild Archives", "Search GitHub", "standard"],
  notifications: ["Messenger Hall", "GitHub notifications", "standard"],
  settings: ["Guild Configuration", "Account or repository settings", "fortress"],
  pulls: ["Quest Submissions", "Pull requests and code review", "fortress"],
  actions: ["Guild Workshop", "Workflow runs and automation", "crystal"],
  projects: ["Campaign Planner", "GitHub project boards", "standard"],
  security: ["Guild Defence", "Repository security", "fortress"],
  insights: ["Campaign Records", "Repository insights", "castle"],
  releases: ["Campaign Chronicles", "Published releases", "castle"],
  wiki: ["Lore Library", "Repository wiki", "lodge"],
  discussions: ["Guild Tavern", "Repository discussions", "lodge"],
  globalIssues: ["Quest Ledger", "Your GitHub issues", "standard"]
};

export function siteZone(path, page = {}) {
  const [first, second] = path.split("/").filter(Boolean);
  if (["login", "signup", "session", "sessions", "password_reset", "two-factor", "account", "oauth", "logout", "join"].includes(first)) return "auth";
  if (page.type === "profile") return "profile";
  if (page.slug) {
    if (!page.view || ["tree", "blob", "commit", "commits", "branches", "tags"].includes(page.view)) return "archive";
    if (page.view === "issues") return "quests";
    if (["pull", "pulls"].includes(page.view)) return "pulls";
    if (["pulse", "graphs", "network", "community"].includes(page.view)) return "insights";
    return Object.hasOwn(zones, page.view) ? page.view : "repository";
  }
  if (!first || first === "dashboard" || first === "feed") return "dashboard";
  if (first === "trending" || first === "topics" || first === "collections" || first === "explore") return "explore";
  if (first === "issues") return "globalIssues";
  if (first === "pulls") return "pulls";
  if (first === "search" || first === "notifications" || first === "settings" || first === "projects") return first;
  if (first === "orgs" && second) return "organization";
  return "general";
}

const tabSprites = {
  code: "lodge", issues: "standard", pulls: "fortress", "pull-requests": "fortress", actions: "crystal",
  projects: "standard", wiki: "lodge", security: "fortress", "security-and-quality": "fortress", insights: "castle",
  settings: "bridge", discussions: "lodge", releases: "castle", repositories: "lodge",
  overview: "standard", stars: "crystal", packages: "lodge"
};

function visibleAnchor() {
  return document.querySelector('main, [role="main"], #js-repo-pjax-container, #repo-content-pjax-container');
}

function createBanner(zone, terminology, intensity, mode) {
  const [title, subtitle, sprite] = zones[zone];
  const banner = document.createElement("div");
  banner.className = "ghrpg-zone-banner";
  banner.setAttribute(owned, "");
  if (intensity !== "off") banner.append(pixelIcon(sprite, 36));
  const words = document.createElement("div");
  const name = document.createElement("p");
  name.className = "ghrpg-zone-name";
  name.textContent = terminology ? title : subtitle;
  const hint = document.createElement("p");
  hint.className = "ghrpg-zone-hint";
  hint.textContent = terminology ? subtitle : "GitRPG";
  words.append(name, hint);
  banner.append(words);
  if (intensity === "full") {
    const art = areaScene(sprite, mode, intensity);
    art.className = "ghrpg-zone-scene";
    banner.append(art);
  }
  return banner;
}

export class SiteView {
  #tabs = new Map();
  #banner;
  #logos = new Map();

  update(page, settings) {
    const zone = siteZone(location.pathname, page);
    document.documentElement.dataset.ghrpgSite = zone;
    this.#updateLogos(zone !== "auth" && settings.intensity === "full");
    const tabs = new Set();
    if (zone !== "auth" && settings.intensity !== "off") {
      for (const link of document.querySelectorAll("a[data-tab-item]")) {
        const key = link.getAttribute("data-tab-item").toLowerCase();
        if (!Object.hasOwn(tabSprites, key)) continue;
        tabs.add(link);
        let icon = this.#tabs.get(link);
        if (!icon?.isConnected) {
          icon = pixelIcon(tabSprites[key], 18);
          icon.className = "ghrpg-tab-art";
          icon.setAttribute(owned, "");
          link.prepend(icon);
          this.#tabs.set(link, icon);
        }
        link.setAttribute(mark, "tab");
      }
    }
    for (const [link, icon] of this.#tabs) {
      if (tabs.has(link)) continue;
      icon.remove();
      link.removeAttribute(mark);
      this.#tabs.delete(link);
    }

    const immersiveHome = zone === "dashboard" && settings.immersive && Boolean(document.querySelector('meta[name="user-login"]')?.content);
    const anchor = Object.hasOwn(zones, zone) && !immersiveHome ? visibleAnchor() : null;
    const mode = document.documentElement.dataset.ghrpgTheme ?? "light";
    const signature = [zone, settings.terminology, settings.intensity, mode].join(":");
    if (this.#banner && (!anchor || this.#banner.anchor !== anchor || this.#banner.signature !== signature || !this.#banner.node.isConnected)) {
      this.#banner.node.remove();
      this.#banner = null;
    }
    if (anchor && !this.#banner) {
      const node = createBanner(zone, settings.terminology, settings.intensity, mode);
      anchor.prepend(node);
      this.#banner = { node, anchor, signature };
    }
  }

  #updateLogos(enabled) {
    const candidates = enabled ? [...document.querySelectorAll('a.AppHeader-logo, .AppHeader-logo a, .Header a.Header-link')]
      .filter(link => {
        const url = new URL(link.href, location.href);
        return url.origin === location.origin && ["/", "/dashboard"].includes(url.pathname)
          && Boolean(link.querySelector(':scope > svg.octicon-mark-github, :scope > svg'));
      }) : [];
    for (const [link, item] of this.#logos) {
      if (candidates.includes(link) && item.canvas.isConnected && item.svg.isConnected && link.contains(item.svg)) continue;
      item.canvas.remove();
      item.svg.removeAttribute("data-ghrpg-logo-source");
      link.removeAttribute("data-ghrpg-logo-host");
      this.#logos.delete(link);
    }
    for (const link of candidates) {
      if (this.#logos.has(link)) continue;
      const svg = link.querySelector(":scope > svg");
      const canvas = brandIcon();
      if (!svg || !canvas) continue;
      canvas.className = "ghrpg-brand-icon";
      canvas.setAttribute(owned, "");
      link.setAttribute("data-ghrpg-logo-host", getComputedStyle(link).position === "static" ? "relative" : "positioned");
      svg.setAttribute("data-ghrpg-logo-source", "");
      link.append(canvas);
      this.#logos.set(link, { canvas, svg });
    }
  }

  clear() {
    this.#updateLogos(false);
    for (const [link, icon] of this.#tabs) {
      icon.remove();
      link.removeAttribute(mark);
    }
    this.#tabs.clear();
    this.#banner?.node.remove();
    this.#banner = null;
    delete document.documentElement.dataset.ghrpgSite;
  }
}
