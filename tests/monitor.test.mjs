import test from 'node:test'
import assert from 'node:assert/strict'

const clientUrl = new URL('../client.js', import.meta.url).href

async function loadClient() {
  let captured
  globalThis.window = {
    __ModuleLoader__: {
      load(definition) {
        captured = definition
      },
    },
  }
  await import(`${clientUrl}?test=${Date.now()}-${Math.random()}`)
  assert.equal(captured.id, 'dsh-task-monitor')
  const hooks = {
    createElement: () => null,
    Fragment: Symbol('Fragment'),
    useCallback: fn => fn,
    useEffect: () => {},
    useLayoutEffect: () => {},
    useMemo: fn => fn(),
    useRef: value => ({ current: value }),
    useState: value => [value, () => {}],
  }
  return captured.factory(name => {
    assert.equal(name, 'react')
    return hooks
  })
}

const api = await loadClient()
const t = api.__test

function session(id, fields = {}) {
  return {
    id,
    displayTitle: fields.displayTitle ?? fields.title ?? id,
    running: false,
    retainedBy: {},
    blank: false,
    updatedAt: 0,
    ...fields,
  }
}

function makeSessions(entries) {
  return {
    ids: entries.map(entry => entry.id),
    byId: Object.fromEntries(entries.map(entry => [entry.id, entry])),
    phase: 'ready',
    projectionsBySession: {},
  }
}

