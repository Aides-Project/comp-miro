import { test } from 'node:test'
import assert from 'node:assert/strict'
import view from '../component/views/miro.json' with { type: 'json' }
import connector from '../component/connectors/miro.json' with { type: 'json' }
import fixtures from './fixtures/contracts.json' with { type: 'json' }

const flatten = nodes => nodes.flatMap(node => [node, ...flatten(node.children ?? [])])
const controls = flatten(view.layout)
const actions = Object.fromEntries(view.actions.map(action => [action.id, action]))
const operations = Object.fromEntries(connector.operations.map(op => [op.id, op]))

function parameters(action, state) {
  return Object.fromEntries(Object.entries(action.input).map(([key, ref]) => {
    assert.equal(ref, '$state.' + key)
    assert.ok(Object.hasOwn(state, key), key)
    return [key, state[key]]
  }))
}

test('Only an explicit board read is available outside the native canvas', () => {
  assert.equal(view.presentationVersion, 4)
  for (const key of ['dataSources', 'refresh', 'chat', 'configuration', 'navigation', 'target']) {
    assert.ok(!Object.hasOwn(view, key), key)
  }
  assert.equal(view.state.resource, '')
  assert.deepEqual(controls.filter(node => node.id).map(node => node.id), ['resource'])
  const input = controls.find(node => node.id === 'resource')
  assert.equal(input.type, 'input')
  assert.equal(input.required, true)
  assert.deepEqual(controls.filter(node => node.action).map(node => [node.type, node.action]),
    [['input', 'board'], ['button', 'board'], ['result', 'board']])
  for (const node of controls) {
    assert.ok(['binding', 'form', 'group', 'text', 'input', 'button', 'result'].includes(node.type))
    for (const key of ['source', 'documents', 'reference', 'createAction', 'target']) {
      assert.ok(!Object.hasOwn(node, key), key)
    }
  }
})

test('Changing team and board only submits the selected reference, including trailing padding', () => {
  const state = { ...view.state, url: 'https://example.invalid', text: 'private', frame: '10' }
  for (const resource of ['miro.120.uXjVOabc123=', 'miro.220.uXjVOabc123=', 'miro.220.other==']) {
    state.resource = resource
    assert.deepEqual(parameters(actions.board, state), { resource })
  }
})

test('Original links and object geometry come from the board result without an editable version', () => {
  const result = controls.find(node => node.type === 'result')
  assert.equal(result.itemsKey, 'items')
  const schema = operations.board.output.properties[result.itemsKey].items.properties
  assert.deepEqual(Object.keys(result.columns), result.fields)
  for (const key of result.fields) {
    assert.ok(Object.hasOwn(schema, key))
    assert.match(result.columns[key].label, /^@l10n:page\./)
  }
  for (const key of ['title', 'kind', 'id', 'frame', 'shape', 'locked', 'editable', 'start', 'end',
    'x', 'y', 'width', 'height', 'origin', 'relativeTo', 'localX', 'localY', 'rotation', 'link']) {
    assert.ok(result.fields.includes(key), key)
  }
  assert.ok(!result.fields.includes('version'))
  const example = fixtures.find(row => row.operation === 'board' && row.expect === 'accept' && row.output)
  const [item] = example.output[result.itemsKey]
  const visible = Object.fromEntries(result.fields.filter(k => k in item).map(k => [k, item[k]]))
  assert.equal(visible.id, item.id)
  assert.equal(visible.link, item.link)
  assert.equal(visible.title, item.title)
  assert.equal(visible.version, undefined)
})

test('The native canvas can submit only the fields on its approved operation', () => {
  assert.deepEqual(view.actions.map(a => a.id), ['board', 'create', 'edit', 'move'])
  const keys = new Set()
  for (const { id, operation, input, name } of view.actions) {
    const op = operations[operation]
    assert.equal(id, operation)
    assert.match(name, /^@l10n:page\./)
    assert.deepEqual(op.availability, ['view'])
    assert.deepEqual(Object.keys(input), op.input.required)
    for (const key of op.input.required) {
      keys.add(key)
      const type = op.input.properties[key].type
      const initial = { string: '', number: 0, array: [] }
      assert.deepEqual(view.state[key], initial[type], key)
    }
    const accepted = fixtures.filter(row => row.operation === id && row.caller === 'view' && row.expect === 'accept')
    assert.ok(accepted.some(row => row.output?.status === 'ok'))
    for (const example of accepted) {
      const state = { ...view.state, ...example.input, unrelated: 'no', token: 'synthetic' }
      assert.deepEqual(parameters(actions[id], state), example.input)
    }
    if (id !== 'board') {
      const { boardVersion, ...missingRevision } = accepted[0].input
      assert.equal(boardVersion.length, 64)
      assert.throws(() => parameters(actions[id], missingRevision), /boardVersion/)
    }
  }
  assert.deepEqual(new Set(Object.keys(view.state)), keys)
})

test('An interrupted six-note move preserves item order and cannot replay from page defaults', () => {
  const partial = fixtures.find(row => row.operation === 'move' && row.expect === 'accept' &&
    row.output?.status === 'partial')
  const selection = partial.input.moves
  const state = { ...view.state, ...partial.input, text: 'private', title: 'local only' }
  const submitted = parameters(actions.move, state)
  assert.deepEqual(Object.keys(submitted), ['resource', 'boardVersion', 'moves'])
  assert.deepEqual(submitted.moves.map(row => row.id), partial.output.items.map(row => row.id))
  assert.deepEqual(submitted.moves, selection)
  assert.deepEqual(parameters(actions.move, view.state), { resource: '', boardVersion: '', moves: [] })
  assert.ok(!JSON.stringify(view).includes('$result.'))
  assert.ok(!JSON.stringify(view).includes('$row.'))
})

test('Create uses the selected parent and numeric center while edit replaces text alone', () => {
  const draft = {
    resource: 'miro.120.Board=', boardVersion: 'c'.repeat(64), id: '12', version: 'd'.repeat(64),
    frame: '31', kind: 'shape', shape: 'rhombus', x: -14.25, y: 0.5, text: 'A\n里程碑',
    oldText: 'private', moves: [{ id: '13' }]
  }
  const { resource, boardVersion, id, version, frame, kind, shape, x, y, text } = draft
  assert.deepEqual(parameters(actions.create, draft), { resource, boardVersion, frame, kind, shape, text, x, y })
  assert.deepEqual(parameters(actions.edit, draft), { resource, boardVersion, id, version, text })
})

test('Visible labels, states and action names use message references instead of service values', () => {
  for (const value of [view.title, view.accessibility, view.errorState, view.emptyState]) {
    assert.match(value, /^@l10n:(page\.|view\.miro\.)/)
  }
  for (const node of controls) {
    for (const key of ['title', 'text', 'accessibility']) {
      if (key in node) assert.match(node[key], /^@l10n:page\./)
    }
  }
})
