# Verification record

Date: 2026-12-26; updated: 2026-12-27 (Asia/Shanghai)

## Environment

- Windows, Node.js 24.19.0
- DSH Desktop/Web **0.3.0-rc.5** (Chromium 159); later DSH Desktop **0.4.0-rc.1** compatibility follow-up below
- Isolated DSH Web test profile (linked local package; installed with the official `dsh plugin --profile … add …` path)
- The daily `desktop` profile was not modified during the isolated-install verification phase.

## Automated checks

`npm run check` passes:

- manifest, exports, bundle patch, locale metadata, detail-document and PNG checks, icon constraints, CSS token and selector-prefix checks;
- **13** `node:test` cases against the real `client.js` factory, including the manual-open regression harness, grouping precedence, directory and "Other" fallbacks, sub-session markup input, empty models, prefix offsets, non-uniform row heights, a 10,000-row render-window test, full scroll-coverage bounds, bilingual dictionary parity, and singular/plural summary copy.

`npm pack --dry-run` lists 23 files (about 103 kB packed): browser artifact, host row, locales, icon, installers, docs/previews, READMEs, license and community files.

## Installed-UI checks

Performed in the isolated profile with the real DSH GUI and real running sessions:

1. **Plugin Manager** lists **任务监视** as enabled, with the localized description, original icon, and localized single-image detail page.
2. **Right-sidebar guide** contains **任务监视 — 实时查看正在执行的会话**. Selecting it opens the native right-sidebar tab.
3. **Idle state** shows the empty message and a polite live status (`status` region in the accessibility tree).
4. **One running session** appears under its workspace group. The header monitor button shows a badge and "打开任务监视（1 个执行中）".
5. **Two concurrent running sessions** under one workspace are shown under the group count, with the footer reporting `虚拟列表 · 已渲染 3/3 行` (one group row + two session rows) and the header badge showing `2`.
6. **Automatic disappearance**: after both sessions finished, both task rows were removed and the page returned to **当前没有正在执行的任务**; the header button returned to **打开任务监视**. The same behavior was observed with a single session.
7. **Click to jump**: clicking a running session row selected that conversation. (This original pass also exercised the previous cross-session follow behavior; that behavior was removed on 2026-12-27.)
8. **Locale**: switching DSH between Chinese and English updated the UI copy, live status text, guide title, and tab label (short label **监视** / **Tasks**). Chinese was restored afterwards.
9. **One-click installer**: the installer exited 0 for the test profile both through the DSH environment variables and through auto-detection of a standard Windows desktop install path with the DSH variables removed.
10. **UX review**: an independent UX review found four items (tab-chip clipping, missing polite live announcement, sub-session name omission in the row label, and the first-open caveat being too low in the README). All four were addressed, and the screenshots in `docs/` were retaken with the shortened tab label.

## Desktop profile installation (follow-up, user-requested)

The user explicitly asked for the plugin to be installed into the `desktop` profile on the same day. Results:

- The plain `dsh` CLI rejected direct management of the reserved `desktop` profile, and an initial in-app `plugin_manager` install could not run because the extracted primary runtime folder in the test environment was empty (its bundled pnpm path was missing). No application files were modified to work around that.
- Installation was completed through the official desktop-enabled `runCli` management path (`manageDesktopProfile: true`) using an already-installed pnpm 11.x. `install.ps1` was updated to use the healthy Desktop CLI when its runtime is present and this same official fallback when it is not; rerunning the installer for the desktop profile then exited 0.
- The desktop profile's `package.json` now contains the `dsh-task-monitor` dependency and bundle entry; existing dependencies and bundle order remain intact.
- `plugin_manager list_plugins` reports `include:dsh-task-monitor` with `enabled: true` and `fiberPhase: active`, and the live client slot `conversation.session.header.actions` contains an active occupant with id `dsh-task-monitor`. Existing desktop plugins remained active.
- A full desktop app restart was not performed from inside this session. The installation was hot-applied and confirmed through runtime inspection; a restart is still the normal reliable way to finish and should be done before treating the Desktop UI check as complete in a fresh process.

## Manual-open change (follow-up, 2026-12-27)

At the user's request, the right-sidebar follow controller was removed from the browser half:

- `client.js` no longer subscribes to `sidebarRight.mounted`, `sidebarRight.openTabs`, or the Session list to auto-open, re-open, focus, or expand the monitor.
- The only programmatic opening is the conversation-header monitor button, triggered by the user's click. The native right-sidebar guide opens the page through its own click handler. An already-open monitor page still updates live from Session state.
- `npm run check` passes with **13** tests. The new regression test applies the plugin with a minimal sidebar mock, asserts there are no Session subscriptions and no `openTab` calls on apply, then invokes the injected header action to check its toggle behavior (updated in the header-toggle follow-up below).
- The static validator rejects follow-era identifiers (`installMonitorFollow`, `scheduleEnsure`, `openTabIn`) so the automatic-opening behavior cannot silently return.
- The end-to-end browser flow recorded above was exercised before this change. A full live browser replay of the manual-only behavior was not performed in this session; the regression harness covers the changed behavior.

