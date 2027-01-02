import test from 'node:test'
import assert from 'node:assert/strict'
import { box, problems } from '../src/plan.js'
import { designItem, fittedRoom, headboardRoom, west, north } from '../src/room-design.js'
import { cutCm, entryGap } from '../src/desk-corner.js'
import { isWalkable, moveWalker, roomAt, walkStart } from '../src/walk.js'

const point = (x, z) => [west + x, north + z]
const room = headboardRoom()
const desk = designItem(room, 'angled')
const wardrobe = designItem(room, 'lowRobe')
const straight = designItem(fittedRoom([]), 'desk')

test('the 30 cm chamfer clears the full-depth wardrobe, preserving normal furniture fit bounds', () => {
  assert.equal(cutCm, 30)
  assert.equal(entryGap(wardrobe, straight), 44.6)
  assert.equal(entryGap(wardrobe, desk), 65.8)
  assert.deepEqual(box(desk), box(straight))
  assert.equal(entryGap(null, desk), null)
  assert.equal(entryGap(wardrobe, { ...desk, hidden: true }), null)
  const small = { ...wardrobe, w: 2, d: 2, x: west + 104, z: north + 264 }
  assert.equal(entryGap(small, desk), 14.1)
  assert.equal(problems([small, desk]).length, 1)
  assert.equal(entryGap({ ...small, x: west + 124 }, desk), 0)
})

test('clearance follows the desk through quarter turns, resizing and end-of-cut projections', () => {
  for (const r of [0, 90, 180, 270]) {
    const at = (x, z, w, d) => {
      const a = (r * Math.PI) / 180
      return {
        ...wardrobe,
        r,
        w,
        d,
        x: 470 + x * Math.cos(a) + z * Math.sin(a),
        z: 210 - x * Math.sin(a) + z * Math.cos(a),
      }
    }
    const table = { ...desk, x: 470, z: 210, r }
    assert.equal(entryGap(at(90, 40, 20, 20), table), 21.2)
    assert.equal(entryGap(at(90, 40, 20, 20), { ...table, w: 80 }), 49.2)
    assert.equal(entryGap(at(50, 40, 20, 20), { ...table, w: 80 }), 13.4)
    assert.equal(entryGap(at(100, 90, 20, 20), table), 64)
    assert.equal(entryGap(at(-97, -28, 20, 12), table), 7)
    assert.equal(entryGap(at(-20, -10, 20, 20), table), 0)
  }
})

test('the walker can round the cut from the hallway and cannot pass through the worktop', () => {
  const regular = room.map((i) => (i === desk ? straight : i))
  assert.equal(isWalkable(...point(91, 258), regular), false)
  assert.equal(isWalkable(...point(91, 258), room), true)
  assert.equal(isWalkable(...point(99, 259), room), true)
  assert.equal(isWalkable(...point(99, 260), room), false)
  assert.equal(isWalkable(...point(132, 282), room), false)
  let pos = point(50, 350)
  assert.equal(roomAt(...pos), 'hall')
  for (const [x, z] of [
    [50, 275],
    [76, 268],
    [91, 258],
    [104, 235],
    [130, 210],
    [140, 229],
  ]) {
    const target = point(x, z)
    pos = moveWalker(pos, target[0] - pos[0], target[1] - pos[1], room)
    assert.deepEqual(pos.map(Math.round), target)
  }
  assert.equal(roomAt(...pos), 'second')
  const stopped = moveWalker(pos, 0, 300, room)
  assert.ok(stopped[1] <= north + 260 - 22)
})

test('2.0 starts on the clear bedside aisle and the first renovation keeps its window view', () => {
  const p = walkStart('second', room, 'malm165', 'v2')
  assert.ok(isWalkable(...p, room))
  assert.equal(roomAt(...p), 'second')
  assert.ok(Math.hypot(p[0] - west - 229, p[1] - north - 213) < 12)
  assert.deepEqual(walkStart('second', fittedRoom([]), 'malm165', true), [375, 90])
})
