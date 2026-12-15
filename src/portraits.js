// Downsample only already-loaded native avatars. The canvas can be tainted by
// a cross-origin image, which is fine: pixels are never read or exported.
const selector = "img.avatar, img.avatar-user, img[data-testid=avatar]";
const sourceMark = "data-ghrpg-portrait-source";
const hostMark = "data-ghrpg-portrait-host";
const limit = 32;

export class PixelPortraits {
  #items = new Map();
  #resize = new ResizeObserver(entries => {
    for (const { target } of entries) this.#draw(target);
  });

  update(settings) {
    if (settings.intensity !== "full" || !settings.pixelAvatars) {
      this.clear();
      return;
    }
    const wanted = new Set([...document.querySelectorAll(selector)]
      .filter(img => !img.closest(".markdown-body, article, [data-ghrpg-owned], [contenteditable=true], dialog"))
      .slice(0, limit));
    for (const img of this.#items.keys()) if (!wanted.has(img) || this.#items.get(img).parent !== img.parentElement) this.#remove(img);
    for (const img of wanted) {
      if (this.#items.has(img)) continue;
      const parent = img.parentElement;
      if (!parent || !parent.matches("a, span, div, button") || parent.childElementCount !== 1 || parent.textContent.trim()) continue;
      const canvas = document.createElement("canvas");
      canvas.className = "ghrpg-native-portrait";
      canvas.setAttribute("aria-hidden", "true");
      canvas.setAttribute("data-ghrpg-owned", "");
      const load = () => this.#draw(img);
      this.#items.set(img, { parent, canvas, load });
      img.addEventListener("load", load);
      img.addEventListener("error", load);
      this.#resize.observe(img);
      this.#draw(img);
    }
  }

  #draw(img) {
    const item = this.#items.get(img);
    if (!item) return;
    const { parent, canvas } = item;
    const restore = () => {
      img.removeAttribute(sourceMark);
      parent.removeAttribute(hostMark);
      canvas.remove();
    };
    if (!img.isConnected || img.parentElement !== parent || !img.complete || !img.naturalWidth || !img.naturalHeight
        || [...parent.children].some(node => node !== img && node !== canvas)) {
      restore();
      return;
    }
    const rect = img.getBoundingClientRect();
    const host = parent.getBoundingClientRect();
    const style = getComputedStyle(parent);
    // Avoid changing complex React layouts or covering adjacent controls.
    if (style.display === "contents" || style.display === "inline" || style.transform !== "none"
        || rect.width < 16 || rect.height < 16 || Math.abs(rect.width - rect.height) > 3
        || Math.abs(host.width - rect.width) > 3 || host.height < rect.height - 3 || host.height > rect.height + 8) {
      restore();
      return;
    }
    const size = rect.width >= 64 ? 24 : 12;
    const key = [img.currentSrc, img.naturalWidth, img.naturalHeight, size, rect.width, rect.height, rect.left - host.left, rect.top - host.top].join(":");
    if (item.key === key && canvas.isConnected) return;
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) { restore(); return; }
    try {
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
    } catch {
      restore();
      return;
    }
    if (style.position === "static") parent.setAttribute(hostMark, "relative");
    canvas.style.left = `${rect.left - host.left - parent.clientLeft}px`;
    canvas.style.top = `${rect.top - host.top - parent.clientTop}px`;
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;
    if (!canvas.isConnected) parent.append(canvas);
    img.setAttribute(sourceMark, "");
    item.key = key;
  }

  #remove(img) {
    const item = this.#items.get(img);
    if (!item) return;
    this.#resize.unobserve(img);
    img.removeEventListener("load", item.load);
    img.removeEventListener("error", item.load);
    img.removeAttribute(sourceMark);
    item.parent.removeAttribute(hostMark);
    item.canvas.remove();
    this.#items.delete(img);
  }

  clear() {
    for (const img of this.#items.keys()) this.#remove(img);
    this.#resize.disconnect();
  }
}
