// Indexed pixel art. Transparent pixels leave the underlying landscape visible.
const colors = {
  n: "#203344", b: "#41516d", s: "#798094", w: "#fff1ca", i: "#d4d4cd",
  d: "#274935", t: "#357250", g: "#589648", l: "#8db656", a: "#e9b762",
  m: "#b6814b", h: "#65493c", r: "#aa513d", o: "#d27b4e", p: "#784e99",
  v: "#b981ca", c: "#c9eafa", e: "#ecae82", f: "#ad725a", u: "#285173"
};

const sprites = {
  chest: ["............","..hhhhhhhh..",".hmaaaaaamh.","hmammmmaamh.","haaaaaaaaaah","hhhhhhhhhhhh","hmmaahaaammh","hmmaahaaammh","hmmaahaaammh",".hhhhhhhhhh."],
  scroll: ["..hhhhhhhh..",".haaaaaaaah.","hwwwwwwwah..",".hwwwwwwah..",".hwmmmmwah..",".hwwwwwwah..",".hwmmmmwah..",".hwwwwwwah..","..haaaaaaah.","...hhhhhhh.."],
  book: ["............","..hhhhhhhh..",".httttttthh.","httwwttthmh.","httwwttthmh.","httttttthmh.","httttttthmh.","hhhhhhhhhmh",".hwwwwwwwhh.","..hhhhhhhh.."],
  rune: ["....aaaa....","...ahhha....","..ahwwha....",".ahwwwwha...","ahwwtwwhha..","ahwtttwhha..","ahwwtwwhha..",".ahwwwwha...","..ahwwha....","...aaaa....."],
  sword: [".........ii.","........iiw.",".......iiw..","......iiw...",".....iiw....","..a.iiw.....","...aiw......","...haa......","..hm..a.....",".hm.........","hh.........."],
  pine: ["....d....","...dld...","...ltt...","..dlttd..","..lggtt..",".dlgtttd.",".lggtttd.","dggttttdd",".dtdtdtd.","...hm....","...hh...."],
  canopy: ["...dltd...","..dlltld..",".dlgllttd.","dlgtttgttd","dggtgtttdd",".dttddtdd.","...dhhd...","....hh...."],
  lodge: [".....h......","....hor.....","...hooorh...","..hooorror..",".hooorrorrh.","hhhhhhhhhhhh","..mwaawam...","..mahhwam...","..mahmmam...","..mwhhwwm...","..hhhmmhh..."],
  fortress: ["..s....r....s..",".isi...r...isi.","nisin..h..nisin","niiinisisiniiin","nisiniiiiiinisin","niiinisinsiniiin","niiiiininiiiiiin","nsiiiiinnniiiisn","nsiisiinnniisinn",".nnnnnnnnnnnnn."],
  castle: ["......r........","......rr.......","......h....r...","..u..ub...uh...","..b.ubbu.ubbu..",".ubbsiiisbbbu..",".siisisiisiis..","nsisiiiiiisiisn","niiiiisiniiiisn","nsiiisinnniissn",".nnnnnnnnnnnnn."],
  crystal: ["....c....","...cvc...","..cvvpc..",".ccvpvpc.",".cvvppvc.",".cvpppvc.",".cvpppc..","..cppc...","...pc....","..nnnb..."],
  mountain: ["........i..........",".......iwi.........","......siwiis.......",".....ssiiwisis.....","....sbisiisisbs....","...sbbsiisibsbs....","..sbbssisisbbbsis..",".sbbbbsisbsbbssibs.","sbbbbbbbsbbsbbbsibs"],
  sail: ["......h......",".....wh......","....wwh......","...wwwh.i....","..wwwwhii....","..wwwwhiii...","......h......","nhhhhhaahhhn.",".hhmmmmmmhh..","..uuuuuuuu..."],
  bridge: ["..hmmmmmhh..",".hmaaaammhh.","hmaaamaaamhh","hmaaamaaamhh",".hhmmmmmmhh.","..h..h..h..."],
  windmill: [".....w....w....","......w..w.....",".......ww......","....h..ah..h...","...hor.h..hor..","..hooorh.hooor.","..hhhhhahhhhhh.","...mwwmhmwwm...","...mhhmhmhhm...","...mhhmhmhhm...","...hhhhhhhhhh.."],
  standard: ["...hrrr.....","...hroor....","...hrrorr...","...hrrr.....","...h........","...h....g...",".t.h.g..gt..","tt.h.ttgtgt.","tt.h.ttttttt","mmmmmmmmmmmm"],
  adventurer: [
    "........hhhhhhh.........","......hhmmmhhmmhh.......",".....hmmmmmmmhhhh.......","....hmmmaammmmmhhh......",
    "....hmmamaammmhmmh......","...hhmmmmmmmmmhmhhh.....","....hmmmheeehhhmhhh.....",".....hhheweeenhmhh......",
    "......hefweeeenhh.......","......hefeeeeenh........",".......heefeehh.........","........hhhfh...........",
    "......nrrraamnn.........",".....nrooraabubn........","....norroraauubnn.......","...nrrorrrauubbene......",
    "...nrrrorhaabbnefe......","...nrorrnnbaassen.......","..nrrrornbbbuubn........","..nrrornnbaaaabn........",
    "..nrrrnhhahhhnhn........",".nrrrhnubbbnnubn........",".nrrhnubbbnnubbnn.......",".nnnhnubbbnnubuunn......",
    ".....nuubun.nubun.......",".....nmmhhn.nmhhhn......","....nhaamhn.nhmhhhn.....","....nhhhhn..nhhhhhn....."
  ]
};

