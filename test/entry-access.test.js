import test from 'node:test'
import assert from 'node:assert/strict'
import { entryClearances, entryReview } from '../src/entry-access.js'
import { threeFootRoom } from '../src/room-design.js'
import { make } from '../src/plan.js'

test('the new wardrobe offers two separate standing positions only with the entrance door closed', () => {
  const room = threeFootRoom()
  const before = structuredClone(room)
  const m = entryClearances(room)
  assert.equal(m.accessible, true)
  assert.deepEqual(
    [m.depth, m.doorGap, m.gap, m.acGap, m.opening, m.drawerCover],
    [97.04, 11.04, 64.1, 50, 42.72, 22.44],
  )
  assert.equal(m.spots.length, 2)
  for (const { x, z, r } of m.spots) {
    assert.equal(r, 22)
    assert.ok(x - r > 0 && x + r < 100 && z - r > 222.96 && z + r < 320)
    assert.ok(Math.hypot(x - 8, z - 320) - r < 86)
  }
  assert.match(entryReview(room), /先关房门/)
  assert.match(entryReview(room), /22.4 cm/)
  assert.deepEqual(room, before)
})

test('do not display the illustrated standing positions when blocked, rotated, moved or removed', () => {
  const room = threeFootRoom()
  const { robe, desk } = entryClearances(room)
  const obstacle = make('plant', 'second', 390, 315, 0)
  assert.equal(entryClearances([...room, obstacle]).accessible, false)
  obstacle.hidden = true
  assert.equal(entryClearances([...room, obstacle]).accessible, true)
  desk.w = 150
  assert.doesNotMatch(entryReview(room), /先关房门|<svg/)
  desk.w = 160
  robe.name = '<script>Test</script>'
  assert.doesNotMatch(entryReview(room), /<script>|undefined|NaN/)
  robe.r = 180
  assert.equal(entryClearances(room).depth, null)
  assert.equal(entryClearances(room).accessible, false)
  robe.hidden = true
  assert.equal(entryClearances(room), null)
  assert.equal(entryReview(room), '')
})
