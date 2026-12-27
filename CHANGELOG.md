# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and this project adheres to [Semantic Versioning](https://semver.org/).

## [1.0.2] - 2026-12-27

### Fixed

- Widened `engines.dsh` from `^0.3.0-rc.5` to `^0.3.0-rc.5 || ^0.4.0-rc.1` so DSH 0.4.0-rc.1 no longer skips the bundle as incompatible after a Desktop upgrade. The right-sidebar slots, controller methods, and workspace `path` field used by the plugin remain available in 0.4.0-rc.1.
- The header monitor icon now toggles the right sidebar: a click while the monitor tab is already showing (and the column is expanded) collapses it; the next click reveals the same tab again. The header button's accessible label is now neutral (`任务监视` / `Task monitor`) instead of always saying "Open".

## [1.0.1] - 2026-12-27

### Changed

- Made Simplified Chinese the default README (`README.md`); the English README now lives at `README.en.md`. Both keep a language switcher, and the release tarball packs the renamed file.
- The task monitor now opens only after an explicit user click on the conversation-header monitor button or the right-sidebar guide entry. Starting or finishing tasks and switching conversations no longer open, focus, or expand the right sidebar; an already-open monitor page still updates its list live.

## [1.0.0] - 2026-12-26

### Added

- Native **Task monitor** page for the DSH right sidebar (`sidebarRightTabs` + `sidebar.right.pane.tab` / `sidebar.right.pane.tab.title`).
- Live workspace → session tree built only from DSH's official `sessions.list` and `workspaces.list` snapshots. Rows appear on `running === true` and disappear when the session stops running.
- Click-to-jump through `uiWorkspace.openSession`, with cross-session monitor continuity while the page stays open and work is running.
- Virtual list: prefix offsets, binary-searched window, six-row overscan, rAF-throttled scroll updates, and `ResizeObserver` viewport measurement.
- Header monitor button with a live running-count badge, right-sidebar guide entry, localized tab title, empty state, and inline navigation error.
- Complete English and Simplified Chinese UI and plugin metadata, original SVG icon, and real light-theme previews.
- Automatic one-click installers for Windows (PowerShell + Electron-aware CLI discovery) and macOS/Linux, plus npm package metadata and GitHub release tarball workflow.
- Windows installer support for DSH Desktop's reserved `desktop` profile, including the Desktop CLI path and an official-CLI fallback that uses an installed pnpm when the extracted runtime folder is absent.
- Node test suite, artifact validator, CI workflow, release workflow, issue templates, contribution guide, and security policy.

[1.0.2]: https://github.com/DonnYep/dsh-task-monitor/releases/tag/v1.0.2
[1.0.1]: https://github.com/DonnYep/dsh-task-monitor/releases/tag/v1.0.1
[1.0.0]: https://github.com/DonnYep/dsh-task-monitor/releases/tag/v1.0.0
