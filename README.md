# GitHub RPG Mode

GitHub RPG Mode adds a fantasy guild theme to GitHub in Chrome and Edge. It keeps GitHub's navigation, issue workflows, profile tools, and contribution calendar in place. Progress and settings live in the browser, with no account token, backend, or telemetry.

![Adventurer profile and deterministic terrain map in the Chromium test fixture](docs/screenshots/profile.png)

[Adventure Map detail with a selected date](docs/screenshots/adventure-map.png)

## Install

1. Download the newest successful [GitHub Actions artifact](../../actions) named `github-rpg-mode` and extract it (including any inner ZIP). Check that the extracted manifest is version 1.1.1 or later; older committed ZIPs may not contain recent fixes.
2. Open `chrome://extensions` or `edge://extensions` and enable **Developer mode**.
3. Choose **Load unpacked**, then select the extracted folder containing `manifest.json`.
4. Open or reload a GitHub page. Pin **GitHub RPG Mode** from the extensions menu to reach settings.

To update without losing local progress, replace the contents of the same unpacked extension directory with the new package, click Reload in the extensions page, and reload GitHub. Check the version in the popup and enable Adventure map. For local diagnostics on a profile, open DevTools and run `[document.documentElement.dataset.ghrpgVersion, document.documentElement.dataset.ghrpgRoute, document.documentElement.dataset.ghrpgMapStatus]`. These values contain only version and renderer status; no telemetry is sent.

From source, run `npm run build` with Node 22 or newer and select the generated `dist/` folder in step 3. Packaging also requires Python 3.

## Use

- The character sheet combines the native avatar, username, bio and follower links with an original pixel-art portrait, local progression and language counts from visible campaign cards.
- The Adventure Map draws a deterministic Canvas overworld from GitHub's contribution dates and counts. Use the year picker to delegate to GitHub's native navigation. Hover a date or use the arrow keys to explore and Enter to select. **Show original graph** restores GitHub’s calendar. Rivers, trails, bridges and border scenery carry no contribution data.
- Quest categories use explicit GitHub labels such as `bug`, `enhancement`, and `documentation`. Configure exact difficulty labels in settings. Difficulty stays unspecified when labels are absent or conflict.
- Pinned and popular repositories keep their original links, descriptions, languages, visibility and available counts inside campaign cards. The Adventure Journal adds categories to GitHub’s original activity entries. Repository campaigns link to open quests, party members, chapters, releases, and commit history. Where both milestone counts are visible, progress is the percentage of tracked issues closed.
- XP estimates and achievements come from qualifying GitHub page evidence. Sign in and visit the relevant public activity pages to record it. Estimated XP is local and separate from GitHub statistics.
- **RPG Mode** in settings restores the original interface immediately. The suggested shortcut is **Alt+Shift+G**. Configure or remove it in the browser's extension shortcuts page.
- Use **Export settings** and **Import settings** to move preferences. **Reset progress** clears local XP and achievements.

<p><img src="docs/screenshots/settings.png" width="310" alt="GitHub RPG Mode settings in light mode"> <img src="docs/screenshots/settings-dark.png" width="310" alt="GitHub RPG Mode settings in dark mode"></p>

## Develop and verify

```sh
npm run build
npm run lint
npm test
npm run package
```

The build and unit tests require no package installation. The browser suite uses Python Playwright to load the actual unpacked extension and intercept deterministic GitHub fixtures. It covers profile and map rendering, settings changes, preference import and export, SPA navigation, restoration, issue interactions, and local progression.

```sh
python3 -m pip install playwright==1.59.0
python3 -m playwright install chromium
npm run test:browser
```

Set `CHROMIUM` to use an installed Chromium executable. Set `RPG_SCREENSHOTS=docs/screenshots` to refresh the screenshots. In managed environments that prohibit unpacked extensions, `RPG_DOM_ONLY=1` exercises the built scripts and UI using a test-only Chrome API shim. CI runs the unpacked-extension path. See [architecture](docs/architecture.md) for source layout, evidence rules, and the implementation plan.

## Coverage and limits

- Different GitHub UI rollouts can expose different markup or omit fields. GitHub still functions normally when an adapter cannot read a field. GitHub Enterprise Server and sites outside `github.com` are outside this build's scope.
- Progression covers supported activity seen in the browser. It cannot reconstruct complete account history or reliably identify the intent of a commit. A reset permits activity to qualify again when revisited.
- Profile class, level, and XP are local to the signed-in account. Public pins provide language and reputation context. Full contributor, release, and commit lists remain on their native GitHub pages.
- Chrome and Edge share the Manifest V3 package. Automated browser verification runs in Chromium.

## License and assets

[MIT](LICENSE). The Canvas overworld, sprites, portrait, crest, and lodge are original project artwork. The popup raster assets are reproducible with `python3 scripts/art.py`. No third-party visual assets or web fonts ship in the package. GitHub pages continue to display their native branding and user content.

