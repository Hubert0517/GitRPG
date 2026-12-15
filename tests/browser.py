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
cells = []
for weekday in range(7):
    row = [f"<tr><th>{['Mon', '', 'Wed', '', 'Fri', '', 'Sun'][weekday]}</th>"]
    for week in range(53):
        day = date(2025, 1, 6) + timedelta(days=week * 7 + weekday)
        level = 0 if week < 4 else (week * weekday + weekday * 7 + week // 7) % 9
        level = level - 4 if level > 4 else 0
        row.append(f'<td class="ContributionCalendar-day" data-date="{day}" data-level="{level}" '
                   f'title="{level} contributions on {day}" tabindex="0"></td>')
    cells.append("".join(row) + "</tr>")
PROFILE = PROFILE.replace("<!-- cells -->", "".join(cells))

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
    "/fernsmith": PROFILE,
    "/fernsmith/toolkit": fixture('<div id="repo-content-pjax-container"><h1>toolkit</h1><a href="/fernsmith/toolkit/commits/main">67 commits</a></div>'),
    "/fernsmith/toolkit/issues": BOARD,
    "/fernsmith/toolkit/issues/12": ISSUE,
    f"/fernsmith/toolkit/commit/{COMMIT}": COMMIT_PAGE,
    "/fernsmith/toolkit/pull/13": PR_PAGE,
    "/fernsmith/toolkit/releases": RELEASE,
}

def capture(page, filename):
    if SCREENSHOTS:
        path = Path(SCREENSHOTS)
        path.mkdir(exist_ok=True, parents=True)
        page.screenshot(path=path / filename, animations="disabled")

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
        path = urlsplit(request_route.request.url).path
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
            markup = PAGES.get(path, "Fixture unavailable")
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
    page.goto("https://github.com/fernsmith")
    expect(page.get_by_role("region", name="Adventurer Profile")).to_be_visible()
    expect(page.locator("td[data-ghrpg-tile]")).to_have_count(371)
    expect(page.locator("td[data-ghrpg-tile]").first).to_have_css("background-image", re.compile("data:image/png"))
    expect(page.get_by_role("link", name="Campaigns")).to_be_visible()
    page.get_by_role("button", name="Edit profile").click()
    expect(page.locator("#edit")).to_have_attribute("data-clicked", "true")
    map_switch = page.get_by_role("button", name="Show original graph")
    map_switch.focus()
    map_switch.press("Enter")
    expect(page.get_by_role("button", name="Show terrain map")).to_be_focused()
    expect(page.locator("td[data-ghrpg-tile]")).to_have_count(0)
    page.get_by_role("button", name="Show terrain map").click()
    expect(page.locator("td[data-ghrpg-tile]")).to_have_count(371)

    popup = context.new_page()
    popup.on("pageerror", lambda error: errors.append(str(error)))
    popup.set_viewport_size({"width": 360, "height": 620})
    popup.goto(popup_url)
    popup.get_by_label("Character class").select_option("Interface Artisan")
    expect(page.get_by_text("Interface Artisan")).to_be_visible()
    popup.get_by_label("RPG terminology").uncheck()
    expect(page.get_by_role("region", name="Profile overview")).to_be_visible()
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
    expect(page.locator("[data-ghrpg-tile]")).to_have_count(0)
    expect(page.locator(".ContributionCalendar-day")).to_have_count(original_tiles)
    expect(page.get_by_role("link", name="Repositories")).to_be_visible()
    popup.get_by_label("RPG Mode", exact=True).check()
    expect(page.get_by_role("region", name="Adventurer Profile")).to_be_visible()

    page.goto("https://github.com/fernsmith/toolkit")
    expect(page.get_by_role("region", name="Adventure Campaign")).to_be_visible()
    assert "12" in page.get_by_role("region", name="Adventure Campaign").inner_text()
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
        page.wait_for_function("document.documentElement.hasAttribute('data-ghrpg-theme')")
    page.goto("https://github.com/fernsmith")
    expect(page.get_by_text("105 XP · local estimate")).to_be_visible()
    expect(page.get_by_text("First Adventure · Quest Complete · Party Player · Bug Slayer · Loremaster · Master Artificer")).to_be_visible()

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
    assert not errors, errors
    context.close()
    print(f"Chromium ({'DOM harness' if DOM_ONLY else 'unpacked extension'}) passed profile and map, popup and restoration, SPA navigation, quests, XP, import, export, and reset.")
