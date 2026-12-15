import { pixelIcon, areaScene } from "./pixel.js";
import { logoGeometry, pixelLogo } from "./logo.js";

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
  #drawers = new Set();

  update(page, settings) {
    const zone = siteZone(location.pathname, page);
    document.documentElement.dataset.ghrpgSite = zone;
    const full = zone !== "auth" && settings.intensity === "full";
    this.#updateDrawers(full);
    this.#updateLogos(full);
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

  #updateDrawers(enabled) {
    const candidates = enabled ? [...document.querySelectorAll('dialog, [role="dialog"], .Overlay, [data-component="Overlay"], [data-testid="global-navigation-menu"]')].filter(node => {
      if (node.closest(".markdown-body, article, [data-ghrpg-owned]")) return false;
      const label = node.getAttribute("aria-label") || document.getElementById(node.getAttribute("aria-labelledby") || "")?.textContent || "";
      if (/^global navigation(?: menu)?$/i.test(label.trim()) || node.matches('[data-testid="global-navigation-menu"]')) return true;
      const paths = new Set([...node.querySelectorAll("a[href]")].map(link => {
        const url = new URL(link.href, location.href);
        return url.origin === location.origin ? url.pathname : "";
      }));
      return (paths.has("/") || paths.has("/dashboard") || paths.has("/feed")) && paths.has("/issues") && paths.has("/pulls")
        && (paths.has("/repositories") || paths.has("/explore") || paths.has("/marketplace") || paths.has("/codespaces"));
    }) : [];
    const wanted = new Set(candidates.filter(node => !candidates.some(other => other !== node && node.contains(other))));
    for (const node of this.#drawers) if (!wanted.has(node)) node.removeAttribute("data-ghrpg-global-drawer");
    for (const node of wanted) if (!this.#drawers.has(node)) node.setAttribute("data-ghrpg-global-drawer", "");
    this.#drawers = wanted;
  }

  #updateLogos(enabled) {
    const candidates = new Map();
    if (enabled) {
      // Prioritize logos and the global drawer, then a bounded set of native
      // navigation/control icons. No scan of arbitrary images or document art.
      const primary = [...document.querySelectorAll("svg.octicon-mark-github, [data-ghrpg-global-drawer] svg.octicon")];
      const extra = [...document.querySelectorAll('header svg.octicon, nav svg.octicon, aside svg.octicon, .AppHeader svg.octicon, [role="menu"] svg.octicon, [role="dialog"] svg.octicon, dialog svg.octicon, .Overlay svg.octicon, .dropdown-menu svg.octicon, .SelectMenu-modal svg.octicon, [data-component="Overlay"] svg.octicon, button > svg.octicon, [data-component="IconButton"] svg.octicon')];
      for (const svg of new Set([...primary, ...extra])) {
        if (candidates.size >= 96) break;
        const link = svg.parentElement;
        const drawer = svg.closest("[data-ghrpg-global-drawer]");
        const isMark = svg.classList.contains("octicon-mark-github");
        if (!link || link.closest("article, .markdown-body, [data-ghrpg-owned]")) continue;
        if (drawer || !isMark) {
          if (!link.matches("a, span, div, button") || link.querySelectorAll("svg").length !== 1
              || (!isMark && !svg.closest('a[href], button, [role="menuitem"], [role="tab"]'))) continue;
          if (!drawer && !isMark) {
            // Only decorative icons with stable navigation geometry; status,
            // accessibility-bearing and content icons remain native.
            if (svg.getAttribute("aria-hidden") !== "true" || ![...svg.classList].some(name =>
              /^octicon-(?:home|globe|search|three-bars|x|chevron-(?:down|left|right|up)|triangle-down|gear|bell|plus|book|repo|telescope|gift|package|link|filter|kebab-horizontal|person|organization|bookmark|project|comment-discussion|code|terminal|calendar|clock|arrow-(?:left|right)|download|upload|desktop-download)$/.test(name))) continue;
            if (svg.closest('.diff-table, .blob-code, .monaco-editor, .CodeMirror, .cm-editor, [contenteditable=true], pre, code, [data-ghrpg-site-part="tab"], [data-ghrpg-immersive-part="inventory-row"]')) continue;
          }
        } else {
          if (!link.matches("a[href]") || !link.closest("header, .AppHeader, .Header, .AppHeader-globalBar, .AppHeader-logo, .GlobalNav")) continue;
          const url = new URL(link.href, location.href);
          if (url.origin !== location.origin || !["/", "/dashboard"].includes(url.pathname)) continue;
        }
        const rect = svg.getBoundingClientRect();
        if (rect.width < 16 || rect.height < 16 || Math.abs(rect.width - rect.height) > 1) continue;
        const geometry = logoGeometry(svg);
        if (!geometry) continue;
        const host = link.getBoundingClientRect();
        const left = rect.left - host.left - link.clientLeft;
        const top = rect.top - host.top - link.clientTop;
        const signature = JSON.stringify([geometry, rect.width, rect.height, left, top]);
        candidates.set(link, { svg, geometry, rect, left, top, signature, isMark });
      }
    }
    for (const [link, item] of this.#logos) {
      const next = candidates.get(link);
      if (next?.svg === item.svg && next.signature === item.signature && item.canvas.isConnected) continue;
      item.canvas.remove();
      item.svg.removeAttribute("data-ghrpg-logo-source");
      link.removeAttribute("data-ghrpg-logo-host");
      this.#logos.delete(link);
    }
    for (const [link, item] of candidates) {
      if (this.#logos.has(link)) continue;
      const canvas = pixelLogo(item.geometry);
      if (!canvas) continue;
      canvas.className = item.isMark ? "ghrpg-pixel-logo" : "ghrpg-pixel-nav-icon";
      canvas.setAttribute(owned, "");
      canvas.style.left = `${item.left}px`;
      canvas.style.top = `${item.top}px`;
      canvas.style.width = `${item.rect.width}px`;
      canvas.style.height = `${item.rect.height}px`;
      link.setAttribute("data-ghrpg-logo-host", getComputedStyle(link).position === "static" ? "relative" : "positioned");
      link.append(canvas);
      item.svg.setAttribute("data-ghrpg-logo-source", "");
      this.#logos.set(link, { canvas, svg: item.svg, signature: item.signature });
    }
  }

  clear() {
    this.#updateLogos(false);
    this.#updateDrawers(false);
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
