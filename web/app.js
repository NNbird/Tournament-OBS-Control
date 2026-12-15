import { fixtures, saveFile, loadFile } from './schedule.js'
const $ = (s) => document.querySelector(s)
function node(tag, cls, value) {
  const el = document.createElement(tag)
  el.className = cls
  if (value !== undefined) el.textContent = value
  return el
}
function button(text, click) {
  const el = node('button', '', text)
  el.type = 'button'
  el.onclick = click
  return el
}
function draw(target, data, schedule) {
  const card = node('article', schedule ? 'schedule' : 'score')
  const m = data.matches[data.selected]
  const cap = node('div', 'cap')
  cap.append(node('span', '', data.event), node('span', '', schedule ? 'SCHEDULE' : 'BO' + m.bo))
  card.append(cap)
  if (schedule) {
    data.matches.forEach((match, i) => {
      const row = node('div', 'match' + (i === data.selected ? ' current' : ''))
      row.append(
        node('time', '', match.time),
        node('span', '', match.left),
        node('b', '', match.a + ' : ' + match.b),
        node('span', '', match.right),
        node('small', '', 'BO' + match.bo),
      )
      card.append(row)
    })
  } else {
    const strip = node('div', 'strip')
    strip.append(
      node('strong', '', m.left),
      node('b', '', m.a),
      node('b', '', m.b),
      node('strong', '', m.right),
    )
    card.append(strip)
  }
  target.replaceChildren(card)
}
const stream = new EventSource('/events')
if (location.pathname.startsWith('/obs/')) {
  const target = $('#output')
  stream.onmessage = (e) => {
    const data = JSON.parse(e.data)
    draw(target, data, location.pathname === '/obs/schedule1')
    target.hidden = !data.visible
  }
  stream.onerror = () => {
    target.hidden = true
  }
} else {
  document.body.className = 'studio'
  $('#connecting').hidden = false
  let live,
    draft,
    busy = false,
    dirty = false,
    schedule = false,
    online = false
  const selected = () => draft.matches[draft.selected]
  const notice = (text) => {
    $('#notice').textContent = text
  }
  function preview() {
    draw($('#preview'), draft, schedule)
    $('#status').textContent =
      (!online ? '连接中断' : live.visible ? '正在输出' : '已隐藏') + (dirty ? ' · 有草稿' : '')
    $('#hide').disabled = !online || busy || !live.visible
    $('#send').disabled = !online || busy || live.revision !== draft.revision
    $('#add').disabled = draft.matches.length >= 4
    $('#remove').disabled = draft.matches.length === 1
    if (draft.revision !== live.revision) notice('另一控制页已更新，请先还原草稿再编辑。')
  }
  function render() {
    const m = selected()
    $('#eventName').value = draft.event
    $('#time').value = m.time === '待定' ? '' : m.time
    $('#bo').value = m.bo
    $('nav').replaceChildren(
      ...draft.matches.map((_, i) => {
        const btn = button('第 ' + (i + 1) + ' 场', () => {
          draft.selected = i
          edit(true)
        })
        btn.setAttribute('aria-pressed', i === draft.selected)
        return btn
      }),
    )
    for (const key of ['left', 'right', 'a', 'b']) $('#' + key).value = m[key]
    preview()
  }
  function restore() {
    draft = structuredClone(live)
    dirty = false
    notice('')
    render()
  }
  function edit(full = false) {
    dirty = true
    notice('')
    full ? render() : preview()
  }
  for (const [key, side, score] of [
    ['left', '左队', 'a'],
    ['right', '右队', 'b'],
  ]) {
    const row = node('div', 'row team')
    const name = node('label', '', side)
    const input = node('input', '')
    input.id = key
    input.required = true
    input.maxLength = 24
    input.oninput = () => {
      selected()[key] = input.value
      edit()
    }
    name.append(input)
    const count = node('div', 'counter')
    const value = node('output', '')
    value.id = score
    for (const delta of [-1, 1]) {
      const btn = button(delta < 0 ? '−' : '＋', () => {
        const m = selected()
        m[score] = Math.min((m.bo + 1) / 2, Math.max(0, m[score] + delta))
        value.value = m[score]
        edit()
      })
      btn.setAttribute('aria-label', side + (delta < 0 ? '减分' : '加分'))
      count.append(btn)
      if (delta < 0) count.append(value)
    }
    row.append(name, count)
    $('#teams').append(row)
  }
  $('#eventName').oninput = (e) => {
    draft.event = e.target.value
    edit()
  }
  $('#bo').onchange = (e) => {
    selected().bo = Number(e.target.value)
    edit()
  }
  $('#time').oninput = (e) => {
    selected().time = e.target.value || '待定'
    edit()
  }
  $('#restore').onclick = restore
  $('#add').onclick = () => {
    draft.selected = draft.matches.push({ time: '待定', left: '', right: '', bo: 3, a: 0, b: 0 }) - 1
    edit(true)
    $('#left').focus()
  }
  $('#remove').onclick = () => {
    draft.matches.splice(draft.selected, 1)
    draft.selected = Math.min(draft.selected, draft.matches.length - 1)
    edit(true)
  }
  async function update(show) {
    if (busy || !online) return
    if (show) {
      try {
        fixtures(draft)
      } catch (err) {
        notice(err.message)
        return
      }
    }
    busy = true
    $('form').inert = true
    $('#load').disabled = true
    const prior = live.revision
    const body = JSON.stringify({ ...(show ? draft : live), visible: show })
    try {
      const response = await fetch('/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
      })
      if (response.status === 409) {
        live = await response.json()
        notice('控制页已更新，请还原草稿。')
        return
      }
      if (!response.ok) return notice('请检查所有场次的队名和比分，双方不能同时获胜。')
      live = await response.json()
      if (show) restore()
      else if (draft.revision === prior) draft.revision = live.revision
      notice(show ? '画面已同步。' : '输出已隐藏，草稿保留。')
    } catch {
      notice('未收到回执，请确认连接并核对画面。')
    } finally {
      $('#load').disabled = false
      busy = false
      $('form').inert = false
      preview()
    }
  }
  // Pressing Enter in a team field must not take the draft live.
  $('form').onsubmit = (e) => e.preventDefault()
  $('#send').onclick = () => update(true)
  $('#save').onclick = () => {
    try {
      const file = new Blob([saveFile(draft)], { type: 'application/json' })
      const link = node('a', '')
      link.href = URL.createObjectURL(file)
      link.download = 'tournament-schedule.json'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
      notice('已生成赛程文件，未改变输出。')
    } catch (err) {
      notice(err.message)
    }
  }
  $('#load').onclick = () => $('#file').click()
  $('#file').onchange = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file || busy) return
    try {
      if (file.size > 16384) throw Error('文件超过 16 KiB，请选择 Lite 赛程文件。')
      const imported = loadFile(await file.text())
      if (busy || (dirty && !confirm('导入会替换当前草稿，继续吗？'))) return
      draft = { ...live, ...imported }
      edit(true)
      notice('已载入草稿。核对所有场次后再更新输出。')
    } catch (err) {
      notice(err.message)
    }
  }
  $('#hide').onclick = () => update(false)
  for (const [name, route, list] of [
    ['比分条', '/obs/live-info', false],
    ['赛程表', '/obs/schedule1', true],
  ]) {
    const row = node('div', 'source')
    const url = location.origin + route
    const view = button(name, () => {
      schedule = list
      for (const child of $('#sources').children) child.classList.toggle('active', child === row)
      preview()
    })
    const link = node('a', '', url)
    link.href = route
    link.target = '_blank'
    link.rel = 'noopener'
    const copy = button('复制', async () => {
      try {
        await navigator.clipboard.writeText(url)
        copy.textContent = '已复制'
      } catch {
        notice('请右键复制该来源的链接地址。')
      }
      setTimeout(() => {
        copy.textContent = '复制'
      }, 1800)
    })
    row.classList.toggle('active', !list)
    row.append(view, link, copy)
    $('#sources').append(row)
  }
  stream.onmessage = (e) => {
    online = true
    $('#signal').classList.remove('offline')
    $('#connecting').hidden = true
    live = JSON.parse(e.data)
    $('main').hidden = false
    $('#signal').textContent = '本机已连接'
    if (busy) return
    if (!dirty) restore()
    else preview()
  }
  stream.onerror = () => {
    online = false
    $('#signal').classList.add('offline')
    $('#signal').textContent = '重新连接中'
    $('#connecting').textContent = '连接中断，正在重试。请确认本机服务仍在运行。'
    if (draft) preview()
  }
}
