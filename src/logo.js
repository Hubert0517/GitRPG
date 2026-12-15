// Rasterize the existing GitHub mark, not a substitute brand. No SVG URLs,
// network fetches or serialized markup. Only simple native mark paths qualify.
export function logoGeometry(svg) {
  const view = svg.viewBox.baseVal;
  if (!view.width || !view.height || view.width !== view.height
      || svg.hasAttribute("transform") || svg.children.length !== 1) return null;
  const path = svg.firstElementChild;
  if (path.localName !== "path" || path.hasAttribute("transform") || path.hasAttribute("mask")
      || path.hasAttribute("filter") || path.hasAttribute("clip-path")) return null;
  const d = path.getAttribute("d");
  const style = getComputedStyle(path);
  if (!d || style.fill === "none" || style.fill.startsWith("url(")
      || style.stroke !== "none" || style.fillOpacity !== "1" || style.opacity !== "1") return null;
  return { d, fill: style.fill, rule: style.fillRule === "evenodd" ? "evenodd" : "nonzero",
    x: view.x, y: view.y, width: view.width };
}

export function pixelLogo(geometry) {
  if (!geometry) return null;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 16;
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  try {
    const scale = 16 / geometry.width;
    ctx.setTransform(scale, 0, 0, scale, -geometry.x * scale, -geometry.y * scale);
    ctx.fillStyle = geometry.fill;
    ctx.fill(new Path2D(geometry.d), geometry.rule);
    // Snap antialiased boundaries to the pixel grid. Only our own vector
    // rendering is sampled, never native avatars or remote images.
    const pixels = ctx.getImageData(0, 0, 16, 16);
    let visible = 0;
    for (let i = 3; i < pixels.data.length; i += 4) {
      pixels.data[i] = pixels.data[i] >= 128 ? 255 : 0;
      if (pixels.data[i]) visible++;
    }
    if (!visible || visible === 256) return null;
    ctx.putImageData(pixels, 0, 0);
    return canvas;
  } catch {
    return null;
  }
}
