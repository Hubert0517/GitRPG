import { normalize } from "./settings.js";
import { route, evidence } from "./github.js";
import { calendarData } from "./calendar.js";
import { ThemeEngine } from "./theme.js";
import { Renderer } from "./renderer.js";

const renderer = new Renderer();
const root = document.documentElement;
const theme = new ThemeEngine(root);
const media = matchMedia("(prefers-color-scheme: dark)");
const navigationEvents = ["popstate", "turbo:load", "turbo:render", "turbo:frame-load", "pjax:end"];
const seenEvidence = new Set();
let settings;
let ledger = {};
let active = false;
let frame = 0;
let href = location.href;
let observedAt = Date.now();
let calendar;
let calendarDirty = true;

function refresh() {
  frame = 0;
  if (!active) return;
  if (href !== location.href) {
    renderer.clear();
    href = location.href;
    observedAt = Date.now();
    seenEvidence.clear();
    calendarDirty = true;
  }
  theme.apply(settings, media.matches);
  const page = route();
  root.dataset.ghrpgRoute = page.type;
  root.dataset.ghrpgVersion = chrome.runtime.getManifest?.()?.version ?? "development";
  if (page.type !== "profile") calendar = null;
  if (calendarDirty && page.type === "profile") {
    calendar = calendarData();
    calendarDirty = false;
  }
  renderer.update(page, settings, ledger, calendar, () => {
    settings = { ...settings, map: !settings.map };
    schedule();
    chrome.runtime.sendMessage({ type: "map", value: settings.map }).catch(console.error);
  });
  root.dataset.ghrpgMapStatus = page.type !== "profile" ? "not-profile"
    : !settings.map ? "disabled"
    : !calendar ? "calendar-unavailable"
    : document.querySelector(".ghrpg-world-canvas") ? "rendered" : "render-pending";
  if (!settings.xp) return;
  const events = evidence(page, calendar).filter(event => !seenEvidence.has(JSON.stringify(event)));
  if (events.length) {
    for (const event of events) seenEvidence.add(JSON.stringify(event));
    chrome.runtime.sendMessage({ type: "evidence", events, observedAt }).catch(console.error);
  }
}

function schedule() {
  if (active && !frame) frame = requestAnimationFrame(refresh);
}

function onNavigation() {
  calendarDirty = true;
  schedule();
}

function externalMutation(record) {
  const host = record.target.nodeType === Node.ELEMENT_NODE ? record.target : record.target.parentElement;
  if (host?.closest("[data-ghrpg-owned]")) return false;
  if (record.type !== "childList") return true;
  return [...record.addedNodes, ...record.removedNodes].some(node => (
    node.nodeType !== Node.ELEMENT_NODE || !node.hasAttribute("data-ghrpg-owned")
  )) || [...record.removedNodes].some(node => node.nodeType === Node.ELEMENT_NODE && node.hasAttribute("data-ghrpg-owned"));
}

const observer = new MutationObserver(records => {
  const changes = records.filter(externalMutation);
  if (!changes.length) return;
  if (!calendar?.table.isConnected || changes.some(change => calendar.anchor.contains(change.target)
      || calendar.years.some(link => link === change.target || !link.isConnected))) calendarDirty = true;
  schedule();
});

function activate() {
  if (active) return;
  active = true;
  calendarDirty = true;
  observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true,
    attributeFilter: ["data-level", "data-date", "data-count", "aria-label", "aria-current", "title", "data-status", "data-tab-item", "content", "datetime", "data-color-mode"] });
  for (const name of navigationEvents) window.addEventListener(name, onNavigation, true);
  window.navigation?.addEventListener("currententrychange", onNavigation);
  media.addEventListener("change", schedule);
}

function deactivate() {
  if (!active) return;
  active = false;
  observer.disconnect();
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
  for (const name of navigationEvents) window.removeEventListener(name, onNavigation, true);
  window.navigation?.removeEventListener("currententrychange", onNavigation);
  media.removeEventListener("change", schedule);
  renderer.clear();
  theme.clear();
  delete root.dataset.ghrpgRoute;
  delete root.dataset.ghrpgVersion;
  delete root.dataset.ghrpgMapStatus;
  calendar = null;
}

function apply() {
  if (settings.enabled) {
    activate();
    schedule();
  } else deactivate();
}

// The storage listener is the only persistent listener while disabled.
let settingsChanged = false;
let ledgerChanged = false;
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes.settings) {
    settingsChanged = true;
    settings = normalize(changes.settings.newValue);
  }
  if (changes.ledger) {
    ledgerChanged = true;
    ledger = changes.ledger.newValue ?? {};
  }
  if (settings && (changes.settings || changes.ledger)) apply();
});

chrome.storage.local.get(["settings", "ledger"]).then(saved => {
  if (!settingsChanged) settings = normalize(saved.settings);
  if (!ledgerChanged) ledger = saved.ledger ?? {};
  apply();
}).catch(console.error);
