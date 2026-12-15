import { node, team } from './graphics.js'
import { badge, landscape } from './art.js'
import { checkBoard, defaultBoard, sides, columns, emptyPlayer, actions } from './production.js'
const paths = {
  play: 'M6 4l13 8-13 8Z',
  map: 'M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3ZM9 2v17m6-14v17',
  tv: 'M3 4h18v13H3ZM8 21h8m-4-4v4',
  calendar: 'M3 5h18v16H3ZM7 3v5m10-5v5M3 11h18',
  chart: 'M4 3v18h17M9 16v-4m5 4V6m5 10V9',
  plus: 'M12 5v14M5 12h14',
  restore: 'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  copy: 'M9 9h12v12H9ZM5 15H3V3h12v2',
  link: 'M9 15l6-6M8 10l-3 3a4 4 0 0 0 6 6l3-3m-4-8 3-3a4 4 0 0 1 6 6l-3 3',
  hide: 'M3 3l18 18M4 8l-2 4q5 9 14 7m-8-13q9-3 14 6l-2 4m-10-6a3 3 0 0 0 4 4',
  send: 'M3 5h18v13H3Zm7 4 5 2.5L10 14ZM8 21h8',
  upload: 'M4 15v5h16v-5M12 15V3m-5 5 5-5 5 5',
  download: 'M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5',
}
export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  const line = document.createElementNS(svg.namespaceURI, 'path')
  line.setAttribute('d', paths[name])
  svg.append(line)
  return svg
}
export function button(name, fn) {
  const b = node('button', '', name)
  b.type = 'button'
  b.onclick = fn
  return b
}
function field(name, control) {
  const label = node('label', 'field', name)
  label.append(control)
  return label
}
function input(name, value, fn, max = 24) {
  const el = node('input')
  el.setAttribute('aria-label', name)
  el.value = value ?? ''
  el.maxLength = max
  el.oninput = () => fn(el.value)
  return el
}
function select(name, value, choices, fn) {
  const el = node('select')
  el.setAttribute('aria-label', name)
  for (const [key, label] of choices) el.add(new Option(label, key))
  el.value = value
  el.onchange = () => fn(el.value)
  return el
}
async function logoFile(file) {
  if (!['image/png', 'image/webp', 'image/jpeg'].includes(file.type) || file.size > 5 * 1024 * 1024)
    throw Error('请选择 5 MB 以内的 PNG、JPEG 或 WebP。')
  const image = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 160
    const scale = 160 / Math.max(image.width, image.height)
    const w = image.width * scale,
      h = image.height * scale
    canvas.getContext('2d').drawImage(image, (160 - w) / 2, (160 - h) / 2, w, h)
    return canvas.toDataURL('image/png')
  } finally {
    image.close()
  }
}
export function editor({ panel, view, draft, edit, notice, remove }) {
  const m = draft.matches[draft.selected]
  panel.replaceChildren()
  const reset = () => edit(true)
  const change = () => edit()
  const name = (side) => (side === 'left' ? '左队' : '右队')
  const fixture = node('div', 'fixture')
  fixture.append(team(m, 'left'), node('b', '', 'BO' + m.bo), team(m, 'right'))
  if (view === 'bp') {
    const board = m.bp ?? defaultBoard()
    const bar = node('div', 'row minor')
    const count = node('span')
    const tally = () => {
      count.textContent = board.filter((x) => x.action !== 'pending').length + ' / 7 已确认'
    }
    tally()
    const toggle = button('编辑地图池', () => {
      const editing = panel.classList.toggle('custom')
      toggle.textContent = editing ? '完成编辑' : '编辑地图池'
      if (editing) panel.querySelector('.mapinput').focus()
      else reset()
    })
    bar.append(
      count,
      toggle,
      button('清空动作', () => {
        if (
          !board.some((x) => x.action !== 'pending') ||
          confirm('清空本场所有禁选动作？地图名称和顺序保留。')
        ) {
          m.bp = board.map((x) => ({ ...x, action: 'pending' }))
          reset()
        }
      }),
    )
    panel.className = 'veto'
    panel.append(fixture, bar)
    const choices = actions.map((k, i) => [
      k,
      ['待定', '左队禁用', '右队禁用', '左队选择', '右队选择', '决胜图'][i],
    ])
    board.forEach((step, i) => {
      const row = node('div', 'veto-row')
      const art = landscape(step.map)
      const index = node('b', 'index', String(i + 1).padStart(2, '0'))
      const order = select(
        '第 ' + (i + 1) + ' 步地图',
        i,
        board.map((x, k) => [k, x.map]),
        (v) => {
          const j = Number(v)
          ;[board[j].map, step.map] = [step.map, board[j].map]
          m.bp = board
          reset()
        },
      )
      const free = input(
        '地图 ' + (i + 1) + ' 名称',
        step.map,
        (v) => {
          step.map = v
          m.bp = board
          art.src = landscape(v).src
          change()
        },
        18,
      )
      free.className = 'mapinput'
      const action = select('第 ' + (i + 1) + ' 步动作', step.action, choices, (v) => {
        step.action = v
        m.bp = board
        tally()
        action.className = 'choice ' + v
        change()
      })
      action.className = 'choice ' + step.action
      order.className = 'order'
      row.append(index, art, order, free, action)
      panel.append(row)
    })
    panel.append(
      node('p', 'hint', '切换地图会互换位置，动作留在原步骤。未录入 BP 的场次，来源保持透明。'),
    )
    return
  }
  panel.className = ''
  if (view === 'stats') {
    panel.append(fixture)
    for (const side of sides) {
      const key = side + 'Stats'
      const group = node('div', 'players')
      const bar = node('div', 'row minor')
      const add = button('＋ 添加选手', () => {
        ;(m[key] ??= []).push(emptyPlayer())
        reset()
        panel
          .querySelectorAll('.players')
          [sides.indexOf(side)].querySelector('.player:last-child input')
          .focus()
      })
      add.disabled = m[key]?.length >= 5
      bar.append(node('strong', '', m[side] || name(side)), add)
      group.append(bar)
      if (m[key]?.length) {
        const head = node('div', 'player labels')
        for (const text of ['选手', 'K', 'D', 'A', 'ADR', 'Rating']) head.append(node('span', '', text))
        group.append(head)
      }
      m[key]?.forEach((p, i) => {
        const row = node('div', 'player')
        const who = name(side) + '选手 ' + (i + 1)
        const id = input(
          who,
          p.name,
          (v) => {
            p.name = v
            change()
          },
          20,
        )
        id.placeholder = '昵称'
        row.append(id)
        for (const col of columns) {
          const number = input(who + ' ' + col.toUpperCase(), p[col], (v) => {
            p[col] = v === '' ? null : Number(v)
            change()
          })
          number.type = 'number'
          number.step = col === 'adr' ? '0.1' : col === 'rating' ? '0.01' : '1'
          number.min = '0'
          number.placeholder = '—'
          row.append(number)
        }
        const del = button('×', () => {
          m[key].splice(i, 1)
          reset()
        })
        del.setAttribute('aria-label', '移除' + who)
        row.append(del)
        group.append(row)
      })
      panel.append(group)
    }
    panel.append(node('p', 'hint', '每队最多 5 人。按录入顺序显示，空值用短横线表示；Rating 由你提供。'))
    return
  }
  const event = input(
    '赛事与阶段',
    draft.event,
    (v) => {
      draft.event = v
      change()
    },
    36,
  )
  event.id = 'eventName'
  const fields = node('div', 'row paired')
  const time = input('开赛时间', m.time === '待定' ? '' : m.time, (v) => {
    m.time = v || '待定'
    change()
  })
  time.type = 'time'
  time.id = 'time'
  const bo = select(
    '赛制',
    m.bo,
    [1, 3, 5].map((n) => [n, 'BO' + n]),
    (v) => {
      if (m.bp) {
        try {
          checkBoard(m.bp, Number(v))
        } catch {
          if (!confirm('现有 BP 与新赛制不匹配。保留地图顺序并清空禁选动作？取消可保留原赛制。')) {
            bo.value = m.bo
            return
          }
          m.bp = m.bp.map(({ map }) => ({ map, action: 'pending' }))
        }
      }
      m.bo = Number(v)
      change()
    },
  )
  bo.id = 'bo'
  fields.append(field('开赛时间', time), field('赛制', bo))
  panel.append(field('赛事与阶段', event), fields)
  for (const side of sides) {
    const box = node('div', 'team-box')
    const key = side + 'Logo',
      score = side === 'left' ? 'a' : 'b'
    const row = node('div', 'row')
    const logo = node('input')
    logo.type = 'file'
    logo.accept = 'image/png,image/webp,image/jpeg'
    logo.hidden = true
    const upload = button('更换队徽', () => logo.click())
    logo.onchange = async () => {
      if (!logo.files[0]) return
      try {
        const data = await logoFile(logo.files[0])
        if (!logo.isConnected) return
        m[key] = data
        reset()
      } catch {
        notice('无法读取队徽。请选择 5 MB 内的 PNG、JPEG 或 WebP 图片。')
      }
    }
    const title = input(name(side), m[side], (v) => {
      m[side] = v
      change()
    })
    title.id = side
    const counter = node('div', 'counter')
    const number = node('output', '', m[score])
    number.id = score
    for (const delta of [-1, 1]) {
      const b = button(delta < 0 ? '−' : '＋', () => {
        m[score] = delta < 0 ? Math.max(m[score] - 1, 0) : Math.min(m[score] + 1, (m.bo + 1) / 2)
        number.value = m[score]
        change()
      })
      b.setAttribute('aria-label', name(side) + (delta < 0 ? '减分' : '加分'))
      counter.append(b)
      if (delta < 0) counter.append(number)
    }
    row.append(badge(m, side), field(name(side), title), counter)
    const tools = node('div', 'tools')
    upload.textContent = m[key] ? '更换队徽' : '上传队徽'
    upload.setAttribute('aria-label', name(side) + upload.textContent)
    tools.append(logo, upload)
    if (m[key])
      tools.append(
        button('移除', () => {
          delete m[key]
          reset()
        }),
      )
    box.append(row, tools)
    panel.append(box)
  }
  const del = button('移除本场', remove)
  del.disabled = draft.matches.length === 1
  del.className = 'remove'
  panel.append(del, node('p', 'hint', '时间留空显示待定。比分按系列赛胜场填写。'))
}
