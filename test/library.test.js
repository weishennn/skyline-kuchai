import test from 'node:test'
import assert from 'node:assert/strict'
import { choices, libraryPiece } from '../src/library.js'
import { isAC, suggestPlacement, trialPose } from '../src/placement.js'
import { box, make, types, cooling, problems } from '../src/plan.js'
import { storageGap, tryPad, pairing } from '../src/bed-pairing.js'
import { market } from '../src/shopping-ui.js'
import { familyPlan } from '../src/cloud.js'
import { readTour } from '../src/guest-data.js'
import { createAccess } from '../src/access.js'

test('independent furniture additions keep supported types and do not replace or mark existing units', () => {
  for (const id of choices) assert.ok(types.includes(libraryPiece(id, 'all').key))
  for (const id of types.filter((k) => k !== 'custom')) assert.ok(choices.includes(id), id)
  const existing = cooling()
  const original = structuredClone(existing)
  for (const room of ['living', 'master', 'second', 'third']) {
    const extra = suggestPlacement(libraryPiece('ac', room), existing)
    assert.ok(isAC(extra))
    assert.equal(extra.y, 225)
    assert.ok(!extra.gift)
    assert.deepEqual(problems([...existing, extra]), [])
    assert.ok(!existing.some((i) => i.id === extra.id))
  }
  const second = libraryPiece('ac', 'second')
  const drag = trialPose(second, 515, 64, 'second', [])
  assert.equal(drag.reason, '')
  assert.ok(
    box(drag.item)[3] === 374 ||
      box(drag.item)[0] === 338 ||
      box(drag.item)[2] === 598 ||
      box(drag.item)[2] <= 446,
  )
  assert.deepEqual(existing, original)
  assert.equal(libraryPiece('loveseat', 'all').detail, 'Two-seat sofa')
  assert.equal(libraryPiece('dryer', 'all').room, 'yard')
  assert.equal(libraryPiece('combo', 'all').key, 'washer')
  assert.match(libraryPiece('liftbed', 'second').detail, /Storage divan/)
  const tv = suggestPlacement(libraryPiece('tv', 'living'), [
    make('tvunit', 'living', 638, 246, 90, { h: 62 }),
  ])
  assert.deepEqual([tv.x, tv.z, tv.r, tv.y], [638, 246, 90, 62])
  const access = createAccess({}, false)
  assert.ok(!access.allows('addProduct') && !access.allows('library') && access.allows('liftStorage'))
  const helpers = { esc: String, thumb: () => '', roomName: String }
  assert.match(market('living', [], true, helpers), /单独添加/)
  assert.doesNotMatch(market('living', [], false, helpers), /单独添加/)
})
function tightRoom() {
  return [
    make('queen', 'second', 520, 276.5, 180, { d: 195 }),
    make('cfdrawer', 'second', 518, 84),
    make('duov3', 'second', 522.2, 146.25, 180),
    make('slim', 'second', 368, 114, 90, { w: 120, d: 60 }),
    cooling()[2],
  ]
}
test('storage frame stays in the real bed bay and leaves the chair and original shopping links intact', async () => {
  const items = tightRoom(),
    before = structuredClone(items)
  const next = tryPad(items, 'pad.second.customlift.cabana', true)
  assert.ok(!next.reason, next.reason)
  assert.equal(next.parked.length, 1)
  assert.deepEqual(box(next.bed), [443.5, 184, 596.5, 374])
  assert.equal(next.bed.h, 77)
  assert.equal(next.total, 3050)
  assert.match(storageGap(next.bed, next.items), /5 cm/)
  assert.equal(next.items.find((i) => i.form === 'chair').z, 146.25)
  assert.deepEqual(problems(next.items), [])
  next.bed.showStorage = true
  const plan = familyPlan(JSON.stringify({ items: next.items }))
  const bed = plan.items.find((i) => i.key === 'queen')
  assert.match(bed.url, /themrenovation/)
  assert.ok(!('showStorage' in bed) && !('showMattress' in bed))
  const tour = await readTour(null, async () =>
    Response.json({ revision: 21, plan: { layout: 'malm165', items: [bed] } }),
  )
  assert.equal(tour.items[0].detail, 'Storage divan · 32 cm base + 20 cm mattress')
  assert.equal(tour.items[0].url, undefined)
  assert.deepEqual(items, before)
  assert.equal(tryPad(items, 'pad.second.hn.cabana').bed.d, 190)
})
test('196 cm hydraulic option requires an explicit chair adjustment and a thick enough pad', () => {
  const items = tightRoom(),
    before = structuredClone(items)
  const pair = pairing(items, 'second', 'austex')
  assert.equal(pair.trial.overlap, 1)
  assert.equal(pair.trial.tuck, 3)
  assert.ok(tryPad(items, 'pad.second.austex.ezbeli').reason)
  assert.ok(tryPad(items, 'pad.second.austex.cabana.30').reason)
  const next = tryPad(items, 'pad.second.austex.ezbeli.30')
  assert.ok(!next.reason, next.reason)
  assert.equal(next.total, 2498)
  assert.deepEqual(box(next.bed), [443.5, 178, 596.5, 374])
  assert.match(storageGap(next.bed, next.items), /2 cm/)
  assert.deepEqual(problems(next.items), [])
  assert.deepEqual(items, before)
})
