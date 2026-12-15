import { pixelIcon } from "./pixel.js";
import { paintWorld, terrainNames, terrainSprites, worldSize } from "./world.js";

const replacement = "data-ghrpg-map-source";
const formatDay = new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" });
const formatMonth = new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" });
const formatCount = new Intl.NumberFormat();
const make = (tag, name, text) => {
  const node = document.createElement(tag);
  if (name) node.className = name;
  if (text !== undefined) node.textContent = text;
  return node;
};

function drawMap(calendar, settings) {
  const canvas = make("canvas", "ghrpg-world-canvas");
  canvas.setAttribute("aria-hidden", "true");
  if (!paintWorld(canvas, calendar, settings.intensity)) return null;

  const size = worldSize(calendar.columns);
  const scroll = make("div", "ghrpg-world-scroll");
  const scene = make("div", "ghrpg-world-scene");
  scene.style.setProperty("--world-width", size.width);
  scene.style.setProperty("--world-height", size.height);
  scene.append(canvas);
  scroll.append(scene);
  let lastMonth = "";
  for (const cell of calendar.cells) {
    const month = cell.date.slice(0, 7);
    if (month === lastMonth) continue;
    lastMonth = month;
    const label = make("span", "ghrpg-month", formatMonth.format(cell.time));
    label.style.left = `${100 * (size.left + size.stepX * cell.column) / size.width}%`;
    label.setAttribute("aria-hidden", "true");
    scene.append(label);
  }
  for (const row of [1, 3, 5]) {
    const label = make("span", "ghrpg-weekday", calendar.weekdays[row]);
    label.style.top = `${100 * (size.top + size.stepY * (row + .5)) / size.height}%`;
    label.setAttribute("aria-hidden", "true");
    scene.append(label);
  }
  const grid = make("div", "ghrpg-world-days");
  const tooltip = make("div", "ghrpg-world-tooltip");
  tooltip.setAttribute("aria-hidden", "true");
  tooltip.hidden = true;
  const selected = make("output", "ghrpg-world-selected", "Select a date to inspect its contributions.");
  selected.setAttribute("aria-live", "polite");
  const tiles = [];
  const describe = cell => `${formatDay.format(cell.time)} · ${formatCount.format(cell.count)} ${cell.count === 1 ? "contribution" : "contributions"}`;
  let tabbable = calendar.cells.length - 1;
  let pinned = null;
  const pointAt = index => {
    const cell = calendar.cells[index];
    tooltip.textContent = describe(cell);
    tooltip.style.left = `${100 * (size.left + (cell.column + .5) * size.stepX) / size.width}%`;
    tooltip.style.top = `${100 * (size.top + cell.row * size.stepY) / size.height}%`;
    tooltip.dataset.edge = cell.column < 8 ? "start" : cell.column >= calendar.columns - 8 ? "end" : "middle";
    tooltip.hidden = false;
  };
  const setTab = index => {
    tiles[tabbable].tabIndex = -1;
    tiles[index].tabIndex = 0;
    tabbable = index;
  };
  const nearest = (row, column) => calendar.cells.findIndex(cell => cell.row === row && cell.column === column);
  const hideTip = () => { if (pinned === null) tooltip.hidden = true; else pointAt(pinned); };
  for (const [index, cell] of calendar.cells.entries()) {
    const tile = make("button", "ghrpg-world-day");
    tile.type = "button";
    tile.tabIndex = index === tabbable ? 0 : -1;
    tile.dataset.date = cell.date;
    tile.dataset.count = cell.count;
    tile.setAttribute("aria-label", describe(cell));
    tile.setAttribute("aria-pressed", "false");
    tile.style.left = `${100 * (size.left + cell.column * size.stepX) / size.width}%`;
    tile.style.top = `${100 * (size.top + cell.row * size.stepY) / size.height}%`;
    tile.style.width = `${100 * size.stepX / size.width}%`;
    tile.style.height = `${100 * size.stepY / size.height}%`;
    tile.addEventListener("pointerenter", () => pointAt(index));
    tile.addEventListener("pointerleave", hideTip);
    tile.addEventListener("focus", () => {
      setTab(index);
      pointAt(index);
    });
    tile.addEventListener("blur", hideTip);
    tile.addEventListener("click", () => {
      if (pinned !== null) tiles[pinned].setAttribute("aria-pressed", "false");
      pinned = index;
      tile.setAttribute("aria-pressed", "true");
      selected.textContent = describe(cell);
      pointAt(index);
      cell.element.click();
    });
    tile.addEventListener("keydown", event => {
      const target = {
        ArrowUp: nearest(cell.row - 1, cell.column),
        ArrowDown: nearest(cell.row + 1, cell.column),
        ArrowLeft: nearest(cell.row, cell.column - 1),
        ArrowRight: nearest(cell.row, cell.column + 1),
        Home: 0,
        End: tiles.length - 1
      };
      if (event.key === "Escape") {
        if (pinned !== null) tiles[pinned].setAttribute("aria-pressed", "false");
        pinned = null;
        tooltip.hidden = true;
        selected.textContent = "Select a date to inspect its contributions.";
      }
      if (!Object.hasOwn(target, event.key)) return;
      event.preventDefault();
      if (target[event.key] >= 0) tiles[target[event.key]].focus();
    });
    tiles.push(tile);
    grid.append(tile);
  }
  grid.setAttribute("role", "group");
  grid.setAttribute("aria-label", "Contribution dates. Use arrow keys to explore, Enter to select a date.");
  scene.append(grid, tooltip);
  const legend = make("ul", "ghrpg-world-legend");
  terrainNames.forEach((name, level) => {
    const item = make("li");
    item.append(level ? pixelIcon(terrainSprites[level], 17) : make("span", "ghrpg-grass-key"),
      settings.terminology ? name : ["No activity", "Low", "Medium", "High", "Very high"][level]);
    legend.append(item);
  });
  return [scroll, legend, make("p", "ghrpg-world-note", "Water, paths, bridges and border scenery are decorative."), selected];
}

