import { classify, campaignProgress } from "./model.js";

export const contributionCells = ".ContributionCalendar-day[data-date][data-level]";
const select = (root, selector) => root.querySelector(selector);
const all = (root, selector) => [...root.querySelectorAll(selector)];
const text = node => node?.textContent.trim() ?? "";
const meta = name => select(document, `meta[name="${name}"]`)?.content ?? "";
const accountName = /^[a-z\d][a-z\d-]{0,38}$/i;

function pathOf(link) {
  if (!link?.href) return "";
  const url = new URL(link.href, location.href);
  return url.origin === location.origin ? url.pathname : "";
}

export function route() {
  const [owner, repository, view, id] = location.pathname.split("/").filter(Boolean);
  const profile = select(document, ".vcard-names .p-nickname");
  if (!repository && owner && accountName.test(owner) && text(profile).toLowerCase() === owner.toLowerCase()) {
    return { type: "profile", owner, self: meta("user-login").toLowerCase() === owner.toLowerCase() };
  }
  const repoMarker = meta("octolytics-dimension-repository_nwo");
  const slug = [owner, repository].join("/");
  if (repository && (repoMarker.toLowerCase() === slug.toLowerCase()
      || pathOf(select(document, 'a[data-tab-item="code"]')).toLowerCase() === `/${slug.toLowerCase()}`)) {
    const type = view === "issues" ? (/^\d+$/.test(id) ? "issue" : !id ? "board" : "other")
      : !view || view === "tree" || view === "milestones" ? "campaign" : "other";
    return { type, owner, repository, slug, view, id, account: meta("user-login") };
  }
  return { type: "other" };
}

export function profileData(page) {
  const pins = select(document, ".js-pinned-item-list");
  const graph = select(document, ".js-yearly-contributions");
  const publicPins = all(document, ".pinned-item-list-item.public");
  const languages = publicPins.flatMap(pin => all(pin, '[itemprop="programmingLanguage"]').map(text));
  const stars = publicPins.flatMap(pin => all(pin, 'a[href$="/stargazers"]').map(link => ({
    label: text(link), path: pathOf(link)
  })));
  const activities = all(document, ".js-profile-timeline-activity h4, .contribution-activity-listing h4")
    .map(text).filter(Boolean).slice(0, 3);
  const party = links(document, '.contribution-activity-listing a[data-hovercard-type="user"], .js-profile-timeline-activity a[data-hovercard-type="user"]')
    .filter(item => item.path.split("/").length === 2 && item.path.toLowerCase() !== `/${page.owner.toLowerCase()}`);
  const organizations = links(document, '.contribution-activity-listing a[data-hovercard-type="organization"]');
  return {
    anchor: pins?.parentElement ?? graph,
    name: text(select(document, ".vcard-fullname")) || page.owner,
    languages: [...new Set(languages)].filter(Boolean),
    stars,
    activities,
    party: [...new Map(party.map(item => [item.path, item])).values()].slice(0, 4),
    organizations: organizations.slice(0, 4)
  };
}

export function calendarData() {
  const table = select(document, ".ContributionCalendar-grid, table.js-calendar-graph-table");
  if (!table) return null;
  const tooltips = new Map(all(table.parentElement, "tool-tip[for]").map(tip => [tip.htmlFor ?? tip.getAttribute("for"), text(tip)]));
  const cells = all(table, contributionCells).flatMap(cell => {
    const { date, level } = cell.dataset;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^[0-4]$/.test(level)) return [];
    const label = tooltips.get(cell.id) || cell.getAttribute("aria-label") || cell.title;
    return [{ cell, date, level: Number(level), label }];
  });
  return cells.length ? { table, anchor: table.closest(".js-yearly-contributions") ?? table, cells } : null;
}

function links(root, selector) {
  return all(root, selector).filter(node => !node.closest("[data-ghrpg-owned]"))
    .map(link => ({ label: text(link), path: pathOf(link) })).filter(link => link.path && link.label);
}