export function paintSprite(ctx, name, x, y, scale = 1, flip = false) {
  const pixels = sprites[name];
  for (const [row, line] of pixels.entries()) {
    for (const [column, index] of [...line].entries()) {
      if (index === ".") continue;
      ctx.fillStyle = colors[index];
      ctx.fillRect(x + (flip ? line.length - 1 - column : column) * scale, y + row * scale, scale, scale);
    }
  }
}

const iconCache = new Map();

export function pixelIcon(name, size = 32, portrait = false) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  const key = `${name}:${size}:${portrait}`;
  const cached = iconCache.get(key);
  if (ctx && cached) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(cached, 0, 0);
    return canvas;
  }
  if (ctx && portrait) {
    const sky = ["#91b9bf", "#97c0c1", "#a5c8c3", "#bfd0bd"];
    sky.forEach((color, index) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, index * size / 4, size, size / 4);
    });
    paintSprite(ctx, "mountain", 0, 22, 3);
    paintSprite(ctx, "mountain", 30, 16, 4, true);
    ctx.fillStyle = "#71935b";
    ctx.fillRect(0, 56, size, size - 56);
    paintSprite(ctx, "pine", 0, 36, 3);
    paintSprite(ctx, "pine", 66, 32, 3, true);
    paintSprite(ctx, "adventurer", 9, 0, 3);
  } else if (ctx) {
    const sprite = sprites[name];
    const depth = Math.max(...sprite.map(row => row.length));
    const scale = Math.max(1, Math.floor(size / Math.max(depth, sprite.length)));
    paintSprite(ctx, name, Math.floor((size - depth * scale) / 2), Math.floor((size - sprite.length * scale) / 2), scale);
  }
  if (ctx && iconCache.size < 48) {
    const source = document.createElement("canvas");
    source.width = source.height = size;
    source.getContext("2d")?.drawImage(canvas, 0, 0);
    iconCache.set(key, source);
  }
  return canvas;
}

