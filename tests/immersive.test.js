import test from "node:test";
import assert from "node:assert/strict";
import { archiveKind } from "../src/immersive.js";
import { normalize } from "../src/settings.js";

test("inventory artwork respects folder identity and file extensions", () => {
  assert.equal(archiveKind("/owner/repo/tree/main/src", true), "chest");
  assert.equal(archiveKind("/owner/repo/blob/main/README.md"), "book");
  assert.equal(archiveKind("/owner/repo/blob/main/asset.png"), "crystal");
  assert.equal(archiveKind("/owner/repo/blob/main/.env.example"), "rune");
  assert.equal(archiveKind("/owner/repo/blob/main/app.py"), "scroll");
});

test("immersive mode is reversible and defaults on for existing settings", () => {
  assert.equal(normalize({}).immersive, true);
  assert.equal(normalize({ immersive: false }).immersive, false);
  assert.equal(normalize({ immersive: "false" }).immersive, true);
});
