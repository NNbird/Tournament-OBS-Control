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

test('hidden by default, three local pages', async (t) => {
  const { get, state } = await setup(t)
  assert.equal(state.visible, false)
  for (const path of ['/admin', '/obs/live-info', '/obs/schedule1'])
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
