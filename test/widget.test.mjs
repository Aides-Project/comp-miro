import { test } from 'node:test'
import assert from 'node:assert/strict'
import widget from '../component/widgets/miro.json' with { type: 'json' }
import boardView from '../component/views/miro.json' with { type: 'json' }
import connector from '../component/connectors/miro.json' with { type: 'json' }
import en from '../component/locales/en.json' with { type: 'json' }
import zh from '../component/locales/zh-Hans.json' with { type: 'json' }
import fixtures from './fixtures/contracts.json' with { type: 'json' }

const flatten = nodes => nodes.flatMap(node => [node, ...flatten(node.children ?? [])])
const controls = flatten(widget.layout)
const fields = controls.filter(node => node.source)
const [source] = widget.dataSources
const count = connector.operations.find(op => op.id === source.operation)
const samples = fixtures.filter(row => row.caller === 'widget' && row.connector === 'miro')

test('Offline previews show a localized frame count first and a check time in larger sizes', () => {
  const { version, variants, sample } = widget.widgetPresentation
  assert.equal(widget.size, 'medium')
  assert.equal(version, 1)
  assert.deepEqual(variants, { small: { maxRows: 1 }, medium: { maxRows: 3 }, large: { maxRows: 6 } })
  for (const [locale, frame, checked] of [[en, 'Frame items', 'Last checked'], [zh, '画框内对象数', '上次检查']]) {
    const rows = sample.rows.map(row => {
      assert.deepEqual(Object.keys(row).sort(), ['title', 'value'])
      return [row.title, row.value].map(ref => {
        assert.match(ref, /^@l10n:/)
        return locale[ref.slice(6)]
      })
    })
    assert.deepEqual(rows, [[frame, '18'], [checked, '10:45']])
  }
})

test('The widget can count but cannot load the board, write, share or schedule reads', () => {
  assert.equal(widget.presentationVersion, 4)
  assert.equal(widget.dataSources.length, 1)
  assert.equal(source.id, 'count')
  assert.equal(source.operation, 'count')
  assert.equal(count.connection, 'miro')
  assert.deepEqual(count.resources, ['board'])
  assert.deepEqual(count.effects, ['read', 'outbound'])
  assert.deepEqual(connector.operations.filter(op => op.availability.includes('widget')), [count])
  for (const key of ['actions', 'chat', 'refresh', 'navigation', 'state']) assert.ok(!(key in widget), key)
  for (const op of connector.operations.filter(op => op !== count)) {
    assert.ok(samples.some(row => row.operation === op.id && row.expect === 'deny'))
  }
})

test('The canvas target uses the current board and frame without auto-opening a board', () => {
  assert.equal(widget.target, 'miro')
  assert.equal(boardView.configuration?.properties?.resource, undefined)
  assert.ok(!boardView.dataSources?.length)
  assert.deepEqual(boardView.actions.find(a => a.operation === 'board').input, { resource: '$state.resource' })
  const config = widget.configuration
  assert.equal(config.additionalProperties, false)
  assert.deepEqual(config.required, ['resource', 'frame'])
  assert.deepEqual(Object.keys(config.properties), config.required)
  for (const key of config.required) {
    const { title, description, ...shape } = config.properties[key]
    assert.match(title, /^@l10n:tile\./)
    assert.match(description, /^@l10n:tile\./)
    assert.deepEqual(shape, count.input.properties[key])
  }
  assert.deepEqual(source.input, { resource: '$state.resource', frame: '$state.frame' })
  for (const [resource, frame] of [
    ['miro.120.same=', 'canvas'], ['miro.120.same=', '123'], ['miro.220.same=', '123'],
    ['miro.220.other==', '999999999999999999999999']
  ]) {
    const state = { resource, frame, url: 'https://example.invalid', boardVersion: 'private', text: 'private' }
    const input = Object.fromEntries(Object.entries(source.input).map(([key, ref]) => [key, state[ref.slice(7)]]))
    assert.deepEqual(input, { resource, frame })
  }
})

test('Only count, check time and delay reach the card, even if a response carries extra data', () => {
  assert.equal(widget.title, '@l10n:widget.miro.name')
  for (const node of controls) {
    assert.ok(['row', 'stat', 'text'].includes(node.type))
    for (const key of ['action', 'target', 'arguments', 'documents', 'reference', 'asset']) {
      assert.ok(!(key in node), key)
    }
    if (node.text) assert.match(node.text, /^@l10n:tile\./)
  }
  assert.deepEqual(fields.map(node => node.fields), [['count'], ['asOf'], ['retryAfter']])
  for (const node of fields) {
    assert.equal(node.source, source.id)
    const [key] = node.fields
    assert.deepEqual(Object.keys(node.columns), [key])
    assert.match(node.columns[key].label, /^@l10n:tile\./)
    assert.ok(count.output.properties[key])
  }
  assert.equal(fields[0].type, 'stat')
  assert.equal(fields[0].columns.count.format, 'decimal')
  assert.equal(fields[0].columns.count.scale, 0)
  assert.equal(fields[1].columns.asOf.format, 'dateTime')
  assert.equal(fields[1].columns.asOf.timeZone, 'local')
  assert.equal(fields[2].columns.retryAfter.unit, '@l10n:tile.seconds')
  assert.equal(count.output.properties.items.maxItems, 0)
  for (const row of samples.filter(row => row.expect === 'deny' && row.output)) {
    const visible = fields.map(node => row.output[node.fields[0]])
    assert.ok(!visible.includes(row.output.resource))
    assert.ok(!visible.includes(row.output.frame))
    assert.doesNotMatch(JSON.stringify(visible), /Private|Review|https:|sticky_note/)
  }
})

test('An empty item array can carry a real count, a partial count, or no count', () => {
  // The native dashboard reads status separately for connected accounts. It
  // also shows emptyState on complete counts because items is always empty.
  assert.equal(widget.emptyState, '@l10n:tile.scope')
  const results = samples.filter(row => row.operation === 'count' && row.expect === 'accept' && row.output)
  const expected = {
    ok: [6, undefined], empty: [0, undefined], partial: [3, undefined],
    offline: [undefined, undefined], rateLimited: [undefined, 42]
  }
  assert.deepEqual(new Set(results.map(row => row.output.status)), new Set(Object.keys(expected)))
  for (const { input, output } of results) {
    assert.equal(output.resource, input.resource)
    assert.deepEqual(output.items, [])
    const [value, time, wait] = fields.map(node => output[node.fields[0]])
    assert.deepEqual([value, wait], expected[output.status])
    assert.ok(Number.isFinite(Date.parse(time)))
    if (value !== undefined) assert.equal(output.frame, input.frame)
  }
})
