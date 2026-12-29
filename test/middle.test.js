import test from 'node:test'
import assert from 'node:assert/strict'
import { fitStudy, studyItems, studyShopping, chairBedGap } from '../src/middle.js'
import { familyConnection, familyPlan } from '../src/cloud.js'
import { studyPanel } from '../src/middle-panel.js'
import { bounds, box, make, problems } from '../src/plan.js'
import { drawerTrial } from '../src/desks.js'
import { isWalkable, moveWalker, roomAt } from '../src/walk.js'

const [left, top, , bottom] = bounds('second')

test('Queen prices, product variants and previews match each bedroom option', () => {
  for (const [id, amount] of Object.entries({
    back: '1,966',
    window: '2,501',
    right: '2,501',
    work: '3,402',
    tall: '4,463',
  })) {
    const items = studyItems(id)
    const plan = familyPlan(JSON.stringify({ version: 4, layout: 'malm165', dirty: true, items }))
    assert.equal(plan.items[0].url, items[0].url)
    if (id !== 'back') assert.match(plan.items[0].url, /variant=17631388/)
    assert.ok(studyShopping(id).includes('RM ' + amount + '+'))
    const preview = '?room=second&preview=second-' + id
    assert.ok(studyPanel(id, false, true).includes(preview.replace('&', '&amp;')))
    assert.equal(familyConnection('https://weishennn.github.io/skyline-kuchai/' + preview), null)
  }
})
const positions = {
  right: [
    [107, 126, 259, 316],
    [98, 3, 258, 63],
    [157, 80],
    [1, 63, 56, 180],
  ],
  work: [
    [2, 6, 192, 158],
    [198, 96, 258, 256],
    [198, 196],
    [98, 261, 216, 316],
  ],
  window: [
    [107, 126, 259, 316],
    [1, 3, 161, 63],
    [62, 80],
    [204, 5, 259, 122],
  ],
  back: [
    [106, 112, 259, 317],
    [98, 3, 258, 63],
    [155, 76],
    [4, 1, 83, 56],
  ],
  tall: [
    [107, 126, 259, 316],
    [98, 3, 258, 63],
    [155, 85],
    [4, 1, 79, 61],
  ],
}

function footprint(item) {
  const [x, z, right, end] = box(item)
  return [x - left, z - top, right - left, end - top]
}

function checkFit(items) {
  assert.deepEqual(problems(items), [])
  // Move the furniture towards the door by the difference between the two
  // depth readings. This tests the 318 cm rear wall and the full door arc
  // using the same fixed-room collision code, without editing the walls.
  const offset = bottom - top - 318
  assert.deepEqual(problems(items.map((i) => ({ ...i, z: i.z + offset }))), [])
}

function walkFromHall(items, targets) {
  let p = [left + 52, top + 391]
  assert.equal(roomAt(...p), 'hall')
  for (const [x, z] of targets) {
    const next = [left + x, top + z]
    assert.equal(isWalkable(...next, items), true)
    p = moveWalker(p, next[0] - p[0], next[1] - p[1], items)
    assert.deepEqual(p.map(Math.round), next)
    assert.equal(roomAt(...p), 'second')
  }
}

for (const [id, expected] of Object.entries(positions)) {
  test('Bedroom 2 · ' + id + ' fits the queen, desk, chair and wardrobe with a clear doorway', () => {
    const items = studyItems(id)
    assert.equal(items.length, 4)
    assert.ok(items.every((i) => i.room === 'second' && !i.hidden && !i.parked))
    const byKey = (key) => items.find((i) => i.key === key)
    const bed = byKey('queen'),
      desk = byKey('cfdrawer'),
      chair = byKey('duov3'),
      wardrobe = byKey('slim')
    assert.deepEqual([desk.w, desk.d], [160, 60])
    assert.equal(wardrobe.r, { work: 180, window: 270, right: 90, back: 0, tall: 0 }[id])
    assert.deepEqual(
      [footprint(bed), footprint(desk), [chair.x - left, chair.z - top], footprint(wardrobe)],
      expected,
    )
    checkFit(items)
    const trial = drawerTrial(desk, items)
    assert.equal(trial.issue, '')
    if (trial.chair) checkFit(items.map((i) => (i === chair ? trial.chair : i)))
    walkFromHall(
      items,
      id === 'work'
        ? [
            [52, 182],
            [52, 233],
            [125, 233],
          ]
        : [
            [52, 205],
            [80, 205],
          ],
    )
  })
}

test('Chair clearance accounts for occupied space and the direction of retreat', () => {
  const items = studyItems('right')
  assert.equal(chairBedGap(items), 13.3)
  items[2].z += 13.25
  assert.equal(chairBedGap(items), 0)
  assert.equal(chairBedGap(studyItems('work')), null)
  assert.equal(chairBedGap(studyItems('window')), null)
})
test('Bedroom 2 · work allows the chair to roll out without crossing a bed or cabinet corner', () => {
  const items = studyItems('work')
  const chair = items.find((i) => i.key === 'duov3')
  for (let x = chair.x; x >= left + 135; x--) {
    checkFit(items.map((i) => (i === chair ? { ...i, x } : i)))
  }
})

test('Bedroom 2 · work clears the drawer above the bed at 78 cm after rolling back 10 cm', () => {
  const items = studyItems('work')
  const desk = items.find((i) => i.key === 'cfdrawer')
  const bed = items.find((i) => i.key === 'queen')
  assert.equal(desk.h, 78)
  assert.equal(bed.h, 70)
  assert.ok(desk.h - 6.6 > bed.h)
  assert.equal(drawerTrial(desk, items).pull, 10)
  const lowered = { ...desk, h: 74 }
  assert.match(
    drawerTrial(
      lowered,
      items.map((i) => (i === desk ? lowered : i)),
    ).issue,
    /Overlaps/,
  )
})

test('Bedroom 2 · applying an option preserves family IDs, storage and other rooms', () => {
  const remote = make('plant', 'third', 400, 610)
  const stored = make('queen', 'second', 480, 172, 0, { hidden: true, parked: true })
  const original = [...studyItems('window'), remote, stored]
  const copy = structuredClone(original)
  const applied = fitStudy(original, 'work')
  assert.deepEqual(
    applied.map((i) => i.id),
    original.map((i) => i.id),
  )
  assert.deepEqual(applied.slice(4), [remote, stored])
  assert.deepEqual(original, copy)
  assert.equal(fitStudy([...original, make('cfdrawer', 'second', 425, 240)], 'work'), null)
  assert.equal(fitStudy([...original, make('plant', 'second', left + 40, top + 115)], 'work'), null)
})
