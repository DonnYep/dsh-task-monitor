import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8')
const exists = relative => fs.existsSync(path.join(root, relative))
const json = relative => JSON.parse(read(relative))

const pkg = json('package.json')
assert.equal(pkg.name, 'dsh-task-monitor')
assert.match(pkg.version, /^\d+\.\d+\.\d+$/)
assert.equal(pkg.author?.name, 'DonnYep')
assert.equal(pkg.author?.url, 'https://github.com/DonnYep')
assert.equal(pkg.license, 'MIT')
assert.equal(pkg.engines?.dsh, '^0.3.0-rc.5 || ^0.4.0-rc.1')
assert.match(pkg.repository?.url ?? '', /github\.com\/DonnYep\/dsh-task-monitor/)
assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml')
assert.equal(pkg.dsh?.client?.platform, 'web')
assert.equal(pkg.dsh?.client?.immediately, true)
assert.ok(Array.isArray(pkg.dsh?.client?.inject) && pkg.dsh.client.inject.length > 0)
assert.ok(Array.isArray(pkg.files))
for (const required of ['index.js', 'client.js', 'cordis.patch.yml', 'locale', 'icon.svg', 'README.md', 'README.en.md', 'LICENSE', 'CHANGELOG.md', 'CONTRIBUTING.md', 'SECURITY.md', 'install.cmd', 'install.ps1', 'install.sh']) {
  assert.ok(pkg.files.includes(required), `package.json files is missing ${required}`)
}

for (const [key, target] of Object.entries(pkg.exports ?? {})) {
  if (target.includes('*')) {
    const sample = target.replace('*', key === './locale/*.json' ? 'en' : 'sample')
    assert.ok(exists(sample), `missing export target for ${key}: ${target}`)
  } else {
    assert.ok(exists(target), `missing export target for ${key}: ${target}`)
  }
}
assert.ok(exists(pkg.main), 'main entry is missing')
assert.ok(exists(pkg.dsh.bundle.patch), 'bundle patch is missing')
assert.ok(exists('./README.md'))
assert.ok(exists('./README.en.md'))
assert.ok(!exists('./README.zh-CN.md'), 'README.md is now the default Chinese README; the old README.zh-CN.md name should not return')
assert.ok(exists('./LICENSE'))
assert.ok(exists('./CHANGELOG.md'))
assert.ok(exists('./CONTRIBUTING.md'))
assert.ok(exists('./SECURITY.md'))
for (const installer of ['install.cmd', 'install.ps1', 'install.sh']) {
  assert.ok(exists(`./${installer}`), `missing one-click installer ${installer}`)
}
const ps1 = fs.readFileSync(path.join(root, 'install.ps1'))
assert.deepEqual([...ps1.subarray(0, 3)], [0xef, 0xbb, 0xbf], 'install.ps1 must be UTF-8 with BOM for Windows PowerShell 5.1')

const patch = read('cordis.patch.yml')
assert.match(patch, /-\s+insert:/)
assert.match(patch, /id:\s*dsh-task-monitor/)
assert.match(patch, /name:\s*['"]?dsh-task-monitor['"]?/)

const en = json('locale/en.json')
const zh = json('locale/zh.json')
assert.ok(en.meta?.title && en.meta?.description)
assert.ok(zh.meta?.title && zh.meta?.description)
assert.notEqual(en.meta.title, zh.meta.title)
for (const [locale, meta] of [['en', en], ['zh', zh]]) {
  if (meta.meta.detail !== undefined) {
    assert.ok(exists(meta.meta.detail), `${locale} meta.detail does not exist: ${meta.meta.detail}`)
    assert.match(meta.meta.detail, /^docs\/.+\.md$/)
    const detail = read(meta.meta.detail).trim()
    const imageLine = detail.match(/^!\[[^\]]+\]\(([^)]+)\)$/u)
    assert.ok(imageLine, `${meta.meta.detail} must be exactly one Markdown image line`)
    assert.equal(detail.split('\n').length, 1)
    const imagePath = path.join(path.dirname(meta.meta.detail), imageLine[1])
    assert.ok(exists(imagePath), `detail image is missing: ${imagePath}`)
    const png = fs.readFileSync(path.join(root, imagePath))
    assert.equal(png.subarray(1, 4).toString('ascii'), 'PNG', `detail image is not PNG: ${imagePath}`)
    assert.equal(png.readUInt32BE(16), 640, `detail image width should be 640: ${imagePath}`)
    assert.equal(png.readUInt32BE(20), 300, `detail image height should be 300: ${imagePath}`)
  }
}
assert.equal(en.meta.detail, 'docs/DETAIL.md')
assert.equal(zh.meta.detail, 'docs/DETAIL.zh.md')

