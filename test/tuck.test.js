import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { make, box, problems, kneeSpace } from '../src/plan.js'
import { violation, safeItems, trialPose, stash, returnPose } from '../src/placement.js'
import { fittedRoom, headboardRoom, designItem, drawerStudy } from '../src/room-design.js'
import { isTucked, tuckPose } from '../src/tuck.js'
import { furniture } from '../src/models.js'

const duo = () => make('duov3', 'second', 530.1, 281.25)
const rightRoom = () => [duo(), ...headboardRoom().filter((i) => i.key !== 'office')]

test('the existing Duo V3 tucks under an open fitted desk, leaving both bed drawers usable', () => {
  const room = rightRoom()
  const [chair] = room,
    desk = designItem(room, 'angled')
  const before = structuredClone(room)
  assert.equal(isTucked(chair, desk), false)
  assert.equal(drawerStudy(room).footOK, false)
  const { piece, depth, reason } = tuckPose(chair, desk, room)
  assert.equal(reason, '')
  assert.equal(depth, 42.75)
  assert.deepEqual([piece.x, piece.z, piece.r], [530.1, 324, 0])
  assert.equal(piece.id, chair.id)
  assert.ok(isTucked(piece, desk))
  assert.equal(violation(piece, room), '')
  const placed = room.map((i) => (i === chair ? piece : i))
  assert.equal(violation(desk, placed), '')
  assert.deepEqual(problems(placed), [])
  assert.deepEqual(problems([...placed].reverse()), [])
  const check = drawerStudy(placed)
  assert.equal(check.headOK, true)
  assert.equal(check.footOK, true)
  assert.equal(check.foot.gap, 77.3)
  assert.deepEqual(room, before)
  assert.deepEqual(safeItems(JSON.parse(JSON.stringify(placed))), placed)
  stash(piece, placed)
  assert.equal(isTucked(piece, desk), false)
  assert.deepEqual(returnPose(piece, 'second', placed), { ...piece, hidden: false, parked: false })
})

test('snapping allows the first small nudge and caps a deep drag at the backrest', () => {
  const items = rightRoom()
  for (const z of [282, 288, 304, 324, 330, 357]) {
    const trial = trialPose(items[0], 530.1, z, 'second', items)
    assert.equal(trial.reason, '')
    assert.equal(trial.item.z, Math.min(z, 324))
    assert.equal(trial.item.x, 530.1)
    const direct = trialPose(items[0], 530.1, z, 'second', items, false)
    assert.equal(Boolean(direct.reason), z > 324)
  }
})

test('the straight desk supports the office seat and both Titan sizes at all four quarter turns', () => {
  const furniture = fittedRoom([])
  const desk = designItem(furniture, 'desk'),
    seat = furniture.find((i) => i.key === 'office')
  const { piece, depth } = tuckPose(seat, desk, furniture)
  assert.equal(depth, 31)
  assert.equal(piece.z, 321)
  assert.equal(violation(piece, furniture), '')
  for (const key of ['duov3', 'regular', 'small', 'office', 'diningchair']) {
    for (const r of [0, 90, 180, 270]) {
      const chair = make(key, 'second', 468, 214, r)
      const table = { ...desk, x: 468, z: 214, r }
      const { piece, reason } = tuckPose(chair, table, [chair, table])
      assert.equal(reason, '')
      assert.equal(piece.r, (r + 180) % 360)
      assert.equal(violation(piece, [table]), '')
      assert.equal(kneeSpace(piece, table).across, 0)
      assert.ok(violation({ ...piece, r }, [table]))
      assert.ok(violation({ ...piece, r: (r + 90) % 360 }, [table]))
      assert.ok(violation({ ...piece, r: (r + 270) % 360 }, [table]))
    }
  }
})

test('only the open knee bay allows overlap; legs, apron, drawer rail and other furniture still block placement', () => {
  const room = rightRoom(),
    chair = room[0],
    desk = designItem(room, 'angled')
  const { piece } = tuckPose(chair, desk, room)
  const stopped = (seat, table) => {
    assert.ok(violation(seat, [table]))
    assert.equal(isTucked(seat, table), false)
  }
  stopped({ ...piece, z: 325 }, desk)
  stopped({ ...piece, x: 465 }, desk)
  stopped({ ...piece, x: 576 }, desk)
  stopped({ ...piece, y: 9 }, desk)
  stopped({ ...piece, h: 130 }, desk)
  stopped({ ...piece, key: 'plant', form: 'plant' }, desk)
  stopped(piece, { ...desk, h: 63 })
  stopped(piece, { ...desk, detail: 'Fitted · wardrobe' })
  stopped(piece, { ...desk, detail: 'Sized block' })
  assert.equal(tuckPose({ ...chair, w: 140 }, desk, room).piece, null)
  assert.equal(tuckPose(chair, { ...desk, hidden: true }, room).piece, null)
  assert.equal(tuckPose({ ...chair, room: 'third' }, desk, room).piece, null)
  const blocked = make('custom', 'second', 530, 299, 0, { w: 20, d: 18, h: 11 })
  assert.ok(tuckPose(chair, desk, [...room, blocked]).reason)
  const shallow = { ...desk, d: 32 }
  const position = tuckPose(chair, shallow, [chair, shallow])
  assert.ok(position.depth < (32 * 55.2) / 60)
  assert.ok(isTucked(position.piece, shallow))
  stopped({ ...position.piece, z: position.piece.z + 1 }, shallow)

  // On the chamfer, move the caster envelope only as far as the nearest
  // usable edge. The straight desk can keep a wider lateral placement.
  const offset = { ...chair, x: 488 }
  const cut = tuckPose(offset, desk, [desk])
  assert.equal(box(cut.piece)[0], box(desk)[0] + 32)
  const straight = tuckPose(offset, { ...desk, detail: 'Fitted · writing desk' })
  assert.equal(straight.piece.x, 488)
})

test('the actual Duo V3 mesh clears the underside, back rail and top in the tucked pose', () => {
  const room = rightRoom(),
    desk = designItem(room, 'angled')
  const { piece } = tuckPose(room[0], desk, room)
  const group = new T.Group()
  // The tiny elevation suppresses the canvas floor shadow in headless tests.
  const model = furniture(group, { ...piece, y: 0.1 }, false)
  model.updateMatrixWorld(true)
  const point = new T.Vector3()
  let highest = -Infinity,
    rearmost = -Infinity
  model.traverse((mesh) => {
    if (!mesh.isMesh) return
    const xyz = mesh.geometry.attributes.position
    for (let i = 0; i < xyz.count; i++) {
      point.fromBufferAttribute(xyz, i).applyMatrix4(mesh.matrixWorld)
      if (point.z < box(desk)[1]) continue
      highest = Math.max(highest, point.y - 0.1)
      rearmost = Math.max(rearmost, point.z)
    }
  })
  assert.ok(highest > 61.9 && highest <= 62.01)
  assert.ok(highest < 69.6)
  assert.ok(rearmost < box(desk)[3] - 4.8)
})