export function campaignData(page) {
  const prefix = `/${page.slug}`;
  const anchor = select(document, "#repo-content-pjax-container, #repo-content-turbo-frame, main");
  const issueTab = select(document, 'a[data-tab-item="issues"]');
  const count = node => {
    const value = node?.getAttribute("title") || text(node);
    return /^\d[\d,]*(?:\.\d+)?[kKmM]?$/.test(value) ? value : null;
  };
  const milestones = all(document, ".milestone-title a, a[href*='/milestone/']").filter(link => pathOf(link).startsWith(prefix));
  const chapterRows = milestones.map(link => {
    const row = link.closest(".Box-row, .milestone-item");
    const close = text(row).match(/\b([\d,]+)\s+closed\b/i);
    const open = text(row).match(/\b([\d,]+)\s+open\b/i);
    return { label: text(link), path: pathOf(link), progress: close && open
      ? campaignProgress(Number(open[1].replaceAll(",", "")), Number(close[1].replaceAll(",", ""))) : null };
  }).filter(item => item.label);
  return {
    anchor,
    name: page.slug,
    open: count(issueTab?.querySelector('[data-component="CounterLabel"], .Counter')),
    hasIssues: Boolean(issueTab) || page.view === "milestones",
    stars: links(document, `a[href="${CSS.escape(prefix + "/stargazers")}"]`)[0]?.label
      || text(select(document, 'h3:has(> span) + div:has(.octicon-star) [class*="socialStat"]')),
    forks: links(document, `a[href="${CSS.escape(prefix + "/forks")}"], a[href="${CSS.escape(prefix + "/network/members")}"]`)[0]?.label,
    releases: links(document, 'a[href*="/releases/tag/"]').filter(link => link.path.startsWith(prefix + "/")).slice(0, 3),
    commits: links(document, 'a[href*="/commit/"]').filter(link => link.path.startsWith(prefix + "/")).slice(0, 3),
    history: pathOf(select(document, 'a[href*="/commits/"]')) || `${prefix}/commits`,
    party: all(document, `a[href^="/${CSS.escape(page.slug)}/graphs/contributors"]`).map(text).find(Boolean),
    chapters: [...new Map(chapterRows.map(chapter => [chapter.path, chapter])).values()].slice(0, 4)
  };
}

export function boardData(page, settings) {
  const anchor = select(document, '[data-testid="issues-list-surface"], #js-issues-toolbar');
  const rows = all(document, '[data-testid="issue-listitem-title-link"], a.Link--primary[data-hovercard-type="issue"]')
    .flatMap(link => {
      const path = pathOf(link);
      if (!path.startsWith(`/${page.slug}/issues/`) || !/\/\d+$/.test(path)) return [];
      const row = link.closest('[data-listview-item-title-container], .js-issue-row');
      const renderedLabels = all(row ?? link, 'button[aria-label^="Filter by label "], a.IssueLabel, [data-component="IssueLabel"]').map(text);
      const current = renderedLabels;
      return [{ target: link.closest("h3") ?? link, ...classify(current, settings.difficulty) }];
    });
  return { anchor, rows };
}

export function issueData(settings) {
  const anchor = select(document, '[data-testid="issue-body"], #issue-body');
  const labels = all(document, '[data-testid="issue-labels"] a, .js-issue-labels a').map(text);
  const state = select(document, '[data-testid="header-state"], .gh-header-meta .State');
  const caption = text(state);
  const stateKey = state?.dataset.status ?? "";
  const closed = /^(?:issueClosed|closed|notPlanned)/i.test(stateKey) || /^(closed|not planned|completed)$/i.test(caption);
  const status = caption && stateKey === "open" && !/^open$/i.test(caption) ? `Open · ${caption}` : caption;
  return {
    anchor,
    status,
    closed,
    ...classify(labels, settings.difficulty),
    assignees: links(document, '[data-testid="sidebar-assignees-section"] a[href], .discussion-sidebar-item .assignee a'),
    milestones: links(document, '[data-testid="sidebar-milestones-section"] a[href*="/milestone/"], .discussion-sidebar-item a[href*="/milestone/"]')
  };
}

