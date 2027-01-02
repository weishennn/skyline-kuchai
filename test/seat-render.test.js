import test from 'node:test'
import assert from 'node:assert/strict'
import { isTucked } from '../src/tuck.js'
import { threeFootRoom, headboardRoom, partOf } from '../src/room-design.js'
import { joineryPlan, planHit, planLayers, roomDiagram } from '../src/joinery-plan.js'
import { walkStart, moveWalker, isWalkable } from '../src/walk.js'

test('the desk covers tucked upholstery but the exposed backrest remains selectable', () => {
  for (const build of [headboardRoom, threeFootRoom]) {
    const room = build()
    const chair = room.find((i) => i.form === 'chair' || i.form === 'seat')
    const desk = room.find((i) => ['angled', 'entryDesk'].includes(partOf(i)))
    const upper = room.find((i) => partOf(i) === 'bridge')
    Object.assign(chair, { x: 528, z: chair.key === 'duov3' ? 324 : 321 })
    assert.ok(isTucked(chair, desk))
    for (const order of [room, room.slice().reverse()]) {
      const drawn = planLayers(order)
      assert.ok(drawn.indexOf(chair) < drawn.indexOf(desk))
      assert.ok(drawn.indexOf(desk) < drawn.indexOf(upper))
      assert.equal(planHit(order, 528, 309, 1), chair.id)
      assert.equal(planHit(order, 528, 318, 1), desk.id)
      assert.equal(planHit(order, 528, 345, 1), desk.id)
      assert.equal(planHit(order, 528, 345, 1, upper.id), upper.id)
      assert.equal(planLayers(order, chair.id).at(-1), chair)
    }
    const schematic = roomDiagram(room, { diameter: 42, across: 130, along: 160, doors: 'slide' })
    assert.ok(schematic.includes('#efdfca'))
    assert.equal(planHit(room, 442, 316, 1), undefined)
    assert.equal(planHit(room, 475, 329, 1), desk.id)
  }
})

test('both sliders open along the front of the wardrobe', () => {
  const robe = threeFootRoom().find((i) => partOf(i) === 'entryRobe')
  for (const opened of [0, 1, 2]) {
    const panels = []
    joineryPlan(
      robe,
      { opened },
      {
        wood: () => '',
        draw: () => '',
        rect: (x, z, w, d) => {
          panels.push({ x, z, w, d })
          return ''
        },
      },
    )
    const [left, right] = panels
    assert.equal(robe.r, 0)
    assert.equal(panels.length, 2)
    for (const leaf of panels) assert.ok(leaf.z > robe.d / 2 - 6)
    assert.equal(left.x === right.x, opened !== 0)
  }
})

test('the aisle beside a tucked Duo V3 is reachable in the three-foot room', () => {
  const room = threeFootRoom()
  const chair = room.find((i) => i.key === 'duov3')
  Object.assign(chair, { x: 530.1, z: 324, r: 0 })
  const start = walkStart('second', room, 'malm165', 'v3')
  assert.deepEqual(start, walkStart('second', room, 'malm165', 'v2'))
  assert.ok(isWalkable(...start, room))
  assert.ok(Math.hypot(start[0] - 567, start[1] - 267) < 5)
  let position = [388, 385]
  for (const [x, z] of [
    [388, 329],
    [414, 322],
    [429, 312],
    [453, 299],
    [468, 264],
    [567, 264],
  ]) {
    position = moveWalker(position, x - position[0], z - position[1], room)
    assert.deepEqual(position.map(Math.round), [x, z])
  }
  assert.equal(isWalkable(530, 252, room), true)
  chair.z = 281.25
  assert.equal(isWalkable(530, 252, room), false)
})
