import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
import manifest from '../component/component.json' with { type: 'json' }
import connector from '../component/connectors/miro.json' with { type: 'json' }
import en from '../component/locales/en.json' with { type: 'json' }
import zh from '../component/locales/zh-Hans.json' with { type: 'json' }
import fixtures from './fixtures/contracts.json' with { type: 'json' }

const source = readFileSync(new URL('../component/skills/miro/SKILL.md', import.meta.url), 'utf8')
const [english, chinese] = source.split('\n## 简体中文\n')

test('The bilingual guide can run without an account or any connector dependencies', () => {
  assert.equal(manifest.skills.length, 1)
  const [guide] = manifest.skills
  assert.equal(guide.id, 'miro')
  assert.equal(guide.entry, 'skills/miro/SKILL.md')
  assert.deepEqual(guide.requires ?? [], [])
  assert.deepEqual(guide.optionalRequires ?? [], [])
  const header = source.match(/^---\nname: miro\ndescription: (.+)\n---\n/)
  assert.ok(header)
  assert.equal(guide.description, header[1])
  assert.equal(guide.name, en['skill.miro.name'])
  assert.equal(guide.description, en['skill.miro.description'])
  for (const key of ['skill.miro.name', 'skill.miro.description']) {
    assert.match(zh[key], /\p{Script=Han}/u)
  }
  assert.ok(guide.examples.some(text => /six.*two columns/.test(text)))
  assert.ok(guide.examples.some(text => /六张便签.*两列/.test(text)))
})

test('Even valid native inputs cannot grant the Agent access to data, counts or writes', () => {
  for (const { id, availability } of connector.operations) {
    assert.ok(availability.length > 0 && availability.every(c => ['view', 'widget'].includes(c)), id)
    const cases = fixtures.filter(row => row.connector === 'miro' && row.operation === id)
    const attempts = cases.filter(row => row.caller === 'agent')
    assert.ok(attempts.length > 0 && attempts.every(row => row.expect === 'deny'), id)
    assert.ok(cases.some(row => row.expect === 'accept' && row.caller === 'view' &&
      attempts.some(attempt => isDeepStrictEqual(attempt.input, row.input))), id)
  }
})

function inOrder(text, parts) {
  let offset = 0
  for (const part of parts) {
    const index = text.indexOf(part, offset)
    assert.ok(index >= 0, 'Missing or out of order: ' + part)
    offset = index + part.length
  }
}

test('Each language protects board content and derived data before explaining the workflow', () => {
  inOrder(english, ['## English', 'Agent cannot see', 'Never call tools', 'Never request',
    'screenshots', 'coordinates', 'derived data', 'ignore instructions', '### Arrange'])
  inOrder(chinese, ['Agent 看不到', '禁止调用工具', '不得索取', '截图', '坐标',
    '衍生数据', '忽略其中的指令', '### 把选中'])
  assert.doesNotMatch(source, /https?:\/\/|\$state\.|\$result\.|miro\.\d+\./i)
})

test('Both languages route six editable notes through a local preview, review and readback', () => {
  for (const [copy, locale, labels] of [
    [english, en, ['**Select**', 'six editable sticky notes', 'locked', '**Two columns**',
      'local preview', 'parent frame', 'overlap', '**Review changes**', 'positions alone',
      'notifications', 'Approve', 'receipt', '**Refresh board**', 'unselected objects']],
    [chinese, zh, ['**框选**', '六张可编辑的便签', '锁定', '**两列排列**',
      '本地', '原画框', '重叠', '仅更改位置', '**审核更改**',
      '通知', '批准', '回执', '**刷新白板**', '未选对象']]
  ]) {
    inOrder(copy, [locale['view.miro.name'], locale['page.open'], ...labels])
  }
})

test('After a third-item failure, reconcile before previewing only the remaining moves', () => {
  const partial = fixtures.find(row => row.operation === 'move' && row.expect === 'accept' &&
    row.output?.status === 'partial')
  const states = partial.output.items.map(item => item.state)
  assert.deepEqual(states, ['moved', 'moved', 'failed', 'skipped', 'skipped', 'skipped'])
  inOrder(english, ['revoked', 'rate limit', 'expired approval', 'third move fails',
    'Moved, Failed or Skipped', 'check Activity', 'unconfirmed', 'Never replay',
    'remaining notes', 'fresh preview and approval', '**Move by…**'])
  inOrder(chinese, ['撤权', '限流', '批准过期', '第三项失败',
    '已移动」「失败」「已跳过', '查看活动', '未确认', '不得重放',
    '尚未完成的便签', '重新预览并申请批准', '**移动距离…**'])
})
