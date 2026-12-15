const dayLength = 86_400_000;
const weekdayFormat = new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" });
const daySelector = "td[data-date], th[data-date], [role=gridcell][data-date]";
const tableSelector = "table.ContributionCalendar-grid, table.js-calendar-graph-table, table:has([role=gridcell][data-date][data-level])";

function contributionCount(cell, tip) {
  const raw = cell.getAttribute("data-count");
  if (/^\d+$/.test(raw ?? "")) return Number(raw);
  const match = tip.match(/\b(no|\d[\d,]*)\s+contributions?\b/i);
  if (!match) return null;
  return match[1].toLowerCase() === "no" ? 0 : Number(match[1].replaceAll(",", ""));
}

export function calendarData(root = document) {
  const table = root.querySelector(tableSelector);
  if (!table) return null;
  const anchor = table.closest(".js-yearly-contributions") ?? table.parentElement;
  const graph = table.closest(".js-calendar-graph") ?? table;
  const tipSelector = "tool-tip[for], [role=tooltip][for]";
  const tips = new Map([...anchor.querySelectorAll(tipSelector)]
    .map(tip => [tip.getAttribute("for"), tip.textContent.trim()]));
  let externalTips;
  const tooltip = id => {
    if (tips.has(id)) return tips.get(id);
    externalTips ??= new Map([...root.querySelectorAll(tipSelector)]
      .map(tip => [tip.getAttribute("for"), tip.textContent.trim()]));
    return externalTips.get(id);
  };
  const rows = [...table.tBodies].flatMap(body => [...body.rows]).filter(row => row.querySelector(daySelector));
  if (rows.length !== 7) return null;
  const cells = [];
  for (const [row, tr] of rows.entries()) {
    for (const cell of tr.querySelectorAll(daySelector)) {
      const { date, level } = cell.dataset;
      const time = Date.parse(date);
      const references = [cell.getAttribute("aria-labelledby"), cell.getAttribute("aria-describedby")]
        .filter(Boolean).join(" ").split(/\s+/)
        .map(id => cell.ownerDocument.getElementById(id)?.textContent.trim()).filter(Boolean);
      const labels = [tips.get(cell.id), cell.getAttribute("aria-label"), cell.title, ...references].filter(Boolean);
      // Resolve local counts and accessible references first; scan external
      // tooltip elements only when the cheaper local sources are insufficient.
      let count = contributionCount(cell, "");
      for (const label of labels) {
        if (Number.isSafeInteger(count)) break;
        count = contributionCount(cell, label);
      }
      if (!Number.isSafeInteger(count)) count = contributionCount(cell, tooltip(cell.id) ?? "");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(time)
          || new Date(time).toISOString().slice(0, 10) !== date || !/^[0-4]$/.test(level)
          || !Number.isSafeInteger(count) || (count === 0) !== (level === "0")) return null;
      cells.push({ element: cell, date, time, row, count, level: Number(level), index: cell.dataset.ix });
    }
  }
  cells.sort((first, second) => first.time - second.time);
  if (cells.length < 7 || cells.length > 371) return null;
  const first = cells[0];
  for (const [index, cell] of cells.entries()) {
    const position = first.row + index;
    cell.column = Math.floor(position / 7);
    // data-ix is a presentation index and can be offset in different GitHub rollouts.
    // Derive the column from the verified consecutive dates and actual weekday rows.
    if (cell.time !== first.time + index * dayLength || cell.row !== position % 7) return null;
  }
  const columns = cells.at(-1).column + 1;
  const total = anchor.querySelector("#js-contribution-activity-description");
  const years = [...root.querySelectorAll('a[id^="year-link-"], a.js-year-link')].filter(link => /^\d{4}$/.test(link.textContent.trim()));
  const weekdays = rows.map((_, row) => weekdayFormat.format(first.time + (row - first.row) * dayLength));
  return { table, anchor, graph, cells, columns, total, years, weekdays };
}
