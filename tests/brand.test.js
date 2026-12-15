import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { brandRows, brandPalette } from "../src/brand.js";

test("brand artwork is a 16 by 16 indexed transparent sprite", () => {
  assert.equal(brandRows.length, 16);
  assert.ok(brandRows.every(row => row.length === 16 && [...row].every(color => Object.hasOwn(brandPalette, color))));
  assert.equal(brandPalette["."], "00000000");
});

test("every brand sprite row is exactly mirror symmetric", () => {
  for (const row of brandRows) assert.equal(row, [...row].reverse().join(""));
});

test("popup lodge has centered symmetric roof, walls, windows, door and path", () => {
  const png = readFileSync(new URL("../src/assets/guild-lodge.png", import.meta.url));
  const width = png.readUInt32BE(16), height = png.readUInt32BE(20);
  assert.equal(width, 360);
  assert.equal(height, 87);
  assert.equal(png[24], 8);
  assert.equal(png[25], 2);
  const idat = [];
  for (let offset = 8; offset < png.length;) {
    const len = png.readUInt32BE(offset);
    if (png.toString("ascii", offset + 4, offset + 8) === "IDAT") idat.push(png.subarray(offset + 8, offset + 8 + len));
    offset += len + 12;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = 1 + width * 3;
  const pixel = (x,y) => raw.subarray(y * stride + 1 + x * 3, y * stride + 4 + x * 3);
  const mirror = (y, radius) => {
    for (let py = y * 3; py < (y + 1) * 3; py++) {
      assert.equal(raw[py * stride], 0);
      for (let x = (60-radius)*3; x < 180; x++) {
        assert.deepEqual(pixel(x,py), pixel(width-1-x,py), `asymmetric lodge at ${x},${py}`);
      }
    }
  };
  for (let y = 8; y <= 16; y++) mirror(y, 4+y-8);
  mirror(17,16);
  for (let y = 18; y <= 26; y++) mirror(y,14);
  mirror(27,5);
  mirror(28,7);
});
