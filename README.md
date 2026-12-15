# GitRPG

A pixel-art RPG skin for GitHub desktop. Turn the contribution calendar into a playable-looking overworld, repositories into campaign archives, and issues into quests — while keeping GitHub's native functionality.

## Install

Download the newest verified package from [Releases](../../releases) once published, or from a successful [Extension CI run](../../actions/workflows/ci.yml). The CI artifact is named `github-rpg-mode`; extract any outer artifact ZIP, then the extension ZIP.

1. Open `chrome://extensions` or `edge://extensions`.
2. Enable **Developer mode** and select **Load unpacked**.
3. Select the extracted folder containing `manifest.json`.
4. Reload GitHub and pin the extension to access its settings.

To update, keep the same unpacked directory path, replace its contents, reload the extension and refresh GitHub. Removing the extension can erase local progression.

## Features

- **Adventure Map:** deterministic terrain from actual contribution dates and counts, with native year navigation and original calendar fallback.
- **Pixel UI:** local Pixelify Sans typography, square layered frames, menus, overlays, native mark pixelation and day/night colors.
- **Campaigns:** repository cards, file inventory icons, navigation and quest labels.
- **Profile:** native identity, optional local XP and achievements, without an extra decorative character portrait.
- **Controls:** Full, Subtle and Off pixel detail; optional pixel avatars, animation, terminology and immersive layout. RPG Mode restores the native view.
- **Local only:** no extension backend, token, telemetry or external font requests. The only requested browser permission is storage; the content script targets GitHub desktop.

Code, diffs, editors, rendered prose and authentication retain their native treatment. Some unfamiliar GitHub components and complex icons may remain native.

## Screenshots

Download current browser-fixture screenshots from the `rpg-browser-screenshots` artifact of a successful CI run. The tracked images under `docs/screenshots/` are historical examples, not current release screenshots.

## Build and test

Node.js 22+ and Python 3 are required. No npm dependencies are needed.

```sh
npm run build
npm run lint
npm test
python3 -m pip install playwright==1.59.0
python3 -m playwright install chromium
npm run test:browser
npm run package
```

Load `dist/` for local development. The packaged ZIP contains a root-level manifest. Browser tests use deterministic GitHub fixtures and the unpacked extension; they do not replace live-page QA.

## Documentation

[Changelog](CHANGELOG.md) · [Architecture](docs/architecture.md) · [Privacy policy](PRIVACY.md) · [Release checklist](docs/release.md)

MIT license; bundled Pixelify Sans is separately licensed under SIL OFL 1.1 (see `src/assets/fonts/`). GitRPG is an independent project, not affiliated with GitHub.

## Release kit

Successful CI runs generate `gitrpg-release-kit` with the installable ZIP, SHA-256 checksum, current browser-fixture screenshots, offline landing page and [store listing draft](docs/store-listing.md). The website is a local preview until separately deployed. See the [release checklist](docs/release.md) for manual draft creation and public launch requirements.
