import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fixtures, saveFile, loadFile } from '../web/schedule.js'

const raw = readFileSync(new URL('../examples/schedule.json', import.meta.url), 'utf8')
const sample = loadFile(raw)

test('the example round-trips and works with a UTF-8 BOM', () => {
  assert.equal(saveFile(loadFile('\uFEFF' + raw)), raw)
  assert.equal(sample.matches[sample.selected].left, '云帆')
})

test('publishing metadata and extra columns never travel with local fixtures', () => {
  const source = { ...sample, visible: true, revision: 'old', version: 1 }
  source.matches = sample.matches.map((m) => ({ ...m, extra: 'discard' }))
  assert.deepEqual(loadFile(JSON.stringify(source)), sample)
  assert.equal(saveFile(source), raw)
})

test('corrupt or incompatible files produce a useful error', () => {
  assert.throws(() => loadFile('['), /JSON/)
  assert.throws(() => loadFile('{"version":2}'), /版本/)
  assert.throws(() => fixtures({ ...sample, selected: 3 }), /选择/)
  assert.throws(() => fixtures({ ...sample, matches: [sample.matches[0], null] }), /第 2 场/)
})

test('each series length permits a clinch on only one side', () => {
  for (const bo of [1, 3, 5]) {
    const win = (bo + 1) / 2
    const play = (a, b) =>
      fixtures({ ...sample, selected: 0, matches: [{ ...sample.matches[0], bo, a, b }] })
    assert.doesNotThrow(() => play(win, win - 1))
    assert.doesNotThrow(() => play(win - 1, win))
    assert.throws(() => play(win, win), /比分/)
    assert.throws(() => play(0, win + 1), /比分/)
    assert.throws(() => play(-1, 0), /比分/)
  }
})

test('clock labels are literal and team names must be distinct after trimming', () => {
  const change = (patch) =>
    fixtures({ ...sample, selected: 0, matches: [{ ...sample.matches[0], ...patch }] })
  for (const time of ['00:00', '23:59', '待定']) assert.equal(change({ time }).matches[0].time, time)
  for (const time of ['24:00', '00:61', '1:00', '']) assert.throws(() => change({ time }), /时间/)
  assert.throws(() => change({ left: '  TIDAL' }), /队名/)
})
