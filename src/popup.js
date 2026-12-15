import { classes, defaults, normalize, readSettings, updateSettings } from "./settings.js";

const form = document.querySelector("#settings");
const status = document.querySelector("#status");
const character = form.elements.namedItem("character");
const inputFile = document.querySelector("#import-file");
const dialog = document.querySelector("#reset-dialog");
let settings = defaults;
document.querySelector("#version").textContent = "v" + (chrome.runtime.getManifest?.()?.version ?? "development");

for (const name of Object.keys(classes)) character.add(new Option(name, name));

function addFields(group, entries, type) {
  const target = document.getElementById(group);
  for (const [key, name] of Object.entries(entries)) {
    const row = document.createElement("label");
    row.className = "row";
    const caption = document.createElement("span");
    caption.textContent = name;
    const input = document.createElement("input");
    input.type = type;
    input.name = `${group}.${key}`;
    if (type === "number") {
      input.min = 0;
      input.max = 500;
      input.required = true;
    } else input.maxLength = 500;
    row.append(caption, input);
    target.append(row);
  }
}

addFields("rates", { commit: "Commit", issue: "Closed issue", pull: "Merged pull request", release: "Published release" }, "number");
addFields("difficulty", { easy: "Easy", normal: "Normal", hard: "Hard" }, "text");

function render() {
  document.body.dataset.theme = settings.theme;
  document.body.dataset.pixel = settings.intensity;
  document.body.dataset.motion = String(settings.animations);
  document.querySelector("#class-description").textContent = classes[settings.character];
  for (const input of Array.from(form.elements)) {
    if (!input.name) continue;
    const [group, key] = input.name.split(".");
    const value = key ? settings[group][key] : settings[group];
    if (input.type === "checkbox") input.checked = value;
    else input.value = Array.isArray(value) ? value.join(", ") : value;
  }
}

async function save(patch, message) {
  const result = await updateSettings(patch);
  if (!result || result.error) throw new Error(result?.error ?? "Settings unavailable");
  settings = result.value;
  render();
  status.textContent = message;
}

form.addEventListener("submit", event => event.preventDefault());
form.addEventListener("change", event => {
  const input = event.target;
  if (!input.name) return;
  if (!input.reportValidity()) return;
  const [group, key] = input.name.split(".");
  const value = input.type === "checkbox" ? input.checked : input.type === "number" ? input.valueAsNumber : input.value;
  const patch = key ? { [group]: { [key]: group === "difficulty" ? value.split(",") : value } } : { [group]: value };
  save(patch, "Settings saved.").catch(() => { status.textContent = "Could not save settings."; });
});

document.querySelector("#export").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify({ version: 1, settings }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "github-rpg-settings.json";
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  status.textContent = "Settings exported.";
});

document.querySelector("#import").addEventListener("click", () => inputFile.click());
inputFile.addEventListener("change", async () => {
  const [file] = inputFile.files;
  if (!file) return;
  try {
    if (file.size > 32_768) throw new Error("File too large");
    const parsed = JSON.parse(await file.text());
    if (parsed?.version !== 1 || !parsed.settings || typeof parsed.settings !== "object" || Array.isArray(parsed.settings)) {
      throw new Error("Invalid settings file");
    }
    await save(normalize(parsed.settings), "Settings imported.");
  } catch {
    status.textContent = "Could not import this settings file.";
  } finally {
    inputFile.value = "";
  }
});

document.querySelector("#reset").addEventListener("click", () => {
  dialog.returnValue = "";
  dialog.showModal();
});
dialog.addEventListener("close", async () => {
  if (dialog.returnValue !== "confirm") return;
  try {
    const result = await chrome.runtime.sendMessage({ type: "reset" });
    status.textContent = result?.value ? "Local progress reset." : "Could not reset progress.";
  } catch {
    status.textContent = "Could not reset progress.";
  }
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.settings) {
    settings = normalize(changes.settings.newValue);
    render();
  }
});

readSettings().then(current => {
  settings = current;
  render();
}).catch(() => { status.textContent = "Could not load settings."; });

chrome.commands.getAll().then(commands => {
  const shortcut = commands.find(command => command.name === "toggle-rpg")?.shortcut;
  const key = document.querySelector("#shortcut");
  if (shortcut) key.textContent = shortcut;
  else key.parentElement.textContent = "Shortcut can be set in your browser.";
});
