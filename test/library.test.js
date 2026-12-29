import test from 'node:test'
import assert from 'node:assert/strict'
import { choices, libraryPiece } from '../src/library.js'
import { isAC, suggestPlacement, trialPose } from '../src/placement.js'
import { box, make, types, cooling, problems } from '../src/plan.js'
import { storageGap, tryPad, pairing, bedInfo, deliveredPair, surfaceHeight } from '../src/bed-pairing.js'
import { drawerCheck, drawerNotice, preferredDrawers, drawerDetail } from '../src/drawer-bed.js'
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
  const standalone = libraryPiece('drawerbed', 'all')
  assert.equal(standalone.room, 'second')
  assert.equal(bedInfo(standalone).listed.frame, 'calista')
  assert.equal(standalone.mattress, undefined)
  assert.deepEqual([standalone.w, standalone.d, standalone.h], [157, 193, 64.5])
  const switched = { ...standalone, detail: drawerDetail(standalone, -1) }
  assert.match(switched.detail, /Drawer L divan/)
  assert.equal(drawerDetail(switched, 1), standalone.detail)
  assert.equal(bedInfo(switched).base, 26.5)
  assert.ok(!createAccess({}, false).allows('swapDrawers'))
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
test('budget pairs include delivery, preserve the current room and warn about drawer travel', async () => {
  const items = tightRoom()
  const original = structuredClone(items)
  for (const [code, surface, itemsPrice, delivery, total, left] of [
    ['plush', 39.5, 799, 67.5, 866.5, 133.5],
    ['magic6', 41.7, 639.99, 99.3, 739.29, 260.71],
    ['spring8', 46.8, 799.99, 83.4, 883.39, 116.61],
  ]) {
    const preview = tryPad(items, 'pad.second.calista.' + code, true)
    assert.ok(!preview.reason, preview.reason)
    const { bed, mattress } = preview
    assert.equal(preview.parked.length, 1)
    assert.deepEqual(box(bed), [441, 181, 598, 374])
    assert.deepEqual(problems(preview.items), [])
    assert.equal(surfaceHeight(bed, mattress), surface)
    assert.equal(bedInfo(bed).base, 26.5)
    assert.equal(preview.total, itemsPrice)
    assert.deepEqual(deliveredPair(bedInfo(bed).listed, mattress), {
      items: itemsPrice,
      delivery,
      total,
      left,
    })
    assert.match(storageGap(bed, preview.items), /2 cm/)
    const check = drawerCheck(bed, preview.items)
    assert.equal(check.side, '左')
    assert.equal(check.free, 103)
    assert.equal(check.remaining, 57)
    assert.equal(check.door, '床头')
    assert.ok(check.canOpen)
    assert.deepEqual(
      check.trays.map((t) => box(t.box)),
      [
        [395, 278, 441, 372],
        [395, 183, 441, 277],
      ],
    )
    assert.match(drawerNotice(check), /床头抽屉会挡房门/)
    assert.equal(drawerCheck(bed, preview.items, -1).canOpen, false)
    const secondPad = tryPad(preview.items, 'pad.second.calista.plush')
    assert.equal(secondPad.parked.length, 0)
    assert.equal(secondPad.bed.id, bed.id)
    assert.equal(secondPad.bed.url, bed.url)
    bed.showStorage = true
    const plan = familyPlan(JSON.stringify({ items: preview.items }))
    const saved = plan.items.find((i) => i.key === 'queen')
    assert.match(saved.url, /calista-queen/)
    assert.equal(saved.mattress, code)
    assert.ok(!('showMattress' in saved) && !('showStorage' in saved))
    const tour = await readTour(null, async () =>
      Response.json({ revision: 22, plan: { layout: 'malm165', items: [saved] } }),
    )
    assert.equal(tour.items[0].detail, bed.detail)
    assert.equal(tour.items[0].url, undefined)
  }
  assert.deepEqual(items, original)
  const markup = market('mattress.second.calista', items, false, {
    esc: String,
    thumb: () => '',
    roomName: String,
  })
  for (const match of [
    'RM 739.29',
    'RM 866.50',
    'RM 883.39',
    'RM 133.50',
    '床尾最近净距 2 cm',
    '床头抽屉会挡房门',
  ])
    assert.ok(markup.includes(match), match)
  assert.doesNotMatch(markup, /应用并保存/)
})
test('drawer checks follow both axes, ignore overhead items and stop at obstructions', () => {
  const t = tryPad(tightRoom(), 'pad.second.calista.plush')
  for (const [r, x, z, expected] of [
    [0, 519.5, 277.5, '左'],
    [90, 468, 295.5, '上'],
    [180, 416.5, 277.5, '右'],
    [270, 468, 132.5, '下'],
  ]) {
    const bed = { ...t.bed, r, x, z }
    const check = preferredDrawers(bed, [bed])
    assert.equal(check.side, expected)
    assert.equal(check.canOpen, true)
  }
  const obstruction = make('custom', 'second', 380, 220, 0, { w: 50, d: 50, h: 24 })
  assert.equal(drawerCheck(t.bed, [...t.items, obstruction]).canOpen, false)
  assert.equal(drawerCheck(t.bed, [...t.items, { ...obstruction, y: 25 }]).canOpen, true)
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
