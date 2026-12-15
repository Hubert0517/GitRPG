export class ThemeEngine {
  #root;
  #original;
  #applied;

  constructor(root) {
    this.#root = root;
  }

  apply(settings, prefersDark) {
    const mode = settings.theme === "auto" ? (prefersDark ? "dark" : "light") : settings.theme;
    const native = this.#root.getAttribute("data-color-mode");
    if (native !== this.#applied) this.#original = native;
    // Use GitHub's corresponding Primer mode for native buttons, dialogs and
    // semantic colors. The RPG palette only overrides neutral surfaces.
    if (["auto", "dark", "light"].includes(native)) {
      if (native !== mode) this.#root.setAttribute("data-color-mode", mode);
      this.#applied = mode;
    } else {
      this.#applied = undefined;
    }
    for (const [key, value] of Object.entries({
      ghrpgTheme: mode, ghrpgPixel: settings.intensity, ghrpgMotion: String(settings.animations)
    })) {
      if (this.#root.dataset[key] !== value) this.#root.dataset[key] = value;
    }
  }

  clear() {
    if (this.#applied && this.#root.getAttribute("data-color-mode") === this.#applied) {
      this.#root.setAttribute("data-color-mode", this.#original);
    }
    this.#original = this.#applied = undefined;
    delete this.#root.dataset.ghrpgTheme;
    delete this.#root.dataset.ghrpgPixel;
    delete this.#root.dataset.ghrpgMotion;
  }
}
