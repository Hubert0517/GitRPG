# Architecture

## Calendar redesign

The previous build was reproduced against a captured GitHub profile with a contribution fragment inserted after first render. It detected the profile and attached styles to 367 valid cells. GitHub’s table stayed visible and the build created no independent renderer. The replacement uses GitHub’s DOM as its data source and draws the map on its own Canvas.

## Runtime

| Module | Responsibility |
| --- | --- |
| `src/lifecycle.js` | Settings subscription, navigation and mutation observation, frame-coalesced updates, theme attributes, and teardown |
| `src/github.js` | Route detection, guarded DOM selectors, repository summaries, issue metadata, and evidence collection |
| `src/renderer.js` | Idempotent panels, reversible navigation terminology, and issue annotations |
| `src/calendar.js` | DOM calendar parsing, count and date validation, and native year controls |
| `src/world.js` / `src/pixel.js` | Seeded Canvas geography and indexed pixel sprites |
| `src/map.js` | Canvas replacement, keyboard navigation, date selection, tooltips, and original calendar restoration |
| `src/profile.js` / `src/profile.css` | Character sheet, campaign card art, journal categories, and shared profile presentation |
| `src/theme.js` / `src/tokens.css` / `src/theme.css` | Shared palette and reversible GitHub surface overrides |
| `src/model.js` | Event validation, deduplication, XP, achievement rules, label mapping, and milestone calculations |
| `src/settings.js` / `src/popup.js` | Settings schema and validation, popup controls, import and export |
| `src/background.js` | Serialized local writes, evidence ingestion, settings updates, resets, and the browser command |

The build uses Node's standard library to close each content module over its imports in one isolated classic script. The worker and popup use native ESM. Map and profile sprites are drawn from indexed pixel art in the bundle. Python's standard library generates the popup PNGs and ZIP. Playwright is a development-only dependency for testing extension behavior in Chromium.

## Data and restoration

The extension reads rendered DOM. It never requests GitHub data itself. Metadata comes from the active DOM and can change as GitHub re-renders. Missing selectors leave the corresponding native surface usable. New UI is built with platform DOM methods and text nodes. Theme attributes scope the stylesheet and preserve GitHub's native controls, routes, contribution dates and table semantics. An observer coalesces changes into animation frames. The lifecycle listens for Turbo, browser navigation, and history events while enabled.

Disable removes extension panels, annotations and attributes, then restores the native calendar and year list. It restores GitHub’s native color mode and text nodes still holding the applied replacements. It disconnects observers and navigation and appearance listeners. The storage listener stays registered to reactivate the mode from the popup or keyboard command. GitHub's own navigation and events run normally.

Settings and progression use `chrome.storage.local`. The background worker serializes read-modify-write operations between tabs. The settings export is versioned and contains settings only. Progress entries contain the account, a stable evidence key, date, awarded XP, and boolean achievement evidence. The ledger accepts up to 5,000 events per account. XP rate edits apply to future events and preserve awarded amounts. Reset clears all accounts and rejects pending evidence from previously loaded views. Revisiting a qualifying page can record that activity again.

## Evidence and metrics

| Event | Evidence required | Identity |
| --- | --- | --- |
| Contribution | Own profile with a positive count explicitly shown on a dated cell | Calendar date |
| Commit | Signed-in account matches the linked author on a public repository commit detail, a dated attribution and change evidence are visible, and at least two changed lines are reported for a file | Full commit hash across forks |
| Closed issue | Public repository, closed header, and the closing timeline event names the signed-in account | Owner, repository, issue number |
| Merged pull request | Public repository, merged header, author is the signed-in account, and a dated merge event is visible | Owner, repository, pull request number |
| Published release | Public release tag, publisher is the signed-in account, and a dated publication event is visible | Owner, repository, case-sensitive tag |
| Created repository | Own contribution timeline explicitly lists creation of the linked repository with a readable date | Owner and repository |

Commit rules exclude observed multi-parent merges and cap positive commit rewards at five qualifying commits per day. These are heuristics. A graph cell grants First Adventure evidence without awarding XP. Bug Slayer needs a bug-labelled closure. Party Player needs a different identified merger. Loremaster needs a qualifying commit with an observed documentation path. Unknown evidence leaves an achievement locked. Character class is cosmetic and contributes no score.

The campaign panel displays issue and repository figures when GitHub exposes them, along with native links to full commit, contributor, milestone, and release lists. For a milestone that exposes both counts, the progress metric is closed divided by open plus closed. It says how many tracked issues are closed. It cannot measure completion of the codebase. Profile language counts describe the repositories visible in the pinned or popular section. They carry no proficiency rating. Quest difficulty requires an exact configured label. Unknown and conflicting labels display as unspecified.

