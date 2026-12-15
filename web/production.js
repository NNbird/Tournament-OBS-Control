// A manual seven-slot board. Actions describe choices made by the operator,
// not a tournament-specific veto algorithm.
export const maps = [
  'Dust II',
  'Nuke',
  'Mirage',
  'Ancient',
  'Train',
  'Inferno',
  'Anubis',
  'Overpass',
  'Vertigo',
  'Cache',
]
export const actions = ['pending', 'left-ban', 'right-ban', 'left-pick', 'right-pick', 'decider']
export const defaultBoard = () => maps.slice(0, 7).map((map) => ({ map, action: 'pending' }))
export const sides = ['left', 'right']
export const columns = ['k', 'd', 'a', 'adr', 'rating']
export const emptyPlayer = () => ({ name: '', k: null, d: null, a: null, adr: null, rating: null })
export const maxFile = 2 * 1024 * 1024
const cleanText = (v, max) =>
  typeof v === 'string' && v.trim() && v.length <= max && !/[\x00-\x1f]/.test(v)

export function checkBoard(rows, bo) {
  if (!Array.isArray(rows) || rows.length !== 7) throw Error('请保留七张地图。')
  const seen = new Set()
  let picks = 0,
    bans = 0,
    finals = 0
  const result = rows.map((row) => {
    const { map, action } = row ?? {}
    if (!cleanText(map, 18) || !actions.includes(action)) throw Error('请检查地图名和禁选动作。')
    const key = map.trim().toLowerCase().replace(/\s/g, '')
    if (seen.has(key)) throw Error('同一张地图不能重复使用。')
    seen.add(key)
    if (action.endsWith('-pick')) picks++
    if (action.endsWith('-ban')) bans++
    if (action === 'decider') finals++
    return { map: map.trim(), action }
  })
  if (finals > 1 || picks > bo - 1 || bans > 7 - bo)
    throw Error('BO' + bo + ' 最多禁用 ' + (7 - bo) + ' 张、选用 ' + (bo - 1) + ' 张，决胜图仅一张。')
  return result
}

export function extras(item, label) {
  const result = {}
  try {
    if (item.bp !== undefined) result.bp = checkBoard(item.bp, item.bo)
    for (const side of sides) {
      const key = side + 'Logo',
        logo = item[key]
      if (logo !== undefined) {
        if (
          !['orbit', 'relay'].includes(logo) &&
          !(
            typeof logo === 'string' &&
            logo.length <= 196608 &&
            /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+={0,2}$/.test(logo)
          )
        )
          throw Error('队徽格式无效，请重新选择本地图片。')
        result[key] = logo
      }
      const field = side + 'Stats',
        team = item[field]
      if (team === undefined) continue
      if (!Array.isArray(team) || team.length > 5) throw Error('每队最多展示五位选手。')
      const seen = new Set()
      result[field] = team.map((player, i) => {
        if (!cleanText(player?.name, 20) || seen.has(player.name.trim().toLowerCase()))
          throw Error('请填写不重复的选手名，最长 20 个字符。')
        const row = { name: player.name.trim() }
        seen.add(row.name.toLowerCase())
        for (const col of columns) {
          const v = player[col] ?? null
          const integer = ['k', 'd', 'a'].includes(col)
          const limit = col === 'rating' ? 99 : 999
          if (
            v !== null &&
            (!Number.isFinite(v) || v < 0 || v > limit || (integer && !Number.isInteger(v)))
          )
            throw Error('第 ' + (i + 1) + ' 行 ' + col.toUpperCase() + ' 数据不正确。')
          row[col] = v
        }
        return row
      })
    }
  } catch (e) {
    throw Error(label + ' · ' + e.message)
  }
  return result
}
