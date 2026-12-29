import test from 'node:test'
import assert from 'node:assert/strict'
import { familyPlan, familySync } from '../src/cloud.js'
import { make, defaultHome } from '../src/plan.js'

const wire = (items) => familyPlan(JSON.stringify({ version: 4, layout: 'malm165', dirty: true, items }))
const plants = () => [make('plant', 'second', 380, 100), make('plant', 'second', 550, 100)]

// Model the worker's atomic compare-and-swap. A successful write returns only
// a receipt, whereas a stale write includes the full latest family layout.
function family(items = plants()) {
  const plan = wire(items)
  const rows = [{ revision: 1, plan, updated: 1, mutation: crypto.randomUUID() }]
  const latest = () => rows.at(-1)
  const request = async ({ action, base, mutation, plan }) => {
    const row = latest()
    if (action === 'read') return base < row.revision ? structuredClone(row) : { unchanged: true }
    if (action === 'version') return structuredClone(rows[base - 1])
    assert.equal(action, 'save')
    if (row.mutation === mutation) return { mutation, revision: row.revision, updated: row.updated }
    if (base !== row.revision) return { ...structuredClone(row), conflict: true }
    const receipt = { mutation, revision: base + 1, updated: base + 1 }
    rows.push({ ...receipt, plan: structuredClone(plan) })
    return receipt
  }
  function client(initial = { base: 1, plan: structuredClone(plan), updated: 1 }, send = request) {
    const log = {}
    const sync = familySync({
      initial,
      request: send,
      status: () => {},
      available: () => true,
      cache: (row) => (log.cache = structuredClone(row)),
      apply: (next) => (log.applied = structuredClone(next)),
    })
    const edit = (change) => {
      const draft = structuredClone(log.cache?.plan ?? initial.plan)
      change(draft.items)
      sync.edit(draft)
    }
    return { sync, edit, log }
  }
  return { client, latest, request }
}

test('edits to two rooms survive simultaneous saves and reach both screens', async () => {
  const { client, latest } = family(defaultHome())
  const a = client(),
    b = client()
  a.edit((items) => (items.find((i) => i.key === 'pax46').name = 'Wardrobe'))
  b.edit((items) => (items.find((i) => i.model === 'cfdrawer').h = 90))
  await Promise.all([a.sync.sync(), b.sync.sync()])
  await a.sync.sync()
  assert.equal(latest().revision, 3)
  assert.equal(latest().plan.items.find((i) => i.key === 'pax46').name, 'Wardrobe')
  assert.equal(latest().plan.items.find((i) => i.model === 'cfdrawer').h, 90)
  for (const { sync, log } of [a, b]) {
    assert.equal(sync.phase, 'saved')
    assert.equal(sync.pending, false)
    assert.deepEqual(log.cache.plan, latest().plan)
    assert.deepEqual(log.applied, latest().plan)
  }
})

test('identical products retain separate identities even after deleting the first one', async () => {
  const { client, latest } = family()
  const [first, second] = latest().plan.items
  assert.notEqual(first.uid, second.uid)
  const a = client(),
    b = client()
  a.edit((items) => items.shift())
  b.edit((items) => (items[1].x = 460))
  await a.sync.sync()
  await b.sync.sync()
  assert.equal(b.sync.phase, 'saved')
  assert.deepEqual(latest().plan.items, [{ ...second, x: 460 }])
})

test('a move and a finish change on the same piece are compatible', async () => {
  const { client, latest } = family()
  const a = client(),
    b = client()
  a.edit(([plant]) => (plant.x = 406))
  b.edit(([plant]) => (plant.color = '#ffffee'))
  await a.sync.sync()
  await b.sync.sync()
  const [merged] = latest().plan.items
  assert.equal(merged.x, 406)
  assert.equal(merged.color, '#ffffee')
})

test('two different destinations for the same piece wait for an explicit decision', async () => {
  const { client, latest } = family()
  const a = client(),
    b = client()
  a.edit(([plant]) => (plant.x = 410))
  b.edit(([plant]) => (plant.x = 430))
  await a.sync.sync()
  await b.sync.sync()
  assert.equal(b.sync.phase, 'conflict')
  assert.equal(b.log.cache.plan.items[0].x, 430)
  assert.equal(latest().plan.items[0].x, 410)
  await b.sync.resolve(false)
  assert.equal(b.sync.pending, false)
  assert.equal(b.log.applied.items[0].x, 410)
})

