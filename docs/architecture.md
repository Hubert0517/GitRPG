# Architecture

## Implementation order

1. Build the Manifest V3 shell, scoped palette, profile panel, calendar overlays, popup, and teardown. Verify the original interface can be restored in place.
2. Add issue and campaign adapters, class selection, and an evidence-backed local ledger.
3. Generate the original terrain tiles and settings artwork. Check typography, focus, reduced motion, narrow viewports, and public GitHub markup. Package and document the result.

## Runtime

| Module | Responsibility |
| --- | --- |
| `src/lifecycle.js` | Settings subscription, navigation and mutation observation, frame-coalesced updates, theme attributes, and teardown |
| `src/github.js` | Route detection, guarded DOM selectors, profile and repository summaries, issue metadata, and evidence collection |
| `src/renderer.js` | Idempotent panels, original graph overlays, reversible navigation terminology, and issue annotations |
| `src/theme.js` / `src/tokens.css` / `src/theme.css` | Shared palette, GitHub surface overrides, and deterministic terrain sprites |
| `src/model.js` | Event validation, deduplication, XP, achievement rules, label mapping, and milestone calculations |
| `src/settings.js` / `src/popup.js` | Settings schema and validation, popup controls, import and export |
| `src/background.js` | Serialized local writes, evidence ingestion, settings updates, resets, and the browser command |

The build uses Node's standard library to close each content module over its imports in one isolated classic script. The worker and popup use native ESM. All terrain URLs are embedded in the extension stylesheet, so the page needs no web-accessible resources. Python's standard library generates the original PNGs and ZIP. Playwright is a development-only dependency for testing extension behavior in Chromium.

## Data and restoration

The extension reads rendered DOM. It never requests GitHub data itself. Metadata comes from the active DOM and can change as GitHub re-renders. Missing selectors leave the corresponding native surface usable. New UI is built with platform DOM methods and text nodes. Theme attributes scope the stylesheet and preserve GitHub's native controls, routes, contribution dates and table semantics. An observer coalesces changes into animation frames. The lifecycle listens for Turbo, browser navigation, and history events while enabled.

Disable removes panels, issue annotations, tile attributes, extension-provided titles, and theme attributes. It restores GitHub’s native color mode and text nodes still holding the applied replacements. It disconnects observers and navigation and appearance listeners. The storage listener stays registered to reactivate the mode from the popup or keyboard command. GitHub's own navigation and events run normally.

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

The campaign panel displays issue and repository figures when GitHub exposes them, along with native links to full commit, contributor, milestone, and release lists. For a milestone that exposes both counts, the progress metric is closed divided by open plus closed. It says how many tracked issues are closed. It cannot measure completion of the codebase. Profile language and reputation correspond to visible public pinned repositories. Language presence is a proxy for experience and carries no proficiency rating. Quest difficulty requires an exact configured label. Unknown and conflicting labels display as unspecified.

## Visual verification

The design reference informed the parchment and pine surfaces, serif panel titles, gold corner details, compact popup rows, and terrain art. The 1536 × 1024 profile capture retains GitHub's avatar and pinned section. It uses a small sprite per native calendar cell so every date remains selectable. The popup uses the original lodge artwork and immediate setting updates. Above-the-fold text consists of native content and requested profile, map, and settings labels. Campaign and quest panels appear on their own GitHub routes.

Chromium rendered the UI at the reference's desktop dimensions and verified that the calendar scrolls within its fixture at 390 pixels. Screenshots in the README come from rendered fixture pages. The browser harness also checked captured public markup from the Torvalds profile and GitHub CLI repository, issues list, and issue detail. The managed browser disallowed unpacked extensions, so local browser checks ran with a test-only API shim. The CI browser job is configured to exercise the unpacked package.