/** Original deterministic campaign vignette. The scene is decorative, not repo data. */
export function campaignIcon(seed, size = 72) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = false;
  const rect = (color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x * size / 72), Math.round(y * size / 72),
      Math.max(1, Math.round(w * size / 72)), Math.max(1, Math.round(h * size / 72)));
  };
  const skies = [["#86b8c2", "#c5dfd3"], ["#a7bad6", "#f2d5aa"], ["#7ba4a6", "#c8d6bc"]];
  const sky = skies[seed % skies.length];
  rect(sky[0], 0, 0, 72, 72);
  rect(sky[1], 0, 16, 72, 27);
  rect("#f9eed3", 6, 8, 13, 3);
  rect("#f9eed3", 10, 5, 7, 3);
  rect("#f9eed3", 49, 12, 15, 3);
  paintSprite(ctx, "mountain", 3, 19, 2);
  paintSprite(ctx, "mountain", 36, 17, 2, true);
  rect("#709b58", 0, 38, 72, 34);
  rect("#8db263", 0, 49, 72, 23);
  rect("#c8b47d", 29, 58, 13, 14);
  paintSprite(ctx, "pine", 2, 29, 2);
  paintSprite(ctx, "canopy", 54, 33, 2, true);
  const buildings = ["lodge", "windmill", "fortress", "castle"];
  const name = buildings[seed % buildings.length];
  const pixels = sprites[name];
  const width = Math.max(...pixels.map(line => line.length));
  paintSprite(ctx, name, Math.floor((size - width * 3) / 2), 59 - pixels.length * 3, 3);
  for (let i = 0; i < 8; i++) {
    const x = (seed >>> (i * 3)) % 66;
    rect(i % 2 ? "#e6c77b" : "#4f7e4b", x, 63 + i % 5, 2, 1);
  }
  return canvas;
}

