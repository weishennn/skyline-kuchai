import test from 'node:test'
import assert from 'node:assert/strict'
import { familyPlan, rebaseStack } from '../src/cloud.js'
import { identify, mergePlans, sameLayout } from '../src/coedit.js'
import { readTour } from '../src/guest-data.js'
import { make } from '../src/plan.js'
import {
  changeDesign,
  fittedRoom,
  headboardRoom,
  packDesign,
  partOf,
  restoreDesign,
  threeFootRoom,
} from '../src/room-design.js'

const wire = (data) => familyPlan(JSON.stringify({ version: 4, layout: 'malm165', dirty: false, ...data }))
const visitor = (plan) => readTour(null, async () => Response.json({ revision: 129, plan }))
const wardrobe = (items) => items.find((item) => ['entryRobe', 'lowRobe'].includes(partOf(item)))
const chair = (items) => items.find((item) => item.key === 'duov3')
function home() {
  const items = [make('plant', 'second', 400, 100)]
  return wire({
    items,
    builtins: fittedRoom(items),
    builtins2: headboardRoom(items),
    builtins3: threeFootRoom(items),
  })
}

test('3.0 stays optional and uses its own stable identity range for old snapshots', () => {
  const all = home()
  const { builtins3, ...legacy } = all
  assert.deepEqual(wire(legacy), legacy)
  assert.equal(sameLayout(legacy, all), false)
  assert.equal(sameLayout(all, structuredClone(all)), true)
  const legacyIds = { items: [{}], builtins: [{}], builtins2: [{}], builtins3: [{}, {}] }
  const generated = identify(legacyIds, 29)
  assert.deepEqual(generated, identify(legacyIds, 29))
  assert.equal(
    new Set(
      Object.values(generated)
        .flat()
        .map((i) => i.uid),
    ).size,
    5,
  )
  assert.equal(
    new Set([all.items, all.builtins, all.builtins2, builtins3].flat().map((i) => i.uid)).size,
    all.items.length + all.builtins.length + all.builtins2.length + builtins3.length,
  )
})

test('a first 3.0 chair edit merges with another 3.0 edit and edits in the two older rooms', () => {
  const local = home()
  const remote = structuredClone(local)
  const original = structuredClone(local)
  delete original.builtins3
  chair(local.builtins3).z -= 2
  wardrobe(remote.builtins3).color = '#9e704a'
  remote.builtins[0].color = '#dde4ec'
  wardrobe(local.builtins2).color = '#e1c699'
  const result = mergePlans(original, local, remote)
  assert.ok(result.plan, result.issue)
  assert.equal(chair(result.plan.builtins3).z, chair(local.builtins3).z)
  assert.equal(wardrobe(result.plan.builtins3).color, '#9e704a')
  assert.deepEqual(result.plan.builtins, remote.builtins)
  assert.deepEqual(result.plan.builtins2, local.builtins2)
  assert.deepEqual(result.plan.items, original.items)
})

test('legacy saves, undo, and deliberate empty 3.0 lists are distinct', () => {
  const initial = home()
  const ours = structuredClone(initial)
  wardrobe(ours.builtins3).color = '#996644'
  const oldTab = structuredClone(initial)
  delete oldTab.builtins3
  oldTab.builtins2[0].name = 'Saved from earlier version'
  const merged = mergePlans(initial, ours, oldTab)
  assert.ok(merged.plan, merged.issue)
  assert.deepEqual(merged.plan.builtins3, ours.builtins3)
  const [undo] = rebaseStack([JSON.stringify(initial)], ours, merged.plan)
  assert.deepEqual(JSON.parse(undo).builtins3, initial.builtins3)
  assert.deepEqual(JSON.parse(undo).builtins2, oldTab.builtins2)
  const cleared = mergePlans(initial, { ...initial, builtins3: [] }, oldTab)
  assert.deepEqual(cleared.plan.builtins3, [])
  assert.deepEqual(cleared.plan.builtins, initial.builtins)
})

test('a disputed 3.0 finish keeps unrelated 2.0 and original edits on either resolution', () => {
  const base = home()
  const left = structuredClone(base)
  const right = structuredClone(base)
  wardrobe(left.builtins3).color = '#443322'
  wardrobe(right.builtins3).color = '#ffeedd'
  left.items[0].color = '#2288a0'
  right.builtins2[0].color = '#dddddd'
  const conflict = mergePlans(base, left, right)
  assert.match(conflict.issue, /装修版 3\.0/)
  assert.deepEqual(conflict.ours.builtins3, left.builtins3)
  assert.deepEqual(conflict.theirs.builtins3, right.builtins3)
  for (const resolution of [conflict.ours, conflict.theirs]) {
    assert.deepEqual(resolution.items, left.items)
    assert.deepEqual(resolution.builtins2, right.builtins2)
  }
})

test('all four designs survive a guest reload without exposing private fields or chair previews', async () => {
  const start = home()
  const v3 = start.builtins3
  const chairRaw = chair(v3)
  chairRaw.name = 'Private label'
  chairRaw.detail = 'Private detail'
  chairRaw.showStorage = true
  wardrobe(v3).slideOpen = 1
  const sanitized = wire(start)
  assert.equal(chair(sanitized.builtins3).showStorage, undefined)
  assert.equal(wardrobe(sanitized.builtins3).slideOpen, undefined)
  const guest = await visitor(sanitized)
  assert.doesNotMatch(JSON.stringify(guest.builtins3), /Private|https:|uid|slideOpen|showStorage/)
  assert.equal(wardrobe(guest.builtins3).w, 91.44)
  const state = { renovated: 'v3' }
  restoreDesign(state, guest.items, guest.builtins, guest.builtins2, guest.builtins3)
  assert.equal(chair(state.items).z, chairRaw.z)
  wardrobe(state.items).color = '#807060'
  changeDesign(state, 'v2')
  assert.equal(wardrobe(state.items).w, 68)
  changeDesign(state, true)
  assert.ok(state.items.some((i) => partOf(i) === 'robe'))
  changeDesign(state, false)
  assert.deepEqual(state.items, guest.items)
  const next = await visitor(wire(packDesign(state)))
  assert.equal(wardrobe(next.builtins3).color, '#807060')
  assert.deepEqual(next.builtins2, guest.builtins2)
  assert.deepEqual(next.builtins, guest.builtins)
  for (const builtins3 of [null, {}, [{ ...chairRaw, room: 'master' }], [null], Array(303).fill(chairRaw)]) {
    await assert.rejects(visitor({ ...start, builtins3 }), /Invalid room/)
  }
})
