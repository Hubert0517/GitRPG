// The build replaces this marker with the bundled, unmodified OFL font.
// A binary FontFace does not resolve a URL relative to GitHub or request a
// web-accessible resource. It is registered only while full detail is active.
const embeddedFont = "__GHRPG_FONT_BASE64__";

export class PixelFont {
  #face;
  #attempted = false;

  apply(enabled) {
    if (!enabled) {
      this.clear();
      return;
    }
    if (!this.#attempted) {
      this.#attempted = true;
      try {
        const bytes = Uint8Array.from(atob(embeddedFont), char => char.charCodeAt(0));
        const face = new FontFace("GitRPG Pixel", bytes.buffer, {
          style: "normal", weight: "400 700", display: "swap"
        });
        this.#face = face;
        face.loaded.catch(error => {
          document.fonts.delete(face);
          this.#face = undefined;
          console.warn("GitRPG pixel font could not be decoded; using fallback typography.", error);
        });
      } catch (error) {
        console.warn("GitRPG pixel font unavailable; using fallback typography.", error);
      }
    }
    if (this.#face && !document.fonts.has(this.#face)) document.fonts.add(this.#face);
  }

  clear() {
    if (this.#face) document.fonts.delete(this.#face);
  }
}