export class AdventureMap {
  #current;
  #failed;
  #staleYear;

  update(calendar, settings, toggle, pinAnchor) {
    if (!calendar) {
      this.clear();
      return;
    }
    const dataSignature = JSON.stringify(calendar.cells.map(({ date, level, count }) => [date, level, count]));
    const signature = JSON.stringify([settings.map, settings.terminology, settings.intensity,
      dataSignature, calendar.years.map(link => [link.id, link.className])]);
    const current = this.#current;
    if (current?.calendar.table === calendar.table && current.calendar.graph === calendar.graph && current.signature === signature && current.root.isConnected
        && calendar.years.every((node, index) => node === current.calendar.years[index])) return;
    const focused = current?.root.contains(document.activeElement);
    this.clear();
    if (settings.map && this.#staleYear?.table === calendar.table && this.#staleYear.dataSignature === dataSignature) return;
    const refocusYear = Boolean(this.#staleYear && document.activeElement === document.body);
    this.#staleYear = null;
    const rendered = settings.map && this.#failed !== calendar.table ? this.#tryRender(calendar, settings) : null;
    if (settings.map && !rendered) return;
    const anchor = rendered && pinAnchor?.isConnected ? pinAnchor : calendar.graph;
    const section = make("section", "ghrpg-overworld");
    section.setAttribute("data-ghrpg-owned", "");
    const title = rendered && settings.terminology ? "Adventure Map" : rendered ? "Contribution Map" : "Contribution Graph";
    section.setAttribute("aria-label", title);
    const header = make("header", "ghrpg-world-header");
    const heading = make("h2", "", title);
    heading.prepend(pixelIcon("standard", 25));
    header.append(heading);
    const controls = make("div", "ghrpg-world-controls");
    if (rendered && calendar.years.length > 1) {
      const years = make("select");
      years.setAttribute("aria-label", "Contribution year");
      const activeYear = calendar.years.find(link => link.matches(".selected, [aria-current=page], [aria-current=true]"))?.textContent.trim()
        || calendar.cells.at(-1).date.slice(0, 4);
      for (const link of calendar.years) {
        const year = link.textContent.trim();
        years.add(new Option(year, year, false, year === activeYear));
      }
      years.addEventListener("change", () => {
        const native = calendar.years.find(link => link.textContent.trim() === years.value);
        if (!native) return;
        this.#staleYear = { table: calendar.table, dataSignature };
        this.clear();
        native.click();
      });
      controls.append(years);
    }
    const button = make("button", "ghrpg-button", rendered ? "Show original graph" : "Show terrain map");
    button.type = "button";
    button.addEventListener("click", toggle);
    controls.append(button);
    header.append(controls);
    section.append(header);
    if (rendered) {
      const sum = calendar.cells.reduce((result, cell) => result + cell.count, 0);
      section.append(make("p", "ghrpg-world-total", `${formatCount.format(sum)} contributions across ${calendar.cells.length} dates`), ...rendered);
    }
    anchor.before(section);
    if (!section.isConnected) return;
    this.#current = { root: section, calendar, signature };
    if (rendered) {
      calendar.graph.setAttribute(replacement, "");
      calendar.total?.setAttribute(replacement, "");
      // The map's year select calls the original links. Their container stays in
      // place for GitHub to update, and is restored with the calendar.
      if (calendar.years.length > 1) {
        const yearList = calendar.years[0].closest("#year-list-container") ?? calendar.years[0].closest("ul, ol");
        if (yearList && calendar.years.every(link => yearList.contains(link))) {
          yearList.setAttribute(replacement, "");
          this.#current.yearList = yearList;
        }
      }
    }
    if (refocusYear) controls.querySelector("select")?.focus({ preventScroll: true });
    else if (focused) button.focus();
  }

  #tryRender(calendar, settings) {
    try {
      return drawMap(calendar, settings);
    } catch (error) {
      this.#failed = calendar.table;
      console.warn("GitHub RPG Mode could not render the contribution map.", error);
      return null;
    }
  }

  clear() {
    const current = this.#current;
    if (!current) return;
    current.root.remove();
    current.calendar.graph.removeAttribute(replacement);
    current.calendar.total?.removeAttribute(replacement);
    current.yearList?.removeAttribute(replacement);
    this.#current = null;
  }
}
