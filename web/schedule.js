import { extras } from './production.js'
// Shared by the local editor and server. Files contain fixtures only:
// a saved file must never carry an on-air switch or a server revision.
const text = (s, n) => typeof s === 'string' && s.trim() && s.length <= n && !/[\x00-\x1f]/.test(s)
export function fixtures(input) {
  const list = input?.matches
  if (!Array.isArray(list) || list.length < 1 || list.length > 4) throw Error('请保留 1 至 4 场比赛。')
  if (!Number.isInteger(input.selected) || input.selected < 0 || input.selected >= list.length)
    throw Error('请选择有效的场次。')
  if (!text(input.event, 36)) throw Error('请填写赛事名称，最长 36 个字符。')
  const matches = list.map((item, index) => {
    const { time, left, right, bo, a, b } = item ?? {}
    const label = '第 ' + (index + 1) + ' 场'
    if (!text(time, 5) || !/^(待定|([01]\d|2[0-3]):[0-5]\d)$/.test(time))
      throw Error(label + '的时间须为 HH:mm 或待定。')
    if (!text(left, 24) || !text(right, 24) || left.trim() === right.trim())
      throw Error(label + '需要两个不同的队名，最长 24 个字符。')
    if (![1, 3, 5].includes(bo)) throw Error(label + '仅支持 BO1、BO3、BO5。')
    const win = (bo + 1) / 2
    if (![a, b].every((n) => Number.isInteger(n) && n >= 0 && n <= win) || (a === win && b === win))
      throw Error(label + '的比分与 BO' + bo + ' 不符，请核对双方胜场。')
    return { time, left: left.trim(), right: right.trim(), bo, a, b, ...extras(item, label) }
  })
  return { event: input.event.trim(), selected: input.selected, matches }
}

export function saveFile(data) {
  const clean = fixtures(data)
  const advanced = clean.matches.some(
    (m) => m.bp || m.leftLogo || m.rightLogo || m.leftStats || m.rightStats,
  )
  return JSON.stringify({ version: advanced ? 2 : 1, ...clean }, null, 2) + '\n'
}

export function loadFile(raw) {
  let data
  try {
    data = JSON.parse(raw.replace(/^\uFEFF/, ''))
  } catch {
    throw Error('文件不是有效的 JSON。')
  }
  if (![1, 2].includes(data?.version)) throw Error('请选择 Lite 版本 1 或 2 的赛程文件。')
  return fixtures(data)
}