/** Decorative guild panorama, generated locally; never represents user activity. */
export function guildPanorama() {
  const canvas = document.createElement("canvas");
  canvas.width = 360;
  canvas.height = 120;
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = false;
  const rect = (color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  rect("#719fb5", 0, 0, 360, 120);
  rect("#95bfc2", 0, 18, 360, 40);
  rect("#c8d9ba", 0, 42, 360, 40);
  for (const [x, y] of [[20, 12], [109, 20], [230, 9], [306, 24]]) {
    rect("#f7ebcc", x, y, 34, 4);
    rect("#fff4d8", x + 7, y - 4, 17, 4);
    rect("#d8dec5", x + 8, y + 4, 21, 2);
  }
  for (let x = -25; x < 360; x += 48) paintSprite(ctx, "mountain", x, 28 + (x + 25) % 9, 4);
  rect("#52794b", 0, 65, 360, 55);
  rect("#80a45c", 0, 79, 360, 41);
  for (let y = 80; y < 120; y += 2) {
    const middle = 188 + Math.round((y - 80) * 1.1);
    const half = 5 + Math.floor((y - 80) / 2);
    rect("#a88f61", middle - half - 2, y, half * 2 + 4, 2);
    rect("#dac48b", middle - half, y, half * 2, 2);
  }
  for (let i = 0; i < 34; i++) {
    const x = (i * 53 + 7) % 350;
    const y = 63 + i % 9 * 3;
    if (x > 138 && x < 250) continue;
    paintSprite(ctx, i % 3 ? "pine" : "canopy", x, y - 14, i % 2 + 1);
  }
  paintSprite(ctx, "fortress", 141, 37, 3);
  paintSprite(ctx, "lodge", 170, 45, 4);
  paintSprite(ctx, "windmill", 241, 45, 3);
  paintSprite(ctx, "lodge", 100, 72, 2);
  paintSprite(ctx, "standard", 219, 79, 2);
  for (let i = 0; i < 80; i++) {
    const x = (i * 47 + 13) % 356;
    const y = 85 + (i * 13) % 34;
    if (x > 180 && x < 260) continue;
    rect(i % 5 ? "#65894b" : "#e5d18a", x, y, 2, 1);
  }
  return canvas;
}

/* Static, original area illustrations. A small bounded cache avoids redrawing
   the same artwork during navigation; no animation or external assets. */
const sceneCache = new Map();
const scenePalettes = {
  light: { sky: "#82b4c4", horizon: "#d5e3c6", hills: "#547f63", ground: "#80a45e", shade: "#426c4b", path: "#dac18a", cloud: "#fff0d2", glint: "#f5d78b", water: "#397f91" },
  dark: { sky: "#202b4c", horizon: "#505a79", hills: "#34475b", ground: "#395e56", shade: "#263f45", path: "#9b8967", cloud: "#747e9e", glint: "#f8d78b", water: "#244d69" }
};
export function areaScene(area = "lodge", mode = "light", detail = "full") {
  const key = [area, mode, detail].join(":");
  const canvas = document.createElement("canvas");
  canvas.width = 240;
  canvas.height = 80;
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = false;
  if (sceneCache.has(key)) {
    ctx.drawImage(sceneCache.get(key), 0, 0);
    canvas.dataset.ghrpgSceneMode = mode;
    return canvas;
  }
  const p = scenePalettes[mode] ?? scenePalettes.light;
  const rect = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  rect(p.sky, 0, 0, 240, 80);
  rect(p.horizon, 0, 27, 240, 28);
  if (mode === "dark") {
    rect("#f4e7bd", 204, 7, 9, 13);
    rect("#f4e7bd", 202, 10, 13, 7);
    rect(p.sky, 210, 5, 6, 10);
    for (let i = 0; i < 18; i++) rect(p.glint, (i * 37 + 11) % 236, 4 + i * 11 % 24, 1, 1);
  } else {
    for (const [x, y] of [[12, 9], [97, 16], [185, 7]]) {
      rect(p.cloud, x, y, 27, 4);
      rect(p.cloud, x + 6, y - 3, 13, 3);
    }
  }
  for (let x = -12; x < 240; x += 39) paintSprite(ctx, "mountain", x, 22 + (x + 12) % 7, 3);
  rect(p.hills, 0, 49, 240, 31);
  rect(p.ground, 0, 60, 240, 20);
  for (let y = 54; y < 80; y++) {
    const center = 143 + Math.floor((y - 54) * 1.3);
    const w = 4 + Math.floor((y - 54) / 2);
    rect(p.shade, center - w - 2, y, 2 * w + 4, 1);
    rect(p.path, center - w, y, 2 * w, 1);
  }
  const art = {
    lodge: ["lodge", "windmill"], fortress: ["fortress", "standard"],
    castle: ["castle", "lodge"], mountain: ["mountain", "bridge"],
    crystal: ["crystal", "fortress"], standard: ["lodge", "standard"],
    bridge: ["bridge", "windmill"]
  }[area] ?? ["lodge", "standard"];
  if (area === "mountain" || area === "bridge") {
    rect(p.water, 0, 68, 240, 12);
    for (let x = 4; x < 240; x += 21) rect(p.horizon, x, 73 + x % 4, 7, 1);
  }
  paintSprite(ctx, art[0], 125, 27, 3);
  paintSprite(ctx, art[1], 177, 44, 2);
  for (const [x,y] of [[3,45],[24,52],[49,47],[74,58],[218,45]]) {
    paintSprite(ctx, x % 2 ? "pine" : "canopy", x, y - 9, 2);
  }
  if (detail === "full") {
    for (let i = 0; i < 36; i++) {
      const x = (i * 43 + 9) % 238;
      const y = 64 + i * 7 % 15;
      if (x < 126 || x > 192) rect(i % 5 ? p.shade : p.glint, x, y, 2, 1);
    }
  }
  if (mode === "dark") {
    // Keep architecture legible while retaining warm, intentional highlights.
    ctx.fillStyle = "#17243b33";
    ctx.fillRect(0, 27, 240, 53);
    for (const x of [18, 105, 195]) {
      rect("#f4ca75", x, 60, 2, 3);
      rect("#a78a62", x, 63, 1, 5);
    }
  }
  if (sceneCache.size < 24) {
    const source = document.createElement("canvas");
    source.width = canvas.width;
    source.height = canvas.height;
    const sourceContext = source.getContext("2d");
    if (sourceContext) {
      sourceContext.drawImage(canvas, 0, 0);
      sceneCache.set(key, source);
    }
  }
  canvas.dataset.ghrpgSceneMode = mode;
  return canvas;
}