## Calendar validation and interaction

The parser requires seven weekday rows with consecutive dated cells, consistent week positions and a known count for each date. Counts come from explicit native count fields or tooltip text. The renderer awaits the calendar through normal DOM observation, paints the scene, creates one date button per parsed cell, and then hides the original calendar and controls. An incomplete calendar or failed Canvas render leaves the native graph visible. The year picker invokes GitHub’s links, and the observer validates the replacement year as new markup arrives.

The native table remains in the DOM. Selecting a date also invokes its native cell interaction. Focus and arrow keys navigate the map without requiring pointer input. Only date buttons contribute to the count, while the river, coastline, paths and other geography are purely decorative.

## Visual verification

The supplied reference informed the left-hand portrait and character sheet, dominant coastal map, gold-framed cards and compact journal. The 1536 × 1024 fixture screenshot preserves GitHub’s placement of its controls, avatar, pin content and activity links. Forest green, ivory, terracotta sprites and navy water distinguish the major surfaces. The native calendar’s dates determine the placement of map terrain. The original view stays available through the map toolbar and extension settings.

Chromium verified the fixture at desktop width and at 390 pixels, where the map scrolls independently. The redesigned renderer also handled captured public Torvalds profile and activity markup, matching 367 dates in the rolling calendar and 366 dates in the 2024 calendar. The managed browser disallowed unpacked extensions, so local browser checks used the test-only API shim. CI is configured to exercise the unpacked package.

## Visual refinement

The guild panels now use more distinct green banners, gold framing and compact repository summaries. Campaign vignettes are deterministic original artwork derived from the repository link (not reputation or other activity); native links and metadata remain unchanged. Map terrain, coastal foam, trails and border foliage are refined without changing the date-cell geometry, counts or activity-level mapping. CI pins Ubuntu 24.04 for the Playwright 1.59 Chromium installer and uploads fixture screenshots separately from the extension ZIP. A successful real unpacked-extension CI run remains the verification gate.

## Profile compatibility and diagnostics

Profile routing accepts matching profile metadata independently of decorated nickname text, and has a guarded native profile-link/structure fallback. Calendar counts can be read from explicit count attributes, tooltips and both accessible label relationships; columns are derived from verified consecutive dates rather than presentation indices. The enabled extension exposes local version, route and map-status attributes on the document root, removed on disable. The package version is displayed in the popup. CI removes stale committed archives from its workspace before packaging so each downloadable artifact contains only the current build.

## Profile alignment

RPG sections share the native main content column. The campaign grid uses equal-width tracks and removes native gutter offsets. When the replacement map is active, the renderer hides the replaced native calendar chrome and responsive year lists and expands the journal to full width. Native contribution settings stay available. All map layout attributes are tracked and restored when switching to the original graph or disabling RPG Mode. Browser regression checks cover duplicated year lists, residual calendar chrome and horizontal alignment.

## Whole-site guild skin

`site.js` classifies routes independently of XP evidence and applies removable route markers, original pixel-art navigation icons, and a compact guild banner on known secondary routes. `site.css` extends the RPG palette to native Primer headers, surfaces, lists and controls. Native navigation, forms, code and diffs remain in place; unknown routes receive the shared visual skin rather than invented data. Authentication routes receive no new site decorations. The build includes the new module and CSS without runtime dependencies. Browser tests verify route changes, native workflow controls and removal of injected decorations.

## Immersive layout (v1.3)

`ImmersiveView` augments the signed-in dashboard with a local pixel-art guild panorama and four read-only native navigation links. Repository tree rows receive original inventory sprites based on verified native tree/blob URLs and filename extensions. Quest and pull-request list rows are marked only when their links match the corresponding native route. Native editors, forms, status semantics, filenames, and controls are preserved. The setting defaults on and can be turned off without removing the classic theme; all injected nodes and native markers are tracked and removed. New tests check icon classification, settings normalization, navigation, fixture screenshots, and restoration. Public repository HTML was checked for the responsive directory-row selectors; authenticated live pages remain a manual verification step.

## Phase 5B: startup, rendering efficiency and campaign shell (v1.4)

Content scripts start at document_start and apply the stored theme as soon as settings arrive, without concealing the page. Full DOM rendering waits for DOMContentLoaded. Native mutation batches are coalesced with a 48 ms minimum interval between ordinary refreshes; navigation and settings changes bypass the interval. Synchronous renderer mutation records are drained after rendering, while external removal still triggers recovery. Editor typing is excluded from unrelated scans. Calendar signatures are cached per parsed snapshot, weekday formatting is reused, and identical pixel sprites share a bounded source-canvas cache. Local root data attributes expose refresh count, calendar reads and last/max render CPU-side wall time; these are diagnostic measurements, not end-to-end paint benchmarks. No data leaves the browser.

