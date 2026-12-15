import { normalize, readSettings } from "./settings.js";
import { record } from "./model.js";

let queue = Promise.resolve();
function serialize(operation) {
  const next = queue.then(operation);
  queue = next.catch(() => {});
  return next;
}

chrome.commands.onCommand.addListener(command => {
  if (command !== "toggle-rpg") return;
  serialize(async () => {
    const settings = await readSettings();
    await chrome.storage.local.set({ settings: { ...settings, enabled: !settings.enabled } });
  }).catch(console.error);
});

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  const internal = sender.url === chrome.runtime.getURL("popup.html");
  const github = sender.url?.startsWith("https://github.com/") && sender.frameId === 0;
  if (!(internal && ["settings", "reset"].includes(message?.type)) && !(github && ["evidence", "map"].includes(message?.type))) return;
  serialize(async () => {
    const settings = await readSettings();
    if (message.type === "settings") {
      const patch = message.patch ?? {};
      const updated = normalize({
        ...settings, ...patch,
        rates: { ...settings.rates, ...patch.rates },
        difficulty: { ...settings.difficulty, ...patch.difficulty }
      });
      await chrome.storage.local.set({ settings: updated });
      return updated;
    }
    if (message.type === "map") {
      await chrome.storage.local.set({ settings: { ...settings, map: typeof message.value === "boolean" ? message.value : !settings.map } });
      return true;
    }
    if (message.type === "reset") {
      await chrome.storage.local.set({ ledger: {}, resetAt: Date.now() });
      return true;
    }
    if (!settings.enabled || !settings.xp || !Array.isArray(message.events)) return false;
    const { ledger = {}, resetAt = 0 } = await chrome.storage.local.get(["ledger", "resetAt"]);
    if (!Number.isFinite(message.observedAt) || message.observedAt <= resetAt) return false;
    const updated = message.events.slice(0, 30).reduce((next, event) => record(next, event, settings.rates), ledger);
    if (updated !== ledger) await chrome.storage.local.set({ ledger: updated });
    return true;
  }).then(value => respond({ value }), error => respond({ error: error.message }));
  return true;
});
