import assert from 'node:assert/strict'
import test from 'node:test'
import { familyPlan, rebaseStack } from '../src/cloud.js'
import { identify, mergePlans, sameLayout } from '../src/coedit.js'
import { readTour } from '../src/guest-data.js'
import { make } from '../src/plan.js'
import { changeDesign, fittedRoom, headboardRoom, packDesign, restoreDesign } from '../src/room-design.js'

const snapshot = (plan) => familyPlan(JSON.stringify(plan))
function home() {
  const items = [make('plant', 'second', 400, 100)]
  return snapshot({
    version: 4,
    layout: 'malm165',
    dirty: false,
    items,
    builtins: fittedRoom(items),
    builtins2: headboardRoom(items),
  })
}

test('an old family snapshot has no synthetic saved variants, and each legacy ID range is independent', () => {
  const initial = home()
  const old = { version: 4, layout: 'malm165', dirty: false, items: initial.items }
  assert.deepEqual(snapshot(old), old)
  assert.equal(sameLayout(initial, { ...old, builtins: initial.builtins }), false)
  const legacy = { items: [{}], builtins: [{}], builtins2: [{}] }
  const identified = identify(legacy, 20)
  assert.deepEqual(identified, identify(legacy, 20))
  assert.equal(new Set(Object.values(identified).map(([piece]) => piece.uid)).size, 3)
})

test('switching through all three rooms keeps each edit in its own design after a guest refresh', async () => {
  const initial = home()
  const guest = (plan) => readTour(null, async () => Response.json({ revision: 10, plan }))
  const first = await guest(initial)
  const state = { renovated: 'v2' }
  restoreDesign(state, first.items, first.builtins, first.builtins2)
  const bed = () => state.items.find((i) => i.key === 'queen')
  assert.equal(bed().r, 90)
  bed().color = '#728069'
  changeDesign(state, true)
  assert.equal(bed().r, 270)
  bed().color = '#803920'
  changeDesign(state, false)
  assert.deepEqual(
    state.items.map((i) => i.key),
    ['plant'],
  )
  state.items[0].color = '#525551'
  const next = await guest(snapshot({ ...initial, ...packDesign(state) }))
  const reloaded = { renovated: true }
  restoreDesign(reloaded, next.items, next.builtins, next.builtins2)
  assert.equal(reloaded.items.find((i) => i.key === 'queen').color, '#803920')
  changeDesign(reloaded, 'v2')
  assert.equal(reloaded.items.find((i) => i.key === 'queen').color, '#728069')
  changeDesign(reloaded, false)
  assert.equal(reloaded.items[0].color, '#525551')
})

test('concurrent first edits to the headboard design combine against its common seed', () => {
  const a = home()
  const b = structuredClone(a)
  const { builtins2, ...initial } = structuredClone(a)
  a.builtins2[0].color = '#383939'
  b.builtins2[1].color = '#f3cca1'
  b.builtins[1].color = '#cdeac9'
  const combined = mergePlans(initial, a, b)
  assert.ok(combined.plan, combined.issue)
  assert.equal(combined.plan.builtins2[0].color, a.builtins2[0].color)
  assert.equal(combined.plan.builtins2[1].color, b.builtins2[1].color)
  assert.deepEqual(combined.plan.builtins, b.builtins)
  assert.notDeepEqual(combined.plan.builtins2, builtins2)
})

test('choosing either side of a 2.0 conflict retains unrelated original and fitted edits', () => {
  const original = home()
  const a = structuredClone(original)
  const b = structuredClone(original)
  a.items[0].name = 'A'
  a.builtins2[1].color = '#307150'
  b.builtins[1].color = '#566f42'
  b.builtins2[1].color = '#f19812'
  const result = mergePlans(original, a, b)
  assert.match(result.issue, /装修版 2\.0/)
  for (const plan of [result.ours, result.theirs]) {
    assert.deepEqual(plan.items, a.items)
    assert.deepEqual(plan.builtins, b.builtins)
  }
  assert.deepEqual(result.ours.builtins2, a.builtins2)
  assert.deepEqual(result.theirs.builtins2, b.builtins2)
})

test('undo in 2.0 keeps a remote first-layout change, including when a legacy tab omits 2.0', () => {
  const initial = home()
  const local = structuredClone(initial)
  local.builtins2[0].name = 'Edited in the second design'
  const remote = structuredClone(initial)
  delete remote.builtins2
  remote.builtins[3].name = 'Other design'
  const { plan } = mergePlans(initial, local, remote)
  assert.deepEqual(plan.builtins2, local.builtins2)
  const [past] = rebaseStack([JSON.stringify(initial)], local, plan)
  assert.deepEqual(JSON.parse(past).builtins2, initial.builtins2)
  assert.deepEqual(JSON.parse(past).builtins, remote.builtins)
  const cleared = mergePlans(initial, { ...initial, builtins2: [] }, remote)
  assert.deepEqual(cleared.plan.builtins2, [])
})

test('the visitor receives only allowlisted 2.0 render details, and every guest ID is unique', async () => {
  const details = [
    'Fitted · headboard',
    'Fitted · low wardrobe',
    'Fitted · head loft',
    'Fitted · angled desk',
    'Private detail',
  ]
  const items = details.map((detail) =>
    make('custom', 'second', 400, 100, 0, {
      detail,
      name: 'Private name',
      url: 'https://www.ikea.com/my/en/p/test-12345678/',
      showStorage: true,
      slideOpen: 1,
    }),
  )
  const data = snapshot({ ...home(), builtins2: items })
  assert.equal(data.builtins2[0].uid, items[0].id)
  assert.equal(data.builtins2[0].url, items[0].url)
  assert.equal(data.builtins2[0].slideOpen, undefined)
  assert.equal(data.builtins2[0].showStorage, undefined)
  const read = (plan) => readTour(null, async () => Response.json({ revision: 42, plan }))
  const guest = await read(data)
  const all = [...guest.items, ...guest.builtins, ...guest.builtins2]
  assert.equal(new Set(all.map((item) => item.id)).size, all.length)
  assert.deepEqual(
    guest.builtins2.slice(0, -1).map((i) => i.detail),
    details.slice(0, -1),
  )
  assert.doesNotMatch(JSON.stringify(guest.builtins2), /Private|https:|uid|slideOpen|showStorage/)
  for (const builtins2 of [null, {}, [null], [{ ...items[0], room: 'master' }], Array(303).fill(items[0])])
    await assert.rejects(read({ ...data, builtins2 }), /Invalid room/)
})