The repository rail links only to destinations already exposed by native GitHub navigation. It uses a two-column desktop shell only when the repository container directly contains a known code-view React app and no other visible native children; otherwise it uses inline navigation. Native app nodes are never reparented by the extension. The existing Immersive layout switch removes the rail and its layout marker. Regression coverage includes native links, fallback and desktop layouts, editor-mutation isolation and restoration.

## Phase 5C: art and interaction polish (v1.5)

Secondary route banners and the guild home use original, static 240x80 area illustrations. Day/night variants and distinct terrain/landmark compositions are selected by resolved theme and zone; a bounded 24-source canvas cache avoids regenerating scenes on repeated visits. Small screens hide decorative secondary art. The dark palette uses twilight blue, desaturated emerald and gold; all native status semantics are retained. Hover/focus animations affect only extension-created links and icons, and require both the animation setting and no reduced-motion preference. The contribution map deliberately retains the existing readable terrain palette in both modes. World generation reuses coast/ridge/river coordinates and avoids intermediate hash arrays without changing the deterministic seed or geometry. Browser tests cover theme-specific art, cached repeat rendering, intensity off, narrow layouts and reduced motion. Timings remain diagnostic; no measured live-page speedup is claimed.

## Phase 5D: QA and reliability (v1.6)

The v1.5 browser run failed the 105 XP assertion. Its fixture waited for the early theme marker instead of the background storage acknowledgement; the new evidence status explicitly distinguishes pending, recorded, rejected and error. Navigation epochs prevent stale responses from updating a newer page, failed sends can be retried on a later native refresh, and the existing reset/validation rules are preserved. Authentication routes are excluded from theme and renderer changes even on same-document navigation. Renderer failures attempt restoration instead of leaving a partial interface. Map reuse now checks source cell identity and mount anchor as well as data signatures. Profile decoration respects the pixel-art off setting while retaining functional map terrain. Terminology changes skip user-authored Markdown and editors. The route fixture matrix checks native controls in both themes at narrow/wide widths, records local render diagnostics as a CI artifact, and checks auth restoration. These fixture timings do not represent authenticated live GitHub or end-to-end paint latency. The 105 XP assertion remains unchanged.

## v1.6.1 theme synchronization hotfix

The v1.6.0 browser run passed the original XP assertion but failed the day/night canvas comparison. On an already-loaded document, settings changes now apply the theme and render its artwork in the same scheduled refresh, instead of publishing the new theme before the renderer runs. Early startup styling is retained during document loading. Area canvases expose their rendered mode after successful drawing, including cache hits. Browser checks wait for that explicit marker and verify actual sky pixels, distinct day/night fingerprints, and exact cached fingerprints on switching back. The original assertions and packaging gate are retained. CI must verify the change before release.

## Phase 5E: pixel UI system (v1.7)

Full detail uses a bundled, unmodified Pixelify Sans variable font (SIL OFL 1.1) for menus and titles; prose, code, diffs and file content retain readable native fonts. Square layered frames, stepped-looking bevels, pixel-rendered illustrations and compact menu controls share light/dark tokens. Subtle/Off retain the previous typography and avoid the new full-detail frames. A bounded portrait view downsamples already-loaded square native avatars to 12 or 24 pixels only for safe single-image host layouts. The original image remains in layout and retains alt text; a pointer-transparent decorative canvas is removed with all markers on disable. No image pixels are read, exported or fetched; unsupported hosts use square avatar frames only. Markdown images and editor content are excluded. A separate pixel-avatar setting turns off downsampling. The original v1.7.0 implementation exposed the local font as a GitHub-scoped web-accessible resource; v1.7.1 replaces that mechanism with binary FontFace registration and removes the exposure. No new permission is requested. Browser tests cover the actual font, square frames, portrait resolution, content exclusion and restoration.

## v1.7.1 font loading hotfix

The v1.7.0 Chromium integration run failed when document.fonts.load tried to load the relative CSS font URL. The exact failed URL was not logged. The build now embeds the unchanged local font bytes in the isolated content script, and PixelFont registers a binary FontFace in the document only while full detail is active. This avoids URL resolution and font resource requests, without an externally accessible extension asset or remote CDN. The popup retains a local relative @font-face rule in its own stylesheet. Switching to Subtle/Off, authentication, or disabling RPG mode removes the registered face; the decoded face is reused when full detail returns. A decoding error retains readable fallback typography. Browser tests retain the original font loading assertion, check the popup, exercise a profile fixture with font-src 'none', and verify no URL request and removal/re-registration. The original avatar and full-site regression checks remain in place.

## v1.7.2 modern Primer and brand polish