function dateOf(node) {
  const staticDate = text(node).match(/^on ((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{1,2}, \d{4})$/);
  const raw = node?.getAttribute("datetime") ?? (staticDate ? `${staticDate[1]} UTC` : null);
  return raw && Number.isFinite(Date.parse(raw)) ? new Date(raw).toISOString().slice(0, 10) : null;
}

function login(link) {
  const path = pathOf(link);
  const username = path.slice(1);
  return accountName.test(username) ? username.toLowerCase() : "";
}

export function evidence(page, calendar) {
  const account = page.account?.toLowerCase();
  if (page.type === "profile" && page.self) {
    const day = calendar?.cells.find(item => item.level > 0 && /\b[1-9][\d,]* contributions?\b/i.test(item.label ?? ""));
    const events = day ? [{ kind: "contribution", account: page.owner, source: day.date, date: day.date }] : [];
    // GitHub's profile timeline explicitly identifies repository creation.
    for (const heading of all(document, ".contribution-activity-listing h4, .js-profile-timeline-activity h4")) {
      if (!/^created (?:a|\d+) repositor(?:y|ies)\b/i.test(text(heading))) continue;
      const section = heading.closest(".TimelineItem, .profile-timeline-monthly");
      for (const link of all(section ?? heading, 'a[data-hovercard-type="repository"]')) {
        const source = pathOf(link).slice(1);
        const row = link.closest("li");
        const date = dateOf(row?.querySelector("relative-time[datetime], time[datetime]"));
        if (date && source.toLowerCase().startsWith(`${page.owner.toLowerCase()}/`)) events.push({ kind: "repository", account: page.owner, source, date });
      }
    }
    return events;
  }
  if (!page.slug || !accountName.test(account ?? "") || meta("octolytics-dimension-repository_public") !== "true"
      || meta("octolytics-dimension-repository_nwo").toLowerCase() !== page.slug.toLowerCase()) return [];
  const source = location.pathname.slice(1);
  const single = select(document, "main") ?? document;
  if (page.view === "commit" && page.id && /^[a-f\d]{40}$/i.test(page.id)) {
    const author = select(single, '[data-testid="author-avatar"] a');
    const attribution = author?.parentElement?.parentElement;
    const date = dateOf(attribution?.querySelector("relative-time[datetime], time[datetime]"));
    const stats = all(single, '[data-testid="addition diffstat"], [data-testid="deletion diffstat"]');
    const changed = all(single, '[role="treeitem"][aria-label]').map(node => node.getAttribute("aria-label"));
    const parents = all(single, 'pre a[data-hotkey][href*="/commit/"]');
    const meaningful = stats.some(node => {
      const summary = text(node.parentElement?.previousElementSibling);
      const lines = summary.match(/Lines changed:\s*([\d,]+) additions?\s*&\s*([\d,]+) deletions?/i);
      return lines && lines.slice(1).reduce((sum, value) => sum + Number(value.replaceAll(",", "")), 0) >= 2;
    });
    if (login(author) !== account || !date || !meaningful || changed.length === 0 || parents.length > 1) return [];
    return [{ kind: "commit", account, source, date, documentation: changed.some(path => /(^docs\/|(^|\/)readme\.|\.mdx?$)/i.test(path)) }];
  }
  if (page.type === "issue") {
    const issue = issueData({ difficulty: {} });
    if (!issue.closed) return [];
    const closed = all(single, '[data-testid="issue-timeline-container"] [data-timeline-event-id^="CE_"], [data-testid="issue-timeline-container"] .TimelineItem, .discussion-timeline .TimelineItem')
      .filter(row => /\bclosed this\b/i.test(text(row))).at(-1);
    const actor = closed?.querySelector('a[data-testid="actor-link"], a.author');
    const date = dateOf(closed?.querySelector("relative-time, time[datetime]"));
    if (login(actor) !== account || !date) return [];
    return [{ kind: "issue", account, source, date, bug: !/not planned|duplicate/i.test(text(closed.querySelector('[data-testid="state-reason-link"]')) || issue.status)
      && issue.categories.some(([plain]) => plain === "Bug Fix") }];
  }
  if (page.view === "pull" && /^\d+$/.test(page.id)) {
    const header = select(single, ".gh-header, .gh-header-meta, #partial-discussion-header");
    const merged = /\bmerged\b/i.test(text(select(header ?? single, '[data-status="pullMerged"], .State--merged')));
    const author = select(single, '#discussion_bucket .timeline-comment-header a.author, [data-testid="pull-request-header"] a[data-hovercard-type="user"]');
    const mergerRow = all(single, ".discussion-timeline .TimelineItem, #discussion_bucket .TimelineItem")
      .filter(row => /\bmerged commit\b/i.test(text(row))).at(-1);
    const merger = mergerRow?.querySelector('a[data-test-selector="pr-timeline-events-actor-profile-link"], a.author');
    const date = dateOf(mergerRow?.querySelector("relative-time[datetime], time[datetime]"));
    if (merged && login(author) === account && date) return [{ kind: "pull", account, source, date, collaborative: !!login(merger) && login(merger) !== account }];
  }
  if (page.view === "releases") {
    return all(single, 'a[href*="/releases/tag/"]').flatMap(link => {
      const release = link.closest("section");
      const dateElement = all(release ?? link, "relative-time[datetime]").find(node => /released this/i.test(text(node.parentElement)));
      const publisher = dateElement?.parentElement.querySelector("a.text-bold");
      const date = dateOf(dateElement);
      const path = pathOf(link);
      if (date && login(publisher) === account && path.startsWith(`/${page.slug}/releases/tag/`)) {
        return [{ kind: "release", account, source: path.slice(1), date }];
      }
      return [];
    }).slice(0, 20);
  }
  return [];
}
