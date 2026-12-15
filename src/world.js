import { paintSprite } from "./pixel.js";

export const terrainNames = ["Grassland", "Forest", "Village", "Fortress", "Castle or crystal tower"];
export const terrainSprites = ["", "pine", "lodge", "fortress", "castle"];

export function hashSeed(value) {
  let hash = 2166136261;
  for (const char of String(value)) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
  return hash;
}

const ground = [
  ["#82a54e", "#86ab51", "#86ab51", "#8eb257"],
  ["#527e4a", "#608e50", "#659450", "#699852"],
  ["#a6bd65", "#aabe69", "#b2c56b", "#bacb72"]
];
const water = ["#17445e", "#225e7b", "#307e9a", "#49a4b2"];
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

  // Coast and ridge only depend on x; the river and border only on y.
  // Reuse those values without changing the deterministic terrain geometry.
  const columns = Array.from({ length: Math.ceil(width / 3) }, (_, index) => {
    const x = index * 3;
    return { x, bottom: coast(x), top: ridge(x) };
  });
  rect("#225e7b", 0, 0, width, height);
  for (let y = 0; y < height; y += 3) {
    const border = 7 + Math.round(4 * Math.cos(y / 17));
    const riverX = river(y);
    for (const { x, bottom, top: ridgeY } of columns) {
      const n = noise(x, y);
      const land = y >= ridgeY && y < bottom && x >= border + 10 && x < width - border;
      if (land) {
        const palette = y > bottom - 4 ? ["#4f645b", "#616954", "#7b7963"]
          : y > bottom - 12 ? ["#7e6652", "#ac8a63", "#d6ba84"] : ground[terrainBand(x, y)];
        rect(palette[n % palette.length], x, y, 3, 3);
        const stream = Math.abs(x - riverX);
        if (stream < 5 + y / 46) rect(water[n % 4], x, y, 3, 3);
        else if (stream > 14 && y < bottom - 13 && n % 31 === 0) {
          rect("#527b45", x, y + 1, 2, 1);
          rect("#c7cf83", x + 1, y, 1, 1);
        }
        else if (stream < 8 + y / 46 && y < bottom - 6) rect("#b2be71", x, y, 3, 3);
      } else if (x >= 15 && x < width - 2 && (Math.abs(y - bottom) < 6 || Math.abs(y - ridgeY) < 4)) {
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
      rect("#776b49", x, y - 4, 2, 9);
      rect("#bba06b", x, y - 3, 2, 7);
      rect("#e1cb8c", x, y - 2, 2, 4);
    }
  }
  if (intensity !== "off") {
    for (let x = 24; x < width - 16; x += 9) {
      const n = noise(x, 9);
      const y = ridge(x) + 4;
      if (n % 11 < 5 && Math.abs(x - river(y)) > 18) {
        paintSprite(ctx, n % 3 ? "pine" : "canopy", x, y - 9, n % 2 + 1, !!(n & 16));
        if (intensity === "full" && n % 3 === 0) paintSprite(ctx, "canopy", x - 5, y + 5, 1);
      }
      if (n % 11 === 4 && x < width * .47 && x > width * .16) {
        paintSprite(ctx, "mountain", x - 12, y - 22, 3);
        paintSprite(ctx, "mountain", x + 10, y - 13, 2, true);
      }
      if (n % 13 === 4) paintSprite(ctx, "canopy", x, coast(x) - 17, 1, !!(n & 16));
      if (intensity === "full" && n % 17 === 0) {
        const shore = coast(x);
        rect("#d8e2cd", x, shore + 2, 7, 1);
        rect("#8fc8ca", x + 3, shore + 5, 11, 1);
      }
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
    // Keep each activity landmark centered inside its original date cell.
    rect(cell.level === 1 ? "#527f46" : "#758b4b", x + 3, y + 5, stepX - 5, stepY - 6);
    if (cell.level > 1) {
      rect("#5c7043", x + 2, y + stepY - 5, stepX - 3, 3);
      rect("#d7bf82", x + 3, y + stepY - 5, stepX - 5, 2);
    }
    if (cell.level === 1 && intensity === "full") paintSprite(ctx, "canopy", x + 1, y + 1, 1, !!(n & 32));
    const sprite = cell.level === 4 && n % 3 === 0 ? "crystal" : terrainSprites[cell.level];
    paintSprite(ctx, sprite, x + (cell.level === 1 ? 6 : 1), y + (cell.level === 1 ? 7 : 4), 1, !!(n & 32));
    if (cell.level > 1 && intensity === "full") rect("#e4ce8d", x + 4, y + stepY - 2, 6, 1);
  }
  return true;
}
