export const classes = {
  "Software Knight": "General software engineering",
  "Code Wizard": "AI and backend development",
  "Artificer": "Hardware and DevOps",
  "Rune Architect": "System architecture",
  "Game Ranger": "Game development",
  "Interface Artisan": "UI/UX and frontend"
};

export const defaults = Object.freeze({
  enabled: true,
  theme: "auto",
  intensity: "full",
  terminology: true,
  animations: true,
  xp: true,
  map: true,
  immersive: true,
  pixelAvatars: true,
  character: "Software Knight",
  rates: { commit: 5, issue: 20, pull: 30, release: 50 },
  difficulty: { easy: ["difficulty: easy"], normal: ["difficulty: normal"], hard: ["difficulty: hard"] }
});

export function normalize(source = {}) {
  source = source && typeof source === "object" ? source : {};
  const settings = { ...defaults };
  for (const key of ["enabled", "terminology", "animations", "xp", "map", "immersive", "pixelAvatars"]) {
    if (typeof source[key] === "boolean") settings[key] = source[key];
  }
  if (["auto", "light", "dark"].includes(source.theme)) settings.theme = source.theme;
  if (["subtle", "full", "off"].includes(source.intensity)) settings.intensity = source.intensity;
  if (Object.hasOwn(classes, source.character)) settings.character = source.character;
  settings.rates = Object.fromEntries(Object.entries(defaults.rates).map(([key, fallback]) => {
    const rate = source.rates?.[key];
    return [key, Number.isInteger(rate) && rate >= 0 && rate <= 500 ? rate : fallback];
  }));
  settings.difficulty = Object.fromEntries(Object.entries(defaults.difficulty).map(([key, fallback]) => {
    const labels = source.difficulty?.[key];
    return [key, Array.isArray(labels) ? labels.slice(0, 20).filter(label => typeof label === "string")
      .map(label => label.trim().toLowerCase().slice(0, 100)).filter(Boolean) : fallback];
  }));
  return settings;
}

export async function readSettings() {
  return normalize((await chrome.storage.local.get("settings")).settings);
}

export function updateSettings(patch) {
  return chrome.runtime.sendMessage({ type: "settings", patch });
}
