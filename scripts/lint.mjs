import { readdir, readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";

for (const directory of ["src", "scripts", "tests", "dist"]) {
  for (const entry of await readdir(directory, { withFileTypes: true }).catch(error => {
    if (error.code === "ENOENT" && directory === "dist") return [];
    throw error;
  })) {
    if (!entry.isFile() || !/\.(?:m?js|json|css|html|py)$/.test(entry.name)) continue;
    const file = `${directory}/${entry.name}`;
    const contents = await readFile(file, "utf8");
    if (!contents.endsWith("\n") || /[\t ]+$/m.test(contents)) throw new Error(`Invalid whitespace in ${file}`);
    if (file.endsWith(".json")) JSON.parse(contents);
    if (/\.m?js$/.test(file) && spawnSync(process.execPath, ["--check", file], { stdio: "inherit" }).status !== 0) process.exit(1);
    if (directory === "src" && file.endsWith(".js") && /\b(?:innerHTML|outerHTML|insertAdjacentHTML|eval)\b/.test(contents)) {
      throw new Error(`Unsafe HTML or script sink in ${file}`);
    }
  }
}
console.log("Syntax, formatting, and DOM sink checks passed.");
