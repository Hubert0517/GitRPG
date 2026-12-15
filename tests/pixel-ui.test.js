import test from "node:test";
import assert from "node:assert/strict";
import { normalize } from "../src/settings.js";
test("pixel avatars can be disabled independently", () => {
  assert.equal(normalize({}).pixelAvatars, true);
  assert.equal(normalize({ pixelAvatars: false }).pixelAvatars, false);
  assert.equal(normalize({ pixelAvatars: "false" }).pixelAvatars, true);
});