const icon = read(pkg.exports['./icon'])
assert.match(icon, /<svg\b[^>]*width="36"[^>]*height="36"[^>]*viewBox="0 0 36 36"/)
assert.ok(Buffer.byteLength(icon) <= 256 * 1024)
assert.doesNotMatch(icon, /<script\b|<style\b|<foreignObject\b|<image\b|\son\w+=/i)
assert.doesNotMatch(icon, /(?:href|src)=["']https?:/i)

const client = read('client.js')
assert.match(client, /window\.__ModuleLoader__\.load\(\{\s*id: 'dsh-task-monitor'/)
assert.match(client, /const NS = 'dsh-task-monitor'/)
assert.match(client, /ctx\.locale\.register\(NS, \{ zh, en \}\)/)
assert.match(client, /sidebar\.right\.pane\.tab/)
assert.match(client, /conversation\.session\.header\.actions/)
assert.match(client, /computeVirtualWindow/)
assert.doesNotMatch(client, /@deepseek-ai\/dsh-client-ui-primitives/, 'must not import Client packages at runtime')
assert.doesNotMatch(client, /document\.querySelector|document\.body\.append|createPortal/, 'must stay inside slot-owned React DOM')
assert.doesNotMatch(client, /<iframe|src=["']https?:/i)
assert.doesNotMatch(
  client,
  /installMonitorFollow|scheduleEnsure|openTabIn|sidebar(?:Right)?\.mounted|openTabs\.subscribe/,
  'must not subscribe to task/session changes or open the right sidebar automatically',
)

// Run the real browser artifact factory and inspect its dictionaries and CSS.
let captured
globalThis.window = { __ModuleLoader__: { load(definition) { captured = definition } } }
await import(`${pathToFileURL(path.join(root, 'client.js')).href}?validate=${Date.now()}`)
assert.equal(captured.id, 'dsh-task-monitor')
const api = captured.factory(name => {
  assert.equal(name, 'react')
  return {
    createElement: () => null,
    Fragment: Symbol('Fragment'),
    useCallback: fn => fn,
    useEffect: () => {},
    useLayoutEffect: () => {},
    useMemo: fn => fn(),
    useRef: value => ({ current: value }),
    useState: value => [value, () => {}],
  }
})
assert.equal(typeof api.apply, 'function')
assert.deepEqual(Object.keys(api.__test.zh).sort(), Object.keys(api.__test.en).sort())

const cssStart = client.indexOf('const CSS = `') + 'const CSS = `'.length
const cssEnd = client.indexOf('\n`\n\n    // ---------------------------------------------------------------------\n    // Pure model', cssStart)
assert.ok(cssStart > 0 && cssEnd > cssStart, 'could not locate the plugin stylesheet')
const css = client.slice(cssStart, cssEnd)
assert.ok(css.length > 1_000)
assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/, 'UI colours must use theme tokens, not literals')
assert.doesNotMatch(css, /@import\b|\burl\s*\(/i)
assert.doesNotMatch(css, /:global\b/)
const variables = [...css.matchAll(/var\((--[a-z0-9-]+)/g)].map(match => match[1])
assert.ok(variables.length > 0)
for (const variable of variables) {
  assert.ok(variable.startsWith('--dsw-alias-'), `non-theme CSS variable in plugin UI: ${variable}`)
}
const classUses = [...client.matchAll(/className: '([^']+)'/g)]
  .flatMap(match => match[1].split(/\s+/))
  .filter(name => name.startsWith('dtm-'))
for (const name of new Set(classUses)) {
  assert.ok(css.includes(`.${name}`), `className "${name}" has no stylesheet rule`)
}
const selectors = [...css.matchAll(/\.([a-zA-Z][a-zA-Z0-9_-]*)/g)].map(match => match[1])
for (const name of selectors) assert.ok(name.startsWith('dtm-'), `unprefixed CSS selector: .${name}`)

for (const [file, other] of [['README.md', 'README.en.md'], ['README.en.md', 'README.md']]) {
  assert.ok(read(file).includes(other), `${file} should link to ${other}`)
}
assert.ok(read('README.md').includes('**简体中文**'), 'README.md must be the default Simplified Chinese README')
assert.ok(read('README.en.md').includes('**English**'), 'README.en.md must be the English README')

console.log(`Validated ${pkg.name}@${pkg.version}: manifest, bundle patch, locale metadata, icon, ${variables.length} token references, ${new Set(classUses).size} CSS classes.`)
