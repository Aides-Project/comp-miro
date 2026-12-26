import { test } from 'node:test'
import assert from 'node:assert/strict'
import view from '../component/views/miro.json' with { type: 'json' }
import connector from '../component/connector/miro.json' with { type: 'json' }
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
    assert.ok(['binding', 'form', 'text', 'input', 'button', 'result'].includes(node.type))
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