### Whole-site appearance (v1.2)

The shared guild theme now extends to GitHub navigation, dashboard, repository archive, issues, pull requests, Actions, notifications, search, Explore, settings and other native surfaces. Known secondary routes receive compact guild banners; unknown routes retain their native layout. This is a visual extension, not a replacement for GitHub's editors, authentication, workflow execution or security interfaces.

### Immersive layout (v1.3)

Enable **Immersive layout** in the popup for the illustrated Guild Hall, native archive inventory sprites, quest and pull-request accents, and workshop frames. Turn it off to return to the classic RPG skin, or disable RPG Mode to restore GitHub. The guild panorama is decorative, not generated from account statistics. The home shortcuts open normal GitHub destinations; no writes or network requests are performed by the extension.

### Faster startup and campaign navigation (v1.4)

The theme initializes earlier, repeated mutation-driven renders are coalesced, and pixel icons and calendar signatures are reused. On wide repository pages with the supported code-view container, a campaign sidebar appears; other layouts receive an inline rail. Native GitHub tabs and file operations remain available. For local performance diagnostics in DevTools, read `document.documentElement.dataset.ghrpgRefreshCount`, `ghrpgCalendarReads`, `ghrpgLastRenderMs` and `ghrpgMaxRenderMs`. These are per-document diagnostics, not verified speedup percentages. Turn off Immersive layout for the classic layout.

### Art and animation polish (v1.5)

Explore illustrated area banners, a day/night Guild Hall, an updated twilight palette and restrained hover/focus effects. Full pixel detail enables area illustrations; subtle/off reduces decorative art. Motion respects both the popup toggle and system reduced-motion preferences. The contribution map keeps its original readable terrain palette. No continuous animation loop or external artwork requests are used.

### Reliability and QA (v1.6)

Authentication pages stay native. The extension checks map source identity during dynamic updates and restores the native interface on rendering failures. Pixel art Off suppresses decorative profile artwork, while the separate Adventure map toggle controls the functional calendar visualization. Browser fixtures check native controls across secondary routes, both themes, and narrow/wide viewports. The screenshot artifact includes `qa-render-diagnostics.json` for local render timings. These are fixture measurements, not live-page benchmarks. Use only a successful CI package for installation.

### v1.6.1 hotfix

Theme changes on loaded pages now synchronize the palette and scene artwork in one rendering frame while retaining early startup styling. Use the latest successful CI package.

### Full pixel UI (v1.7)

Choose **Pixel art → Full detail** for the bundled Pixelify Sans titles, square double frames, bevelled buttons, pixel navigation and original artwork. The **Pixel avatars** option locally downsamples compatible native avatars without changing their source or accessible names. Unsupported layouts retain framed original images. Subtle and Off avoid the new full-detail treatment. README images and code stay readable. Font attribution and the SIL OFL license are included under `src/assets/fonts/` and in the build.

### v1.7.1 font loading hotfix

The content script registers the bundled font from its bytes, without a web font URL. The popup uses its local asset. Full detail enables the font; Subtle/Off and disabling RPG Mode remove the page font registration. No new permission or remote font request is needed.

### v1.7.2 brand and modern UI polish

Full detail now styles modern React Primer Actions components, including workflow results, filters and sidebar. An original pixel guild crest is used for the extension icon and popup. The header replacement from v1.7.2 is superseded by native mark pixelation in v1.7.3. The native home link remains functional. The generated PNGs share the same 16x16 source sprite in `src/brand.js`.

### v1.7.3 native GitHub logo

Full detail pixelates the original GitHub header mark into a 16x16 canvas, retaining its silhouette and native color. The homepage link and original SVG are preserved; Subtle/Off restores the native visual. GitRPG's own extension icon remains a separate guild crest. No external image requests or new permissions are required.

### v1.7.4 expanded pixel typography

Full detail now extends the pixel font to campaign statistics and links, repository file names, commit summaries, timestamps and additional navigation and workflow text. Code, diffs, Markdown prose and editable content remain readable in their native fonts. Switch to Subtle to restore standard interface typography.

### v1.7.5 global navigation

Full detail includes pixel typography and framing for the global navigation drawer. Compatible native single-path Octicons are pixelated locally, with original controls and links preserved. Unrecognized dialogs and icons remain native.

### v1.8 unified full pixel interface

Full detail now applies a shared pixel UI layer across routes and dynamically mounted menus, dialogs, overlays, search boxes, controls and navigation. Compatible decorative native icons retain their shapes while becoming pixelated. Source code, diffs, editable content and rendered prose keep their normal typography; authentication remains native. Subtle and Off remove the expanded full-detail layer. Unsupported SVGs and third-party or embedded surfaces are not forcibly transformed.
