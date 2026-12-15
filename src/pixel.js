// Indexed pixel art. Transparent pixels leave the underlying landscape visible.
const colors = {
  n: "#203344", b: "#41516d", s: "#798094", w: "#fff1ca", i: "#d4d4cd",
  d: "#274935", t: "#357250", g: "#589648", l: "#8db656", a: "#e9b762",
  m: "#b6814b", h: "#65493c", r: "#aa513d", o: "#d27b4e", p: "#784e99",
  v: "#b981ca", c: "#c9eafa", e: "#ecae82", f: "#ad725a", u: "#285173"
};

const sprites = {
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

export function pixelIcon(name, size = 32, portrait = false) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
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
