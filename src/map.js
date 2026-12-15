import { pixelIcon } from "./pixel.js";
import { paintWorld, terrainNames, terrainSprites, worldSize } from "./world.js";

const replacement = "data-ghrpg-map-source";
const layout = "data-ghrpg-map-layout";

// Keep native settings and actions accessible. Collapse only the calendar
// chrome replaced by the map, and restore every touched node on disable.
function alignNativeCalendar(calendar, current) {
  const hidden = new Set();
  const styled = new Map();
  const hide = node => { if (node) hidden.add(node); };
  const style = (node, value) => { if (node) styled.set(node, value); };
  hide(calendar.graph);
  hide(calendar.total);
  const wrapper = calendar.graph.closest(".graph-before-activity-overview");
  const interactive = 'a[href], button, input, select, summary, [role="button"], [role="menuitem"]';
  const outsideGraph = node => [...node.querySelectorAll(interactive)].filter(control =>
    !calendar.graph.contains(control) && !calendar.total?.contains(control)
    && !/^Skip to contributions year list$/i.test(control.textContent.trim()));
  if (wrapper && calendar.anchor.contains(wrapper)) {
    if (!outsideGraph(wrapper).length) hide(wrapper);
    else style(wrapper, "calendar-chrome");
  }
  for (const link of calendar.anchor.querySelectorAll("a[href]")) {
    if (/^Skip to contributions year list$/i.test(link.textContent.trim())) hide(link);
  }
  if (calendar.anchor !== calendar.graph) {
    if (!outsideGraph(calendar.anchor).length) hide(calendar.anchor);
    else {
      style(calendar.anchor, "calendar-chrome");
      const header = calendar.total?.parentElement;
      if (header && header !== calendar.anchor && calendar.anchor.contains(header)) style(header, "calendar-chrome");
    }
  }
  if (calendar.years.length) {
    // GitHub can render separate desktop and mobile lists. Hide their
    // containers, not only the first shared list, after replacing the selector.
    for (const link of calendar.years) {
      const container = link.closest(".js-profile-timeline-year-list, #year-list-container")
        ?? link.closest("ul, ol");
      if (container && !container.contains(calendar.table)) hide(container);
    }
    const activity = document.querySelector("#js-contribution-activity");
    if (activity && calendar.years.some(link => activity.contains(link))) style(activity, "activity");
    for (const node of document.querySelectorAll(".js-profile-timeline-year-list")) {
      if (activity?.contains(node) && !node.querySelector(interactive)) hide(node);
    }
  }
  for (const node of hidden) node.setAttribute(replacement, "");
  for (const [node, value] of styled) node.setAttribute(layout, value);
  current.hidden = hidden;
  current.styled = styled;
}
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
  #signatures = new WeakMap();

  update(calendar, settings, toggle, pinAnchor) {
    if (!calendar) {
      this.clear();
      return;
    }
    let dataSignature = this.#signatures.get(calendar);
    if (dataSignature === undefined) {
      dataSignature = JSON.stringify(calendar.cells.map(({ date, level, count }) => [date, level, count]));
      this.#signatures.set(calendar, dataSignature);
    }
    const signature = JSON.stringify([settings.map, settings.terminology, settings.intensity,
      dataSignature, calendar.years.map(link => [link.id, link.className])]);
    const current = this.#current;
    const expectedAnchor = settings.map && pinAnchor?.isConnected ? pinAnchor : calendar.graph;
    if (current?.calendar.table === calendar.table && current.calendar.graph === calendar.graph
        && current.calendar.anchor === calendar.anchor && current.anchor === expectedAnchor
        && current.signature === signature && current.root.isConnected
        && calendar.years.every((node, index) => node === current.calendar.years[index])
        && calendar.cells.every((cell, index) => cell.element === current.calendar.cells[index]?.element)) return;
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
    if (rendered && calendar.years.length) {
      const years = make("select");
      years.setAttribute("aria-label", "Contribution year");
      const activeYear = calendar.years.find(link => link.matches(".selected, [aria-current=page], [aria-current=true]"))?.textContent.trim()
        || calendar.cells.at(-1).date.slice(0, 4);
      const uniqueYears = [...new Set(calendar.years.map(link => link.textContent.trim()))];
      for (const year of uniqueYears) years.add(new Option(year, year, false, year === activeYear));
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
    this.#current = { root: section, calendar, signature, anchor };
    if (rendered) alignNativeCalendar(calendar, this.#current);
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
    for (const node of current.hidden ?? []) node.removeAttribute(replacement);
    for (const node of current.styled?.keys() ?? []) node.removeAttribute(layout);
    this.#current = null;
  }
}