## DSH 0.4.0-rc.1 compatibility (follow-up, 2026-12-27)

After DSH Desktop restarted on 0.4.0-rc.1, the client no longer showed the monitor and `plugin_manager` reported no active row. `list_bundles` showed the root cause: `dsh-task-monitor@1.0.1` had `error.code: incompatible-version` because `engines.dsh: ^0.3.0-rc.5` did not accept runtime `0.4.0-rc.1`.

- Reviewed the installed 0.4 upgrade guides `workspace-environment`, `workspace-client-environments`, and related client changes: the online `WorkspaceView.path` field remains the main directory of the default environment, `WorkspaceSnapshot.items` is still the UI snapshot shape, Session `running`/`cwd` fields are still present, and the right-sidebar slots plus `sidebarRight.openTab(kind, options?)` remain available.
- Widened `engines.dsh` to `^0.3.0-rc.5 || ^0.4.0-rc.1` in `package.json` and updated the validator and public compatibility text.
- Reinstalled the linked package into `desktop` with the one-click installer (exit 0; "Already up to date" because it is a link), then toggled the bundle off and on through `plugin_manager` to apply it in the running Host.
- `plugin_manager list_plugins` reports `include:dsh-task-monitor` with `enabled: true` and `fiberPhase: active`. The live client slot `conversation.session.header.actions` again lists `dsh-task-monitor` as active (order 60).
- The browser click-through replay on 0.4.0-rc.1 was not performed in this session; the automated suite (`npm run check`, 13 tests) passes.

## Header toggle fix (follow-up, 2026-12-27, still v1.0.2)

The user reported that on DSH 0.4.0-rc.1 the first click on the header monitor icon expanded the right sidebar, but a second click did not collapse it.

- The click handler now checks `sidebarRight.active()` and `sidebarRight.isExpanded()`: when the active tab has kind `dsh-task-monitor` and the column is expanded, it calls `sidebarRight.hide(activeTab.id)` to collapse/hide it; otherwise it calls `sidebarRight.openTab(TAB_KIND)`. Therefore the same icon opens, collapses, then reveals the retained monitor tab. If another tab is active, the click reveals the monitor instead of collapsing.
- The header button's accessible label changed from "打开任务监视 / Open Task monitor" to neutral "任务监视 / Task monitor" (with the running count where present), since the action is now a toggle.
- The regression mock now simulates active tab and expansion state and asserts: apply shows nothing; first click opens; second click hides the monitor tab and collapses; third click reopens; with another active tab, the click still calls `openTab`.
- `npm run check` passes with 13 tests. A live second-click collapse check on the user's 0.4.0-rc.1 Desktop UI was not performed from inside this session.

## Not exercised here

- Opening the monitor visually inside a freshly restarted DSH Desktop process (live slot/plugin registration was verified through inspection after installation).
- A complete live browser replay of the manual-only open behavior after removing the follow controller (covered by the new regression test).
- A full click-to-open UI replay on DSH 0.4.0-rc.1 after widening the engine range (load and slot registration were verified through runtime inspection).
- A live click → collapse → reopen check of the header toggle in the 0.4.0-rc.1 Desktop UI (covered by the updated mock regression test).
- A completed one-click `install.sh` run on macOS/Linux (its syntax and reserved-desktop-profile guard are covered statically; only the `web` code path is designed for it).
- A completed native drag gesture on the right-sidebar handle; the plugin relies on DSH's own resizable right-sidebar column and implements no separate resizing layer.
- A dark-theme screenshot; the plugin stylesheet references only DSH alias tokens, and syntax/theme-token checks are automated.
- Live scrolling with more rows than fit on screen; the window calculation and DOM bound are covered by the 10,000-row unit tests.

Verification sessions created in the shared DSH home were archived after testing so they do not remain in the active conversation list.

## Public data hygiene

- Repository files contain no access tokens, browser cookies, account identifiers, private conversation text, or machine-specific user paths.
- Screenshots are cropped to the plugin panel and show only a generic workspace label and synthetic UI-test session titles. Browser chrome, account menus, chat content, and unrelated workspaces are excluded.
- Verification notes use generic product/profile names; the README examples use environment variables or platform placeholders rather than a specific user directory.
