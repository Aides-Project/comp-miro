import { test } from 'node:test'
import assert from 'node:assert/strict'
import manifest from '../component/component.json' with { type: 'json' }
import connector from '../component/connectors/miro.json' with { type: 'json' }
import fixtures from './fixtures/contracts.json' with { type: 'json' }

const actions = { board: 'read', count: 'read', create: 'create', edit: 'update', move: 'update' }
const operations = Object.fromEntries(connector.operations.map(row => [row.id, row]))

test('A single reviewed host service owns each scoped request', () => {
  assert.equal(manifest.id, 'miro')
  assert.equal(manifest.version, '1.0.0')
  assert.equal(manifest.schemaVersion, 1)
  assert.equal(manifest.minAidesVersion, '0.8.6')
  assert.deepEqual(manifest.connectors, [{ id: 'miro', name: 'Miro boards', entry: 'connectors/miro.json' }])
  assert.deepEqual(connector.connections, [{ id: 'miro', origin: 'https://api.miro.com' }])
  assert.deepEqual(connector.resources, [{ id: 'board', type: 'resource' }])
  assert.equal(connector.datasets, undefined)
  assert.deepEqual(connector.operations.map(op => op.id), Object.keys(actions))
  for (const [id, action] of Object.entries(actions)) {
    const op = operations[id]
    assert.deepEqual(op.execution, { adapter: 'host', version: 1, capability: 'service', action, profile: { id: 'miro' } })
    assert.deepEqual(op.effects, [action, 'outbound'])
    assert.deepEqual(op.availability, id === 'count' ? ['view', 'widget'] : ['view'])
    assert.equal(op.connection, 'miro')
    assert.deepEqual(op.resources, ['board'])
    assert.equal(op.input.properties.resource.format, 'resource')
    assert.ok(op.input.required.includes('resource'))
    for (const schema of [op.input, op.output, op.output.properties.items.items]) {
      assert.equal(schema.additionalProperties, false)
    }
    assert.deepEqual(op.input.required, Object.keys(op.input.properties))
  }
})

test('A count cannot include board rows, titles, original links or version fields', () => {
  const { input, output } = operations.count
  assert.deepEqual(input.required, ['resource', 'frame'])
  assert.deepEqual(new Set(Object.keys(output.properties)),
    new Set(['resource', 'frame', 'count', 'status', 'asOf', 'items', 'retryAfter']))
  assert.equal(output.properties.items.maxItems, 0)
  assert.equal(output.properties.count.minimum, 0)
})

test('Changes use a complete board revision and disjoint text and geometry payloads', () => {
  for (const op of [operations.create, operations.edit, operations.move]) {
    assert.equal(op.input.properties.boardVersion.minLength, 64)
    assert.equal(op.input.properties.boardVersion.maxLength, 64)
    assert.ok(op.input.required.includes('boardVersion'))
  }
  assert.deepEqual(operations.create.input.required, ['resource', 'boardVersion', 'frame', 'kind', 'shape', 'text', 'x', 'y'])
  assert.deepEqual(operations.edit.input.required, ['resource', 'boardVersion', 'id', 'version', 'text'])
  assert.deepEqual(operations.move.input.required, ['resource', 'boardVersion', 'moves'])
  const moves = operations.move.input.properties.moves
  assert.equal(moves.minItems, 1)
  assert.equal(moves.maxItems, 8)
  assert.equal(moves.items.additionalProperties, false)
  assert.deepEqual(moves.items.required, ['id', 'version', 'frame', 'fromX', 'fromY', 'x', 'y'])
  assert.deepEqual(Object.keys(moves.items.properties), moves.items.required)
  for (const key of ['fromX', 'fromY', 'x', 'y']) {
    assert.deepEqual(moves.items.properties[key], { type: 'number', minimum: -1000000, maximum: 1000000 })
  }
})

test('Contracts exercise every caller, denial and output boundary', () => {
  for (const { id, availability } of connector.operations) {
    const rows = fixtures.filter(row => row.operation === id && row.connector === 'miro')
    for (const caller of ['view', 'widget', 'agent', 'automation']) {
      const expect = availability.includes(caller) ? 'accept' : 'deny'
      assert.ok(rows.some(row => row.caller === caller && row.expect === expect), id + ' for ' + caller)
    }
    for (const expect of ['accept', 'deny']) {
      assert.ok(rows.some(row => row.output && row.expect === expect), id + ' output ' + expect)
    }
    assert.ok(rows.some(row => row.expect === 'deny' && row.input.url), id + ' URL rejection')
  }
})

