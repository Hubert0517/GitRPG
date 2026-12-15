import test from "node:test";
import assert from "node:assert/strict";
import { campaignProgress, classify, progression, record } from "../src/model.js";
import { hashSeed, paintWorld, worldSize } from "../src/world.js";
import { defaults, normalize } from "../src/settings.js";

const event = {
  account: "Guild-Fox", kind: "commit", date: "2025-06-12",
  source: `guild-fox/toolkit/commit/${"a".repeat(40)}`
};

test("settings import restricts types, themes, XP rates and explicit difficulty labels", () => {
  const settings = normalize({ enabled: false, theme: "sepia", character: "__proto__",
    rates: { issue: 25, pull: -1 }, difficulty: { easy: [" Good First Issue ", 14], hard: [] } });
  assert.equal(settings.enabled, false);
  assert.equal(settings.theme, "auto");
  assert.equal(settings.character, defaults.character);
  assert.equal(settings.rates.issue, 25);
  assert.equal(settings.rates.pull, defaults.rates.pull);
  assert.deepEqual(settings.difficulty.easy, ["good first issue"]);
  assert.deepEqual(settings.difficulty.hard, []);
});

test("classifies explicit labels and leaves difficulty unknown for no match or conflict", () => {
  assert.deepEqual(classify(["BUG", "difficulty: hard"], defaults.difficulty), {
    categories: [["Bug Fix", "Monster Hunt"]], difficulty: "hard"
  });
  assert.equal(classify(["bug"], defaults.difficulty).difficulty, null);
  assert.equal(classify(["difficulty: hard", "difficulty: easy"], defaults.difficulty).difficulty, null);
});

test("terrain variation is deterministic and campaign progress requires both issue counts", () => {
  assert.equal(hashSeed("2025-02-09"), hashSeed("2025-02-09"));
  assert.notEqual(hashSeed("2025-02-09"), hashSeed("2024-02-09"));
  assert.equal(campaignProgress(3, 7), 70);
  assert.equal(campaignProgress(null, 8), null);
  assert.equal(campaignProgress(0, 0), null);
  assert.equal(campaignProgress(0, 1), 100);
});

test("commit SHA deduplicates across forks, while new evidence can unlock achievements", () => {
  const ledger = record({}, event, defaults.rates);
  const duplicate = { ...event, source: event.source.replace("guild-fox", "other") };
  assert.equal(record(ledger, duplicate, defaults.rates), ledger);
  const enriched = record(ledger, { ...duplicate, documentation: true }, defaults.rates);
  assert.deepEqual(progression(enriched, "GUILD-FOX"), { xp: 5, level: 1, earned: ["First Adventure", "Loremaster"] });
});

test("commit rewards are capped per day and separated by account", () => {
  let ledger = {};
  for (let id = 0; id < 8; id++) {
    ledger = record(ledger, { ...event, source: `guild-fox/toolkit/commit/${String(id).padStart(40, "0")}` }, defaults.rates);
  }
  assert.equal(progression(ledger, event.account).xp, 25);
  assert.equal(progression(ledger, "other").xp, 0);
  assert.equal(Object.keys(ledger["guild-fox"]).length, 8);
});

test("verified issue, PR, release and repository evidence unlock corresponding achievements", () => {
  const events = [
    { kind: "issue", source: "guild-fox/toolkit/issues/7", bug: true },
    { kind: "pull", source: "guild-fox/toolkit/pull/8", collaborative: true },
    { kind: "release", source: "guild-fox/toolkit/releases/tag/v1.0", account: "Guild-Fox" },
    { kind: "repository", source: "guild-fox/toolkit" }
  ];
  const ledger = events.reduce((result, next) => record(result, { account: event.account, date: event.date, ...next }, defaults.rates), {});
  assert.deepEqual(progression(ledger, event.account), {
    xp: 100, level: 2, earned: ["First Adventure", "Quest Complete", "Guild Builder", "Party Player", "Bug Slayer", "Master Artificer"]
  });
});

test("invalid records and generic flags cannot mint achievements", () => {
  const ledger = {};
  assert.equal(record(ledger, { ...event, source: "commit/abc" }, defaults.rates), ledger);
  assert.equal(record(ledger, { ...event, kind: "constructor" }, defaults.rates), ledger);
  assert.equal(record(ledger, { ...event, date: "invalid" }, defaults.rates), ledger);
  const contribution = record(ledger, { ...event, kind: "contribution", source: event.date, bug: true, documentation: true }, defaults.rates);
  assert.deepEqual(progression(contribution, event.account).earned, ["First Adventure"]);
});

test("world rendering stays deterministic and preserves calendar geometry", () => {
  const calendar = { columns: 2, cells: Array.from({ length: 14 }, (_, i) => ({
    date: `2025-01-${String(i + 1).padStart(2, "0")}`,
    row: i % 7, column: Math.floor(i / 7), level: i % 5, count: i % 5
  })) };
  const render = () => {
    const operations = [];
    const ctx = { fillStyle: "", fillRect(...coords) { operations.push([this.fillStyle, ...coords]); } };
    const canvas = { getContext: () => ctx };
    assert.equal(paintWorld(canvas, calendar, "full"), true);
    assert.equal(canvas.width, worldSize(2).width);
    assert.equal(canvas.height, worldSize(2).height);
    return operations;
  };
  assert.deepEqual(render(), render());
  assert.equal(paintWorld({ getContext: () => null }, calendar, "full"), false);
});

test("hash optimization retains previous deterministic seed semantics", () => {
  for (const value of ["2025-01-01", "123:99:30", "冒險", "guild 🏰", "", 123]) {
    const reference = [...String(value)].reduce((hash, char) => Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0, 2166136261);
    assert.equal(hashSeed(value), reference);
  }
});
