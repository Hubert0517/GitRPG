import { classes } from "./settings.js";
import { progression } from "./model.js";
import { hashSeed } from "./world.js";
import { pixelIcon, campaignIcon } from "./pixel.js";

const owned = "data-ghrpg-owned";
const treatment = "data-ghrpg-profile-part";
const make = (tag, name, value) => {
  const node = document.createElement(tag);
  if (name) node.className = name;
  if (value !== undefined) node.textContent = value;
  return node;
};
const campaignSelector = ".pinned-item-list-item";
const identitySelector = ".vcard-names .p-nickname, .h-card [itemprop=additionalName], .vcard-username, .p-nickname";
const journalSelector = ".contribution-activity-listing, .js-profile-timeline-activity, .profile-timeline";

function languageSummary(cards) {
  const languages = new Map();
  for (const card of cards) {
    const language = card.querySelector('[itemprop="programmingLanguage"]')?.textContent.trim();
    if (language) languages.set(language, (languages.get(language) ?? 0) + 1);
  }
  return [...languages.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

function sheetHeader(page, settings) {
  const head = make("header", "ghrpg-sheet-head");
  const title = make("h2", "ghrpg-sheet-title", settings.terminology ? "Adventurer Profile" : "Profile overview");
  if (settings.intensity !== "off") title.prepend(pixelIcon("standard", 21));
  const portrait = make("div", "ghrpg-portrait");
  if (settings.intensity !== "off") {
    const sprite = pixelIcon("adventurer", 96, true);
    sprite.setAttribute("aria-hidden", "false");
    sprite.setAttribute("role", "img");
    sprite.setAttribute("aria-label", "Pixel-art adventurer in a forest");
    portrait.append(sprite);
  }
  if (page.self) {
    const className = settings.terminology ? settings.character : classes[settings.character];
    portrait.append(make("span", "ghrpg-class-caption", className));
  }
  head.append(title);
  if (portrait.childElementCount) head.append(portrait);
  return head;
}

function sheetStats(page, settings, progress, languages) {
  const block = make("div", "ghrpg-sheet-extras");
  if (page.self && settings.xp) {
    const row = make("section", "ghrpg-sheet-section");
    row.append(make("h3", "", "Local progression"));
    row.append(make("p", "ghrpg-level-text", `Level ${progress.level}`),
      make("p", "ghrpg-xp-text", `${progress.xp} XP · local estimate`));
    const bar = make("progress");
    bar.max = 100;
    bar.value = progress.xp % 100;
    bar.setAttribute("aria-label", "Local XP toward next level");
    row.append(bar);
    if (progress.earned.length) {
      row.append(make("h4", "", "Local achievements"));
      const earned = make("ul", "ghrpg-awards");
      for (const [index, achievement] of progress.earned.entries()) {
        const item = make("li", "", achievement);
        if (settings.intensity !== "off") item.prepend(pixelIcon(index % 2 ? "castle" : "standard", 14));
        earned.append(item);
      }
      row.append(earned);
    }
    block.append(row);
  }
  if (languages.length) {
    const section = make("section", "ghrpg-sheet-section");
    section.append(make("h3", "", "Campaign languages"));
    const list = make("dl", "ghrpg-languages");
    for (const [language, count] of languages) {
      const line = make("div");
      line.append(make("dt", "", language), make("dd", "", `${count} ${count === 1 ? "repository" : "repositories"}`));
      list.append(line);
    }
    section.append(list);
    block.append(section);
  }
  return block;
}

const activityTypes = [
  [/\b(?:created|made|pushed)\b.*\bcommits?\b|^commits?$/i, "Recorded adventures", "standard"],
  [/\bpull requests?\b/i, "Quest submissions", "fortress"],
  [/\bissues?\b/i, "Quests", "lodge"],
  [/\breleases?\b/i, "Completed chapters", "castle"],
  [/\bcreated\b.*\brepositor(?:y|ies)\b/i, "Founded campaigns", "standard"]
];

export class ProfileView {
  #native = new Map();
  #decor = new Map();

  update(page, settings, ledger) {
    if (page.type !== "profile") {
      this.clear();
      return null;
    }
    const native = new Map();
    const additions = new Set();
    const nickname = document.querySelector(identitySelector);
    const sidebar = nickname?.closest(".h-card, .Layout-sidebar, aside") ?? document.querySelector(".h-card");
    const cards = [...document.querySelectorAll(campaignSelector)];
    const pins = cards[0]?.closest(".js-pinned-items-reorder-container")
      ?? cards[0]?.closest(".js-pinned-item-list, .js-pinned-items-reorder-list")?.parentElement;

    if (sidebar) {
      const progress = progression(ledger, page.owner);
      const languages = languageSummary(cards);
      native.set(sidebar, "sheet");
      this.#add(sidebar, "head", JSON.stringify([page.owner, page.self, settings.character, settings.terminology, settings.intensity]),
        () => sheetHeader(page, settings), (target, node) => target.prepend(node), additions);
      this.#add(sidebar, "stats", JSON.stringify([page.owner, page.self, settings.xp, settings.intensity, progress, languages]),
        () => sheetStats(page, settings, progress, languages), (target, node) => target.append(node), additions);
    }
    if (pins) {
      native.set(pins, "campaigns");
      const grid = [...pins.querySelectorAll("ol, ul")].find(node =>
        cards.every(card => node.contains(card)) && [...node.children].every(child =>
          cards.some(card => child === card || child.contains(card))));
      if (grid) native.set(grid, "campaign-grid");
      const heading = pins.querySelector("h2");
      if (heading) native.set(heading, "campaign-heading");
      if (settings.terminology && heading) {
        for (const node of heading.childNodes) {
          if (node.nodeType !== Node.TEXT_NODE) continue;
          if (/^\s*(?:pinned|popular repositories)\s*$/i.test(node.data) || this.#native.has(node)) {
            native.set(node, "Adventure Campaigns");
          }
        }
      }
    }
    for (const card of cards) {
      native.set(card, "campaign");
      const title = card.querySelector("a:has(.repo), .repo") ?? card.querySelector("a");
      const visibility = card.querySelector(".Label") ? "" : ["public", "private", "internal"].find(value => card.classList.contains(value));
      if (settings.intensity === "off") continue;
      this.#add(card, "card", JSON.stringify([title?.getAttribute("href"), visibility]), () => {
        const art = make("div", "ghrpg-card-art");
        art.append(campaignIcon(hashSeed(title?.getAttribute("href") ?? title?.textContent.trim() ?? "")));
        if (visibility) art.append(make("span", "ghrpg-card-visibility", visibility));
        return art;
      }, (target, node) => target.prepend(node), additions);
    }

    const journals = [...document.querySelectorAll(journalSelector)].filter(node => !node.parentElement.closest(journalSelector));
    for (const journal of journals) {
      native.set(journal, "journal");
      const heading = [...journal.querySelectorAll("h2, h3")].find(node => /^(Contribution activity|Adventure Journal)$/i.test(node.textContent.trim()))
        ?? [...(journal.parentElement?.children ?? [])].find(node => /^(Contribution activity|Adventure Journal)$/i.test(node.textContent.trim()));
      if (heading) {
        native.set(heading, "journal-heading");
        if (settings.terminology) {
          for (const node of heading.childNodes) {
            if (node.nodeType === Node.TEXT_NODE && (/^\s*contribution activity\s*$/i.test(node.data) || this.#native.has(node))) {
              native.set(node, "Adventure Journal");
            }
          }
        }
      } else if (journal.querySelector("h3, h4, .TimelineItem")) {
        this.#add(journal, "journal-title", String(settings.terminology),
          () => make("h2", "ghrpg-journal-title", settings.terminology ? "Adventure Journal" : "Contribution activity"),
          (target, node) => target.prepend(node), additions);
      }
      for (const action of journal.querySelectorAll("h3, h4, summary")) {
        const ownLabel = action.querySelector(".ghrpg-journal-marker")?.textContent ?? "";
        const summary = action.textContent.trim().slice(ownLabel.length).replace(/\s+/g, " ").trim();
        const type = activityTypes.find(([pattern]) => pattern.test(summary));
        if (!type) continue;
        native.set(action, "journal-event");
        const [, name, icon] = type;
        this.#add(action, "event", `${name}:${settings.terminology}:${settings.intensity}`, () => {
          const marker = make("span", "ghrpg-journal-marker", settings.terminology ? name : "");
          if (settings.intensity !== "off") marker.prepend(pixelIcon(icon, 16));
          return marker;
        }, (target, node) => target.prepend(node), additions);
      }
    }

    for (const [node, previous] of this.#native) {
      if (!native.has(node)) this.#restore(node, previous);
    }
    for (const [node, value] of native) {
      if (node.nodeType === Node.TEXT_NODE) {
        const old = this.#native.get(node);
        if (node.data !== value) {
          this.#native.set(node, node.data);
          node.data = value;
        } else if (old !== undefined) this.#native.set(node, old);
      } else {
        node.setAttribute(treatment, value);
        this.#native.set(node, value);
      }
    }
    for (const node of this.#native.keys()) if (!native.has(node)) this.#native.delete(node);
    for (const [target, entries] of this.#decor) {
      for (const [key, { node }] of entries) {
        if (additions.has(node)) continue;
        node.remove();
        entries.delete(key);
      }
      if (!entries.size) this.#decor.delete(target);
    }
    return pins;
  }

  #add(target, key, signature, create, insert, additions) {
    const entries = this.#decor.get(target) ?? new Map();
    const previous = entries.get(key);
    if (previous?.signature === signature && previous.node.isConnected) {
      additions.add(previous.node);
      return;
    }
    previous?.node.remove();
    const node = create();
    node.setAttribute(owned, "");
    insert(target, node);
    entries.set(key, { node, signature });
    this.#decor.set(target, entries);
    additions.add(node);
  }

  #restore(node, previous) {
    if (node.nodeType === Node.TEXT_NODE) {
      if (["Adventure Journal", "Adventure Campaigns"].includes(node.data)) node.data = previous;
    } else node.removeAttribute(treatment);
  }

  clear() {
    for (const [node, previous] of this.#native) this.#restore(node, previous);
    for (const entries of this.#decor.values()) for (const { node } of entries.values()) node.remove();
    this.#native.clear();
    this.#decor.clear();
  }
}