function workspace(workspaceId, title, path, sessionIds = []) {
  return {
    workspaceId,
    title,
    path,
    sessionIds,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

test('module exposes the DSH client plugin contract', () => {
  assert.equal(typeof api.apply, 'function')
  assert.deepEqual(api.inject, ['slots', 'sessions', 'workspaces', 'locale', 'uiWorkspace'])
})

test('task activity does not open the monitor; the header click toggles it', () => {
  const opened = []
  const hidden = []
  const registrations = []
  let sessionSubscriptions = 0
  let activeTab
  let expanded = false
  const running = makeSessions([session('a', { running: true })])
  const ctx = {
    locale: { register: () => () => {} },
    uiWorkspace: { openSession() {} },
    effect: callback => {
      callback()
      return () => {}
    },
    inject(deps, callback) {
      assert.deepEqual(deps, ['sidebarRight', 'sidebarRightTabs'])
      callback({
        locale: { bind: () => key => key },
        effect(callback) {
          callback()
          return () => {}
        },
        sidebarRight: {
          openTab(kind) {
            opened.push(kind)
            activeTab = { id: 'monitor-tab', kind }
            expanded = true
          },
          active: () => activeTab,
          isExpanded: () => expanded,
          hide(tabId) {
            hidden.push(tabId)
            expanded = false
          },
        },
        sidebarRightTabs: {
          register(definition) {
            return () => definition
          },
        },
        sessions: {
          list: {
            getSnapshot: () => running,
            subscribe() {
              sessionSubscriptions += 1
              return () => {}
            },
          },
        },
        slots: {
          inject(_name, callback) {
            callback()
          },
          register(options) {
            registrations.push(options)
            return () => {}
          },
        },
      })
    },
  }

  api.apply(ctx)
  assert.equal(sessionSubscriptions, 0, 'task changes must not subscribe to automatic presentation')
  assert.deepEqual(opened, [], 'applying the plugin must not open the monitor')

  const header = registrations.find(options => options.name === 'conversation.session.header.actions')
  assert.ok(header, 'header monitor action must be registered')
  const { openMonitor } = header.inject()
  openMonitor()
  assert.deepEqual(opened, ['dsh-task-monitor'], 'the header click opens the monitor')
  assert.deepEqual(hidden, [])

  openMonitor()
  assert.deepEqual(hidden, ['monitor-tab'], 'clicking again while the monitor is showing collapses it')
  assert.equal(expanded, false)
  assert.equal(opened.length, 1)

  openMonitor()
  assert.equal(opened.length, 2, 'a third click reveals the same monitor again')
  assert.equal(expanded, true)

  activeTab = { id: 'another-tab', kind: 'another' }
  expanded = true
  openMonitor()
  assert.equal(opened.length, 3, 'another active tab does not count as the monitor showing')
  assert.deepEqual(hidden, ['monitor-tab'])
})

test('countRunningSessions counts only running Host snapshots and deduplicates ids', () => {
  const state = makeSessions([
    session('a', { running: true }),
    session('b', { running: false }),
    session('c', { running: true }),
  ])
  state.ids.push('a', 'missing')
  state.byId.orphan = session('orphan', { running: true })
  assert.equal(t.countRunningSessions(state), 3)
  assert.equal(t.countRunningSessions({ ids: [], byId: {}, phase: 'pending' }), 0)
  assert.equal(t.countRunningSessions(undefined), 0)
})

test('buildTaskRows groups by workspace, then cwd, and excludes idle sessions', () => {
  const sessions = makeSessions([
    session('s2', { running: true, displayTitle: 'Beta work', cwd: 'E:\\Beta', updatedAt: 200 }),
    session('s1', { running: true, title: 'Fix login', cwd: 'E:\\Alpha\\', updatedAt: 100 }),
    session('s3', { running: true, updatedAt: 300 }),
    session('s4', { running: false, title: 'Finished', cwd: 'E:\\Alpha', updatedAt: 999 }),
    session('s5', {
      running: true,
      title: 'Research child',
      cwd: 'E:/Beta',
      origin: 'subagent',
      updatedAt: 50,
    }),
    session('s6', { running: true, title: 'Loose task', cwd: 'E:\\Elsewhere\\Folder', updatedAt: 400 }),
  ])
  const workspaces = {
    items: [
      workspace('ws1', 'Alpha workspace', 'E:\\Alpha', ['s1']),
      workspace('ws2', 'Beta workspace', 'E:\\Beta', ['s2']),
    ],
    archivedSessionIds: [],
    pinnedSessionIds: [],
    state: 'idle',
    phase: 'ready',
    error: null,
  }

  const model = t.buildTaskRows(sessions, workspaces, { other: 'Other' })
  assert.equal(model.sessionCount, 5)
  assert.equal(model.groupCount, 4)
  assert.deepEqual(model.groups.map(group => group.title), [
    'Alpha workspace',
    'Beta workspace',
    'Folder',
    'Other',
  ])
  assert.deepEqual(model.groups.map(group => group.sessions.length), [1, 2, 1, 1])
  assert.deepEqual(model.groups[1].sessions.map(item => item.id), ['s2', 's5'])
  assert.equal(model.groups[1].sessions[1].subagent, true)
  assert.equal(model.groups[0].sessions[0].title, 'Fix login')
  assert.equal(model.groups[2].path, 'E:\\Elsewhere\\Folder')
  assert.equal(model.groups[3].title, 'Other')

  assert.equal(model.rows.length, 9)
  assert.equal(model.totalHeight, t.EDGE_PADDING * 2 + 4 * t.GROUP_HEIGHT + 5 * t.SESSION_HEIGHT)
  assert.deepEqual(model.rows.map(row => row.type), [
    'group', 'session',
    'group', 'session', 'session',
    'group', 'session',
    'group', 'session',
  ])
  assert.equal(new Set(model.rows.map(row => row.key)).size, model.rows.length)
  // Rows are contiguous prefix-offset records in the virtual list.
  const end = model.rows.reduce((sum, row) => sum + row.height, t.EDGE_PADDING * 2)
  assert.equal(end, model.totalHeight)
  for (let index = 1; index < model.rows.length; index += 1) {
    assert.equal(model.rows[index].top, model.rows[index - 1].top + model.rows[index - 1].height)
  }
})

test('workspace session membership takes precedence over a shared cwd', () => {
  const sessions = makeSessions([
    session('a', { running: true, title: 'A', cwd: 'E:\\Shared', updatedAt: 2 }),
    session('b', { running: true, title: 'B', cwd: 'E:\\Shared', updatedAt: 1 }),
  ])
  const workspaces = {
    items: [
      workspace('ws-a', 'Team A', 'E:\\A', ['a']),
      workspace('ws-b', 'Team B', 'E:\\B', ['b']),
    ],
  }
  const model = t.buildTaskRows(sessions, workspaces, { other: 'Other' })
  assert.deepEqual(model.groups.map(group => [group.title, group.sessions[0].id]), [
    ['Team A', 'a'],
    ['Team B', 'b'],
  ])
})

test('workspace title falls back to its path basename and then to Other', () => {
  const sessions = makeSessions([
    session('a', { running: true, cwd: 'D:\\Projects\\untitled' }),
  ])
  const workspaces = {
    items: [workspace('ws', '   ', 'D:\\Projects\\untitled', ['a'])],
  }
  const model = t.buildTaskRows(sessions, workspaces, { other: '其他' })
  assert.equal(model.groups[0].title, 'untitled')
  const empty = t.buildTaskRows(makeSessions([session('b', { running: true })]), { items: [] }, { other: '其他' })
  assert.equal(empty.groups[0].title, '其他')
})

test('no running sessions produces an empty model', () => {
  const model = t.buildTaskRows(
    makeSessions([session('idle', { running: false, title: 'Idle' })]),
    { items: [] },
    { other: 'Other' },
  )
  assert.equal(model.sessionCount, 0)
  assert.equal(model.groupCount, 0)
  assert.deepEqual(model.rows, [])
  assert.equal(model.totalHeight, t.EDGE_PADDING * 2)
})

test('tolerates incomplete and non-array Host snapshots', () => {
  assert.equal(t.buildTaskRows(undefined, undefined, undefined).sessionCount, 0)
  const model = t.buildTaskRows(
    { ids: null, byId: { a: { running: true, displayTitle: 'Fallback title' } } },
    { items: 'nope' },
    { other: 'Other' },
  )
  assert.equal(model.sessionCount, 1)
  assert.equal(model.rows[1].title, 'Fallback title')
  assert.equal(t.computeVirtualWindow(null, 0, 500, 4).end, 0)
  assert.deepEqual(t.computeVirtualWindow([], 0, 500, 4), { start: 0, end: 0 })
})

function uniformRows(count, height = t.SESSION_HEIGHT) {
  return Array.from({ length: count }, (_, index) => ({ top: index * height, height }))
}

test('computeVirtualWindow renders only the visible range plus overscan', () => {
  const rows = uniformRows(10_000)
  const top = t.computeVirtualWindow(rows, 0, 600, 4)
  assert.equal(top.start, 0)
  assert.ok(top.end > 0 && top.end <= Math.ceil(608 / t.SESSION_HEIGHT) + 4)
  assert.ok(top.end < 20, `top window should stay small, got ${top.end}`)

  const middle = t.computeVirtualWindow(rows, 64_000, 600, 4)
  assert.ok(middle.start > 900 && middle.start < 1_000)
  assert.ok(middle.end - middle.start <= Math.ceil(600 / t.SESSION_HEIGHT) + 2 * 4 + 1)
  assert.equal(middle.end - middle.start, 19)

  const bottom = t.computeVirtualWindow(rows, 1e12, 600, 4)
  assert.deepEqual(bottom, { start: 9_996, end: 10_000 })

  const tall = t.computeVirtualWindow(rows, 64_000, 1_400, 4)
  assert.ok(tall.end - tall.start < 40)
})

test('every scroll position stays bounded and the visible viewport is covered', () => {
  const rows = uniformRows(2_000)
  const viewport = 720
  const overscan = 6
  const maxRendered = Math.ceil(viewport / t.SESSION_HEIGHT) + 2 * overscan + 2
  for (let scrollTop = 0; scrollTop <= 2_000 * t.SESSION_HEIGHT; scrollTop += 1_337) {
    const range = t.computeVirtualWindow(rows, scrollTop, viewport, overscan)
    assert.ok(range.start >= 0 && range.end <= rows.length && range.start < range.end)
    assert.ok(range.end - range.start <= maxRendered, `${range.end - range.start} > ${maxRendered}`)
    // Every row intersecting the viewport (excluding the 8px top pad) is inside.
    const viewTop = scrollTop - t.EDGE_PADDING
    const viewBottom = viewTop + viewport
    const firstVisible = Math.max(0, Math.floor(viewTop / t.SESSION_HEIGHT))
    const lastVisible = Math.min(rows.length - 1, Math.floor((viewBottom - 1) / t.SESSION_HEIGHT))
    assert.ok(range.start <= firstVisible, 'range starts after first visible row')
    assert.ok(range.end >= lastVisible + 1, 'range ends before last visible row')
  }
})

test('computeVirtualWindow handles zero-height, short lists, and non-uniform rows', () => {
  const rows = [
    { top: 0, height: 38 },
    { top: 38, height: 64 },
    { top: 102, height: 64 },
  ]
  assert.deepEqual(t.computeVirtualWindow(rows, 0, 0, 2), { start: 0, end: 0 })
  assert.deepEqual(t.computeVirtualWindow(rows, -50, 20, 2), { start: 0, end: 3 })
  assert.deepEqual(t.computeVirtualWindow(rows, 0, 1_200, 1), { start: 0, end: 3 })
  const aroundGroup = t.computeVirtualWindow(rows, 90, 30, 0)
  assert.ok(aroundGroup.start <= 1 && aroundGroup.end >= 3)
})

test('the two runtime dictionaries are complete mirrors', () => {
  assert.deepEqual(Object.keys(t.zh).sort(), Object.keys(t.en).sort())
  for (const [key, value] of Object.entries(t.zh)) {
    assert.ok(value.trim().length > 0, `zh.${key} is empty`)
    const placeholders = text => [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort()
    assert.deepEqual(placeholders(value), placeholders(t.en[key]), `placeholder mismatch at ${key}`)
  }
})

test('summary copy handles empty, singular, and plural counts', () => {
  const translate = dict => (key, params = {}) => dict[key].replace(/\{(\w+)\}/g, (_, name) => String(params[name]))
  const en = translate(t.en)
  const zh = translate(t.zh)
  assert.equal(t.summaryText(en, 0, 0), 'Live execution overview')
  assert.equal(t.summaryText(en, 1, 1), '1 workspace · 1 session running')
  assert.equal(t.summaryText(en, 1, 3), '1 workspace · 3 sessions running')
  assert.equal(t.summaryText(en, 4, 1), '4 workspaces · 1 session running')
  assert.equal(t.summaryText(en, 4, 3), '4 workspaces · 3 sessions running')
  assert.equal(t.summaryText(zh, 1, 1), '1 个工作区 · 1 个会话执行中')
  assert.equal(t.summaryText(zh, 4, 3), '4 个工作区 · 3 个会话执行中')
  assert.equal(t.summaryText(zh, 0, 0), '实时执行概览')
})
