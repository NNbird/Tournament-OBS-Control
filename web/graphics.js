import { present } from './motion.js'
import { badge, landscape } from './art.js'
import { defaultBoard, sides, columns } from './production.js'
export function node(tag, cls = '', value) {
  const el = document.createElement(tag)
  el.className = cls
  if (value !== undefined) el.textContent = value
  return el
}
export const views = [
  ['bp', '地图 BP', '/obs/bp', 'map'],
  ['score', '比分条', '/obs/live-info', 'tv'],
  ['schedule', '赛程表', '/obs/schedule1', 'calendar'],
  ['stats', '赛后数据', '/obs/postmatch', 'chart'],
]
export function team(m, side) {
  const el = node('span', 'club ' + side)
  const name = node('strong', '', m[side] || '待定')
  el.append(badge(m, side), name)
  return el
}
function score(m) {
  const value = node('b', 'result')
  value.append(node('span', 'digit', m.a), ' : ', node('span', 'digit', m.b))
  return value
}
export function draw(target, data, view) {
  const card = node('article', 'graphic ' + view)
  const m = data.matches[data.selected]
  if (view !== 'schedule') card.dataset.slot = data.selected
  const cap = node('div', 'cap')
  const label = { score: 'LIVE SCORE', stats: 'MATCH STATS', schedule: 'SCHEDULE', bp: 'MAP VETO' }
  cap.append(node('span', '', data.event), node('b', '', label[view]))
  card.append(cap)
  if (view === 'schedule') {
    data.matches.forEach((match, i) => {
      const row = node('div', 'match' + (i === data.selected ? ' current' : ''))
      row.append(
        node('time', '', match.time),
        team(match, 'left'),
        score(match),
        team(match, 'right'),
        node('small', '', 'BO' + match.bo),
      )
      card.append(row)
    })
  } else {
    const strip = node('div', 'strip')
    const series = node('div', 'series')
    if (view !== 'bp') series.append(score(m))
    series.append(node('small', '', 'BO' + m.bo))
    strip.append(team(m, 'left'), series, team(m, 'right'))
    card.append(strip)
  }
  if (view === 'bp') {
    const tracks = node('div', 'tracks')
    const board = m.bp ?? defaultBoard()
    let picked = 0
    board.forEach(({ map, action }, i) => {
      const [side, type] = action.split('-')
      const tile = node('div', 'tile ' + side + ' ' + (type || ''))
      const step = node('span', 'step', String(i + 1).padStart(2, '0'))
      const owner = node('div', 'owner')
      if (type) owner.append(badge(m, side))
      else owner.append(node('strong', '', side === 'decider' ? '◆' : '…'))
      const status =
        type === 'pick'
          ? 'PICK  ' + ++picked
          : type === 'ban'
            ? 'BAN'
            : side === 'decider'
              ? 'DECIDER'
              : '待定'
      const art = node('div', 'scenery')
      const image = landscape(map)
      art.append(image)
      if (type === 'ban') {
        const cover = image.cloneNode()
        cover.className = 'before-ban'
        cover.alt = ''
        art.append(cover)
      }
      tile.append(art, step, owner, node('strong', 'mapname', map), node('b', 'mode', status))
      if (type) {
        const mark = node('span', 'verdict')
        mark.setAttribute('aria-hidden', 'true')
        tile.append(mark)
      }
      if (side !== 'pending') tile.append(node('span', 'sweep'))
      tracks.append(tile)
    })
    card.append(tracks)
  }
  if (view === 'stats') {
    const grid = node('div', 'stat-grid')
    for (const side of sides) {
      const rows = m[side + 'Stats'] ?? []
      const table = node('div', 'stat-table ' + side)
      const head = node('div', 'numbers heading')
      for (const label of ['选手', 'K', 'D', 'A', 'ADR', 'Rating'])
        head.append(node('span', '', label))
      table.append(head)
      if (!rows.length) table.append(node('p', 'empty', '暂无选手数据'))
      for (const player of rows) {
        const line = node('div', 'numbers')
        line.append(node('b', '', player.name || '—'))
        for (const col of columns) {
          const value = player[col]
          line.append(
            node(
              'span',
              '',
              value == null
                ? '—'
                : col === 'rating'
                  ? value.toFixed(2)
                  : col === 'adr'
                    ? value.toFixed(1)
                    : value,
            ),
          )
        }
        table.append(line)
      }
      grid.append(table)
    }
    card.append(grid)
  }
  present(target, card)
}