test('Six-note layout accounts for moved, failed and skipped items in request order', () => {
  const { input, output } = fixtures.find(row =>
    row.operation === 'move' && row.expect === 'accept' && row.output?.status === 'partial'
  )
  assert.deepEqual(output.items.map(item => item.id), input.moves.map(move => move.id))
  assert.deepEqual(output.items.map(item => item.state), ['moved', 'moved', 'failed', 'skipped', 'skipped', 'skipped'])
  assert.equal(output.completed, 2)
  assert.equal(new Set(input.moves.map(move => move.x)).size, 2)
  assert.equal(new Set(input.moves.map(move => move.y)).size, 3)
  assert.ok(input.moves.every(move => move.frame === 'canvas' && !('text' in move)))
})

test('Two same-name frames keep distinct parents, centers and readbacks', () => {
  const board = fixtures.find(row => row.operation === 'board' && row.output?.items.length === 10).output
  const change = fixtures.find(row => row.operation === 'move' && row.output?.completed === 6)
  const byID = new Map(board.items.map(row => [row.id, row]))
  const moves = change.input.moves
  assert.equal(change.input.boardVersion, board.boardVersion)
  assert.equal(change.input.resource, board.resource)
  assert.deepEqual(change.output.items.map(item => item.id), moves.map(item => item.id))
  assert.equal(new Set(moves.map(item => item.id)).size, 6)
  assert.equal(new Set(moves.map(item => item.frame)).size, 2)
  for (const move of moves) {
    const row = byID.get(move.id)
    const parent = byID.get(move.frame)
    assert.equal(row.kind, 'sticky_note')
    assert.equal(row.frame, parent.id)
    assert.equal(row.version, move.version)
    assert.equal(row.origin, 'center')
    assert.equal(row.relativeTo, 'parent_top_left')
    assert.equal(row.rotation, 0)
    assert.equal(row.editable, true)
    assert.equal(row.locked, false)
    for (const [axis, size, from, local] of [['x', 'width', 'fromX', 'localX'], ['y', 'height', 'fromY', 'localY']]) {
      assert.equal(move[from], row[axis])
      assert.equal(row[axis], parent[axis] - parent[size] / 2 + row[local])
      assert.ok(Math.abs(move[axis] - parent[axis]) <= (parent[size] - row[size]) / 2)
    }
    assert.equal('text' in move, false)
  }
  for (const item of board.items.filter(item => item.kind !== 'sticky_note')) {
    assert.ok(!moves.some(move => move.id === item.id))
  }
})

test('The same entry ID keeps separate labels, board hints and grants in both languages', async () => {
  const localize = async tag =>
    (await import('../component/locales/' + tag + '.json', { with: { type: 'json' } })).default
  const en = await localize('en')
  const zh = await localize('zh-Hans')
  assert.deepEqual(new Set(Object.keys(en)), new Set(Object.keys(zh)))
  assert.equal(en['component.name'], manifest.name)
  assert.equal(en['component.description'], manifest.description)
  for (const group of ['connectors', 'views', 'widgets', 'skills']) {
    const [entry] = manifest[group]
    const key = group.slice(0,-1) + '.miro.name'
    assert.equal(entry.id, 'miro')
    assert.equal(en[key], entry.name)
    assert.ok(zh[key].trim())
    assert.notEqual(zh[key], en[key])
    if (['views', 'widgets'].includes(group)) assert.deepEqual(entry.requires, ['connector:miro'])
  }
  for (const dict of [en, zh]) {
    const hint = dict['connector.miro.resourceHint']
    assert.ok(hint.includes('miro.120.uXjVOabc123='))
    assert.equal(new Set(['connector', 'view', 'widget', 'skill'].map(kind => dict[kind + '.miro.name'])).size, 4)
    assert.match(dict['tile.seconds'].other, /\{count\}/)
  }
})