The Actions list uses semantic React Primer component identifiers, verified against public GitHub Actions markup. Full detail styles the workflow results frame, filters, sidebar and page header, preserving native controls and status semantics. An original 16x16 transparent guild shield in brand.js is used for the build-generated 16/32/48/128px PNG icons. The v1.7.3 update below supersedes its previous use in the page header. The native homepage link and SVG stay in place and are restored on mode changes. The popup reuses the generated crest. Unsupported header markup is left alone. No runtime resources or permissions are added. Browser tests use a representative React Actions fixture and check links, controls and restoration.

## v1.7.3 native GitHub mark pixelation

Full detail now rasterizes the existing header SVG's simple native Octicon mark path using Path2D at 16x16, retaining its fill color, viewBox and fill rule. A binary alpha threshold creates hard pixel edges; the decorative canvas uses the original SVG's display bounds and is pointer-transparent. No serialized SVG, external image or network request is used. The original SVG and accessible home link remain intact. Unsupported or empty SVGs stay native, as do Subtle/Off, authentication and forced-colors mode. The independent extension and popup crest are unchanged. The browser regression test compares the complete alpha mask against the actual source path and verifies restoration.

## v1.7.4 full-detail typography

Extend the full-detail font to campaign field labels and values, file-list names, commit summaries, timestamps, native workflow rows and selected navigation/profile UI. Route and semantic selectors avoid changing document prose, code, diffs and editable controls. The campaign summary uses slightly larger pixel text and wraps long values. No new script, font or network request is required. Browser fixtures assert computed font families on campaign fields, directory names, commit links and timestamps, and verify Subtle restores the original file-list typography and README/code remain native.

## v1.7.5 global navigation

Identify global navigation by its accessible title or exact global navigation destinations in a dialog or overlay. A tracked marker scopes the pixel frame, background and typography. Reuse native single-path icon rasterization for compatible menu icons and the original GitHub mark. Observe open and visibility attributes for portal updates. Tests verify native modal links, close/reopen, unrelated dialog exclusion and restoration. Authenticated live markup has not been verified.

## v1.8 shared full-site UI layer

The new full-ui.css is appended after route-specific styling. Full detail uses a default pixel UI font with explicit semantic text selectors and protected prose/code/diff/editor boundaries. Shared legacy Primer, React Primer and ARIA selectors cover portal overlays, menu items, buttons, search controls, tooltips, labels and unfamiliar routes without a route-specific adapter. Frames use inset shadows rather than changing layout dimensions. Native semantic colors, accessible labels, focus and controls remain. The existing native vector rasterizer now also covers a bounded selection of decorative navigation/control icons, with a maximum of 96 candidates and native fallbacks for unsupported SVGs. Original page marks remain intact. Popup typography is also extended. Browser tests cover dynamically mounted generic UI on an unknown route, protected content, restoration, and generic controls in both themes across the existing route matrix. This is broad semantic coverage, not a guarantee of every live GitHub rollout or embedded application. No new runtime dependencies, permissions or network requests.

## v1.8.1 compact profile and release preparation

The decorative character portrait and caption are no longer mounted on profile pages. The native profile identity, progression, campaign artwork and contribution map remain. Existing character preferences are retained for backward compatibility in settings. Tagged CI runs can create a draft release only after the full verify job succeeds; the artifact version is validated and a SHA-256 checksum accompanies the ZIP. No ordinary push publishes a release or changes repository visibility. See docs/release.md and PRIVACY.md.

## v1.8.2 compact repository overview

The repository overview combines the title and repository name into a compact header. Linked metadata uses a wrapping inline layout rather than equal-height grid columns. Recent activity occupies a separate wrapping row, avoiding stretching the other fields. The redundant no-data milestone note is removed; available progress retains its explicit percentage label. No data or destination links are removed. Browser coverage checks a desktop height budget, narrow-screen overflow, typography and native navigation.

## Release kit

The existing verification pipeline now captures five 1280x800 fixture screenshots using the actual browser viewport, generates an offline landing page from local assets, and assembles a private review kit after the extension package passes. Screenshots are test fixtures, not authenticated live-page evidence. A main-branch manual dispatch with an explicit draft flag can also create a version-matched draft after verification; normal pushes cannot publish. No extension runtime changes or new permissions.

## v1.8.3 symmetric popup artwork

The lodge PNG is regenerated from scripts/art.py using even-width spans centered on the 120-pixel scene's midpoint. Landscape shading is intentionally unchanged. The 16×16 brand grid is mirrored across its central axis and the popup displays a 32px icon. Existing build-generated icons inherit the revised sprite. Regression tests inspect the sprite rows and decode the actual lodge PNG to verify mirrored architectural pixels. No runtime dependency or permission changes.
