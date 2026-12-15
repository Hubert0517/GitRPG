# Release checklist

## Verify

- Confirm Build, Lint, Unit Tests and real unpacked-extension Browser Tests pass on the exact commit.
- Download the screenshot artifact; review profile, inventory, Actions, menus, settings, both themes, narrow/wide layouts and the original-mode restoration.
- Manually test a signed-in GitHub session, search, notifications, account menu, keyboard navigation, code and pull requests. Fixtures cannot cover every live rollout.
- Check responsiveness using the local render diagnostics. Do not claim measured speedups without a comparison.
- Review ZIP contents, permissions, MIT license and bundled font OFL license. Check the version in manifest.json and package.json.

## Create a draft

After approval, create and push an annotated version tag matching the verified manifest, e.g.:

```sh
git tag -a v1.8.1 -m "GitRPG 1.8.1"
git push origin v1.8.1
```

The tag's CI reruns the entire verification suite. Only a successful tag run creates a draft GitHub release with the root-manifest ZIP and SHA256SUMS.txt. Ordinary pushes do not create releases. Review the draft, add current screenshots and notes, and publish only after approval. The workflow does not change repository visibility.

## Public launch

Obtain the maintainer's approval before changing visibility or publishing the draft. Review repository history and assets for secrets, private information and license compliance. Publish a reachable privacy policy and prepare current store listing screenshots. Check current Chrome Web Store requirements before submission. Store submission and a public landing page are separate steps, not performed by this workflow.

## Update

Extract the new ZIP to a temporary directory. Replace the contents of the existing unpacked-extension directory, retaining its path. Reload the extension and GitHub. Export preferences first; uninstalling can remove local progress.

## Review kit and manual draft

A successful CI run also uploads `gitrpg-release-kit` containing the extension ZIP, checksum, store listing draft, 128px icon, five 1280x800 fixture captures and an offline website. Open `website/index.html` after extraction. Review all assets before publication. No site is deployed by this workflow. Alternatively, run Extension CI manually on `main` with `draft_release` enabled to create a draft release after the full verification suite passes. Do not reuse a version tag for another commit. The draft remains unpublished until the maintainer approves it.
