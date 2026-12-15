export const terrain = ["Grassland", "Forest", "Village", "Castle", "Crystal tower"];

export function variation(date) {
  return [...date].reduce((hash, digit) => (hash * 31 + digit.charCodeAt(0)) >>> 0, 0) % 3;
}

const categories = [
  [/^(bug|bug fix)$/, "Bug Fix", "Monster Hunt"],
  [/^(feature|enhancement)$/, "Feature", "Main Quest"],
  [/^(docs|documentation)$/, "Documentation", "Knowledge Scroll"],
  [/^(refactor|refactoring)$/, "Refactoring", "Restoration Quest"],
  [/^(test|testing|tests)$/, "Testing", "Trial"],
  [/^security$/, "Security", "Guild Defence"]
];

export function classify(labels, difficulty) {
  const normalized = labels.map(label => label.trim().toLowerCase());
  const matches = Object.entries(difficulty).filter(([, configured]) => configured.some(label => normalized.includes(label)));
  return {
    difficulty: matches.length === 1 ? matches[0][0] : null,
    categories: categories.filter(([pattern]) => normalized.some(label => pattern.test(label))).map(([, plain, rpg]) => [plain, rpg])
  };
}

export function campaignProgress(open, closed) {
  return Number.isInteger(open) && Number.isInteger(closed) && open >= 0 && closed >= 0 && open + closed > 0
    ? Math.round(100 * closed / (open + closed)) : null;
}

export const achievements = [
  ["First Adventure", event => ["commit", "contribution", "issue", "pull", "release", "repository"].includes(event.kind)],
  ["Quest Complete", event => event.kind === "issue"],
  ["Guild Builder", event => event.kind === "repository"],
  ["Party Player", event => event.kind === "pull" && event.collaborative],
  ["Bug Slayer", event => event.kind === "issue" && event.bug],
  ["Loremaster", event => event.documentation],
  ["Master Artificer", event => event.kind === "release"]
];

const identity = /^[a-z\d](?:[a-z\d-]{0,38})$/i;
const repo = "[a-z0-9_-][a-z0-9_.-]{0,99}";
const sources = {
  contribution: /^\d{4}-\d{2}-\d{2}$/,
  repository: new RegExp(`^${repo}/${repo}$`, "i"),
  commit: new RegExp(`^${repo}/${repo}/commit/[a-f0-9]{40}$`, "i"),
  issue: new RegExp(`^${repo}/${repo}/issues/[1-9]\\d*$`, "i"),
  pull: new RegExp(`^${repo}/${repo}/pull/[1-9]\\d*$`, "i"),
  release: new RegExp(`^${repo}/${repo}/releases/tag/[^\\s?#]{1,200}$`, "i")
};

export function record(ledger, event, rates) {
  if (!identity.test(event?.account ?? "") || !Object.hasOwn(sources, event.kind)
      || typeof event.source !== "string" || !sources[event.kind].test(event.source)
      || !/^\d{4}-\d{2}-\d{2}$/.test(event.date ?? "") || !Number.isFinite(Date.parse(event.date))) return ledger;
  const account = event.account.toLowerCase();
  const source = event.kind === "commit" ? event.source.split("/").at(-1).toLowerCase()
    : event.source.split("/").map((part, index) => index < 2 ? part.toLowerCase() : part).join("/");
  const key = `${event.kind}:${source}`;
  const entries = Object.hasOwn(ledger, account) ? ledger[account] : {};
  const existing = entries[key];
  const evidence = {
    bug: event.kind === "issue" && event.bug === true,
    collaborative: event.kind === "pull" && event.collaborative === true,
    documentation: ["commit", "pull"].includes(event.kind) && event.documentation === true
  };
  if (existing) {
    const enriched = { ...existing };
    for (const flag of Object.keys(evidence)) enriched[flag] ||= evidence[flag];
    if (Object.keys(evidence).every(flag => enriched[flag] === existing[flag])) return ledger;
    return { ...ledger, [account]: { ...entries, [key]: enriched } };
  }
  if (Object.keys(entries).length >= 5000) return ledger;
  // A dated cap supplements change and authorship checks. It is a heuristic, since intent is unknowable.
  const sameDay = Object.values(entries).filter(entry => entry.kind === "commit" && entry.date === event.date).length;
  const xp = event.kind === "commit" && sameDay >= 5 ? 0 : rates[event.kind] ?? 0;
  return { ...ledger, [account]: { ...entries, [key]: { kind: event.kind, date: event.date, xp, ...evidence } } };
}

export function progression(ledger, account) {
  const events = Object.hasOwn(ledger, account.toLowerCase()) ? Object.values(ledger[account.toLowerCase()]) : [];
  const xp = events.reduce((sum, event) => sum + event.xp, 0);
  return {
    xp,
    level: Math.floor(xp / 100) + 1,
    earned: achievements.filter(([, qualifies]) => events.some(qualifies)).map(([name]) => name)
  };
}
