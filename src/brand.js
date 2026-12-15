export const brandRows = [
  "................",
  "....gggggggg....",
  "..ggyyyyyyyygg..",
  "..gyddddddddyg..",
  "..gydwwddwwdyg..",
  "..gydwwddwwdyg..",
  "..gydwwddwwdyg..",
  "..gydwwwwwwdyg..",
  "..gydwwwwwwdyg..",
  "..gydwwddwwdyg..",
  "...gydwwwwdyg...",
  "...gydddddyg....",
  "....gydddyg.....",
  ".....gydyg......",
  "......ggg.......",
  "................"
];
export const brandPalette = {
  ".": "00000000",
  "g": "24372dff",
  "y": "e5bd69ff",
  "d": "38674cff",
  "w": "fff0c5ff"
};

export function brandIcon() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 16;
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  for (const [y, row] of brandRows.entries()) {
    for (const [x, color] of [...row].entries()) {
      if (color === ".") continue;
      ctx.fillStyle = "#" + brandPalette[color];
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return canvas;
}
