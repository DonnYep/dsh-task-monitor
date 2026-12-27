<div align="center">

# dsh-task-monitor

**A live, resizable task monitor for the DeepSeek Harness right sidebar.**

[![DSH](https://img.shields.io/badge/DSH-%5E0.3.0--rc.5-4D6BFE)](package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![CI](https://github.com/DonnYep/dsh-task-monitor/actions/workflows/ci.yml/badge.svg)](https://github.com/DonnYep/dsh-task-monitor/actions/workflows/ci.yml)
[![GitHub release](https://img.shields.io/github/v/release/DonnYep/dsh-task-monitor?display_name=tag)](https://github.com/DonnYep/dsh-task-monitor/releases)
[![GitHub stars](https://img.shields.io/github/stars/DonnYep/dsh-task-monitor?style=social)](https://github.com/DonnYep/dsh-task-monitor/stargazers)

**English** · [简体中文](README.md)

<img src="docs/preview.en.png" alt="Task monitor in the DSH right sidebar with one running session" width="640">

</div>

`dsh-task-monitor` adds a native **Task monitor** page to the DSH right sidebar. It lists only sessions that are executing right now, groups them by workspace, and lets you jump straight to any of them. **The monitor opens only when you click it** — use the monitor button beside a session title to expand it; click the same button again to collapse the sidebar while keeping the page, then click once more to bring it back. You can also choose **Task monitor** in the right-sidebar guide. Starting or finishing tasks and switching conversations never expand the sidebar automatically. Once open, the list updates live: a session appears when it enters the running state and disappears when execution ends. No polling, no manual refresh, no network requests.

## Highlights

- **Built for the right side** — a real DSH right-sidebar page with the host's own tab strip, fullscreen mode, and drag-to-resize handle. The width is remembered by DSH.
- **Workspace → session hierarchy** — running sessions are grouped by DSH Workspace. If a session has no Workspace, the monitor falls back to the directory name and then to "Other".
- **One-click jump** — click any running session row (or press Enter on it) to open that conversation. Jumping switches the current conversation; the monitor does not follow automatically, so click the monitor button again there if you want it open.
- **Opened on demand, live once open** — the page appears only after your click, and the header monitor icon toggles between expanding and collapsing it; task changes update an already-open page and never expand the right sidebar by themselves. When nothing is running, it shows a quiet empty state.
- **Virtualized list** — only the visible rows plus a small overscan are rendered. The footer reports `rendered / total rows`. The unit suite exercises a 10,000-row list and checks the render window at every scroll position.
- **Original, theme-aware UI** — an original icon, light/dark-safe colors taken only from DSH's live alias tokens, localized copy, keyboard focus styles, reduced-motion support, and a running-count badge.
- **Bilingual** — English and Simplified Chinese UI, README, plugin details, and screenshots. The UI follows DSH's language setting.
- **No build step and no runtime dependencies** — the shipped browser artifact is directly readable JavaScript. It uses the page-supplied React and no other package.

## Requirements

| Item | Requirement |
| --- | --- |
| DeepSeek Harness | `^0.3.0-rc.5` or `^0.4.0-rc.1`; load-verified on **0.3.0-rc.5** and **0.4.0-rc.1** |
| Surface | DSH Web GUI or DeepSeek Harness Desktop, with the built-in right sidebar |
| Profile | Any profile that composes `@deepseek-ai/dsh-base` and the Web/Desktop UI bundles (normally `desktop` or `web`) |
| For local development | Node.js 20+ (Node 24 is used on the test machine) |

The DSH version gate is declared in `engines.dsh` as `^0.3.0-rc.5 || ^0.4.0-rc.1`. DSH 0.2.x does not have the right-sidebar tab API this plugin uses and will reject the bundle. No version exemption is needed or recommended.

## Install

### One-click installer from a local clone (recommended)

Clone or download this repository, then use the installer for your platform. The installer only calls the official DSH profile plugin manager; it never edits the DSH application bundle.

**Windows**

1. Double-click [`install.cmd`](install.cmd).
2. Or run PowerShell:

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1
   ```

   Target another profile with `-Profile web` (or `-Profile <name>`). If PowerShell reports that it cannot find DSH, pass the desktop executable explicitly:

   ```powershell
   .\install.cmd -DshExe "$env:LOCALAPPDATA\Programs\DeepSeek Harness\DeepSeek Harness.exe" -Profile desktop
   ```

The PowerShell installer:

- reads `DSH_PROFILE` when it is set, otherwise chooses `desktop` if that profile exists, otherwise `web`;
- finds `dsh` on `PATH`, the current DSH environment variables, or a DeepSeek Harness installation in the standard locations (such as the per-user Programs folder and common desktop install folders);
- manages the reserved `desktop` profile through DSH Desktop's own reserved-profile CLI path (its extracted-runtime CLI when available, otherwise the same official desktop-enabled `runCli` with an installed pnpm). For other profiles it runs `dsh plugin --profile <profile> add <this directory>`;
- verifies that `dsh-task-monitor` is enabled in the profile's `dsh.profile.bundles`;
- never restarts DSH for you. Fully quit and reopen DeepSeek Harness Desktop (including its tray process), or reload the Web/CLI profile after installation.

`-DryRun` prints the resolved DSH entry point and target profile without changing them. `-DshExe` is optional.

**macOS / Linux**

```bash
chmod +x install.sh
./install.sh            # web profile; or ./install.sh <profile>
```

The shell installer requires `dsh` on `PATH` and manages non-desktop profiles such as `web`. DSH reserves the `desktop` profile for the Desktop application: on Windows use `install.cmd`; on macOS/Linux open DSH Desktop → **Plugins → Add plugin** and choose this project directory.

**What the installer does to your machine**

It adds the package as a linked local dependency in `$DSH_HOME/profiles/<profile>` and adds `dsh-task-monitor` to that profile's bundle list. It does not modify other profiles, the DSH installation, or global npm state. Keep this project directory at its present path if you install by link; reinstalling from a moved copy is enough to repair the link. Remove it from a regular profile with:

```bash
dsh plugin --profile <profile> remove dsh-task-monitor
```

For the reserved `desktop` profile, remove **任务监视** from DSH's **Plugins** page.

> **Desktop profile note.** In DSH 0.3.0-rc.5 and 0.4.0-rc.1 the plain `dsh` CLI refuses to manage the reserved `desktop` profile directly. Use the Windows one-click installer or DSH Desktop's **Plugins → Add plugin** page for Desktop. The npm and release-tarball commands below are for ordinary profiles such as `web`.

### From npm (after the package is published)

```bash
dsh plugin --profile <profile> add dsh-task-monitor
```

### From a GitHub release tarball

Each release attaches the `npm pack` artifact:

```bash
dsh plugin --profile <profile> add https://github.com/DonnYep/dsh-task-monitor/releases/download/v1.0.2/dsh-task-monitor-1.0.2.tgz
```

### From the DSH Plugin Manager

In DSH open **Plugins → Add plugin** and choose this project directory (or a packed tarball). This is the fallback for systems without `dsh` on `PATH`.

## Use it

1. **Open the right sidebar.** In a conversation header, use the right-sidebar button. On first use the guide appears.
2. **Open or collapse Task monitor.** Pick **Task monitor** in the guide, or click the small monitor icon beside the conversation title. The icon carries a live badge with the number of running sessions. While the monitor tab is showing, a second click on the same icon collapses the right sidebar; a third click restores it in place. The native tab chip uses the short label **Tasks** so it stays fully legible under the host's close control; the page heading, guide, and tooltip use the full name.
3. **Watch the running work.** The page heading shows the number of workspaces and running sessions. Each workspace is a section with a count pill; each session row shows its title, a live status dot, and a sub-session tag when applicable.
4. **Jump to a session.** Click a row. DSH selects that conversation. Switching conversations does not carry the monitor with it; use the monitor button or right-sidebar guide entry in the new conversation if you want to keep it open there.
5. **Resize the area.** Drag the right sidebar's left edge — the native DSH resize handle. The page fills the right sidebar in normal or fullscreen presentation.
6. **Let the open page update itself.** No refresh button is needed. When the last running session ends, its row is removed and the page shows **No tasks are running**. The tab stays open as a native right-sidebar page until you close it; it reopens only when you click an entry point again.

> **Only your click toggles the monitor.** Starting or ending tasks and switching conversations never expand the sidebar or reopen the tab. The header monitor icon toggles between expanding and collapsing it. Collapsing the sidebar does not close the page; expand it again to see the current list.

### How sessions are classified

1. A Workspace lists the session in its `WorkspaceView.sessionIds` → use that Workspace's title and order.
2. Otherwise a registered Workspace has the same canonical path as the session's `cwd` → use that Workspace (this also catches sub-session rows that inherit the parent directory).
3. Otherwise group by directory basename.
4. Sessions without a directory go under **Other**.

Only the Host-owned `running === true` flag is used. Completed, idle, blank and merely selected sessions are not shown. A running sub-session is shown with a **Sub-session** tag; you can click it to open that session.

## How it works

| Piece | Implementation |
| --- | --- |
| Placement | Registered as a native right-sidebar tab type through `ctx.sidebarRightTabs.register` and the `sidebar.right.pane.tab` / `sidebar.right.pane.tab.title` slots |
| Data | Read-only `ctx.sessions.list` (`SessionListState`) and `ctx.workspaces.list` (`WorkspaceSnapshot`) from the official Session/Workspace controllers |
| Navigation | `ctx.uiWorkspace.openSession(sessionId)` — the same action as the workspace browser |
| Opening | User clicks only: the conversation-header monitor button or the right-sidebar guide entry. When the monitor tab is already active and the column is expanded, the button calls `sidebarRight.hide(activeTab.id)` to collapse it; otherwise it calls `openTab(TAB_KIND)` to show it. The plugin does not subscribe to task/session changes to auto-open or reveal the sidebar |
| Virtual list | Fixed row heights, prefix offsets, binary-searched visible range, 6-row overscan, rAF-throttled scroll updates, `ResizeObserver` for viewport height |
| Theme | Every color is a `--dsw-alias-*` token; all selectors are prefixed `dtm-`; styles live in a component-local `<style>` and unmount with the component |

The plugin makes **no network requests**, opens **no extra connections**, starts **no background jobs**, and writes **no files** beyond what DSH's own right-sidebar layout persistence stores. It never edits a session or its messages. Its host half is an empty `apply()` purely so the package is a normal DSH bundle.

The browser module is a single file ([`client.js`](client.js)) in the DSH module-loader factory format. You can read every line without a bundler.

## Compatibility and limits

- Tested on DSH Desktop/Web **0.3.0-rc.5**, Chromium 159, Windows, in Chinese and English, with multiple concurrent running sessions. After upgrading to DSH Desktop **0.4.0-rc.1**, the `engines.dsh` range was updated and the bundle was re-enabled in place: the Host row and the client header slot are active. The manual-only and expand/collapse constraints are covered by an automated regression test: applying the plugin subscribes to no task changes and opens nothing; the registered header action opens the monitor on the first call, collapses it on the second while showing, and restores it on the third.
- The right sidebar is a DSH seat: when DSH shows no sidebar (no selected session, hero screen, or a global panel such as Plugins), the monitor cannot be visible there. Returning to a conversation restores the native layout.
- The monitor does not display idle sessions, task history, token counts, or cancel controls. It is a live view, not a session manager.
- Task monitor is a right-sidebar page, not a replacement for the shipped sidebar. It cannot take over another tab's layout. Other tabs, splits, fullscreen, and the width preference remain managed by DSH.
- Running detection is only as fresh as DSH's own Session snapshot. A just-finished session can remain clickable for the short moment before the Host event arrives; a navigation error is shown inline if it has already gone.

## Development

```bash
npm run validate   # manifest, metadata, icon, CSS token/prefix, localization checks
npm test           # node:test unit suite; loads the real client.js factory
npm run check      # validate + test
npm run pack:check # inspect the npm tarball contents
```

There are no dependencies to install for these commands. The unit suite covers grouping/fallback rules, dynamic-height virtualization bounds and coverage, and dictionary parity. Browser/manual verification evidence and what was not exercised are in [docs/VERIFICATION.md](docs/VERIFICATION.md).

### Project layout

```text
dsh-task-monitor/
├─ client.js              # shipped browser artifact (module-loader factory format)
├─ index.js               # no-op Host half
├─ cordis.patch.yml       # bundle row inserted by DSH's profile manager
├─ package.json           # dsh.bundle + dsh.client manifest, exports, engines.dsh
├─ locale/                # Plugin Manager metadata (en, zh) and localized detail docs
├─ docs/                  # real screenshots and one-image detail pages
├─ tests/monitor.test.mjs # node:test suite
├─ scripts/validate.mjs   # static + artifact validation
├─ install.cmd / install.ps1 / install.sh
├─ README.md (default, Simplified Chinese) / README.en.md
└─ LICENSE / CHANGELOG.md / CONTRIBUTING.md / SECURITY.md
```

## Contributing and security

Issues and pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first. Report security problems privately as described in [SECURITY.md](SECURITY.md); do not open a public issue for a vulnerability.

## License

[MIT](LICENSE) © 2026 [DonnYep](https://github.com/DonnYep)

<div align="center">

Made for the DeepSeek Harness community.

</div>
