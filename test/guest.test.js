import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { readTour } from '../src/guest-data.js'
import { make } from '../src/plan.js'

const item = make('desk', 'second', 418, 84, 0, {
  model: 'cfdrawer',
  name: 'Private name',
  url: 'https://example.com',
})
const payload = (piece = item) => ({ revision: 12, plan: { layout: 'malm165', items: [piece] } })
const read = (body) => async () => Response.json(body)
test('tour reads only the public projection, without credentials, invites or cache', async () => {
  const result = await readTour(null, async (url, options) => {
    assert.equal(url, '/api/view')
    assert.equal(options.method, 'GET')
    assert.equal(options.cache, 'no-store')
    assert.equal(options.credentials, 'omit')
    assert.equal(options.redirect, 'error')
    assert.equal(options.body, undefined)
    return Response.json(payload())
  })
  const [desk] = result.items
  assert.equal(desk.model, 'cfdrawer')
  assert.notEqual(desk.id, item.id)
  assert.notEqual(desk.name, item.name)
  assert.equal(desk.url, undefined)
  assert.equal(
    await readTour(12, async (url) => {
      assert.equal(url, '/api/view?since=12')
      return Response.json({ unchanged: true })
    }),
    null,
  )
  assert.equal(await readTour(13, read(payload())), null)
  assert.equal((await readTour(11, read(payload()))).revision, 12)
})
test('bad visitor data never falls back to a local or editable plan', async () => {
  for (const bad of [
    { key: 'constructor' },
    { room: 'all' },
    { color: '<img>' },
    { w: -1 },
    { r: 37 },
    { x: 5001 },
    { hidden: true },
    { parked: true },
  ]) {
    await assert.rejects(readTour(null, read(payload({ ...item, ...bad }))))
  }
  await assert.rejects(readTour(null, read({ unchanged: true })))
  await assert.rejects(readTour(null, async () => new Response('', { status: 503 })))
})
test('tour bundle excludes the editor and all session and sync clients', async () => {
  const out = await build({ entryPoints: ['src/guest.js'], bundle: true, write: false, metafile: true })
  for (const module of ['main', 'family-ui', 'cloud', 'coedit']) {
    assert.ok(!out.metafile.inputs['src/' + module + '.js'])
  }
  const source = out.outputFiles[0].text
  assert.match(source, /\/api\/view/)
  assert.doesNotMatch(source, /\/api\/sync|github\.io\/skyline-kuchai|skyline-kuchai-last-family/)
})
