import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { deflateSync } from "node:zlib";
import { brandRows, brandPalette } from "../src/brand.js";

await rm("dist", { recursive: true, force: true });
await mkdir("dist");
const manifest = JSON.parse(await readFile("src/manifest.json", "utf8"));
const modules = ["settings", "model", "github", "calendar", "pixel", "world", "map", "profile", "logo", "site", "immersive", "portraits", "renderer", "font", "theme", "lifecycle"];
// Static content scripts run in an isolated classic-script world. Each module
// becomes a closed scope with an explicit export table and local imports.
const content = await Promise.all(modules.map(async name => {
  let source = await readFile(`src/${name}.js`, "utf8");
  if (name === "font") {
    const bytes = await readFile("src/assets/fonts/PixelifySans.ttf");
    if (bytes.length < 1000 || bytes.readUInt32BE(0) !== 0x00010000) throw new Error("Invalid bundled TrueType font");
    const marker = '"__GHRPG_FONT_BASE64__"';
    if (!source.includes(marker)) throw new Error("Missing font embed marker");
    source = source.replace(marker, JSON.stringify(bytes.toString("base64")));
  }
  const exports = [...source.matchAll(/^export (?:async )?(?:const|function|class) (\w+)/gm)].map(match => match[1]);
  const script = source.replace(/^import \{([^}]+)\} from "\.\/(\w+)\.js";$/gm,
    (_, bindings, dependency) => `const {${bindings}} = modules.${dependency};`)
    .replace(/^export /gm, "");
  if (/^(?:import|export) /m.test(script)) throw new Error(`Unsupported module syntax in ${name}`);
  return `modules.${name} = (() => {\n${script}\nreturn { ${exports.join(", ")} };\n})();`;
}));
await writeFile("dist/content.js", `(() => {\n"use strict";\nconst modules = {};\n${content.join("\n")}\n})();\n`);
await Promise.all(["manifest.json", "background.js", "settings.js", "model.js", "popup.js", "popup.html", "popup.css", "tokens.css", "assets"]
  .map(file => cp(`src/${file}`, `dist/${file}`, { recursive: true })));
if (manifest.version !== JSON.parse(await readFile("package.json", "utf8")).version) throw new Error("Version mismatch");

const styles = await Promise.all(["theme", "profile", "site", "immersive", "pixel-ui", "full-ui"].map(name => readFile(`src/${name}.css`, "utf8")));
await writeFile("dist/theme.css", styles.join("\n"));

// Generate transparent PNGs at exact integer scales from the same pixel grid.
function pngChunk(type, bytes) {
  const name = Buffer.from(type);
  const input = Buffer.concat([name, bytes]);
  let crc = 0xffffffff;
  for (const byte of input) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  const length = Buffer.alloc(4);
  length.writeUInt32BE(bytes.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
  return Buffer.concat([length, input, checksum]);
}
for (const size of [16, 32, 48, 128]) {
  const scale = size / 16;
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 6;
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const color = brandRows[Math.floor(y / scale)][Math.floor(x / scale)];
      Buffer.from(brandPalette[color], "hex").copy(raw, y * (size * 4 + 1) + 1 + x * 4);
    }
  }
  const png = Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), pngChunk("IHDR", header),
    pngChunk("IDAT", deflateSync(raw)), pngChunk("IEND", Buffer.alloc(0))]);
  await writeFile(`dist/assets/brand-${size}.png`, png);
  if (size === 48) await writeFile("dist/assets/crest.png", png);
}
