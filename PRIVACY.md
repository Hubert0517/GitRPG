# GitRPG privacy policy

GitRPG is an independent browser extension that changes the appearance of GitHub desktop pages and optionally records local game-like progress. It is not affiliated with GitHub.

## Data processed

The extension reads visible page markup to identify routes, profile names, contributions, repository and issue metadata, and qualifying activity. Local progression may store account names, event identifiers, event dates, XP and achievement evidence in browser extension storage. Preferences and the last progress reset time are also stored locally.

Compatible already-loaded avatars can be drawn to a small canvas for display. The extension does not export avatar pixels. It does not request an account token, collect passwords, read private messages as a feature, or send analytics or telemetry to an extension-operated server.

## Storage and sharing

Settings and progression use chrome.storage.local. There is no extension backend or remote font or artwork service. Ordinary GitHub navigation and network activity remain subject to GitHub's own policies. The extension does not submit GitHub changes on the user's behalf. Export settings creates a local JSON file containing preferences, not the progression ledger.

## Controls

Disable Local XP to stop recording new progression. Reset progress clears the local ledger for all accounts in this browser. Export settings before removing the extension if you wish to keep preferences. Uninstalling normally removes the extension's local storage. Users may turn off RPG Mode or pixel avatars at any time.

## Contact

Report privacy concerns to the maintainer through the GitRPG repository's issue tracker when available. Do not include private page contents, credentials or personal information in issue reports.
