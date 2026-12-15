# GitHub RPG Mode

GitHub RPG Mode adds a fantasy guild theme to GitHub in Chrome and Edge. It keeps GitHub's navigation, issue workflows, profile tools, and contribution calendar in place. Progress and settings live in the browser, with no account token, backend, or telemetry.

![Adventurer profile and deterministic terrain map in the Chromium test fixture](docs/screenshots/profile.png)

## Install

1. Download the [packaged ZIP](artifacts/github-rpg-mode-1.0.0.zip) from the delivery or a GitHub Actions artifact and extract it.
2. Open `chrome://extensions` or `edge://extensions` and enable **Developer mode**.
3. Choose **Load unpacked**, then select the extracted folder containing `manifest.json`.
4. Open or reload a GitHub page. Pin **GitHub RPG Mode** from the extensions menu to reach settings.

From source, run `npm run build` with Node 22 or newer and select the generated `dist/` folder in step 3. Packaging also requires Python 3.

## Use

- Your profile retains your GitHub avatar and adds a class, local progression, and an overview of visible pinned-repository languages and stars.
- The Adventure Map styles GitHub's original calendar in place. Point to or focus a tile to use GitHub's contribution detail. **Show original graph** restores the original cells while keeping the rest of the theme.
- Quest categories use explicit GitHub labels such as `bug`, `enhancement`, and `documentation`. Configure exact difficulty labels in settings. Difficulty stays unspecified when labels are absent or conflict.
- Repository campaigns link to open quests, party members, chapters, releases, and commit history. Where both milestone counts are visible, progress is the percentage of tracked issues closed.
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

[MIT](LICENSE). Terrain tiles, crest, and lodge artwork are original to the project and reproducible with `python3 scripts/art.py`. No third-party visual assets or web fonts ship in the package. GitHub pages continue to display their native branding and user content.
