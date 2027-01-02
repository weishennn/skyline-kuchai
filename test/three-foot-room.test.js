import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { box, problems } from '../src/plan.js'
import {
  headboardRoom,
  threeFootRoom,
  joineryRun,
  changeDesign,
  packDesign,
  drawerStudy,
  designURL,
} from '../src/room-design.js'
import { bedsideStudy } from '../src/bedside-study.js'
import { compareBedrooms } from '../src/room-compare.js'
import { headboardMesh } from '../src/headboard-3d.js'
import { displayItems, nextChairPose, seating } from '../src/seat-control.js'

test('the entrance wardrobe faces clear floor and keeps the AC, bed and room door in place', () => {
  const items = threeFootRoom()
  const b = bedsideStudy(items),
    a = bedsideStudy(headboardRoom())
  assert.deepEqual(box(a.ac), box(b.ac))
  assert.deepEqual([b.ac.y, b.ac.z, b.doorGap, b.height, b.lateral, b.gap], [225, 214, 11, 50, 19.5, 64.1])
  assert.equal(b.robe.w, 3 * 30.48)
  assert.equal(b.head.w, 157)
  assert.equal(b.robe.r, 0)
  assert.ok(Math.abs(box(b.robe)[1] - box(b.head)[3]) < 0.001)
  assert.ok(Math.abs(box(b.robe)[1] - box(items[1])[3] - 2) < 0.001)
  assert.ok(drawerStudy(items).headOK && drawerStudy(items).footOK)
  assert.deepEqual(box(items[1]), box(headboardRoom()[1]))
  assert.deepEqual(box(b.loft), [338, 54, 373, 152])
  assert.ok(joineryRun(items).portal)
  assert.deepEqual(problems(items), [])
  assert.equal(designURL('https://example.org/', 'v3'), 'https://example.org/?room=second&layout=renovated3')
})
test('pulling out and tucking the gaming chair in View never changes a saved room', () => {
  const state = { items: [] }
  changeDesign(state, 'v3')
  const snapshot = structuredClone(packDesign(state))
  const original = displayItems(state)
  assert.ok(seating(original).tucked)
  const out = nextChairPose(original)
  assert.equal(out.reason, '')
  state.chairTrial = out
  assert.equal(drawerStudy(displayItems(state)).foot.gap, 34.5)
  const again = nextChairPose(displayItems(state))
  assert.deepEqual(again.items, original)
  assert.deepEqual(snapshot, packDesign(state))
  assert.match(compareBedrooms(state, '23'), /装修 3.0/)
  changeDesign(state, 'v2')
  assert.equal(state.chairTrial, null)
  changeDesign(state, 'v3')
  assert.equal(seating(displayItems(state)).depth, 42.75)
})
test('both slider openings face the entry and the full bed-drawer recess stays clear', (t) => {
  const prev = globalThis.document
  const ctx = {
    fillRect() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    stroke() {},
    bezierCurveTo() {},
    getImageData: () => ({ data: [] }),
    putImageData() {},
  }
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  t.after(() => {
    if (prev) globalThis.document = prev
    else delete globalThis.document
  })
  const item = threeFootRoom().find((i) => i.detail === 'Fitted · entry wardrobe')
  assert.equal(item.r, 0)
  for (const opened of [0, 1, 2]) {
    const scene = new T.Group()
    scene.position.set(item.x - 338, item.y, item.z - 54)
    headboardMesh(scene, item, 'entryRobe', { opened }, true)
    scene.updateMatrixWorld(true)
    const extent = new T.Box3().setFromObject(scene, true)
    assert.ok(extent.min.distanceTo(new T.Vector3(0, 0, 162)) < 0.001)
    assert.ok(extent.max.distanceTo(new T.Vector3(91.44, 175, 222.96)) < 0.001)
    const doors = []
    const base = new T.Box3()
    let hasRail = false
    scene.traverse((obj) => {
      if (!obj.isMesh) return
      const b = new T.Box3().setFromObject(obj, true)
      const size = b.getSize(new T.Vector3())
      if (b.min.y < 63.999) {
        assert.ok(b.max.x <= 67.001, 'mesh obstructs the bed drawer')
        base.union(b)
      }
      if (obj.geometry.type === 'CylinderGeometry' && Math.abs(size.x - 87.44) < 0.001) hasRail = true
      if (size.y > 100 && size.x > 40 && size.x < 48) {
        assert.ok(b.min.z > 217 && b.max.z < 222.96)
        doors.push(b)
      }
    })
    assert.ok(base.getSize(new T.Vector3()).distanceTo(new T.Vector3(67, 64, 60.96)) < 0.001)
    if (opened) assert.ok(hasRail)
    assert.equal(doors.length, 2)
    const fronts = doors[0].clone().union(doors[1])
    const leftOpening = fronts.min.x - 2
    const rightOpening = item.w - 2 - fronts.max.x
    assert.ok(Math.abs(leftOpening - (opened === 1 ? 42.72 : 0)) < 0.001)
    assert.ok(Math.abs(rightOpening - (opened === 2 ? 42.72 : 0)) < 0.001)
  }
})
