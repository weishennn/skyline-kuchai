import test from 'node:test'
import assert from 'node:assert/strict'
import { preset, problems, box, masterFit, make, duoListing, rects } from '../src/plan.js'
import { bedSwap, masterGap, safeItems, violation } from '../src/placement.js'
import { isWalkable, moveWalker } from '../src/walk.js'
import { familyAPI, familyConnection, familyPlan, familySync } from '../src/cloud.js'
import { familyCache } from '../src/family-ui.js'

test('MALM 165 uses the fixed L and requested seven pieces with ten cm to spare along the window', () => {
  const items = preset('malm165')
  assert.deepEqual(rects('master'), [
    [10, 54, 320, 374],
    [10, 374, 210, 499],
  ])
  assert.deepEqual(masterFit(items), { width: 310, needed: 300, shortfall: 0 })
  assert.deepEqual(
    items.filter((i) => i.room === 'master').map((i) => [i.key, i.w, i.d, i.h]),
    [
      ['magnus', 150, 70, 74],
      ['regular', 70, 70, 132],
      ['magnus', 150, 70, 74],
      ['small', 70, 70, 128],
      ['malm165', 165, 210, 100],
      ['pax46', 200, 46, 236],
      ['cabinet', 121, 37, 152],
    ],
  )
  assert.deepEqual(problems(items), [])
  assert.deepEqual(safeItems(items), items)
  assert.equal(masterGap(items), 54)
  const pax = items.find((i) => i.key === 'pax46')
  Object.assign(pax, make('pax', 'master', 43, pax.z, pax.r))
  assert.equal(masterGap(items), 34)
  assert.deepEqual(problems(items), [])
  const bed = items.find((i) => i.key === 'malm165')
  const { fit } = bedSwap(bed, items, 'malm165')
  assert.equal(fit.key, 'queen')
  assert.deepEqual(box(fit), [115, 217, 320, 373])
})
test('a 44 cm walker can reach both tucked chairs from the foyer, but cannot pass behind them in use', () => {
  const items = preset('malm165'),
    chairs = items.filter((i) => i.room === 'master' && i.form === 'chair')
  const [left, top] = box(items.find((i) => i.key === 'malm165'))
  assert.equal(left - box(items.find((i) => i.key === 'cabinet'))[2], 62)
  assert.equal(top - box(chairs[1])[3], 47)
  let p = [845, 1005]
  for (const next of [
    [845, 815],
    [876, 815],
    [876, 445],
    [83, 445],
    [83, 184.5],
    [241, 184.5],
  ]) {
    p = moveWalker(p, next[0] - p[0], next[1] - p[1], items)
    assert.ok(Math.hypot(p[0] - next[0], p[1] - next[1]) < 0.001)
  }
  for (const chair of chairs) chair.z += 30
  assert.deepEqual(problems(items), [])
  assert.equal(top - box(chairs[1])[3], 17)
  assert.equal(isWalkable(241, 184.5, items), false)
  assert.ok(moveWalker([83, 445], 0, -260.5, items)[1] > 210)
})
test('the middle room fits a 65.5 cm Duo base at low height alongside the queen, desk and cupboard', () => {
  const items = preset('malm165').filter((i) => i.room === 'second')
  const get = (key) => items.find((i) => i.key === key)
  const c = get('duov3')
  assert.equal(c.url, duoListing)
  assert.deepEqual([c.w, c.d, c.h], [65.5, 65.5, 112])
  assert.deepEqual(box(get('cfdrawer')), [340, 56, 500, 116])
  assert.equal(box(get('queen'))[0] - box(c)[2], 7.25)
  assert.equal(box(get('slim'))[1] - box(c)[3], 33.25)
  assert.equal(violation({ ...c, z: c.z + 33 }, items), '')
  assert.ok(violation({ ...c, z: c.z + 35 }, items))
})
test('the public homepage and old bookmarks open one shared layout with a clean copy link', () => {
  const key = crypto.randomUUID()
  const home = 'https://weishennn.github.io/skyline-kuchai/'
  const first = familyConnection(home)
  assert.equal(first.url, home)
  assert.ok(!first.key)
  for (const suffix of [
    'index.html',
    '?room=master',
    '?v=previous#family=' + key,
    '?walk=second',
    '#family=' + key,
  ]) {
    assert.deepEqual(familyConnection(home + suffix, key), first)
  }
  for (const suffix of [
    '?project=local',
    '?project=previous',
    '?project=furnished',
    '?project=studio',
    '?walk=second&preview=home',
  ]) {
    assert.equal(familyConnection(home + suffix, key), null)
  }
  const mirror = familyConnection(new URL('/planner#family=' + key, first.endpoint))
  assert.equal(mirror.url, home)
  assert.equal(mirror.key, key)
  assert.equal(familyConnection('file:///planner.html', key), null)
  assert.equal(familyConnection('https://example.org/skyline-kuchai/', key), null)
})
test('the shared cache only falls back to a prior family, never an unrelated local plan', () => {
  const last = crypto.randomUUID()
  const store = new Map([
    ['skyline-malm165', 'private'],
    ['skyline-family-' + last, 'draft'],
  ])
  const cache = (previous) =>
    familyCache({ getItem: (key) => store.get(key) ?? null }, 'skyline-family-home-v1', previous)
  assert.equal(cache(undefined), null)
  assert.equal(cache(last), 'draft')
  store.set('skyline-family-home-v1', 'new')
  assert.equal(cache(last), 'new')
})
test('fresh visitors join automatically and renew a timed-out session without losing an edit', async () => {
  const connection = familyConnection('https://weishennn.github.io/skyline-kuchai/')
  let joins = 0
  const messages = []
  const request = familyAPI(connection, async (url, options) => {
    assert.equal(url, connection.endpoint)
    const message = JSON.parse(options.body)
    assert.equal(message.key, undefined)
    if (message.action === 'join') return Response.json({ session: { signature: String(++joins) } })
    if (message.action === 'save') {
      messages.push(message)
      if (message.session.signature === '1') return Response.json({ error: 'session' }, { status: 401 })
      return Response.json({ revision: 2 })
    }
    return Response.json({ revision: 1 })
  })
  await Promise.all([request({ action: 'read', base: 0 }), request({ action: 'history' })])
  assert.equal(joins, 1)
  const id = crypto.randomUUID()
  const save = await request({ action: 'save', mutation: id, base: 1 })
  assert.equal(joins, 2)
  assert.equal(save.revision, 2)
  assert.deepEqual(
    messages.map((m) => m.mutation),
    [id, id],
  )
})
test('shared snapshots include only selected shopping URLs', () => {
  const items = preset('malm165')
  items[0].url = 'https://example.org/private'
  items[1].url = 'https://shopee.com.my/product/id?tracking=testing#fragment'
  const shared = familyPlan(JSON.stringify({ version: 4, items, layout: 'malm165', dirty: true }))
  assert.equal(shared.items[0].url, undefined)
  assert.equal(shared.items[1].url, 'https://shopee.com.my/product/id')
  assert.equal(shared.items.find((i) => i.key === 'duov3').url, duoListing)
  assert.ok(shared.items.every((i) => !i.id && !i.form))
})
function server() {
  const rows = []
  async function request({ action, base, plan, mutation }) {
    const row = rows.at(-1)
    if (action === 'history') return { versions: rows.slice().reverse() }
    if (action === 'version') return rows[base - 1]
    if (action === 'read') return row && base < row.revision ? row : { unchanged: true }
    if (row?.mutation === mutation) return row
    if (base !== rows.length) return { ...row, conflict: true }
    const change = { revision: base + 1, plan, updated: Date.now(), mutation }
    rows.push(change)
    return change
  }
  return { rows, request }
}
function session(request, initial, available = () => true) {
  const log = {}
  const sync = familySync({
    initial,
    available,
    apply: (plan) => {
      log.applied = plan
    },
    status: (s) => {
      log.status = s
    },
    cache: (record) => {
      log.cached = structuredClone(record)
    },
    request,
  })
  return { log, ...{ sync } }
}
test('two clients share edits, detect stale writes, and keep the prior version recoverable', async () => {
  const { request, rows } = server()
  const a = session(request),
    b = session(request)
  a.sync.edit('first')
  a.sync.edit('tucked')
  await a.sync.sync()
  await b.sync.sync()
  assert.equal(b.log.applied, 'tucked')
  a.sync.edit('open')
  b.sync.edit('other')
  await a.sync.sync()
  await b.sync.sync()
  assert.equal(b.sync.phase, 'conflict')
  assert.equal(rows.length, 2)
  assert.equal(b.log.cached.plan, 'other')
  await b.sync.resolve(true)
  assert.equal(rows.length, 3)
  assert.equal(await a.sync.version(2), 'open')
  assert.equal((await b.sync.versions()).length, 3)
  await a.sync.sync()
  assert.equal(a.log.applied, 'other')
})
test('a saved remote edit waits during a drag and after a conflict the family copy can be selected', async () => {
  const { request } = server()
  let editing = true
  const a = session(request),
    b = session(request, undefined, () => !editing)
  a.sync.edit('new')
  await a.sync.sync()
  await b.sync.sync()
  assert.equal(b.sync.phase, 'waiting')
  assert.equal(b.log.applied, undefined)
  editing = false
  await b.sync.sync()
  assert.equal(b.log.applied, 'new')
  a.sync.edit('next')
  await a.sync.sync()
  b.sync.edit('my draft')
  await b.sync.sync()
  assert.equal(b.sync.phase, 'conflict')
  b.sync.resolve(false)
  assert.equal(b.log.applied, 'next')
  assert.equal(b.log.cached.mutation, null)
})
test('a lost response, reload and retry do not create duplicate saves', async () => {
  const { rows, request } = server()
  const offline = session(async (data) => {
    await request(data)
    throw Error('lost ack')
  })
  offline.sync.edit('desk')
  await offline.sync.sync()
  assert.equal(offline.sync.phase, 'offline')
  assert.ok(offline.log.cached.mutation)
  const back = session(request, offline.log.cached)
  await back.sync.sync()
  assert.equal(rows.length, 1)
  assert.equal(back.sync.pending, false)
  assert.equal(back.sync.phase, 'saved')
})
test('a new edit during an active upload is saved on the next revision', async () => {
  const { rows, request } = server()
  const a = session(request)
  a.sync.edit('first')
  const upload = a.sync.sync()
  a.sync.edit('second')
  await upload
  assert.equal(a.sync.pending, true)
  await a.sync.sync()
  assert.deepEqual(
    rows.map((row) => row.plan),
    ['first', 'second'],
  )
  assert.equal(a.sync.pending, false)
})
