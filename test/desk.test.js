import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createDesk } from '../server.js'

async function setup(t) {
  const server = createDesk().listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => {
    server.close()
    server.closeAllConnections()
  })
  const origin = 'http://127.0.0.1:' + server.address().port
  const get = (path) => fetch(origin + path)
  const post = (data) =>
    fetch(origin + '/state', {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json' },
      body: JSON.stringify(data),
    })
  return { get, post, state: await (await get('/state')).json() }
}

test('hidden by default, five local pages', async (t) => {
  const { get, state } = await setup(t)
  assert.equal(state.visible, false)
  for (const path of ['/admin', '/obs/live-info', '/obs/schedule1', '/obs/bp', '/obs/postmatch'])
    assert.equal((await get(path)).status, 200)
})

test('an older editor cannot replace a newer program', async (t) => {
  const { post, get, state } = await setup(t)
  assert.equal((await post({ ...state, visible: true })).status, 200)
  assert.equal((await post(state)).status, 409)
  assert.equal((await (await get('/state')).json()).visible, true)
})

test('invalid scores, schedule size and dates leave the last frame intact', async (t) => {
  const { post, get, state } = await setup(t)
  for (const values of [
    { a: 3 },
    { a: 2, b: 2 },
    { time: '25:00' },
    { bo: 2 },
    { left: ' ' },
    { a: -1 },
  ]) {
    const input = structuredClone(state)
    Object.assign(input.matches[0], values)
    assert.equal((await post(input)).status, 400)
  }
  for (const matches of [[], [...state.matches, state.matches[0]]])
    assert.equal((await post({ ...state, matches })).status, 400)
  assert.deepEqual(await (await get('/state')).json(), state)
})

test('new browser sources immediately receive the latest program and subsequent hides', async (t) => {
  const { get, post, state } = await setup(t)
  const next = await (await post({ ...state, selected: 1, visible: true })).json()
  const reader = (await get('/events')).body.pipeThrough(new TextDecoderStream()).getReader()
  const frame = async () => JSON.parse((await reader.read()).value.slice(6))
  assert.deepEqual(await frame(), next)
  await post({ ...next, visible: false })
  assert.equal((await frame()).visible, false)
  await reader.cancel()
})

test('a restarted desk does not accept the previous program revision', async (t) => {
  const before = await setup(t)
  const after = await setup(t)
  assert.equal((await after.post({ ...before.state, visible: true })).status, 409)
  assert.deepEqual(await (await after.get('/state')).json(), after.state)
})

test('a corrected score can replace a published result without changing fixtures', async (t) => {
  const { post, state } = await setup(t)
  const next = structuredClone(state)
  next.matches[0].a = 2
  next.visible = true
  const current = await (await post(next)).json()
  current.matches[0].a = 1
  const corrected = await (await post(current)).json()
  assert.equal(corrected.matches[0].a, 1)
  assert.deepEqual(corrected.matches.slice(1), state.matches.slice(1))
  assert.equal(corrected.visible, true)
})

test('editors revalidate without downloading unchanged logo data', async (t) => {
  const { get, post, state } = await setup(t)
  const initial = await get('/state')
  const headers = { 'If-None-Match': initial.headers.get('etag') }
  assert.equal(headers['If-None-Match'], '"' + state.revision + '"')
  const unchanged = await fetch(initial.url, { headers })
  assert.equal(unchanged.status, 304)
  assert.equal(await unchanged.text(), '')
  await post({ ...state, visible: true })
  const changed = await fetch(initial.url, { headers })
  assert.equal(changed.status, 200)
  assert.equal((await changed.json()).visible, true)
})

test('replay cues target one source, never change the snapshot and do not repeat on reconnect', async (t) => {
  const { get, post, state } = await setup(t)
  const origin = new URL((await get('/state')).url).origin
  const replay = (revision, view, from = origin) =>
    fetch(origin + '/replay', {
      method: 'POST',
      headers: { origin: from, 'content-type': 'application/json' },
      body: JSON.stringify({ revision, view }),
    })
  assert.equal((await replay(state.revision, 'bp')).status, 422)
  const current = await (await post({ ...state, visible: true })).json()
  assert.equal((await replay(state.revision, 'bp')).status, 409)
  assert.equal((await replay(current.revision, 'bp', 'http://example.org')).status, 403)
  assert.equal((await replay(current.revision, 'invalid')).status, 400)
  const listen = async () =>
    (await get('/events')).body.pipeThrough(new TextDecoderStream()).getReader()
  const reader = await listen()
  await reader.read()
  for (const view of ['bp', 'score', 'schedule', 'stats']) {
    assert.equal((await replay(current.revision, view)).status, 200)
    assert.equal((await reader.read()).value, 'event: replay\ndata: ' + view + '\n\n')
  }
  await reader.cancel()
  const fresh = await listen()
  assert.deepEqual(JSON.parse((await fresh.read()).value.slice(6)), current)
  await fresh.cancel()
  const blank = await (await post({ ...current, selected: 1 })).json()
  for (const view of ['bp', 'stats']) assert.equal((await replay(blank.revision, view)).status, 422)
})
