import { play } from './motion.js'
import { fixtures, saveFile, loadFile } from './schedule.js'
import { maxFile } from './production.js'
import { node, draw, views } from './graphics.js'
import { editor, button, icon } from './editor.js'
import { badge } from './art.js'

const $ = (s) => document.querySelector(s)
const route = views.find((view) => view[2] === location.pathname)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
reduced.addEventListener('change', () => {
  if (reduced.matches) {
    for (const anim of document.getAnimations()) {
      if (anim.id === 'entry') anim.cancel()
    }
  }
})
if (route) {
  const stream = new EventSource('/events')
  const target = $('#output')
  document.title = route[1] + ' · Tournament OBS'
  stream.onmessage = (e) => {
    const data = JSON.parse(e.data)
    const match = data.matches[data.selected]
    const blank =
      (route[0] === 'stats' && !(match.leftStats?.length || match.rightStats?.length)) ||
      (route[0] === 'bp' && !match.bp)
    target.hidden = !data.visible || blank
    if (target.hidden) target.replaceChildren()
    else draw(target, data, route[0])
  }
  stream.addEventListener('replay', (e) => {
    if (e.data === route[0] && !target.hidden) play(target.firstElementChild)
  })
  stream.onerror = () => {
    target.hidden = true
    target.replaceChildren()
  }
} else {
  document.body.className = 'studio'
  $('#connecting').hidden = false
  let live,
    draft,
    busy = false,
    dirty = false,
    online = false
  let view = views[0]
  const notice = (text) => {
    $('#notice').textContent = text
  }
  const panel = $('#panel')
  for (const el of document.querySelectorAll('[data-icon]')) el.prepend(icon(el.dataset.icon))
  for (const item of views) {
    const b = button(item[1], () => {
      view = item
      render()
    })
    b.prepend(icon(item[3]))
    b.dataset.view = item[0]
    $('#tabs').append(b)
  }
  function matches() {
    $('#matches').replaceChildren(
      ...draft.matches.map((m, i) => {
        const b = button('', () => {
          if (draft.selected !== i) {
            draft.selected = i
            edit(true)
          }
        })
        b.setAttribute('aria-pressed', i === draft.selected)
        b.setAttribute('aria-label', '第 ' + (i + 1) + ' 场 ' + m.left + ' 对 ' + m.right)
        b.append(node('span', 'clock', m.time))
        for (const side of ['left', 'right']) {
          const line = node('div', 'side')
          line.append(
            badge(m, side),
            node('span', '', m[side] || '待定'),
            node('b', '', m[side === 'left' ? 'a' : 'b']),
          )
          b.append(line)
        }
        return b
      }),
    )
  }
  function motionControls(missing) {
    const blocked =
      !online || busy || !live.visible || missing || dirty || live.revision !== draft.revision
    $('#try').disabled = reduced.matches
    $('#replay').disabled = blocked
    $('#cueHint').textContent = reduced.matches
      ? '本机已减少动态效果'
      : !online
        ? '等待本机连接'
        : dirty || !live.visible
          ? '同步画面后可重播到 OBS'
          : missing
            ? '本场暂无数据'
            : '仅重播' + view[1] + '来源'
  }
  reduced.onchange = () => {
    if (draft) preview()
  }
  $('#try').onclick = () => play($('#preview').firstElementChild)
  $('#replay').onclick = async () => {
    const [key, label] = view
    const revision = live.revision
    $('#replay').disabled = true
    try {
      const response = await fetch('/replay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ view: key, revision }),
      })
      if (!response.ok) return notice('未发送重播，请核对当前输出和同步状态。')
      if (view[0] === key && !dirty && live.revision === revision)
        play($('#preview').firstElementChild)
      notice('已向' + label + '来源发送重播指令。')
    } catch {
      notice('重播指令未收到回执，请检查本机连接。')
    } finally {
      preview()
    }
  }
  function preview() {
    draw($('#preview'), draft, view[0])
    const active = live.matches[live.selected]
    const missing =
      (view[0] === 'bp' && !active.bp) ||
      (view[0] === 'stats' && !(active.leftStats?.length || active.rightStats?.length))
    motionControls(missing)
    $('#status').textContent =
      (!online
        ? '连接中断'
        : live.visible
          ? missing
            ? '暂无数据 · 透明'
            : '输出开启'
          : '输出已隐藏') + (dirty ? ' · 草稿未同步' : '')
    $('#status').classList.toggle('active', live.visible && online && !missing)
    $('#hide').disabled = !online || busy || !live.visible
    $('#send').disabled = !online || busy || live.revision !== draft.revision
    $('#add').disabled = draft.matches.length >= 4
    if (draft.revision !== live.revision) notice('另一控制页已更新。可先导出草稿，再还原。')
    matches()
  }
  function render() {
    const [key, label, path] = view
    $('#title').textContent = label + '预览'
    $('#heading').textContent = {
      bp: '地图禁选',
      score: '对阵与比分',
      schedule: '编辑场次',
      stats: '选手数据',
    }[key]
    $('#url').textContent = location.origin + path
    $('#url').href = path
    for (const b of $('#tabs').children) b.setAttribute('aria-pressed', b.dataset.view === key)
    editor({
      panel,
      view: key,
      draft,
      edit,
      notice,
      remove: () => {
        if (!confirm('从草稿移除本场及其队徽、BP 和统计？')) return
        draft.matches.splice(draft.selected, 1)
        draft.selected = Math.min(draft.selected, draft.matches.length - 1)
        edit(true)
      },
    })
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
  $('#restore').onclick = restore
  $('#blank').onclick = () => {
    if (!confirm('新建空白赛程会替换当前草稿。已输出画面保持不变，继续吗？')) return
    draft = {
      ...live,
      event: '',
      selected: 0,
      matches: [{ time: '待定', left: '', right: '', bo: 3, a: 0, b: 0 }],
    }
    view = views.find((item) => item[0] === 'score')
    edit(true)
    $('#eventName').focus()
  }
  $('#add').onclick = () => {
    draft.selected =
      draft.matches.push({ time: '待定', left: '', right: '', bo: 3, a: 0, b: 0 }) - 1
    view = views.find((item) => item[0] === 'schedule')
    edit(true)
    $('#left').focus()
  }
  $('#copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText($('#url').href)
      notice('已复制来源地址。')
    } catch {
      notice('请右键复制该来源的链接地址。')
    }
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
    $('main').inert = true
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
      if (!response.ok) return notice('更新未完成，请核对本机连接和赛程文件。')
      live = await response.json()
      if (show) restore()
      else if (draft.revision === prior) draft.revision = live.revision
      notice(show ? '画面已同步。' : '输出已隐藏，草稿保留。')
    } catch {
      notice('未收到回执，请确认连接并核对画面。')
    } finally {
      $('#load').disabled = false
      busy = false
      $('main').inert = false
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
      if (file.size > maxFile) throw Error('文件超过 2 MiB，请选择 Lite 赛程文件。')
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
  // Keep persistent connections for the four overlays. Editors share the
  // browser connection pool and only download a new snapshot on revision change.
  async function refresh() {
    const previous = live?.revision
    try {
      if (busy) return
      const headers = previous ? { 'If-None-Match': '"' + previous + '"' } : {}
      const response = await fetch('/state', { headers, signal: AbortSignal.timeout(5000) })
      if (response.status !== 304 && !response.ok) throw Error()
      const next = response.status === 304 ? null : await response.json()
      if (busy || live?.revision !== previous || (online && !next)) return
      online = true
      $('#signal').classList.remove('offline')
      $('#connecting').hidden = true
      $('main').hidden = false
      $('#signal').textContent = '本机已连接'
      if (next) live = next
      if (!dirty && next) restore()
      else preview()
    } catch {
      if (busy || live?.revision !== previous) return
      online = false
      $('#signal').classList.add('offline')
      $('#signal').textContent = '重新连接中'
      $('#connecting').textContent = '连接中断，正在重试。请确认本机服务仍在运行。'
      if (draft) preview()
    } finally {
      setTimeout(refresh, 1200)
    }
  }
  refresh()
}
