# GitHub RPG Mode

- Run `npm run build`, `npm run lint`, and `npm test` before handoff. Run `npm run test:browser` after changes to the manifest, DOM adapters, popup, or lifecycle.
- Keep the runtime dependency-free. The content script runs in an isolated world. Source files use ESM and the build assembles the declared content modules into a classic script.
- Preserve GitHub controls in place. Scope styles and injected nodes, track every native DOM mutation, and verify restoration without a reload.
- Keep permissions limited to local storage and the GitHub desktop origin. Do not introduce network requests, telemetry, credential access, or automatic GitHub writes.
- Award progress only from explicit GitHub evidence. Test unknown markup, unconfigured difficulty labels, stable event identifiers, and repeated visits.
- Update `docs/architecture.md` for design changes. Original raster assets can be regenerated with `python3 scripts/art.py`.

- After verifying a completed change, commit it and push it to the corresponding GitHub branch before handoff. For this checkout, push `work` to `origin/main`.