test('individually valid moves to overlapping positions never silently park a piece', async () => {
  const { client, latest } = family()
  const a = client(),
    b = client()
  a.edit(([plant]) => (plant.x = 453))
  b.edit((items) => (items[1].x = 470))
  await a.sync.sync()
  await b.sync.sync()
  assert.equal(b.sync.phase, 'conflict')
  assert.equal(latest().revision, 2)
  assert.deepEqual(
    latest().plan.items.map((i) => i.x),
    [453, 550],
  )
  assert.equal(b.log.cache.plan.items[1].x, 470)
})

test('both additions survive when a concurrent edit also removes another piece', async () => {
  const { client, latest } = family()
  const a = client(),
    b = client()
  const [left, right] = wire([make('stool', 'second', 404, 210), make('stool', 'second', 500, 210)]).items
  const remaining = latest().plan.items[1]
  a.edit((items) => items.splice(0, 1, left))
  b.edit((items) => items.push(right))
  await a.sync.sync()
  await b.sync.sync()
  assert.equal(latest().plan.items.length, 3)
  for (const item of [left, right, remaining]) assert.ok(latest().plan.items.some((i) => i.uid === item.uid))
})

test('deleting a piece while another person edits it requires review', async () => {
  const { client, latest } = family()
  const a = client(),
    b = client()
  a.edit((items) => items.pop())
  b.edit((items) => (items[1].name = 'Fern'))
  await a.sync.sync()
  await b.sync.sync()
  assert.equal(b.sync.phase, 'conflict')
  assert.equal(latest().plan.items.length, 1)
  assert.equal(b.log.cache.plan.items[1].name, 'Fern')
})

test('a cached offline draft still has a common ancestor after reloading', async () => {
  const { client, latest } = family()
  const a = client(),
    b = client(undefined, async () => {
      throw Error('offline')
    })
  b.edit((items) => (items[1].x = 510))
  await b.sync.sync()
  assert.equal(b.sync.phase, 'offline')
  a.edit(([plant]) => (plant.x = 420))
  await a.sync.sync()
  const reopened = client(b.log.cache)
  await reopened.sync.sync()
  assert.equal(reopened.sync.phase, 'saved')
  assert.deepEqual(
    latest().plan.items.map((i) => i.x),
    [420, 510],
  )
})

test('an edit created during a poll merges with the returned revision', async () => {
  const { client, latest } = family()
  const a = client(),
    b = client()
  a.edit(([plant]) => (plant.x = 405))
  await a.sync.sync()
  const reading = b.sync.sync()
  b.edit((items) => (items[1].x = 530))
  await reading
  await b.sync.sync()
  assert.equal(b.sync.phase, 'saved')
  assert.deepEqual(
    latest().plan.items.map((i) => i.x),
    [405, 530],
  )
})

test('a newer local edit survives a lost acknowledgement without duplicating the original addition', async () => {
  const { client, latest, request } = family()
  const a = client(undefined, async (message) => {
    await request(message)
    throw Error('lost acknowledgement')
  })
  a.edit((items) => items.push(...wire([make('stool', 'second', 450, 210)]).items))
  const uploading = a.sync.sync()
  a.edit((items) => (items.at(-1).x = 470))
  await uploading
  const reopened = client(a.log.cache)
  await reopened.sync.sync()
  await reopened.sync.sync()
  assert.equal(reopened.sync.phase, 'saved')
  assert.equal(latest().revision, 3)
  assert.deepEqual(
    latest().plan.items.map((i) => i.x),
    [380, 550, 470],
  )
})

test('a retry after a lost receipt respects a subsequent family deletion', async () => {
  const { client, latest, request } = family()
  const a = client(undefined, async (message) => {
    await request(message)
    throw Error('lost receipt')
  })
  a.edit((items) => items.push(...wire([make('stool', 'second', 450, 210)]).items))
  await a.sync.sync()
  const b = client()
  await b.sync.sync()
  b.edit((items) => items.pop())
  await b.sync.sync()
  assert.equal(latest().revision, 3)
  const reopened = client(a.log.cache)
  await reopened.sync.sync()
  assert.equal(reopened.sync.phase, 'saved')
  assert.equal(latest().revision, 3)
  assert.equal(reopened.log.cache.plan.items.length, 2)
})
