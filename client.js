/**
 * dsh-task-monitor — browser half.
 *
 * This file is the shipped browser artifact, authored directly in the DSH
 * module-loader factory format. It has no build step and no dependencies other
 * than the React instance supplied by the DSH page.
 */
window.__ModuleLoader__.load({
  id: 'dsh-task-monitor',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const {
      Fragment,
      useCallback,
      useEffect,
      useLayoutEffect,
      useMemo,
      useRef,
      useState,
    } = React

    const NS = 'dsh-task-monitor'
    const TAB_ID = 'dsh-task-monitor'
    const TAB_KIND = 'dsh-task-monitor'
    const HEADER_ACTION_ID = 'dsh-task-monitor'
    const GROUP_HEIGHT = 38
    const SESSION_HEIGHT = 64
    const EDGE_PADDING = 8
    const OVERSCAN = 6

    const zh = {
      'tab.title': '任务监视',
      'tab.short': '监视',
      'guide.description': '实时查看正在执行的会话',
      'header.open': '打开任务监视',
      'header.openRunning': '打开任务监视（{count} 个执行中）',
      'panel.heading': '任务监视',
      'panel.summary': '{groups} 个工作区 · {sessions} 个会话执行中',
      'panel.summary.oneOne': '1 个工作区 · 1 个会话执行中',
      'panel.summary.oneMany': '1 个工作区 · {sessions} 个会话执行中',
      'panel.summary.manyOne': '{groups} 个工作区 · 1 个会话执行中',
      'panel.summary.empty': '实时执行概览',
      'panel.live': '{count} 个执行中',
      'panel.idle': '空闲',
      'panel.listLabel': '正在执行的会话',
      'panel.emptyTitle': '当前没有正在执行的任务',
      'panel.emptyHint': '会话开始执行后会自动出现在这里，并在执行完毕后自动消失。',
      'panel.sync': '实时同步',
      'panel.virtualized': '虚拟列表 · 已渲染 {shown}/{total} 行',
      'panel.virtualizedHint': '仅渲染视口附近的行，滚动时按需更新。',
      'group.count': '{count} 个执行中',
      'group.other': '其他',
      'row.running': '正在执行',
      'row.subagent': '子会话',
      'row.openAria': '跳转到会话：{title}',
      'row.openSubAria': '跳转到子会话：{title}',
      'error.navigation': '无法打开该会话，它可能刚刚结束。请稍后重试。',
    }

    const en = {
      'tab.title': 'Task monitor',
      'tab.short': 'Tasks',
      'guide.description': 'See running sessions in real time',
      'header.open': 'Open Task monitor',
      'header.openRunning': 'Open Task monitor ({count} running)',
      'panel.heading': 'Task monitor',
      'panel.summary': '{groups} workspaces · {sessions} sessions running',
      'panel.summary.oneOne': '1 workspace · 1 session running',
      'panel.summary.oneMany': '1 workspace · {sessions} sessions running',
      'panel.summary.manyOne': '{groups} workspaces · 1 session running',
      'panel.summary.empty': 'Live execution overview',
      'panel.live': '{count} running',
      'panel.idle': 'Idle',
      'panel.listLabel': 'Running sessions',
      'panel.emptyTitle': 'No tasks are running',
      'panel.emptyHint': 'Sessions appear here automatically when they start and disappear when they finish.',
      'panel.sync': 'Live',
      'panel.virtualized': 'Virtual list · {shown}/{total} rows rendered',
      'panel.virtualizedHint': 'Only rows near the viewport are rendered; scrolling updates them on demand.',
      'group.count': '{count} running',
      'group.other': 'Other',
      'row.running': 'Running',
      'row.subagent': 'Sub-session',
      'row.openAria': 'Go to session: {title}',
      'row.openSubAria': 'Go to sub-session: {title}',
      'error.navigation': 'Could not open this session. It may have just finished. Try again.',
    }

    /**
     * All colours come from the live DSH theme tokens reported by
     * cordis_inspect Theme.listTokens. Only spacing, radii, and typography are
     * literal. Every selector is scoped under this plugin's `dtm-` prefix.
     */
    const CSS = `
.dtm-root {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 13px;
  line-height: 1.45;
}
.dtm-root *,
.dtm-root *::before,
.dtm-root *::after {
  box-sizing: border-box;
}
.dtm-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}
.dtm-header {
  flex: none;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  padding: 16px 14px 12px 16px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l1);
}
.dtm-heading {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  min-width: 0;
}
.dtm-heading-icon {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 10px;
  color: var(--dsw-alias-brand-primary);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, var(--dsw-alias-bg-layer-1));
}
.dtm-heading-copy {
  min-width: 0;
}
.dtm-heading-title {
  margin: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  font-size: 15px;
  font-weight: 600;
  line-height: 20px;
  letter-spacing: -0.01em;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dtm-heading-summary {
  margin: 2px 0 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 17px;
}
.dtm-live {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 2px;
  padding: 3px 8px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
  white-space: nowrap;
}
.dtm-live-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--dsw-alias-state-idle-primary);
}
.dtm-live[data-active] {
  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 26%, var(--dsw-alias-border-l1));
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 8%, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-primary);
}
.dtm-live[data-active] .dtm-live-dot {
  background: var(--dsw-alias-state-success-primary);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-success-primary) 16%, transparent);
  animation: dtm-pulse 2s ease-in-out infinite;
}
.dtm-error {
  flex: none;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 10px 12px 0;
  padding: 8px 10px;
  border: 0.5px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, var(--dsw-alias-border-l1));
  border-radius: 8px;
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  line-height: 17px;
}
.dtm-error-icon {
  flex: none;
  display: inline-flex;
  margin-top: 1px;
  color: var(--dsw-alias-state-error-primary);
}
.dtm-scroll {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  outline: none;
  scrollbar-gutter: stable;
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--dsw-alias-label-secondary) 32%, transparent) transparent;
}
.dtm-scroll:focus-visible {
  box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, transparent);
}
.dtm-list {
  position: relative;
  width: 100%;
}
.dtm-row {
  position: absolute;
  left: 0;
  right: 0;
}
.dtm-group-row {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px 4px 14px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-weight: 600;
  line-height: 16px;
  letter-spacing: 0.015em;
}
.dtm-group-icon {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.dtm-group-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dtm-group-count {
  flex: none;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  font-size: 10px;
  font-weight: 500;
  line-height: 15px;
  letter-spacing: 0;
}
.dtm-session-row {
  padding: 4px 10px;
}
.dtm-session {
  appearance: none;
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 8px 10px 8px 12px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease, transform 120ms ease;
}
.dtm-session:hover {
  border-color: var(--dsw-alias-border-l2);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 6%, var(--dsw-alias-bg-layer-1));
}
.dtm-session:active {
  transform: translateY(0.5px);
}
.dtm-session:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: -2px;
}
.dtm-status {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent);
}
.dtm-status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--dsw-alias-state-success-primary);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-success-primary) 18%, transparent);
  animation: dtm-pulse 2s ease-in-out infinite;
}
.dtm-session-copy {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}
.dtm-session-title {
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 500;
  line-height: 18px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dtm-session-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 15px;
}
.dtm-subagent {
  flex: none;
  padding: 0 5px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 5px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  font-size: 10px;
  line-height: 15px;
}
.dtm-running-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dtm-session-arrow {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 7px;
  color: var(--dsw-alias-label-secondary);
  opacity: 0.55;
  transition: opacity 120ms ease, background-color 120ms ease, color 120ms ease;
}
.dtm-session:hover .dtm-session-arrow {
  opacity: 1;
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent);
  color: var(--dsw-alias-brand-primary);
}
.dtm-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 100%;
  padding: 36px 28px;
  text-align: center;
}
.dtm-empty-art {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 18px;
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-secondary);
}
.dtm-empty-title {
  margin: 4px 0 0;
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  font-weight: 600;
  line-height: 20px;
}
.dtm-empty-hint {
  max-width: 260px;
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}
.dtm-footer {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 14px 9px 16px;
  border-top: 0.5px solid var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
}
.dtm-footer-item {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dtm-header-button {
  position: relative;
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  -webkit-app-region: no-drag;
  transition: background-color 120ms ease, color 120ms ease;
}
.dtm-header-button:hover {
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent);
  color: var(--dsw-alias-label-primary);
}
.dtm-header-button:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 1px;
}
.dtm-header-button[data-active] {
  color: var(--dsw-alias-label-primary);
}
.dtm-header-badge {
  position: absolute;
  top: -3px;
  right: -4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 15px;
  height: 15px;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--dsw-alias-brand-primary);
  box-shadow: 0 0 0 1.5px var(--dsw-alias-bg-base);
  color: var(--dsw-alias-bg-base);
  font-size: 9.5px;
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  line-height: 15px;
  pointer-events: none;
}
@keyframes dtm-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.45; }
}
@media (prefers-reduced-motion: reduce) {
  .dtm-live[data-active] .dtm-live-dot,
  .dtm-status-dot {
    animation: none;
  }
  .dtm-session,
  .dtm-session-arrow,
  .dtm-header-button {
    transition: none;
  }
}
`

    // ---------------------------------------------------------------------
    // Pure model and virtualization helpers (also exported for Node tests).
    // ---------------------------------------------------------------------

    function countRunningSessions(sessionState) {
      if (!sessionState || typeof sessionState !== 'object') return 0
      const summaries = sessionState.byId && typeof sessionState.byId === 'object'
        ? sessionState.byId
        : {}
      const seen = new Set()
      let count = 0
      const ids = Array.isArray(sessionState.ids) ? sessionState.ids : []
      for (const id of ids) {
        const summary = summaries[id]
        if (summary && summary.running === true && !seen.has(id)) {
          seen.add(id)
          count += 1
        }
      }
      for (const id of Object.keys(summaries)) {
        const summary = summaries[id]
        if (summary && summary.running === true && !seen.has(id)) {
          seen.add(id)
          count += 1
        }
      }
      return count
    }

    function normalizePath(value) {
      if (typeof value !== 'string') return ''
      return value.replace(/\\/g, '/').replace(/\/+$/g, '')
    }

    function pathBase(value) {
      const normalized = normalizePath(value)
      if (!normalized) return ''
      const slash = normalized.lastIndexOf('/')
      const base = slash >= 0 ? normalized.slice(slash + 1) : normalized
      return base || normalized
    }

    /**
     * Build the visible task hierarchy from DSH's official Client snapshots.
     * Only sessions whose Host-owned `running` flag is true are included.
     *
     * Grouping precedence:
     *   1. Workspace membership from WorkspaceView.sessionIds.
     *   2. A registered Workspace whose canonical path equals the session cwd
     *      (covers subagent rows that are not listed as Workspace members).
     *   3. A directory group derived from cwd.
     *   4. A single "Other" group.
     */
    function buildTaskRows(sessionState, workspaceSnapshot, labels) {
      const otherLabel = labels && typeof labels.other === 'string' ? labels.other : 'Other'
      const summaries = sessionState && sessionState.byId && typeof sessionState.byId === 'object'
        ? sessionState.byId
        : {}
      const orderedIds = []
      const seenIds = new Set()
      const candidateIds = [
        ...(sessionState && Array.isArray(sessionState.ids) ? sessionState.ids : []),
        ...Object.keys(summaries),
      ]
      for (const id of candidateIds) {
        if (typeof id !== 'string' || seenIds.has(id)) continue
        seenIds.add(id)
        orderedIds.push(id)
      }

      const workspaces = workspaceSnapshot && Array.isArray(workspaceSnapshot.items)
        ? workspaceSnapshot.items
        : []
      const workspaceOrder = new Map()
      const workspaceBySession = new Map()
      const workspaceByPath = new Map()
      for (let index = 0; index < workspaces.length; index += 1) {
        const workspace = workspaces[index]
        if (!workspace || typeof workspace !== 'object') continue
        workspaceOrder.set(workspace.workspaceId, index)
        if (Array.isArray(workspace.sessionIds)) {
          for (const sessionId of workspace.sessionIds) {
            if (typeof sessionId === 'string' && !workspaceBySession.has(sessionId)) {
              workspaceBySession.set(sessionId, workspace)
            }
          }
        }
        const workspacePath = normalizePath(workspace.path)
        if (workspacePath && !workspaceByPath.has(workspacePath)) {
          workspaceByPath.set(workspacePath, workspace)
        }
      }

      const groupsByKey = new Map()
      for (const id of orderedIds) {
        const summary = summaries[id]
        if (!summary || summary.running !== true) continue

        const cwd = typeof summary.cwd === 'string' ? summary.cwd : ''
        const normalizedCwd = normalizePath(cwd)
        const workspace = workspaceBySession.get(id)
          || (normalizedCwd ? workspaceByPath.get(normalizedCwd) : undefined)
        const key = workspace
          ? `workspace:${workspace.workspaceId}`
          : normalizedCwd
            ? `directory:${normalizedCwd}`
            : 'other'

        let group = groupsByKey.get(key)
        if (!group) {
          let title
          if (workspace) {
            title = String(workspace.title || '').trim()
              || pathBase(workspace.path)
              || String(workspace.workspaceId)
          } else if (normalizedCwd) {
            title = pathBase(normalizedCwd) || otherLabel
          } else {
            title = otherLabel
          }
          group = {
            key,
            title,
            path: workspace && workspace.path ? String(workspace.path) : cwd,
            workspaceId: workspace ? workspace.workspaceId : undefined,
            order: workspace ? workspaceOrder.get(workspace.workspaceId) : Number.POSITIVE_INFINITY,
            sessions: [],
          }
          groupsByKey.set(key, group)
        }

        const rawTitle = typeof summary.title === 'string' ? summary.title.trim() : ''
        const displayTitle = typeof summary.displayTitle === 'string' ? summary.displayTitle.trim() : ''
        group.sessions.push({
          id,
          title: rawTitle || displayTitle || id,
          cwd,
          updatedAt: Number.isFinite(summary.updatedAt) ? summary.updatedAt : 0,
          subagent: summary.origin === 'subagent',
        })
      }

      const groups = Array.from(groupsByKey.values()).sort((left, right) => {
        if (left.order !== right.order) return left.order - right.order
        return left.title.localeCompare(right.title) || left.key.localeCompare(right.key)
      })
      for (const group of groups) {
        group.sessions.sort((left, right) => (
          right.updatedAt - left.updatedAt
          || left.title.localeCompare(right.title)
          || left.id.localeCompare(right.id)
        ))
      }

      const rows = []
      let top = 0
      let sessionCount = 0
      for (const group of groups) {
        rows.push({
          type: 'group',
          key: `group:${group.key}`,
          groupKey: group.key,
          title: group.title,
          path: group.path,
          count: group.sessions.length,
          top,
          height: GROUP_HEIGHT,
        })
        top += GROUP_HEIGHT
        for (const session of group.sessions) {
          rows.push({
            type: 'session',
            key: `session:${session.id}`,
            sessionId: session.id,
            title: session.title,
            groupTitle: group.title,
            subagent: session.subagent,
            top,
            height: SESSION_HEIGHT,
          })
          top += SESSION_HEIGHT
          sessionCount += 1
        }
      }

      return {
        groups,
        rows,
        groupCount: groups.length,
        sessionCount,
        totalHeight: EDGE_PADDING * 2 + top,
      }
    }

    /**
     * Return a bounded slice [start, end) of a prefix-offset row list for the
     * given scroll viewport. The list wrapper already includes EDGE_PADDING at
     * its top, so the viewport is translated into row coordinates first.
     */
    function computeVirtualWindow(rows, scrollTop, viewportHeight, overscan) {
      const length = Array.isArray(rows) ? rows.length : 0
      if (length === 0) return { start: 0, end: 0 }
      if (!Number.isFinite(viewportHeight) || viewportHeight <= 0) return { start: 0, end: 0 }

      const extra = Math.max(0, Math.floor(Number.isFinite(overscan) ? overscan : OVERSCAN))
      const lastRow = rows[length - 1]
      const contentHeight = lastRow.top + lastRow.height
      const rawScrollTop = Number.isFinite(scrollTop) ? Math.max(0, scrollTop) : 0
      const clampedScrollTop = Math.min(rawScrollTop, contentHeight + EDGE_PADDING * 2)
      const viewTop = clampedScrollTop - EDGE_PADDING
      const viewBottom = viewTop + viewportHeight

      // First row whose bottom is below the viewport's top edge.
      let low = 0
      let high = length
      while (low < high) {
        const middle = (low + high) >> 1
        const row = rows[middle]
        if (row.top + row.height <= viewTop) low = middle + 1
        else high = middle
      }
      const firstVisible = low

      if (firstVisible >= length) {
        return { start: Math.max(0, length - Math.max(1, extra)), end: length }
      }

      // First row whose top starts at or below the viewport's bottom edge.
      low = 0
      high = length
      while (low < high) {
        const middle = (low + high) >> 1
        if (rows[middle].top < viewBottom) low = middle + 1
        else high = middle
      }
      const lastVisibleExclusive = low
      return {
        start: Math.max(0, firstVisible - extra),
        end: Math.min(length, Math.max(firstVisible + 1, lastVisibleExclusive) + extra),
      }
    }

    function summaryText(t, groups, sessions) {
      if (sessions === 0) return t('panel.summary.empty')
      if (groups === 1 && sessions === 1) return t('panel.summary.oneOne')
      if (groups === 1) return t('panel.summary.oneMany', { sessions })
      if (sessions === 1) return t('panel.summary.manyOne', { groups })
      return t('panel.summary', { groups, sessions })
    }

    // ---------------------------------------------------------------------
    // Icons (currentColor so every surface stays theme-aware).
    // ---------------------------------------------------------------------

    function MonitorGlyph({ size = 16, className }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 20 20',
        fill: 'none',
        className,
        'aria-hidden': true,
        focusable: 'false',
      },
      h('rect', {
        x: 2.75, y: 3.25, width: 14.5, height: 13.5, rx: 3,
        stroke: 'currentColor', strokeWidth: 1.5,
      }),
      h('path', {
        d: 'M12.5 3.75v12.5',
        stroke: 'currentColor', strokeWidth: 1.5,
      }),
      h('path', {
        d: 'M5.75 7.25h4M5.75 10h4M5.75 12.75h2.5',
        stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round',
      }),
      h('circle', { cx: 15.65, cy: 8.25, r: 1.15, fill: 'currentColor' }))
    }

    function FolderGlyph({ size = 13 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        fill: 'none',
        'aria-hidden': true,
        focusable: 'false',
      },
      h('path', {
        d: 'M1.9 4.6A1.6 1.6 0 0 1 3.5 3h2.2c.45 0 .88.19 1.18.52l.78.86h4.84a1.6 1.6 0 0 1 1.6 1.6v5.42A1.6 1.6 0 0 1 12.5 13h-9a1.6 1.6 0 0 1-1.6-1.6V4.6Z',
        stroke: 'currentColor',
        strokeWidth: 1.25,
        strokeLinejoin: 'round',
      }))
    }

    function ArrowGlyph({ size = 15 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        fill: 'none',
        'aria-hidden': true,
        focusable: 'false',
      },
      h('path', {
        d: 'M6.25 3.75 10.5 8l-4.25 4.25',
        stroke: 'currentColor',
        strokeWidth: 1.5,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }))
    }

    function AlertGlyph({ size = 15 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        fill: 'none',
        'aria-hidden': true,
        focusable: 'false',
      },
      h('circle', { cx: 8, cy: 8, r: 6.25, stroke: 'currentColor', strokeWidth: 1.4 }),
      h('path', {
        d: 'M8 4.6v4.1',
        stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round',
      }),
      h('circle', { cx: 8, cy: 11.25, r: 0.85, fill: 'currentColor' }))
    }

    // ---------------------------------------------------------------------
    // Slot components.
    // ---------------------------------------------------------------------

    function GroupRow({ row, t }) {
      const countLabel = t('group.count', { count: row.count })
      return h('div', {
        className: 'dtm-row dtm-group-row',
        role: 'listitem',
        style: { top: EDGE_PADDING + row.top, height: row.height },
      },
      h('span', { className: 'dtm-group-icon', 'aria-hidden': true }, h(FolderGlyph, { size: 13 })),
      h('span', { className: 'dtm-group-name', title: row.path || row.title }, row.title),
      h('span', { className: 'dtm-group-count', title: countLabel }, countLabel))
    }

    function SessionRow({ row, t, onOpen }) {
      const openLabel = row.subagent
        ? t('row.openSubAria', { title: row.title })
        : t('row.openAria', { title: row.title })
      return h('div', {
        className: 'dtm-row dtm-session-row',
        role: 'listitem',
        style: { top: EDGE_PADDING + row.top, height: row.height },
      },
      h('button', {
        type: 'button',
        className: 'dtm-session',
        title: openLabel,
        'aria-label': openLabel,
        'data-session-id': row.sessionId,
        onClick: () => onOpen(row.sessionId),
      },
      h('span', { className: 'dtm-status', 'aria-hidden': true },
        h('span', { className: 'dtm-status-dot' })),
      h('span', { className: 'dtm-session-copy' },
        h('span', { className: 'dtm-session-title' }, row.title),
        h('span', { className: 'dtm-session-meta' },
          row.subagent ? h('span', { className: 'dtm-subagent' }, t('row.subagent')) : null,
          h('span', { className: 'dtm-running-label' }, t('row.running')))),
      h('span', { className: 'dtm-session-arrow', 'aria-hidden': true },
        h(ArrowGlyph, { size: 15 }))))
    }

    function createComponents({ navigateToSession }) {
      function TaskMonitor({ t, useSessions, useWorkspaces }) {
        const sessionState = useSessions(state => state)
        const workspaceState = useWorkspaces(state => state)
        const otherLabel = t('group.other')
        const model = useMemo(
          () => buildTaskRows(sessionState, workspaceState, { other: otherLabel }),
          [sessionState, workspaceState, otherLabel],
        )

        const scrollerRef = useRef(null)
        const frameRef = useRef(0)
        const latestTopRef = useRef(0)
        const [scrollTop, setScrollTop] = useState(0)
        const [viewportHeight, setViewportHeight] = useState(0)
        const [navigationFailure, setNavigationFailure] = useState(0)

        useLayoutEffect(() => {
          const element = scrollerRef.current
          if (!element) return undefined
          const measure = () => setViewportHeight(element.clientHeight)
          measure()
          if (typeof ResizeObserver === 'function') {
            const observer = new ResizeObserver(measure)
            observer.observe(element)
            return () => observer.disconnect()
          }
          window.addEventListener('resize', measure)
          return () => window.removeEventListener('resize', measure)
        }, [])

        useEffect(() => () => {
          if (frameRef.current) cancelAnimationFrame(frameRef.current)
        }, [])

        useLayoutEffect(() => {
          const element = scrollerRef.current
          if (!element) return
          latestTopRef.current = element.scrollTop
          setScrollTop(element.scrollTop)
        }, [model.totalHeight])

        useEffect(() => {
          if (navigationFailure === 0) return undefined
          const timer = setTimeout(() => setNavigationFailure(0), 5000)
          return () => clearTimeout(timer)
        }, [navigationFailure])

        const handleScroll = useCallback((event) => {
          latestTopRef.current = event.currentTarget.scrollTop
          if (frameRef.current) return
          frameRef.current = requestAnimationFrame(() => {
            frameRef.current = 0
            setScrollTop(latestTopRef.current)
          })
        }, [])

        const reportNavigationFailure = useCallback((error) => {
          console.warn('dsh-task-monitor: could not open the selected session', error)
          setNavigationFailure(value => value + 1)
        }, [])

        const handleOpen = useCallback((sessionId) => {
          try {
            const pending = navigateToSession(sessionId)
            if (pending && typeof pending.then === 'function') {
              pending.catch(reportNavigationFailure)
            }
          } catch (error) {
            reportNavigationFailure(error)
          }
        }, [navigateToSession, reportNavigationFailure])

        const windowRange = useMemo(
          () => computeVirtualWindow(model.rows, scrollTop, viewportHeight, OVERSCAN),
          [model.rows, scrollTop, viewportHeight],
        )
        const visibleRows = model.rows.slice(windowRange.start, windowRange.end)
        const running = model.sessionCount > 0
        const announcement = running
          ? summaryText(t, model.groupCount, model.sessionCount)
          : t('panel.emptyTitle')

        return h('section', { className: 'dtm-root', 'aria-label': t('panel.heading') },
          h('style', null, CSS),
          h('div', {
            className: 'dtm-sr-only',
            role: 'status',
            'aria-live': 'polite',
            'aria-atomic': 'true',
          }, announcement),
          h('header', { className: 'dtm-header' },
            h('div', { className: 'dtm-heading' },
              h('span', { className: 'dtm-heading-icon', 'aria-hidden': true },
                h(MonitorGlyph, { size: 18 })),
              h('div', { className: 'dtm-heading-copy' },
                h('h2', { className: 'dtm-heading-title' }, t('panel.heading')),
                h('p', { className: 'dtm-heading-summary' },
                  summaryText(t, model.groupCount, model.sessionCount)))),
            h('span', {
              className: 'dtm-live',
              'data-active': running ? '' : undefined,
              title: t('panel.sync'),
            },
            h('span', { className: 'dtm-live-dot', 'aria-hidden': true }),
            running ? t('panel.live', { count: model.sessionCount }) : t('panel.idle'))),
          navigationFailure > 0
            ? h('div', { className: 'dtm-error', role: 'alert' },
              h('span', { className: 'dtm-error-icon', 'aria-hidden': true }, h(AlertGlyph, { size: 15 })),
              h('span', null, t('error.navigation')))
            : null,
          h('div', {
            ref: scrollerRef,
            className: 'dtm-scroll',
            tabIndex: 0,
            role: running ? 'list' : undefined,
            'aria-label': running ? t('panel.listLabel') : undefined,
            onScroll: handleScroll,
          },
          running
            ? h('div', { className: 'dtm-list', role: 'presentation', style: { height: model.totalHeight } },
              visibleRows.map(row => (
                row.type === 'group'
                  ? h(GroupRow, { key: row.key, row, t })
                  : h(SessionRow, { key: row.key, row, t, onOpen: handleOpen })
              )))
            : h('div', { className: 'dtm-empty' },
              h('div', { className: 'dtm-empty-art', 'aria-hidden': true },
                h(MonitorGlyph, { size: 32 })),
              h('p', { className: 'dtm-empty-title' }, t('panel.emptyTitle')),
              h('p', { className: 'dtm-empty-hint' }, t('panel.emptyHint')))),
          running
            ? h('footer', { className: 'dtm-footer' },
              h('span', { className: 'dtm-footer-item' }, t('panel.sync')),
              h('span', {
                className: 'dtm-footer-item',
                title: t('panel.virtualizedHint'),
              }, t('panel.virtualized', { shown: visibleRows.length, total: model.rows.length })))
            : null)
      }

      function HeaderButton({ t, useSessions, openMonitor }) {
        const count = useSessions(state => countRunningSessions(state))
        const label = count > 0
          ? t('header.openRunning', { count })
          : t('header.open')
        return h(Fragment, null,
          h('style', null, CSS),
          h('button', {
            type: 'button',
            className: 'dtm-header-button',
            title: label,
            'aria-label': label,
            'data-active': count > 0 ? '' : undefined,
            'data-dsh-task-monitor-button': '',
            onClick: openMonitor,
          },
          h(MonitorGlyph, { size: 17 }),
          count > 0
            ? h('span', { className: 'dtm-header-badge', 'aria-hidden': true },
              count > 99 ? '99+' : String(count))
            : null))
      }

      function MonitorTitle({ t }) {
        // The native chip overlays its close button on the title's trailing
        // pixels, so the chip uses a deliberately short label. The full name
        // remains in the guide, page heading, header tooltip, and captured
        // tab metadata.
        return h('span', null, t('tab.short'))
      }

      return { TaskMonitor, HeaderButton, MonitorTitle }
    }

    // ---------------------------------------------------------------------
    // Right-sidebar continuity.
    //
    // DSH stores one right-sidebar layout per Session. The monitor is a native
    // right-sidebar page, so switching Sessions would normally hide it. While
    // the user keeps the monitor page open and work is running, this controller
    // opens/reveals the same page in the newly mounted Session. It does not
    // open the sidebar on initial task start, and it does not re-open a page
    // the user explicitly closed. The tab's session list is global to the
    // plugin either way; this only preserves the user's view across jumps.
    // ---------------------------------------------------------------------

    function installMonitorFollow(native) {
      native.effect(() => {
        const sidebar = native.sidebarRight
        const sessionList = native.sessions.list
        let disposed = false
        let timer = null
        let attempts = 0
        let targetSessionId
        let targetMode = 'reveal'
        let lastMounted = sidebar.mounted.getSnapshot()
        let mountedHadMonitor = monitorTabInSession(sidebar, lastMounted)
        let follow = mountedHadMonitor

        function monitorTabInSession(instance, sessionId) {
          if (!sessionId) return false
          try {
            if (instance.tabsIn(sessionId).some(tab => tab.kind === TAB_KIND)) return true
          } catch (_error) {
            // tabsIn is empty before the Session store is adopted; the
            // inventory below still carries saved membership.
          }
          try {
            return instance.openTabs.getSnapshot().some(tab => (
              tab.sessionId === sessionId && tab.kind === TAB_KIND
            ))
          } catch (_error) {
            return false
          }
        }

        function clearEnsureTimer() {
          if (timer !== null) {
            clearTimeout(timer)
            timer = null
          }
          attempts = 0
        }

        function scheduleEnsure(mode) {
          if (disposed || timer !== null || !follow) return
          const sessionId = sidebar.mounted.getSnapshot()
          if (!sessionId) return
          targetSessionId = sessionId
          targetMode = mode
          attempts = 0
          timer = setTimeout(attemptEnsure, 24)
        }

        function attemptEnsure() {
          timer = null
          if (disposed) return
          const sessionId = sidebar.mounted.getSnapshot()
          if (!sessionId || sessionId !== targetSessionId) return
          let settled = false
          try {
            let tabs = sidebar.tabsIn(sessionId).filter(tab => tab.kind === TAB_KIND)
            if (tabs.length === 0 && typeof sidebar.openTabIn === 'function') {
              // openTabIn reaches a background Session only after its store is
              // adopted. Until then it is a no-op; the retry loop below covers
              // the adoption frame. Do not treat saved inventory membership as
              // success here: a restored tab still needs its store to expand
              // and focus it.
              sidebar.openTabIn(sessionId, TAB_KIND)
              tabs = sidebar.tabsIn(sessionId).filter(tab => tab.kind === TAB_KIND)
            }
            if (tabs.length === 0
              && sidebar.mounted.getSnapshot() === sessionId
              && typeof sidebar.openTab === 'function') {
              try {
                sidebar.openTab(TAB_KIND)
              } catch (_error) {
                // The on-screen store can still be arriving during the
                // adoption frame; the next attempt will retry.
              }
              tabs = sidebar.tabsIn(sessionId).filter(tab => tab.kind === TAB_KIND)
            }
            if (tabs.length > 0) {
              if (targetMode === 'reveal') {
                if (!sidebar.isExpanded()) sidebar.toggleExpanded()
                sidebar.focus(tabs[0].id)
              }
              settled = true
            }
          } catch (_error) {
            settled = false
          }
          if (settled) return
          attempts += 1
          if (attempts < 90) timer = setTimeout(attemptEnsure, 16)
        }

        function handleMounted() {
          const sessionId = sidebar.mounted.getSnapshot()
          if (sessionId === lastMounted) return
          lastMounted = sessionId
          clearEnsureTimer()
          if (!sessionId) {
            mountedHadMonitor = false
            return
          }
          mountedHadMonitor = monitorTabInSession(sidebar, sessionId)
          if (mountedHadMonitor) follow = true
          if (follow && countRunningSessions(sessionList.getSnapshot()) > 0) {
            scheduleEnsure('reveal')
          }
        }

        function handleInventory() {
          const sessionId = sidebar.mounted.getSnapshot()
          if (!sessionId) {
            mountedHadMonitor = false
            return
          }
          const present = monitorTabInSession(sidebar, sessionId)
          if (present) {
            mountedHadMonitor = true
            follow = true
            return
          }
          if (mountedHadMonitor) {
            mountedHadMonitor = false
            // An inventory gap during an adoption retry is transient. Outside
            // that window, removal means the user closed the monitor page.
            if (timer === null) {
              follow = false
              clearEnsureTimer()
            }
          }
        }

        function handleSessions() {
          if (countRunningSessions(sessionList.getSnapshot()) === 0) return
          const sessionId = sidebar.mounted.getSnapshot()
          if (!sessionId || !follow) return
          if (monitorTabInSession(sidebar, sessionId)) return
          scheduleEnsure('open')
        }

        const offMounted = sidebar.mounted.subscribe(handleMounted)
        const offInventory = sidebar.openTabs.subscribe(handleInventory)
        const offSessions = sessionList.subscribe(handleSessions)
        return () => {
          disposed = true
          clearEnsureTimer()
          offMounted()
          offInventory()
          offSessions()
        }
      }, 'dsh-task-monitor: right-sidebar continuity')
    }

    // ---------------------------------------------------------------------
    // Apply.
    // ---------------------------------------------------------------------

    const inject = ['slots', 'sessions', 'workspaces', 'locale', 'uiWorkspace']

    function apply(ctx) {
      ctx.effect(
        () => ctx.locale.register(NS, { zh, en }),
        'dsh-task-monitor: locale dictionaries',
      )

      const components = createComponents({
        navigateToSession: sessionId => ctx.uiWorkspace.openSession(sessionId),
      })

      // The right sidebar is an optional service scope: if the host build has
      // no right sidebar, the plugin simply contributes nothing rather than
      // failing the client tree.
      ctx.inject(['sidebarRight', 'sidebarRightTabs'], (native) => {
        const t = native.locale.bind(NS)
        const sidebar = native.sidebarRight

        native.effect(
          () => native.sidebarRightTabs.register({
            id: TAB_ID,
            kind: TAB_KIND,
            title: () => t('tab.title'),
            guide: [{
              id: 'open',
              order: 50,
              title: () => t('tab.title'),
              description: () => t('guide.description'),
              icon: MonitorGlyph,
            }],
          }),
          'dsh-task-monitor: tab type',
        )

        native.slots.inject('sidebar.right.pane.tab', () => native.slots.register({
          name: 'sidebar.right.pane.tab',
          key: TAB_ID,
          locale: NS,
        }, components.TaskMonitor))

        native.slots.inject('sidebar.right.pane.tab.title', () => native.slots.register({
          name: 'sidebar.right.pane.tab.title',
          key: TAB_ID,
          locale: NS,
        }, components.MonitorTitle))

        const openMonitor = () => {
          try {
            sidebar.openTab(TAB_KIND)
          } catch (error) {
            console.warn('dsh-task-monitor: could not open the monitor page', error)
          }
        }

        native.slots.inject('conversation.session.header.actions', () => native.slots.register({
          name: 'conversation.session.header.actions',
          id: HEADER_ACTION_ID,
          order: 60,
          locale: NS,
          inject: () => ({ openMonitor }),
        }, components.HeaderButton))

        installMonitorFollow(native)
      })
    }

    return {
      inject,
      apply,
      __test: {
        GROUP_HEIGHT,
        SESSION_HEIGHT,
        EDGE_PADDING,
        OVERSCAN,
        zh,
        en,
        countRunningSessions,
        buildTaskRows,
        computeVirtualWindow,
        summaryText,
      },
    }
  },
})
