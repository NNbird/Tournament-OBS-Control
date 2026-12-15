import { fixtures } from './web/schedule.js'
import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const host = '127.0.0.1'
const files = new Map()
for (const [file, type, routes] of [
  ['index.html', 'text/html', ['/', '/admin', '/obs/live-info', '/obs/schedule1']],
  ['schedule.js', 'text/javascript', ['/schedule.js']],
  ['app.js', 'text/javascript', ['/app.js']],
  ['style.css', 'text/css', ['/style.css']],
]) {
  const bytes = readFileSync(new URL('./web/' + file, import.meta.url))
  for (const route of routes) files.set(route, [type, bytes])
}

function sample() {
  return {
    revision: randomUUID(),
    visible: false,
    selected: 0,
    event: '校园邀请赛 · 八强赛',
    matches: [
      ['13:00', 'ORBIT', 'RELAY'],
      ['15:30', '北岸', '微光'],
      ['18:00', 'NOVA', 'FIELD'],
      ['待定', '星港', '晨雾'],
    ].map(([time, left, right]) => ({ time, left, right, bo: 3, a: 0, b: 0 })),
  }
}

export function createDesk() {
  let state = sample()
  const listeners = new Set()
  const frame = () => 'data: ' + JSON.stringify(state) + '\n\n'
  return createServer(async (req, res) => {
    const authority = host + ':' + req.socket.localPort
    const reply = (status, data) => {
      res.writeHead(status, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(data))
    }
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'",
    )
    if (req.headers.host !== authority) return reply(403, 'Use the local URL')
    if (req.method === 'GET' && files.has(req.url)) {
      const [type, bytes] = files.get(req.url)
      res.writeHead(200, { 'Content-Type': type + '; charset=utf-8' })
      return res.end(bytes)
    }
    if (req.method === 'GET' && req.url === '/events') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream' })
      res.write(frame())
      listeners.add(res)
      const timer = setInterval(() => res.write(': ping\n\n'), 15000)
      res.on('close', () => {
        clearInterval(timer)
        listeners.delete(res)
      })
      return
    }
    if (req.url !== '/state') return reply(404, 'Not found')
    if (req.method === 'GET') return reply(200, state)
    if (req.method !== 'POST') return reply(405, 'Method not allowed')
    if (
      req.headers.origin !== 'http://' + authority ||
      req.headers['content-type'] !== 'application/json'
    )
      return reply(403, 'Local desk only')
    try {
      const chunks = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        if (size > 8192) return reply(413, 'Too large')
        chunks.push(chunk)
      }
      const data = JSON.parse(Buffer.concat(chunks).toString())
      if (data.revision !== state.revision) return reply(409, state)
      if (typeof data.visible !== 'boolean') return reply(400, 'Invalid visibility')
      state = { ...fixtures(data), visible: data.visible, revision: randomUUID() }
    } catch {
      return reply(400, 'Invalid match data')
    }
    for (const listener of listeners) listener.write(frame())
    reply(200, state)
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const desk = createDesk()
  desk.on('error', (err) => {
    console.error(err.code === 'EADDRINUSE' ? '端口已占用，请换一个端口。' : err.message)
    process.exitCode = 1
  })
  const port = Number(process.env.PORT ?? 4317)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    console.error('PORT 必须是 1 到 65535 的整数。')
    process.exitCode = 1
  } else
    desk.listen(port, host, () => {
      console.log('Tournament OBS Control  http://' + host + ':' + desk.address().port + '/admin')
    })
}
