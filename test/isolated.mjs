// Explicit integration test for an unsigned local ZIP and a disposable debug workspace.
// No connection credentials, browser flow, models, board requests or existing user profile.
import assert from 'node:assert/strict'
import { spawn, execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { isAbsolute, join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'

const { AIDES_COMPONENT_CLI: cli, AIDES_DEBUG_SERVER: server } = process.env
const zip = process.argv[2]
assert(zip && isAbsolute(cli) && isAbsolute(server))
const { manageRequest, checkInstallation, planWidgetPlacement, checkWidgetPlacement } =
  await import(new URL('./lib/isolated.mts', pathToFileURL(cli)))
const run = (...args) => JSON.parse(execFileSync(process.execPath, [cli, ...args]))
assert.equal(run('verify', zip, zip + '.sha256').ok, true)
const { manifest, hostRequirements } = run('inspect', zip)
assert.equal(manifest.id, 'miro')
assert.deepEqual(hostRequirements, { service: 1, ecosystemServices: 2, serviceGroups: 1, widgetPresentation: 1 })

const listener = createServer().listen(0, '127.0.0.1')
await once(listener, 'listening')
const port = listener.address().port
listener.close()
await once(listener, 'close')
const home = realpathSync(mkdtempSync(join(tmpdir(), 'miro-check-')))
const data = join(home, 'workspace')
const env = {
  PATH: '/usr/bin:/bin:/usr/sbin:/sbin', HOME: home, TMPDIR: home,
  AIDES_DATA_DIR: data, AIDES_TEST_COMPONENT_ROOT: data, AIDES_MODEL_CACHE_DIR: join(home, 'models'),
  AIDES_HOST: '127.0.0.1', AIDES_PORT: String(port)
}
const child = spawn(server, ['serve'], { cwd: home, env, stdio: 'ignore' })
const stopped = once(child, 'exit').catch(() => {})
const interrupt = () => child.kill('SIGTERM')
process.once('SIGINT', interrupt)
process.once('SIGTERM', interrupt)
let token
async function call(route, body, denied = false) {
  const reply = await fetch('http://127.0.0.1:' + port + '/api/v1/' + route, {
    method: body ? 'POST' : 'GET', redirect: 'error', signal: AbortSignal.timeout(15000),
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined
  })
  const context = [route, body?.action, reply.status].join(' ')
  if (denied) {
    assert.ok([400, 403, 409, 422].includes(reply.status), context)
    return reply.status
  }
  assert.ok(reply.ok, context)
  return reply.json()
}

try {
  for (let i = 0; ; i++) {
    assert(i < 100 && child.pid && child.exitCode === null && child.signalCode === null)
    if (await call('health').then(v => v.status === 'ok', () => false)) break
    await delay(100)
  }
  const code = execFileSync(server, ['invite'], { env, cwd: home, encoding: 'utf8' }).trim()
  token = (await call('pair', { name: 'Miro offline test', code })).token
  assert(token)
  const area = randomUUID().toUpperCase()
  await call('areas', { name: 'Synthetic planning', icon: 'book', id: area })
  const api = (action, fields, denied) =>
    call('components/manage', manageRequest(action, fields, hostRequirements), denied)
  const catalog = () => api('catalog', { area, localeCapability: 3 })
  const change = async (action, fields, denied) => api(action, { revision: (await catalog()).revision, ...fields }, denied)
  const initial = await catalog()
  const { workspaceID } = initial
  assert.equal(initial.installations.length, 0)
  const install = manageRequest('install', { revision: initial.revision, zip: readFileSync(zip).toString('base64') }, hostRequirements)
  const legacy = structuredClone(install)
  delete legacy.hostCapabilities.serviceGroups
  const incompatible = await call('components/manage', legacy, true)
  assert.equal((await catalog()).installations.length, 0)
  const { installation, generation } = await call('components/manage', install)
  checkInstallation(await catalog(), hostRequirements, installation, generation)
  const membership = { area, installation, generation, workspaceID }
  await change('join', membership)
  const entry = 'miro'
  const [installed] = (await catalog()).installations
  const { widgetPresentation, ...livePage } = JSON.parse(readFileSync(new URL('../component/widgets/miro.json', import.meta.url)))
  assert.deepEqual(installed.widgetTemplates[entry], { size: livePage.size, widgetPresentation })
  assert.deepEqual(installed.languages, ['en', 'zh-Hans'])
  for (const lang of installed.languages) {
    const names = JSON.parse(readFileSync(new URL('../component/locales/' + lang + '.json', import.meta.url)))
    for (const group of ['connectors', 'views', 'widgets', 'skills']) {
      for (const item of manifest[group] ?? []) {
        const key = group.slice(0,-1) + '.' + item.id + '.name'
        assert.equal(installed.locales[lang][key], names[key])
      }
    }
    for (const row of widgetPresentation.sample.rows) {
      for (const key of Object.values(row).map(ref => ref.slice(6))) {
        assert.equal(installed.locales[lang][key], names[key])
      }
    }
    // The setup form needs the resource format before any page is enabled.
    const hint = installed.locales[lang]['connector.miro.resourceHint']
    assert.equal(hint, names['connector.miro.resourceHint'])
    assert.ok(hint.includes('miro.120.uXjVOabc123='))
    console.log(lang, 'resource hint delivered', true)
    assert.equal(installed.locales[lang]['page.open'], undefined)
  }
  const consent = installed.connectors.miro.purposeUses
  assert.deepEqual(Object.keys(consent).sort(), ['board','count','create','edit','move'])
  for (const uses of Object.values(consent)) assert.ok(uses.every(use => use === 'display'))
  const auth = await api('oauthProfiles', { workspaceID, installation, entry })
  assert.ok(['missingReview', 'untrustedComponent', 'unregistered'].includes(auth.availability), auth.availability)
  assert.ok(!auth.profiles.some(p => p.declaration === entry || p.origin === 'https://api.miro.com'))
  assert.equal(auth.manualScopes?.length ?? 0, 0)
  const binding = { area, installation, kind: 'connector', entry, enabled: true,
    operations: ['board', 'count'], resources: ['miro.120.uXjVOabc123='], dataPurposes: ['display'] }
  const unknownAccount = await change('bind', { binding: { ...binding, connection: randomUUID().toUpperCase() } }, true)
  assert.equal((await catalog()).bindings.length, 0)
  // The host can retain settings before connecting. Saving them must never grant service access.
  await change('bind', { binding })
  const [connector] = (await catalog()).bindings
  assert.equal(connector.kind, 'connector')
  assert.ok(!connector.connection)
  await change('bind', { binding: { area, installation, kind: 'view', entry, enabled: true, connector: connector.id } })
  const view = (await catalog()).bindings.find(row => row.kind === 'view')
  const scope = { area, binding: view.id, version: view.version, presentationVersion: 4 }
  const [enabled] = (await catalog()).installations
  assert.notEqual(enabled.localeStamp, installed.localeStamp)
  assert.equal(enabled.locales.en['page.open'], 'Open board')
  assert.equal(enabled.locales['zh-Hans']['page.open'], '打开白板')
  const { page } = await api('page',scope)
  assert.deepEqual(page, JSON.parse(readFileSync(new URL('../component/views/miro.json',import.meta.url))))
  assert.equal(unknownAccount, 403)
  const unconnected = await api('invoke', { ...scope, operation: 'board', source: 'board',
    input: { resource: binding.resources[0] }, requestID: randomUUID(), timeZone: 'UTC', locale: 'en' }, true)
  assert.equal(unconnected, 403)
  await change('remove', { binding: view.id })
  const removedPage = await api('page', scope, true)
  assert.equal(removedPage, 403)
  const [closed] = (await catalog()).installations
  assert.notEqual(closed.localeStamp, enabled.localeStamp)
  assert.equal(closed.locales.en['page.open'], undefined)
  assert.equal(closed.locales['zh-Hans']['page.open'], undefined)
  const configuration = { resource: binding.resources[0], frame: '101' }
  await change('bind', { binding: { area, installation, kind: 'widget', entry, enabled: true,
    connector: connector.id, configuration } })
  const dashboard = await catalog()
  const widget = dashboard.bindings.find(row => row.kind === 'widget')
  const widgetScope = { area, binding: widget.id, version: widget.version, presentationVersion: 4 }
  const placement = planWidgetPlacement(dashboard, widget, randomUUID().toUpperCase())
  if (placement) {
    assert.equal(await api('page', widgetScope, true), 403)
    const receipt = await api('widgetLayout', placement)
    checkWidgetPlacement(await catalog(), placement, receipt)
  }
  const counter = await api('page', widgetScope)
  assert.deepEqual(counter.page, livePage)
  const noCount = await api('invoke', { ...widgetScope, operation: 'count', source: 'count', readOnly: true,
    input: configuration, requestID: randomUUID(), timeZone: 'UTC', locale: 'zh-Hans' }, true)
  assert.equal(noCount, 403)
  await change('remove', { binding: widget.id })
  await change('remove', { binding: connector.id })
  assert.deepEqual(manifest.skills.map(skill => skill.id), [entry])
  await change('bind', { binding: { area, installation, kind: 'skill', entry, enabled: true } })
  assert.deepEqual((await catalog()).bindings.map(row => row.kind), ['skill'])
  await change('leave', membership)
  await change('uninstall', { installation })
  const final = await catalog()
  assert.equal(final.installations.length, 0)
  assert.equal(final.bindings.length, 0)
  console.log({ id: entry, incompatible, unknownAccount, unconnected, noCount, removedPage, availability: auth.availability,
    placedWidget: !!placement, guidance: !!manifest.skills?.length, uninstalled: true })
} finally {
  if (child.exitCode === null && child.signalCode === null && child.pid) {
    child.kill('SIGTERM')
    const timer = setTimeout(() => child.kill('SIGKILL'), 5000)
    await stopped
    clearTimeout(timer)
  }
  rmSync(home, { recursive: true, force: true })
}
