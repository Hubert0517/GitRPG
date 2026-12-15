import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";

await rm("dist", { recursive: true, force: true });
await mkdir("dist");
const manifest = JSON.parse(await readFile("src/manifest.json", "utf8"));
const modules = ["settings", "model", "github", "renderer", "theme", "lifecycle"];
// Static content scripts run in an isolated classic-script world. Each module
// becomes a closed scope with an explicit export table and local imports.
const content = await Promise.all(modules.map(async name => {
  const source = await readFile(`src/${name}.js`, "utf8");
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

let theme = await readFile("src/theme.css", "utf8");
for (const [match, filename] of [...theme.matchAll(/url\("(assets\/terrain-[^"]+)"\)/g)]) {
  const data = await readFile(`src/${filename}`);
  theme = theme.replaceAll(match, `url("data:image/png;base64,${data.toString("base64")}")`);
}
await writeFile("dist/theme.css", theme);
