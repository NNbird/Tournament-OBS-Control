import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { checkBoard, defaultBoard } from '../web/production.js'
import { fixtures, saveFile, loadFile } from '../web/schedule.js'

const demo = loadFile(readFileSync(new URL('../examples/studio.json', import.meta.url), 'utf8'))
const first = demo.matches[0]
const withExtras = (extra) => fixtures({ ...demo, matches: [{ ...first, ...extra }] })
test('BP accepts partial selections and complete BO1/3/5 boards', () => {
  for (const bo of [1, 3, 5]) {
    const board = defaultBoard()
    assert.deepEqual(checkBoard(board, bo), board)
    board.forEach((row, i) => {
      row.action = i === 6 ? 'decider' : i < bo - 1 ? 'left-pick' : 'right-ban'
    })
    assert.deepEqual(checkBoard(board, bo), board)
  }
})
test('duplicated maps, extra deciders, and impossible veto counts are rejected', () => {
  const replace = (i, edit) => first.bp.map((row, j) => (i === j ? { ...row, ...edit } : row))
  assert.throws(() => checkBoard(replace(2, { map: 'Dust II' }), 3), /重复/)
  assert.throws(() => checkBoard(replace(2, { action: 'decider' }), 3), /决胜/)
  assert.throws(() => checkBoard(first.bp, 1), /BO1/)
  assert.throws(() => checkBoard(first.bp, 5), /BO5/)
  assert.throws(() => checkBoard(first.bp.slice(1), 3), /七张/)
  assert.throws(() => checkBoard(replace(3, { action: 'wrong' }), 3), /禁选/)
})
test('version 2 stores local art, vetoes and per-fixture results without program state', () => {
  const raw = saveFile({ ...demo, visible: true, revision: 'x' })
  assert.equal(JSON.parse(raw).version, 2)
  assert.deepEqual(loadFile(raw), demo)
  assert.equal(loadFile(raw).matches[1].bp, undefined)
  assert.throws(() => withExtras({ leftLogo: 'https://example.invalid/logo.png' }), /队徽/)
})
test('missing stats stay unknown, zeros remain zero, each team is limited to five players', () => {
  const rows = [{ name: 'Example', d: 0, k: 0 }]
  const entry = withExtras({ leftStats: rows }).matches[0].leftStats[0]
  assert.deepEqual(entry, { ...rows[0], a: null, adr: null, rating: null })
  assert.throws(() => withExtras({ leftStats: [...first.leftStats, ...rows] }), /五位/)
  assert.throws(() => withExtras({ leftStats: [...rows, ...rows] }), /重复/)
  assert.throws(() => withExtras({ rightStats: [{ name: 'Example', k: 2.5 }] }), /数据/)
})
