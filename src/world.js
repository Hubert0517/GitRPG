import { paintSprite } from "./pixel.js";

export const terrainNames = ["Grassland", "Forest", "Village", "Fortress", "Castle or crystal tower"];
export const terrainSprites = ["", "pine", "lodge", "fortress", "castle"];

export function hashSeed(value) {
  return [...String(value)].reduce((hash, char) => Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0, 2166136261);
}

const ground = [
  ["#7f9d4a", "#85a44e", "#85a44e", "#89a852"],
  ["#5d8748", "#658d4c", "#6b934d", "#6b934d"],
  ["#9db25b", "#9db25b", "#a6b95f", "#b1bf65"]
];
const water = ["#214d67", "#285b74", "#306b83", "#3a8395"];
const dim = { left: 26, top: 45, stepX: 17, stepY: 21, height: 249 };

export function worldSize(columns) {
  return { ...dim, width: dim.left + columns * dim.stepX + 13 };
}

export function paintWorld(canvas, calendar, intensity) {
  const { width, height, left, top, stepX, stepY } = worldSize(calendar.columns);
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  ctx.imageSmoothingEnabled = false;
  const seed = hashSeed(calendar.cells[0].date);
  const rect = (color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const noise = (x, y) => hashSeed(seed + ":" + x + ":" + y);
  const coast = x => 211 + 8 * Math.sin(x / 40) + 5 * Math.sin(x / 17) + 4 * Math.cos(x / 65);
  const ridge = x => 25 + 7 * Math.sin(x / 36) + 4 * Math.cos(x / 19);
  const terrainBand = (x, y) => {
    const wave = Math.sin(x / 55 + Math.cos(y / 31)) + Math.cos(y / 17 - x / 71);
    return wave < -.52 ? 1 : wave > .85 ? 2 : 0;
  };
  const river = y => Math.round(width * .54 + 28 * Math.cos(y / 33) - 15 * Math.sin(y / 13));

  rect("#285b74", 0, 0, width, height);
  for (let y = 0; y < height; y += 3) {
    for (let x = 0; x < width; x += 3) {
      const n = noise(x, y);
      const bottom = coast(x);
      const border = 7 + Math.round(4 * Math.cos(y / 17));
      const land = y >= ridge(x) && y < bottom && x >= border + 10 && x < width - border;
      if (land) {
        const palette = y > bottom - 4 ? ["#4f645b", "#616954", "#7b7963"]
          : y > bottom - 12 ? ["#7e6652", "#ac8a63", "#d6ba84"] : ground[terrainBand(x, y)];
        rect(palette[n % palette.length], x, y, 3, 3);
        const stream = Math.abs(x - river(y));
        if (stream < 5 + y / 46) rect(water[n % 4], x, y, 3, 3);
        else if (stream < 8 + y / 46 && y < bottom - 6) rect("#b2be71", x, y, 3, 3);
      } else if (x >= 15 && x < width - 2 && (Math.abs(y - bottom) < 6 || Math.abs(y - ridge(x)) < 4)) {
        rect(["#448f9b", "#69aebb", "#a3cfca"][n % 3], x, y, 3, 2);
      } else if (n % 39 === 0) {
        rect(water[2 + n % 2], x, y, 6 + n % 8, 1);
        if (n % 2) rect("#70a7a9", x + 3, y + 1, 4, 1);
      }
    }
  }

  const trail = x => 117 + 24 * Math.sin(x / 100) + 10 * Math.cos(x / 37);
  for (let x = 30; x < width - 19; x += 2) {
    const y = trail(x);
    if (Math.abs(x - river(y)) > 10) {
      rect("#a99560", x, y - 3, 2, 7);
      rect("#d6bf7a", x, y - 2, 2, 4);
    }
  }
  if (intensity !== "off") {
    for (let x = 24; x < width - 16; x += 9) {
      const n = noise(x, 9);
      const y = ridge(x) + 4;
      if (n % 11 < 3 && Math.abs(x - river(y)) > 18) paintSprite(ctx, "pine", x, y - 7, n % 2 + 1, !!(n & 16));
      if (n % 11 === 4 && x < width * .47 && x > width * .16) {
        paintSprite(ctx, "mountain", x - 12, y - 22, 3);
        paintSprite(ctx, "mountain", x + 10, y - 13, 2, true);
      }
      if (n % 13 === 4) paintSprite(ctx, "canopy", x, coast(x) - 20, 1, !!(n & 16));
    }
    for (let y = 48; y < 207; y += 7) {
      const x = river(y);
      if (Math.abs(trail(x) - y) < 4) paintSprite(ctx, "bridge", x - 10, y - 5, 2);
      else if (y % 3 === 0) rect("#a8d7d4", x - 3, y, 5, 1);
    }
    for (const fraction of [.15, .81]) {
      const x = Math.round(width * fraction);
      const y = Math.min(height - 9, coast(x) + 19);
      paintSprite(ctx, "sail", x, y - 13, 1, fraction > .5);
    }
  }

  for (const cell of calendar.cells) {
    const x = left + cell.column * stepX;
    const y = top + cell.row * stepY;
    const n = noise(cell.column, cell.row);
    const stream = Math.abs(x + 8 - river(y + 9)) < 13;
    const alongTrail = Math.abs(trail(x) - y - 9) < 9;
    if (cell.level === 0) {
      if (stream || alongTrail) continue;
      rect("#a8bc69", x + 6 + n % 5, y + 4 + n % 8, 3, 1);
      if (intensity === "full" && n % 5 === 1) rect("#ebd793", x + 8, y + 8, 2, 2);
      continue;
    }
    rect(cell.level === 1 ? "#507b46" : "#879651", x + 3, y + 5, stepX - 4, stepY - 5);
    if (cell.level > 1) rect("#bbad76", x + 1, y + stepY - 4, stepX - 1, 2);
    if (cell.level === 1 && intensity === "full") paintSprite(ctx, "canopy", x + 1, y + 1, 1, !!(n & 32));
    const sprite = cell.level === 4 && n % 3 === 0 ? "crystal" : terrainSprites[cell.level];
    paintSprite(ctx, sprite, x + (cell.level === 1 ? 6 : 1), y + (cell.level === 1 ? 7 : 4), 1, !!(n & 32));
    if (cell.level > 1 && intensity === "full") rect("#e4ce8d", x + 4, y + stepY - 2, 6, 1);
  }
  return true;
}
