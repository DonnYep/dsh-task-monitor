# Contributing to dsh-task-monitor

Thanks for helping improve Task monitor. Bug reports, compatibility notes, translations, and focused pull requests are welcome.

## Before you start

- Open an issue first for changes that affect the UI surface, navigation behavior, or DSH compatibility.
- Never include access tokens, cookies, private session titles, or screenshots of unrelated personal workspaces in an issue or test fixture.
- Be kind and specific. Assume good intent; critique the code, not the contributor.

## Development setup

There is no dependency install or build step. Node.js 20+ is enough.

```bash
npm run check
npm run pack:check
```

- `npm run validate` checks the manifest, bundle patch, exports, locale metadata, detail documents, icon, theme-token usage, CSS prefixing, and README language links.
- `npm test` loads the real `client.js` factory with a stub React module and runs the pure model/virtualization tests plus dictionary parity checks.
- If you change installed UI behavior, also reproduce it in a DSH Web or Desktop profile on every declared DSH line (currently 0.3.0-rc.5 and 0.4.0-rc.1) and describe what you observed.

## Project conventions

- **One shipped browser artifact.** `client.js` must remain directly loadable by `window.__ModuleLoader__.load({ id: 'dsh-task-monitor', factory(require) { ... } })`, with only `require('react')` as a runtime dependency.
- **No DOM takeover.** Stay inside slots; do not query or append to the document body, replace the application root, or import DSH Client UI packages at runtime.
- **Theme tokens only.** UI colors use `var(--dsw-alias-*)`; no literal colors in the plugin stylesheet. Keep every selector under the `dtm-` prefix.
- **Localize both baselines.** Every new UI string must exist in both `zh` and `en` runtime dictionaries with matching placeholders, and plugin metadata in `locale/en.json` and `locale/zh.json`.
- **Respect DSH state.** Running state comes only from the official Session snapshot. Do not maintain a parallel running registry or poll `agent/status`.
- **Keep the list virtual.** If you change row geometry, update the pure helpers and tests. Do not render `model.rows.map(...)` directly.
- **No telemetry or network access.** The plugin is local and read-only apart from DSH's own layout persistence.

## Pull requests

1. Fork and create a focused branch.
2. Keep the diff small and explain the user-visible reason in the PR description.
3. Add or update tests for model, virtualization, dictionary, or validator changes.
4. Run `npm run check`.
5. Update `CHANGELOG.md` for user-visible changes.
6. If you include a screenshot, crop or redact unrelated workspaces, sessions, and account details.

## Release checklist (maintainer)

1. Update `package.json` version and `CHANGELOG.md`.
2. Run `npm run check` and `npm run pack:check`.
3. Commit, tag `vX.Y.Z`, and push the tag.
4. The `Release` workflow validates the tag, runs the checks, packs the npm tarball, and creates the GitHub Release with the `.tgz` attached.
5. For npm, `npm publish --access public` (the package has no install scripts or native dependencies).
