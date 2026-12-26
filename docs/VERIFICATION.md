# Verification record

Date: 2026-12-26 (Asia/Shanghai)

## Environment

- Windows, Node.js 24.19.0
- DSH Desktop/Web **0.3.0-rc.5** (Chromium 159)
- Isolated DSH Web profile: `dsh-task-monitor-test` (linked local package; installed with the official `dsh plugin --profile … add …` path)
- The main `desktop` profile was not modified during verification.

## Automated checks

`npm run check` passes:

- manifest, exports, bundle patch, locale metadata, detail-document and PNG checks, icon constraints, CSS token and selector-prefix checks;
- **12** `node:test` cases against the real `client.js` factory, including grouping precedence, directory and "Other" fallbacks, sub-session markup input, empty models, prefix offsets, non-uniform row heights, a 10,000-row render-window test, full scroll-coverage bounds, bilingual dictionary parity, and singular/plural summary copy.

`npm pack --dry-run` lists 23 files (about 101 kB packed): browser artifact, host row, locales, icon, installers, docs/previews, READMEs, license and community files.

## Installed-UI checks

Performed in the isolated profile with the real DSH GUI and real running sessions:

1. **Plugin Manager** lists **任务监视** as enabled, with the localized description, original icon, and localized single-image detail page.
2. **Right-sidebar guide** contains **任务监视 — 实时查看正在执行的会话**. Selecting it opens the native right-sidebar tab.
3. **Idle state** shows the empty message and a polite live status (`status` region in the accessibility tree).
4. **One running session** appears under its workspace group. The header monitor button shows a badge and "打开任务监视（1 个执行中）".
5. **Two concurrent running sessions** under one workspace are shown under the group count, with the footer reporting `虚拟列表 · 已渲染 3/3 行` (one group row + two session rows) and the header badge showing `2`.
6. **Automatic disappearance**: after both sessions finished, both task rows were removed and the page returned to **当前没有正在执行的任务**; the header button returned to **打开任务监视**. The same behavior was observed with a single session.
7. **Click to jump**: clicking a running session row selected that conversation and the monitor tab remained open in the target session. Switching back through the left sidebar while the task ran opened/revealed the monitor page in the other session as well.
8. **Locale**: switching DSH between Chinese and English updated the UI copy, live status text, guide title, and tab label (short label **监视** / **Tasks**). Chinese was restored afterwards.
9. **One-click installer**: `install.ps1 -Profile dsh-task-monitor-test` exited 0, both through the DSH environment variables and through auto-detection of `D:\DeepSeekHarnessDesktop` with the DSH variables removed.
10. **UX review**: an independent UX review found four items (tab-chip clipping, missing polite live announcement, sub-session name omission in the row label, and the first-open caveat being too low in the README). All four were addressed, and the screenshots in `docs/` were retaken with the shortened tab label.

## Not exercised here

- Installing into the `desktop` profile (kept untouched by design; use `install.cmd` when you are ready).
- macOS/Linux `install.sh` on those operating systems.
- A completed native drag gesture on the right-sidebar handle; the plugin relies on DSH's own resizable right-sidebar column and implements no separate resizing layer.
- A dark-theme screenshot; the plugin stylesheet references only DSH alias tokens, and syntax/theme-token checks are automated.
- Live scrolling with more rows than fit on screen; the window calculation and DOM bound are covered by the 10,000-row unit tests.

Verification sessions created in the shared DSH home were archived after testing so they do not remain in the active conversation list.
