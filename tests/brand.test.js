import test from "node:test";
import assert from "node:assert/strict";
import { brandRows, brandPalette } from "../src/brand.js";
test("brand artwork is a 16 by 16 indexed transparent sprite", () => {
  assert.equal(brandRows.length, 16);
  assert.ok(brandRows.every(row => row.length === 16 && [...row].every(color => Object.hasOwn(brandPalette, color))));
  assert.equal(brandPalette["."], "00000000");
});
