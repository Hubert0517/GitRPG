"""Chromium extension integration with intercepted, deterministic GitHub fixtures."""
from datetime import date, timedelta
from pathlib import Path
import json
import os
import tempfile
import re
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
SCREENSHOTS = os.environ.get("RPG_SCREENSHOTS")
DOM_ONLY = bool(os.environ.get("RPG_DOM_ONLY"))
REPO = '<meta name="octolytics-dimension-repository_nwo" content="fernsmith/toolkit"><meta name="octolytics-dimension-repository_public" content="true"><meta name="user-login" content="fernsmith">'
NAV = '<nav><a data-tab-item="code" href="/fernsmith/toolkit">Code</a> <a data-tab-item="issues" href="/fernsmith/toolkit/issues"><span data-component="text">Issues</span><span data-component="CounterLabel">12</span></a> <a data-tab-item="actions" href="/fernsmith/toolkit/actions">Actions</a></nav>'
COMMIT = "a" * 40
PROFILE = (ROOT / "tests/fixtures/profile.html").read_text()
PROFILE = PROFILE.replace("<!-- months -->", "".join(
    f'<th colspan="{5 if index < 5 else 4}">{month}</th>'
    for index, month in enumerate("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split())
))
def profile_calendar(year):
    cells = []
    tips = []
    for weekday in range(7):
        row = [f"<tr><th>{['Mon', '', 'Wed', '', 'Fri', '', 'Sun'][weekday]}</th>"]
        for week in range(53):
            position = week * 7 + weekday
            if position < 2 or position > 368:
                row.append("<td></td>")
                continue
            start = date(year, 1, 6 if year == 2025 else 8)
            day = start + timedelta(days=position)
            level = (week * weekday + weekday * 7 + week // 7) % 13
            level = level - 8 if level > 8 else 0
            count = level * (3 if year == 2025 else 5)
            id = f"contribution-day-component-{weekday}-{week}"
            row.append(f'<td class="ContributionCalendar-day" role="gridcell" id="{id}" data-ix="{week}" '
                       f'data-date="{day}" data-level="{level}" tabindex="0"></td>')
            tips.append(f'<tool-tip for="{id}">{count if count else "No"} contributions on {day}.</tool-tip>')
        cells.append("".join(row) + "</tr>")
    return PROFILE.replace("<!-- cells -->", "".join(cells)).replace("<!-- tips -->", "".join(tips))

LATE_PROFILE = PROFILE.replace('class="js-yearly-contributions"', 'id="pending-calendar" class="js-yearly-contributions"')
CALENDARS = {str(year): profile_calendar(year) for year in [2024, 2025]}
# A decorated nickname must not override matching profile metadata. Simulate a
# rollout with accessibility-labelled tooltips outside the calendar container
# and presentation indices that start at a different offset.
VARIANT = CALENDARS["2025"].replace('class="p-nickname">fernsmith', 'class="p-nickname">fernsmith (they/them)')
VARIANT = re.sub(r'data-ix="(\d+)"', lambda m: f'data-ix="{int(m[1]) + 1}"', VARIANT)
VARIANT = re.sub(r'<tool-tip for="([^"]+)">([\s\S]*?)</tool-tip>', lambda m: f'<tool-tip id="tip-{m[1]}">{m[2]}</tool-tip>', VARIANT)
VARIANT = re.sub(r'(<td[^>]*id="(contribution-day-component-[^"]+)"[^>]*)(>)', r'\1 aria-labelledby="tip-\2"\3', VARIANT)

def fixture(body):
    return f'<!doctype html><html lang="en"><head><meta charset="utf-8">{REPO}</head><body>{NAV}<main>{body}</main></body></html>'

BOARD = fixture("""
<div data-testid="issues-list-surface"><input aria-label="Filter issues">
<div data-listview-item-title-container><h3><a data-testid="issue-listitem-title-link" href="/fernsmith/toolkit/issues/12">Fix calendar focus</a></h3>
<button aria-label="Filter by label bug">bug</button>
<button aria-label="Filter by label difficulty: hard">difficulty: hard</button>
</div></div>""")
ISSUE = fixture("""
<div data-testid="header-state">Closed</div>
<div data-testid="issue-body">The date should be announced when a tile receives focus.</div>
<div data-testid="issue-labels"><a href="/fernsmith/toolkit/issues?q=bug">bug</a></div>
<div data-testid="sidebar-assignees-section"><a href="/fernsmith">fernsmith</a></div>
<div data-testid="sidebar-milestones-section"><a href="/fernsmith/toolkit/milestone/3">First map</a></div>
<div data-testid="issue-timeline-container"><div class="TimelineItem"><a data-testid="actor-link" href="/fernsmith">fernsmith</a> closed this
<relative-time datetime="2025-10-11T12:30:00Z"></relative-time></div></div>
<textarea aria-label="Leave a comment"></textarea>""")
COMMIT_PAGE = fixture("""
<div><div><div data-testid="author-avatar"><a href="/fernsmith">Fern</a></div>
<relative-time datetime="2025-10-11T12:30:00Z"></relative-time></div></div>
<div><span>Lines changed: 2 additions &amp; 1 deletion</span><div><span data-testid="addition diffstat"></span></div></div>
<div role="tree"><div role="treeitem" aria-label="docs/map.md"></div></div>""")
PR_PAGE = fixture("""
<div class="gh-header"><span data-status="pullMerged">Merged</span></div>
<div id="discussion_bucket"><div class="timeline-comment-header"><a class="author" href="/fernsmith">Fern</a></div>
<div class="TimelineItem"><a class="author" href="/party-member">Party member</a> merged commit
<relative-time datetime="2025-10-12T12:30:00Z"></relative-time></div></div>""")
RELEASE = fixture("""
<section><h2><a href="/fernsmith/toolkit/releases/tag/v1">v1</a></h2>
<div><a class="text-bold" href="/fernsmith">Fern</a> released this
<relative-time datetime="2025-10-14T12:30:00Z"></relative-time></div></section>""")
PAGES = {
    "/fernsmith": CALENDARS["2025"],
    "/fernsmith/toolkit": fixture('<div id="repo-content-pjax-container"><h1>toolkit</h1><a href="/fernsmith/toolkit/commits/main">67 commits</a></div>'),
    "/fernsmith/toolkit/issues": BOARD,
    "/fernsmith/toolkit/issues/12": ISSUE,
    f"/fernsmith/toolkit/commit/{COMMIT}": COMMIT_PAGE,
    "/fernsmith/toolkit/pull/13": PR_PAGE,
    "/fernsmith/toolkit/releases": RELEASE,
    "/login": '<!doctype html><html data-color-mode="light"><head><meta charset="utf-8"></head><body><main><form><label>Username<input name="login"></label><label>Password<input type="password" name="password"></label><button>Sign in</button></form></main></body></html>',
    **{path: fixture('<div class="Box"><button>Native action</button><input aria-label="Native input"></div>')
       for path in ["/explore", "/search", "/notifications", "/settings/profile",
                    "/fernsmith/toolkit/actions", "/fernsmith/toolkit/projects", "/fernsmith/toolkit/wiki",
                    "/fernsmith/toolkit/discussions", "/fernsmith/toolkit/security", "/fernsmith/toolkit/pulse",
                    "/fernsmith/toolkit/settings", "/fernsmith/toolkit/unknown-view"]},
}

def capture(surface, filename):
    if SCREENSHOTS:
        path = Path(SCREENSHOTS)
        path.mkdir(exist_ok=True, parents=True)
        surface.screenshot(path=path / filename, animations="disabled")

def capture_store(page, name):
    if not SCREENSHOTS:
        return
    old = page.viewport_size
    try:
        page.set_viewport_size({"width": 1280, "height": 800})
        page.evaluate("() => document.fonts.ready")
        capture(page, f"store-{name}.png")
    finally:
        page.set_viewport_size(old)


with sync_playwright() as playwright, tempfile.TemporaryDirectory() as directory:
    executable = os.environ.get("CHROMIUM")
    browser_args = ["--no-sandbox"]
    if not DOM_ONLY:
        browser_args += [f"--disable-extensions-except={DIST}", f"--load-extension={DIST}"]
    context = playwright.chromium.launch_persistent_context(
        directory, executable_path=executable, channel=None if executable else "chromium", headless=True,
        viewport={"width": 1280, "height": 850}, accept_downloads=True,
        ignore_default_args=["--disable-extensions"] if not DOM_ONLY else [],
        args=browser_args,
    )
    context.set_default_timeout(7500)
    errors = []
    def serve(request_route):
        url = urlsplit(request_route.request.url)
        path = url.path
        if path == "/fixture-avatar.png":
            request_route.fulfill(path=DIST / "assets/crest.png", content_type="image/png")
        elif DOM_ONLY and path == "/__rpg/shim.js":
            request_route.fulfill(path=ROOT / "tests/fixtures/chrome-shim.js", content_type="application/javascript")
        elif DOM_ONLY and path == "/__rpg/worker.html":
            request_route.fulfill(body='<script src="shim.js"></script><script type="module">import "./background.js"; document.title = "Ready";</script>', content_type="text/html")
        elif DOM_ONLY and path.startswith("/__rpg/") and (DIST / path[7:]).is_file():
            file = DIST / path[7:]
            if file.name == "popup.html":
                markup = file.read_text().replace("<head>", '<head><script src="shim.js"></script>')
                request_route.fulfill(body=markup, content_type="text/html")
            else:
                request_route.fulfill(path=file)
        else:
            markup = (LATE_PROFILE if path == "/fernsmith" and url.query == "late"
                      else VARIANT if path == "/fernsmith" and url.query == "variant"
                      else PAGES.get(path, "Fixture unavailable"))
            if path == "/fernsmith" and url.query == "font-csp":
                markup = markup.replace("<head>", '<head><meta http-equiv="Content-Security-Policy" content="font-src \'none\'">')
            if DOM_ONLY:
                inject = ('<link rel="stylesheet" href="/__rpg/tokens.css"><link rel="stylesheet" href="/__rpg/theme.css">'
                          '<script src="/__rpg/shim.js" defer></script><script src="/__rpg/content.js" defer></script>')
                markup = markup.replace("<head>", "<head>" + inject)
            request_route.fulfill(body=markup, content_type="text/html")
    context.route("https://github.com/**", serve)
    if DOM_ONLY:
        worker_page = context.new_page()
        worker_page.goto("https://github.com/__rpg/worker.html")
        expect(worker_page).to_have_title("Ready")
        popup_url = "https://github.com/__rpg/popup.html"
    else:
        worker = context.service_workers[0] if context.service_workers else context.wait_for_event("serviceworker")
        extension = worker.url.split("/")[2]
        popup_url = f"chrome-extension://{extension}/popup.html"
    page = context.new_page()
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto("https://github.com/fernsmith?late")
    expect(page.get_by_role("heading", name="Adventurer Profile")).to_be_visible()
    expect(page.locator(".ghrpg-world-canvas")).to_have_count(0)
    expect(page.locator(".ContributionCalendar-grid")).to_be_visible()
    page.evaluate("""calendars => {
        const replace = year => {
            const fixture = new DOMParser().parseFromString(calendars[year], 'text/html');
            document.querySelector('.js-yearly-contributions').replaceWith(fixture.querySelector('.js-yearly-contributions'));
        };
        replace('2025');
        document.querySelectorAll('[id^="year-link-"]').forEach(link => link.addEventListener('click', event => {
            event.preventDefault();
            setTimeout(() => {
                document.querySelector('.fixture-years .selected').classList.remove('selected');
                link.classList.add('selected');
                replace(link.textContent);
            }, 120);
        }));
    }""", CALENDARS)
    world = page.locator(".ghrpg-world-canvas")
    days = page.locator(".ghrpg-world-day")
    expect(world).to_be_visible()
    expect(days).to_have_count(367)
    expect(page.locator(".ContributionCalendar-grid")).to_be_hidden()
    expect(page.get_by_role("heading", name="Adventure Campaigns")).to_be_visible()
    expect(page.get_by_role("heading", name="Adventure Journal")).to_be_visible()
    expect(page.get_by_role("link", name="4 commits in fern-toolkit")).to_be_visible()
    expect(page.get_by_role("link", name="27 followers")).to_be_visible()
    expect(page.get_by_role("link", name="Campaigns")).to_be_visible()
    assert page.evaluate("""() => [...document.querySelectorAll('.ghrpg-world-day')].every(button => {
        const source = document.querySelector(`td[data-date="${button.dataset.date}"]`);
        const tip = document.querySelector(`tool-tip[for="${source.id}"]`);
        return Number(button.dataset.count) === Number(tip.textContent.split(' ')[0].replace('No', '0'));
    })""")
    page.get_by_role("button", name="Edit profile").click()
    expect(page.locator("#edit")).to_have_attribute("data-clicked", "true")
    fingerprint = world.evaluate("(canvas) => canvas.toDataURL()")
    days.first.focus()
    days.first.press("ArrowDown")
    expect(days.nth(1)).to_be_focused()
    page.evaluate("""() => document.addEventListener('click', event => {
        const source = event.target.closest('td[data-date]');
        if (source) document.documentElement.dataset.nativeSelectedDate = source.dataset.date;
    })""")
    days.nth(1).press("Enter")
    expect(page.locator("html")).to_have_attribute("data-native-selected-date", "2025-01-09")
    expect(page.locator(".ghrpg-world-selected")).to_contain_text("January 9, 2025")
    expect(page.locator(".ghrpg-world-tooltip")).to_be_visible()
    days.nth(1).press("Escape")
    expect(page.locator(".ghrpg-world-tooltip")).to_be_hidden()
    map_switch = page.get_by_role("button", name="Show original graph")
    map_switch.focus()
    map_switch.press("Enter")
    expect(page.get_by_role("button", name="Show terrain map")).to_be_focused()
    expect(world).to_have_count(0)
    expect(page.locator(".ContributionCalendar-grid")).to_be_visible()
    page.get_by_role("button", name="Show terrain map").click()
    expect(days).to_have_count(367)
    assert world.evaluate("(canvas) => canvas.toDataURL()") == fingerprint
    page.get_by_role("combobox", name="Contribution year").select_option("2024")
    expect(page.locator('.ghrpg-world-day[data-date="2024-01-10"]')).to_have_count(1)
    expect(page.locator('.ghrpg-world-day[data-date="2025-06-01"]')).to_have_count(0)
    assert world.evaluate("(canvas) => canvas.toDataURL()") != fingerprint
    page.get_by_role("combobox", name="Contribution year").select_option("2025")
    expect(page.locator('.ghrpg-world-day[data-date="2025-01-08"]')).to_have_count(1)
    # An incomplete or invalid calendar must keep GitHub’s original interactive graph.
    page.locator("td[data-date]").first.evaluate("(node) => node.setAttribute('data-level','9')")
    expect(world).to_have_count(0)
    expect(page.locator(".ContributionCalendar-grid")).to_be_visible()
    page.locator("td[data-date]").first.evaluate("(node) => node.setAttribute('data-level','0')")
    expect(days).to_have_count(367)
    page.locator(".ghrpg-overworld").evaluate("(node) => node.remove()")
    expect(world).to_be_visible()

    popup = context.new_page()
    popup.on("pageerror", lambda error: errors.append(str(error)))
    popup.set_viewport_size({"width": 360, "height": 620})
    popup.goto(popup_url)
    popup.get_by_label("Character class").select_option("Interface Artisan")
    expect(popup.get_by_label("Character class")).to_have_value("Interface Artisan")
    expect(page.locator(".ghrpg-portrait, .ghrpg-class-caption")).to_have_count(0)
    expect(page.get_by_text("Interface Artisan", exact=True)).to_have_count(0)
    popup.get_by_label("RPG terminology").uncheck()
    expect(page.get_by_role("heading", name="Profile overview")).to_be_visible()
    expect(page.get_by_role("link", name="Repositories")).to_be_visible()
    popup.get_by_label("RPG terminology").check()
    popup.get_by_label("Theme", exact=True).select_option("dark")
    expect(page.locator("html")).to_have_attribute("data-ghrpg-theme", "dark")
    expect(page.locator("html")).to_have_attribute("data-color-mode", "dark")
    capture(popup, "settings-dark.png")
    popup.get_by_label("Theme", exact=True).select_option("light")
    expect(page.locator("html")).to_have_attribute("data-ghrpg-theme", "light")
    capture(popup, "settings.png")
    page.set_viewport_size({"width": 1536, "height": 1024})
    page.locator("h1").click()
    capture(page, "profile.png")
    capture_store(page, "profile")
    popup.get_by_label("Pixel art", exact=True).select_option("off")
    expect(page.locator(".ghrpg-portrait, .ghrpg-class-caption")).to_have_count(0)
    expect(page.locator(".ghrpg-card-art")).to_have_count(0)
    expect(page.locator(".ghrpg-world-canvas")).to_be_visible()
    popup.get_by_label("Pixel art", exact=True).select_option("full")
    expect(page.locator(".ghrpg-card-art").first).to_be_visible()
    expect(page.locator(".ghrpg-portrait, .ghrpg-class-caption")).to_have_count(0)
    featured_date = page.locator('.ghrpg-world-day[data-count="12"]').nth(8)
    featured_date.click()
    expect(page.locator(".ghrpg-world-tooltip")).to_be_visible()
    capture(page.locator(".ghrpg-overworld"), "adventure-map.png")

    page.set_viewport_size({"width": 390, "height": 844})
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    page.set_viewport_size({"width": 1280, "height": 850})
    original_tiles = page.locator(".ContributionCalendar-day").count()
    popup.get_by_label("Theme", exact=True).select_option("dark")
    expect(page.locator("html")).to_have_attribute("data-color-mode", "dark")
    popup.get_by_label("RPG Mode", exact=True).uncheck()
    expect(page.locator("[data-ghrpg-owned]")).to_have_count(0)
    expect(page.locator("[data-ghrpg-theme]")).to_have_count(0)
    expect(page.locator("html")).to_have_attribute("data-color-mode", "light")
    expect(page.locator("[data-ghrpg-map-source]")).to_have_count(0)
    expect(page.locator("[data-ghrpg-profile-part]")).to_have_count(0)
    expect(page.locator(".ContributionCalendar-grid")).to_be_visible()
    expect(page.get_by_role("heading", name="Pinned")).to_be_visible()
    expect(page.locator(".ContributionCalendar-day")).to_have_count(original_tiles)
    expect(page.get_by_role("link", name="Repositories")).to_be_visible()
    popup.get_by_label("RPG Mode", exact=True).check()
    expect(page.get_by_role("heading", name="Adventurer Profile")).to_be_visible()

    page.goto("https://github.com/fernsmith/toolkit")
    expect(page.get_by_role("region", name="Adventure Campaign")).to_be_visible()
    assert "12" in page.get_by_role("region", name="Adventure Campaign").inner_text()
    assert page.locator(".ghrpg-campaign-panel .ghrpg-field dt").first.evaluate("(n) => getComputedStyle(n).fontFamily.includes('GitRPG Pixel')")
    assert page.locator(".ghrpg-campaign-panel .ghrpg-field dd a").first.evaluate("(n) => getComputedStyle(n).fontFamily.includes('GitRPG Pixel')")
    overview = page.locator(".ghrpg-campaign-panel")
    expect(overview.locator(".ghrpg-campaign-name")).to_have_text("fernsmith/toolkit")
    expect(overview.get_by_role("link", name="Commit history")).to_be_visible()
    page.set_viewport_size({"width": 1536, "height": 1024})
    assert overview.bounding_box()["height"] <= 145, overview.bounding_box()
    capture(page, "compact-overview.png")
    page.set_viewport_size({"width": 390, "height": 844})
    assert overview.evaluate("(n) => n.scrollWidth <= n.clientWidth + 1")
    expect(overview.get_by_role("link", name="Commit history")).to_be_visible()
    page.set_viewport_size({"width": 1536, "height": 1024})
    page.evaluate("(board) => { history.pushState({}, '', '/fernsmith/toolkit/issues'); document.querySelector('main').replaceWith(new DOMParser().parseFromString(board, 'text/html').querySelector('main')); }", BOARD)
    expect(page.get_by_role("region", name="Adventure Campaign")).to_have_count(0)
    expect(page.get_by_role("region", name="Quest Board")).to_have_count(1)
    expect(page.get_by_text("Monster Hunt · Difficulty hard")).to_be_visible()
    page.get_by_role("textbox", name="Filter issues").fill("is:open")
    page.get_by_role("link", name="Fix calendar focus").click()
    expect(page.get_by_role("region", name="Quest Details")).to_be_visible()
    page.get_by_role("textbox", name="Leave a comment").fill("Keyboard interaction still works")

    for path in ["/fernsmith/toolkit/issues/12", f"/fernsmith/toolkit/commit/{COMMIT}", f"/fernsmith/toolkit/commit/{COMMIT}",
                 "/fernsmith/toolkit/pull/13", "/fernsmith/toolkit/releases"]:
        page.goto("https://github.com" + path)
        # Early theme application is not an acknowledgement of local XP storage.
        expect(page.locator("html")).to_have_attribute("data-ghrpg-evidence-status", "recorded")
    page.goto("https://github.com/fernsmith")
    expect(page.get_by_text("105 XP · local estimate")).to_be_visible()
    for achievement in ["First Adventure", "Quest Complete", "Party Player", "Bug Slayer", "Loremaster", "Master Artificer"]:
        expect(page.get_by_text(achievement, exact=True)).to_be_visible()

    with popup.expect_download() as download:
        popup.get_by_role("button", name="Export settings").click()
    exported = json.loads(Path(download.value.path()).read_text())
    assert exported["settings"]["character"] == "Interface Artisan"
    exported["settings"]["character"] = "Game Ranger"
    popup.locator("#import-file").set_input_files({
        "name": "guild-settings.json", "mimeType": "application/json", "buffer": json.dumps(exported).encode()
    })
    expect(popup.get_by_label("Character class")).to_have_value("Game Ranger")
    popup.get_by_role("button", name="Reset progress").click()
    popup.get_by_role("dialog").get_by_role("button", name="Reset progress").click()
    expect(popup.get_by_role("status")).to_have_text("Local progress reset.")
    expect(page.get_by_text("0 XP · local estimate")).to_be_visible()
    page.goto("https://github.com/fernsmith?variant")
    expect(page.get_by_role("heading", name="Adventurer Profile")).to_be_visible()
    expect(page.locator(".ghrpg-world-day")).to_have_count(367)
    expect(page.locator("html")).to_have_attribute("data-ghrpg-route", "profile")
    expect(page.locator("html")).to_have_attribute("data-ghrpg-map-status", "rendered")
    # Reproduce GitHub's outer calendar border and separate responsive year lists.
    page.evaluate("""() => {
        const anchor = document.querySelector('.js-yearly-contributions');
        const graph = anchor.querySelector('.js-calendar-graph');
        const chrome = document.createElement('div');
        chrome.className = 'graph-before-activity-overview';
        graph.before(chrome);
        chrome.append(graph);
        const settings = document.createElement('details');
        settings.innerHTML = '<summary>Contribution settings</summary><button>Native setting</button>';
        anchor.append(settings);
        const years = document.querySelector('.fixture-years');
        years.classList.add('js-profile-timeline-year-list');
        const duplicate = years.cloneNode(true);
        duplicate.querySelectorAll('a').forEach(a => a.removeAttribute('id'));
        duplicate.querySelectorAll('a').forEach(a => a.classList.add('js-year-link'));
        years.after(duplicate);
        const journal = document.querySelector('.contribution-activity-listing');
        const activity = document.createElement('div');
        activity.id = 'js-contribution-activity';
        journal.before(activity);
        activity.append(years, duplicate, journal);
        journal.style.width = '83.333%';
        anchor.querySelector('td[data-date]').setAttribute('title', 'refresh calendar');
    }""")
    expect(page.locator(".graph-before-activity-overview")).to_be_hidden()
    expect(page.locator(".js-profile-timeline-year-list").first).to_be_hidden()
    expect(page.locator(".js-profile-timeline-year-list").last).to_be_hidden()
    expect(page.get_by_text("Contribution settings", exact=True)).to_be_visible()
    expect(page.locator(".ghrpg-world-controls select option")).to_have_count(2)
    assert page.evaluate("""() => {
        const map = document.querySelector('.ghrpg-overworld').getBoundingClientRect();
        const journal = document.querySelector('[data-ghrpg-profile-part="journal"]').getBoundingClientRect();
        const cards = document.querySelector('[data-ghrpg-profile-part="campaign-grid"]').getBoundingClientRect();
        return Math.abs(map.left - cards.left) < 2 && Math.abs(map.right - cards.right) < 2
            && Math.abs(map.left - journal.left) < 2 && Math.abs(map.right - journal.right) < 2;
    }""")
    page.get_by_role("button", name="Show original graph").click()
    expect(page.locator(".graph-before-activity-overview")).to_be_visible()
    expect(page.locator(".js-profile-timeline-year-list").first).to_be_visible()
    expect(page.locator(".js-profile-timeline-year-list").last).to_be_visible()
    expect(page.locator("[data-ghrpg-map-layout]")).to_have_count(0)
    # Verify whole-site zones and reversible native navigation decoration.
    page.goto("https://github.com/fernsmith/toolkit")
    expect(page.locator("html")).to_have_attribute("data-ghrpg-site", "archive")
    expect(page.locator("a[data-tab-item='code'] .ghrpg-tab-art")).to_have_count(1)
    page.evaluate("(markup) => { history.pushState({}, '', '/fernsmith/toolkit/actions'); document.querySelector('main').replaceWith(new DOMParser().parseFromString(markup, 'text/html').querySelector('main')); }", fixture('<div class="Box"><div class="Box-header">Workflow runs</div><button>Run workflow</button></div>'))
    expect(page.get_by_text("Guild Workshop", exact=True).last).to_be_visible()
    expect(page.locator("html")).to_have_attribute("data-ghrpg-site", "actions")
    expect(page.get_by_role("button", name="Run workflow")).to_be_visible()
    capture(page, "workshop.png")
    capture_store(page, "workshop")
    expect(page.locator(".ghrpg-zone-scene")).to_have_count(1)
    page.set_viewport_size({"width": 620, "height": 850})
    expect(page.locator(".ghrpg-zone-scene")).to_be_hidden()
    expect(page.get_by_role("button", name="Run workflow")).to_be_visible()
    page.set_viewport_size({"width": 1280, "height": 850})
    popup.get_by_label("RPG Mode", exact=True).uncheck()
    expect(page.locator(".ghrpg-zone-banner")).to_have_count(0)
    expect(page.locator(".ghrpg-tab-art")).to_have_count(0)
    expect(page.locator("[data-ghrpg-site]")).to_have_count(0)
    expect(page.get_by_role("button", name="Run workflow")).to_be_visible()
    popup.get_by_label("RPG Mode", exact=True).check()
    expect(page.locator(".ghrpg-zone-banner")).to_have_count(1)
    # The immersive layout enhances native file rows and actions without replacing them.
    page.goto("https://github.com/fernsmith/toolkit")
    page.evaluate("""() => {
        const table = document.createElement('table');
        table.innerHTML = '<tbody><tr class="react-directory-row"><td><div class="react-directory-filename-column"><svg class="octicon-file-directory-fill" aria-hidden="true"></svg><a href="/fernsmith/toolkit/tree/main/src">src</a></div></td><td><a href="/fernsmith/toolkit/commit/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa">Source files</a></td><td><relative-time datetime="2025-10-11T12:30:00Z">4 hours ago</relative-time></td></tr><tr class="react-directory-row"><td><div class="react-directory-filename-column"><svg class="octicon-file" aria-hidden="true"></svg><a href="/fernsmith/toolkit/blob/main/README.md">README.md</a></div></td><td>Documentation</td></tr></tbody>';
        document.querySelector('#repo-content-pjax-container').append(table);
        const content = document.createElement('div');
        content.className = 'markdown-body';
        content.innerHTML = '<p id="native-prose" style="font-family:serif">README prose</p><pre id="native-code" style="font-family:monospace">const x = 1;</pre>';
        document.querySelector('#repo-content-pjax-container').append(content);
    }""")
    expect(page.locator('[data-ghrpg-immersive-part="inventory-row"]')).to_have_count(2)
    expect(page.locator(".ghrpg-inventory-art")).to_have_count(2)
    expect(page.get_by_role("navigation", name="Campaign shortcuts")).to_be_visible()
    expect(page.locator("[data-ghrpg-campaign-shell]")).to_have_attribute("data-ghrpg-campaign-shell", "inline")
    expect(page.get_by_role("navigation", name="Campaign shortcuts").get_by_role("link", name="Quest Board Issues")).to_have_attribute("href", "/fernsmith/toolkit/issues")
    expect(page.get_by_role("link", name="README.md")).to_have_attribute("href", "/fernsmith/toolkit/blob/main/README.md")
    for selector in ['.react-directory-filename-column a', '.react-directory-row td:nth-child(2) a', '.react-directory-row relative-time']:
        assert page.locator(selector).first.evaluate("(n) => getComputedStyle(n).fontFamily.includes('GitRPG Pixel')"), selector
    for selector in ["#native-prose", "#native-code"]:
        assert page.locator(selector).evaluate("(n) => !getComputedStyle(n).fontFamily.includes('GitRPG Pixel')")
    capture(page, "inventory.png")
    capture_store(page, "inventory")
    popup.get_by_label("Pixel art", exact=True).select_option("subtle")
    expect(page.locator("html")).to_have_attribute("data-ghrpg-pixel", "subtle")
    assert page.locator(".react-directory-filename-column a").first.evaluate("(n) => !getComputedStyle(n).fontFamily.includes('GitRPG Pixel')")
    popup.get_by_label("Pixel art", exact=True).select_option("full")
    expect(page.locator("html")).to_have_attribute("data-ghrpg-pixel", "full")
    assert page.locator(".react-directory-filename-column a").first.evaluate("(n) => getComputedStyle(n).fontFamily.includes('GitRPG Pixel')")
    popup.get_by_label("Immersive layout").uncheck()
    expect(page.locator(".ghrpg-inventory-art")).to_have_count(0)
    expect(page.locator("[data-ghrpg-immersive-part]")).to_have_count(0)
    expect(page.locator(".ghrpg-campaign-rail")).to_have_count(0)
    expect(page.locator("[data-ghrpg-campaign-shell]")).to_have_count(0)
    expect(page.get_by_role("link", name="README.md")).to_be_visible()
    popup.get_by_label("Immersive layout").check()
    expect(page.locator(".ghrpg-inventory-art")).to_have_count(2)
    page.goto("https://github.com/fernsmith/toolkit/issues")
    expect(page.locator('[data-ghrpg-immersive-part="quest-row"]')).to_have_count(1)
    expect(page.get_by_role("link", name="Fix calendar focus")).to_be_visible()
    capture(page, "quest-board.png")
    page.evaluate("""() => {
        history.pushState({}, '', '/dashboard');
        document.querySelector('meta[name="octolytics-dimension-repository_nwo"]').remove();
        document.querySelector('main').replaceChildren();
        const native = document.createElement('button');
        native.textContent = 'Native dashboard action';
        document.querySelector('main').append(native);
    }""")
    expect(page.get_by_role("region", name="Guild Hall")).to_be_visible()
    expect(page.locator(".ghrpg-hall-link")).to_have_count(4)
    expect(page.get_by_role("button", name="Native dashboard action")).to_be_visible()
    capture(page, "guild-hall.png")
    capture_store(page, "guild-hall")
    # Theme-specific original art is cached and changes on theme selection.
    popup.locator("#theme").select_option("light")
    expect(page.locator("html")).to_have_attribute("data-ghrpg-theme", "light")
    expect(page.locator(".ghrpg-hall-landscape")).to_have_count(1)
    expect(page.locator(".ghrpg-hall-landscape")).to_have_attribute("data-ghrpg-scene-mode", "light")
    day_art = page.locator(".ghrpg-hall-landscape").evaluate("(c) => c.toDataURL()")
    assert page.locator(".ghrpg-hall-landscape").evaluate("(c) => Array.from(c.getContext('2d').getImageData(0, 0, 1, 1).data)") == [130, 180, 196, 255]
    popup.locator("#theme").select_option("dark")
    expect(page.locator("html")).to_have_attribute("data-ghrpg-theme", "dark")
    expect(page.locator(".ghrpg-hall-landscape")).to_have_count(1)
    expect(page.locator(".ghrpg-hall-landscape")).to_have_attribute("data-ghrpg-scene-mode", "dark")
    night_art = page.locator(".ghrpg-hall-landscape").evaluate("(c) => c.toDataURL()")
    assert page.locator(".ghrpg-hall-landscape").evaluate("(c) => Array.from(c.getContext('2d').getImageData(0, 0, 1, 1).data)") == [32, 43, 76, 255]
    assert night_art != day_art
    capture(page, "guild-hall-night.png")
    capture_store(page, "guild-hall-night")
    popup.locator("#intensity").select_option("off")
    expect(page.locator(".ghrpg-hall-landscape")).to_have_count(0)
    popup.locator("#intensity").select_option("full")
    expect(page.locator(".ghrpg-hall-landscape")).to_have_count(1)
    expect(page.locator(".ghrpg-hall-landscape")).to_have_attribute("data-ghrpg-scene-mode", "dark")
    assert page.locator(".ghrpg-hall-landscape").evaluate("(c) => c.toDataURL()") == night_art
    page.emulate_media(reduced_motion="reduce")
    assert page.locator(".ghrpg-hall-link").first.evaluate("(a) => getComputedStyle(a).transitionDuration") == "0s"
    page.emulate_media(reduced_motion="no-preference")
    popup.locator("#theme").select_option("light")
    expect(page.locator("html")).to_have_attribute("data-ghrpg-theme", "light")
    expect(page.locator(".ghrpg-hall-landscape")).to_have_attribute("data-ghrpg-scene-mode", "light")
    assert page.locator(".ghrpg-hall-landscape").evaluate("(c) => c.toDataURL()") == day_art
    popup.get_by_label("Immersive layout").uncheck()
    expect(page.locator(".ghrpg-guild-hall")).to_have_count(0)
    expect(page.get_by_role("button", name="Native dashboard action")).to_be_visible()
    popup.get_by_label("Immersive layout").check()
    expect(page.locator(".ghrpg-guild-hall")).to_have_count(1)
    # Native editor typing must not trigger whole-site redraws. The debug
    # counters are local and deliberately do not enforce hardware-dependent timing.
    page.goto("https://github.com/fernsmith/toolkit")
    expect(page.locator(".ghrpg-campaign-rail")).to_be_visible()
    page.evaluate("""() => {
        const shell = document.querySelector('#repo-content-pjax-container');
        const app = document.createElement('react-app');
        app.setAttribute('app-name', 'code-view');
        for (const child of [...shell.children]) {
            if (!child.hasAttribute('data-ghrpg-owned')) app.append(child);
        }
        const editor = document.createElement('div');
        editor.contentEditable = 'true';
        editor.id = 'native-editor';
        app.append(editor);
        shell.append(app);
    }""")
    expect(page.locator("[data-ghrpg-campaign-shell]")).to_have_attribute("data-ghrpg-campaign-shell", "sidebar")
    page.set_viewport_size({"width": 1536, "height": 1024})
    capture(page, "campaign-sidebar.png")
    page.wait_for_timeout(150)
    before = int(page.locator("html").get_attribute("data-ghrpg-refresh-count"))
    page.evaluate("() => document.querySelector('#native-editor').textContent = 'typing without rescanning'")
    page.wait_for_timeout(150)
    after = int(page.locator("html").get_attribute("data-ghrpg-refresh-count"))
    assert before == after, (before, after)
    expect(page.locator("html")).to_have_attribute("data-ghrpg-last-render-ms", re.compile(r"^\d+\.\d$"))
    popup.get_by_label("Immersive layout").uncheck()
    expect(page.locator("[data-ghrpg-campaign-shell]")).to_have_count(0)
    expect(page.locator("react-app[app-name='code-view']")).to_be_visible()
    popup.get_by_label("Immersive layout").check()
    expect(page.locator("[data-ghrpg-campaign-shell]")).to_have_attribute("data-ghrpg-campaign-shell", "sidebar")
    # Phase 5E: pixel frames and bundled font, true downsampled avatars,
    # and restoration without touching content images. Block URL-based fonts
    # to ensure the content script actually loads the local binary FontFace.
    page.goto("https://github.com/fernsmith?font-csp")
    expect(page.locator(".ghrpg-overworld")).to_be_visible()
    assert page.locator(".ghrpg-overworld").evaluate("(node) => getComputedStyle(node).borderRadius") == "0px"
    assert page.locator(".ghrpg-world-header h2").evaluate("(node) => getComputedStyle(node).fontFamily.includes('GitRPG Pixel')")
    font_spec = '600 20px "GitRPG Pixel"'
    assert page.evaluate("(spec) => document.fonts.load(spec).then(faces => faces.some(face => face.status === 'loaded'))", font_spec)
    assert popup.evaluate("(spec) => document.fonts.load(spec).then(faces => faces.some(face => face.status === 'loaded'))", font_spec)
    assert page.evaluate("""() => !performance.getEntriesByType('resource').some(entry => entry.name.includes('PixelifySans.ttf'))""")
    page.evaluate("""() => {
        const wrapper = document.createElement('a');
        wrapper.href = '/fernsmith';
        wrapper.style.cssText = 'display:inline-block;width:32px;height:32px;position:relative';
        const img = document.createElement('img');
        img.className = 'avatar';
        img.alt = 'Native fixture avatar';
        img.style.cssText = 'display:block;width:32px;height:32px';
        img.src = '/fixture-avatar.png';
        wrapper.append(img);
        document.querySelector('main').append(wrapper);
        const content = document.createElement('article');
        content.className = 'markdown-body';
        const original = img.cloneNode();
        original.alt = 'Content image';
        content.append(original);
        document.querySelector('main').append(content);
    }""")
    avatar = page.get_by_alt_text("Native fixture avatar")
    expect(avatar).to_have_attribute("data-ghrpg-portrait-source", "")
    expect(avatar.locator("..").locator("canvas")).to_have_attribute("width", "12")
    expect(page.get_by_alt_text("Content image")).not_to_have_attribute("data-ghrpg-portrait-source", "")
    popup.get_by_label("Pixel avatars (full detail)").uncheck()
    expect(page.locator(".ghrpg-native-portrait")).to_have_count(0)
    expect(avatar).not_to_have_attribute("data-ghrpg-portrait-source", "")
    popup.get_by_label("Pixel avatars (full detail)").check()
    expect(avatar).to_have_attribute("data-ghrpg-portrait-source", "")
    capture(page, "pixel-profile.png")
    popup.get_by_label("Pixel art", exact=True).select_option("subtle")
    expect(page.locator(".ghrpg-native-portrait")).to_have_count(0)
    assert page.locator(".ghrpg-world-header h2").evaluate("(node) => !getComputedStyle(node).fontFamily.includes('GitRPG Pixel')")
    assert page.evaluate("""() => ![...document.fonts].some(face => face.family.replaceAll('"', '') === 'GitRPG Pixel')""")
    popup.get_by_label("Pixel art", exact=True).select_option("full")
    expect(avatar).to_have_attribute("data-ghrpg-portrait-source", "")
    assert page.evaluate("(spec) => document.fonts.load(spec).then(faces => faces.some(face => face.status === 'loaded'))", font_spec)
    popup.get_by_label("RPG Mode", exact=True).uncheck()
    expect(page.locator("[data-ghrpg-portrait-host], [data-ghrpg-portrait-source], .ghrpg-native-portrait")).to_have_count(0)
    expect(page.locator("html")).not_to_have_attribute("data-ghrpg-theme", re.compile(".+"))
    assert page.evaluate("""() => ![...document.fonts].some(face => face.family.replaceAll('"', '') === 'GitRPG Pixel')""")
    popup.get_by_label("RPG Mode", exact=True).check()
    expect(page.locator(".ghrpg-overworld")).to_be_visible()
    # Verify current Actions components and reversible native pixel logo.
    page.goto("https://github.com/fernsmith/toolkit/actions")
    page.evaluate("""() => {
        const box = document.createElement('div');
        box.innerHTML = '<header class="AppHeader-globalBar"><a class="AppHeader-logo" href="/" aria-label="Homepage" style="display:inline-flex;width:32px;height:32px"><svg class="octicon-mark-github" viewBox="0 0 24 24" width="32" height="32" fill="currentColor" aria-hidden="true"><path d="M10.226 17.284c-2.965-.36-5.054-2.493-5.054-5.256 0-1.123.404-2.336 1.078-3.144-.292-.741-.247-2.314.09-2.965.898-.112 2.111.36 2.83 1.01.853-.269 1.752-.404 2.853-.404 1.1 0 1.999.135 2.807.382.696-.629 1.932-1.1 2.83-.988.315.606.36 2.179.067 2.942.72.854 1.101 2 1.101 3.167 0 2.763-2.089 4.852-5.098 5.234.763.494 1.28 1.572 1.28 2.807v2.336c0 .674.561 1.056 1.235.786 4.066-1.55 7.255-5.615 7.255-10.646C23.5 6.188 18.334 1 11.978 1 5.62 1 .5 6.188.5 12.545c0 4.986 3.167 9.12 7.435 10.669.606.225 1.19-.18 1.19-.786V20.63a2.9 2.9 0 0 1-1.078.224c-1.483 0-2.359-.808-2.987-2.313-.247-.607-.517-.966-1.034-1.033-.27-.023-.359-.135-.359-.27 0-.27.45-.471.898-.471.652 0 1.213.404 1.797 1.235.45.651.921.943 1.483.943.561 0 .92-.202 1.437-.719.382-.381.674-.718.944-.943"></path></svg></a></header><aside aria-label="Actions"><div data-component="Sidebar.Item"><a href="/fernsmith/toolkit/actions" aria-current="page">All workflows</a></div></aside><div data-component="PageHeader"><h1 data-component="PH_Title">All workflows</h1></div><search aria-label="Filter workflow runs"><input aria-label="Search runs"></search><section aria-label="Workflow runs"><div role="group" aria-label="Workflow runs results"><div id="fixture-list-view-metadata"><h3>1 workflow run</h3><button data-component="Button" data-variant="default">Status</button></div><ul data-listview-component="items-list"><li><a href="/fernsmith/toolkit/actions/runs/123">Native workflow run</a></li></ul></div></section>';
        document.querySelector('main').append(box);
    }""")
    expect(page.locator(".ghrpg-pixel-logo")).to_have_count(1)
    expect(page.get_by_role("link", name="Homepage")).to_have_attribute("href", "/")
    expect(page.locator(".ghrpg-pixel-logo")).to_have_attribute("width", "16")
    expect(page.locator(".ghrpg-pixel-logo")).to_have_attribute("height", "16")
    expect(page.locator("svg.octicon-mark-github path")).to_have_count(1)
    # Compare the complete alpha mask with the source SVG path rasterized
    # independently at the same resolution; no replacement sprite can pass.
    assert page.evaluate("""() => {
        const svg = document.querySelector('svg.octicon-mark-github');
        const path = svg.querySelector('path');
        const canvas = document.querySelector('.ghrpg-pixel-logo');
        const actual = canvas.getContext('2d').getImageData(0, 0, 16, 16).data;
        const expected = document.createElement('canvas');
        expected.width = expected.height = 16;
        const ctx = expected.getContext('2d');
        ctx.scale(16 / 24, 16 / 24);
        ctx.fill(new Path2D(path.getAttribute('d')));
        const alpha = ctx.getImageData(0, 0, 16, 16).data;
        let count = 0;
        for (let i = 3; i < alpha.length; i += 4) {
            const pixel = alpha[i] >= 128 ? 255 : 0;
            if (actual[i] !== pixel) return false;
            if (pixel) count++;
        }
        return count > 0 && count < 256;
    }""")
    assert page.locator('[data-component="PH_Title"]').evaluate("(n) => getComputedStyle(n).fontFamily.includes('GitRPG Pixel')")
    assert page.get_by_role("group", name="Workflow runs results").evaluate("(n) => getComputedStyle(n).borderTopWidth") == "2px"
    page.get_by_role("textbox", name="Search runs").fill("CI")
    expect(page.get_by_role("textbox", name="Search runs")).to_have_value("CI")
    expect(page.get_by_role("link", name="Native workflow run")).to_be_visible()
    capture(page, "pixel-workshop.png")
    popup.get_by_label("Pixel art", exact=True).select_option("subtle")
    expect(page.locator(".ghrpg-pixel-logo")).to_have_count(0)
    expect(page.locator("[data-ghrpg-logo-source]")).to_have_count(0)
    expect(page.locator("svg.octicon-mark-github")).to_be_visible()
    assert page.locator("svg.octicon-mark-github").evaluate("(svg) => getComputedStyle(svg).opacity") == "1"
    expect(page.get_by_role("link", name="Homepage")).to_be_visible()
    popup.get_by_label("Pixel art", exact=True).select_option("full")
    expect(page.locator(".ghrpg-pixel-logo")).to_have_count(1)
    popup.get_by_label("RPG Mode", exact=True).uncheck()
    expect(page.locator(".ghrpg-pixel-logo, [data-ghrpg-logo-host]")).to_have_count(0)
    expect(page.get_by_role("link", name="Homepage")).to_be_visible()
    popup.get_by_label("RPG Mode", exact=True).check()
    expect(page.locator(".ghrpg-pixel-logo")).to_have_count(1)
    # Global navigation portal keeps native controls and restores on disable.
    page.evaluate("""() => {
        const drawer = document.createElement('dialog');
        drawer.id = 'fixture-global-nav';
        drawer.setAttribute('aria-label', 'Global navigation menu');
        drawer.innerHTML = '<button aria-label="Close navigation">Close</button><a href="/issues"><span><svg class="octicon octicon-issue-opened" viewBox="0 0 16 16" width="16" height="16"><path d="M1 1H15V15H1Z M4 4V12H12V4Z" fill-rule="evenodd"></path></svg></span><span>All issues</span></a><a href="/pulls">All pull requests</a><h2>Top repositories</h2><a href="/fernsmith/toolkit">fernsmith/toolkit</a>';
        const home = document.createElement('a');
        home.href = '/';
        home.setAttribute('aria-label', 'Drawer homepage');
        home.style.display = 'inline-flex';
        const svg = document.querySelector('svg.octicon-mark-github').cloneNode(true);
        svg.removeAttribute('data-ghrpg-logo-source');
        home.append(svg);
        drawer.prepend(home);
        drawer.querySelector('button').addEventListener('click', () => drawer.close());
        document.body.append(drawer);
        drawer.showModal();
        const other = document.createElement('dialog');
        other.id = 'fixture-unrelated-dialog';
        document.body.append(other);
    }""")
    drawer = page.locator("#fixture-global-nav")
    expect(drawer).to_have_attribute("data-ghrpg-global-drawer", "")
    expect(drawer.locator(".ghrpg-pixel-logo")).to_have_count(1)
    expect(drawer.locator(".ghrpg-pixel-nav-icon")).to_have_count(1)
    assert drawer.get_by_text("All issues", exact=True).evaluate("(n) => getComputedStyle(n).fontFamily.includes('GitRPG Pixel')")
    assert drawer.evaluate("(n) => getComputedStyle(n).borderRadius") == "0px"
    expect(page.locator("#fixture-unrelated-dialog")).not_to_have_attribute("data-ghrpg-global-drawer", "")
    expect(drawer.get_by_role("link", name="All issues")).to_have_attribute("href", "/issues")
    capture(page, "pixel-global-navigation.png")
    popup.get_by_label("Pixel art", exact=True).select_option("subtle")
    expect(drawer).not_to_have_attribute("data-ghrpg-global-drawer", "")
    expect(drawer.locator(".ghrpg-pixel-logo, .ghrpg-pixel-nav-icon")).to_have_count(0)
    popup.get_by_label("Pixel art", exact=True).select_option("full")
    expect(drawer.locator(".ghrpg-pixel-nav-icon")).to_have_count(1)
    drawer.get_by_role("button", name="Close navigation").click()
    expect(drawer).to_be_hidden()
    page.evaluate("document.querySelector('#fixture-global-nav').showModal()")
    expect(drawer.locator(".ghrpg-pixel-logo")).to_have_count(1)
    popup.get_by_label("RPG Mode", exact=True).uncheck()
    expect(drawer).not_to_have_attribute("data-ghrpg-global-drawer", "")
    expect(drawer.locator("[data-ghrpg-logo-source], .ghrpg-pixel-logo, .ghrpg-pixel-nav-icon")).to_have_count(0)
    drawer.get_by_role("button", name="Close navigation").click()
    popup.get_by_label("RPG Mode", exact=True).check()
    # Shared semantic layer covers an unrecognized route and dynamically
    # mounted portals without requiring per-route CSS.
    page.goto("https://github.com/fernsmith/toolkit/unknown-view")
    expect(page.locator("html")).to_have_attribute("data-ghrpg-site", "repository")
    page.evaluate("""() => {
        const ui = document.createElement('div');
        ui.id = 'shared-ui-fixture';
        ui.innerHTML = '<h2>Generic heading</h2><p>Generic text</p><button id="generic-button" style="border-radius:12px">Generic action</button><div role="menu" style="border-radius:8px"><button role="menuitem">Native dropdown item</button></div><div role="dialog" aria-label="Generic overlay" style="border-radius:10px"><p>Generic dialog text</p><input type="search" aria-label="Generic search"></div><div class="markdown-body"><p id="protected-prose" style="font-family:serif">Native prose</p><pre><code id="protected-code" style="font-family:monospace">const x = 1;</code></pre></div><button aria-label="Generic search icon"><svg aria-hidden="true" class="octicon octicon-search" viewBox="0 0 16 16" width="16" height="16"><path d="M1 1H15V15H1Z M4 4V12H12V4Z" fill-rule="evenodd"></path></svg></button>';
        document.body.append(ui);
    }""")
    ui = page.locator("#shared-ui-fixture")
    for selector in ["h2", "p", "#generic-button", '[role="menuitem"]', '[role="dialog"] p']:
        assert ui.locator(selector).first.evaluate("(n) => getComputedStyle(n).fontFamily.includes('GitRPG Pixel')"), selector
    for selector in ["#generic-button", '[role="menu"]', '[role="dialog"]']:
        assert ui.locator(selector).evaluate("(n) => getComputedStyle(n).borderRadius") == "0px", selector
    for selector in ["#protected-prose", "#protected-code"]:
        assert ui.locator(selector).evaluate("(n) => !getComputedStyle(n).fontFamily.includes('GitRPG Pixel')"), selector
    expect(ui.locator(".ghrpg-pixel-nav-icon")).to_have_count(1)
    ui.get_by_role("searchbox", name="Generic search").fill("native search")
    expect(ui.get_by_role("searchbox", name="Generic search")).to_have_value("native search")
    capture(page, "pixel-shared-components.png")
    popup.get_by_label("Pixel art", exact=True).select_option("subtle")
    expect(page.locator("html")).to_have_attribute("data-ghrpg-pixel", "subtle")
    expect(ui.locator(".ghrpg-pixel-nav-icon")).to_have_count(0)
    assert ui.locator("#generic-button").evaluate("(n) => getComputedStyle(n).borderRadius") == "12px"
    assert ui.locator("h2").evaluate("(n) => !getComputedStyle(n).fontFamily.includes('GitRPG Pixel')")
    popup.get_by_label("Pixel art", exact=True).select_option("full")
    expect(ui.locator(".ghrpg-pixel-nav-icon")).to_have_count(1)
    # Full-site smoke checks: existing native controls stay usable in both themes.
    matrix = {
        "/explore": "explore", "/search": "search", "/notifications": "notifications",
        "/settings/profile": "settings", "/fernsmith/toolkit/actions": "actions",
        "/fernsmith/toolkit/projects": "projects", "/fernsmith/toolkit/wiki": "wiki",
        "/fernsmith/toolkit/discussions": "discussions", "/fernsmith/toolkit/security": "security",
        "/fernsmith/toolkit/pulse": "insights", "/fernsmith/toolkit/settings": "settings",
        "/fernsmith/toolkit/unknown-view": "repository",
    }
    measurements = []
    for mode in ["light", "dark"]:
        popup.get_by_label("Theme", exact=True).select_option(mode)
        for path, zone in matrix.items():
            page.goto("https://github.com" + path)
            expect(page.locator("html")).to_have_attribute("data-ghrpg-site", zone)
            expect(page.locator("html")).to_have_attribute("data-ghrpg-theme", mode)
            expect(page.get_by_role("button", name="Native action")).to_be_visible()
            assert page.get_by_role("button", name="Native action").evaluate("(n) => getComputedStyle(n).fontFamily.includes('GitRPG Pixel')")
            assert page.get_by_role("button", name="Native action").evaluate("(n) => getComputedStyle(n).borderRadius") == "0px"
            page.get_by_role("textbox", name="Native input").fill("native input works")
            expect(page.get_by_role("textbox", name="Native input")).to_have_value("native input works")
            expect(page.locator(".ghrpg-zone-banner")).to_have_count(0 if zone == "repository" else 1)
            if zone != "repository":
                expect(page.locator(".ghrpg-zone-scene")).to_have_attribute("data-ghrpg-scene-mode", mode)
            for width in [390, 1536]:
                page.set_viewport_size({"width": width, "height": 850})
                assert page.evaluate("""() => [...document.querySelectorAll('.ghrpg-zone-banner')].every(node => {
                    const r = node.getBoundingClientRect();
                    return r.left >= -1 && r.right <= innerWidth + 1;
                })"""), (path, mode, width)
            measurements.append({"route": path, "theme": mode, **page.evaluate("""() => {
                const d = document.documentElement.dataset;
                return {refreshCount: Number(d.ghrpgRefreshCount), calendarReads: Number(d.ghrpgCalendarReads),
                        lastRenderMs: Number(d.ghrpgLastRenderMs), maxRenderMs: Number(d.ghrpgMaxRenderMs)};
            }""")})
    if SCREENSHOTS:
        Path(SCREENSHOTS).mkdir(exist_ok=True, parents=True)
        (Path(SCREENSHOTS) / "qa-render-diagnostics.json").write_text(json.dumps(measurements, indent=2) + "\n")
    # Authentication must remain untouched, including a same-document transition.
    page.goto("https://github.com/login")
    expect(page.locator("html")).to_have_attribute("data-ghrpg-route", "auth")
    expect(page.locator("[data-ghrpg-theme], [data-ghrpg-owned]")).to_have_count(0)
    expect(page.locator("html")).to_have_attribute("data-color-mode", "light")
    expect(page.get_by_role("button", name="Sign in")).to_be_visible()
    page.goto("https://github.com/fernsmith/toolkit")
    expect(page.locator(".ghrpg-campaign-rail")).to_be_visible()
    page.evaluate("""() => {
        history.pushState({}, '', '/login');
        document.querySelector('main').replaceChildren();
        const button = document.createElement('button');
        button.textContent = 'Native sign in';
        document.querySelector('main').append(button);
    }""")
    expect(page.locator("html")).to_have_attribute("data-ghrpg-route", "auth")
    expect(page.locator("[data-ghrpg-theme], [data-ghrpg-owned]")).to_have_count(0)
    expect(page.get_by_role("button", name="Native sign in")).to_be_visible()
    assert not errors, errors
    context.close()
    print(f"Chromium ({'DOM harness' if DOM_ONLY else 'unpacked extension'}) passed profile and map, popup and restoration, SPA navigation, quests, XP, import, export, and reset.")
