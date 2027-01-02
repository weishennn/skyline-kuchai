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

test('the three-foot run shares the 2.0 AC and door clearances and moves only the internal partition', () => {
  const items = threeFootRoom()
  const b = bedsideStudy(items),
    a = bedsideStudy(headboardRoom())
  assert.deepEqual(box(a.ac), box(b.ac))
  assert.deepEqual([b.ac.y, b.ac.z, b.doorGap, b.height, b.lateral, b.gap], [225, 214, 4, 50, 19.5, 65.8])
  assert.equal(b.robe.w, 3 * 30.48)
  assert.equal(b.head.w, 131.56)
  assert.equal(box(b.robe)[3], box(a.robe)[3])
  assert.ok(Math.abs(box(b.robe)[1] - box(b.head)[3] - 2) < 0.001)
  assert.ok(Math.abs(box(items[1])[3] - box(b.robe)[1] - 21.44) < 0.001)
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
test('the recessed track, moving doors and padding remain in the three-foot footprint', (t) => {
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
  const item = joineryRun(threeFootRoom()).robe
  for (const opened of [0, 1, 2]) {
    const scene = new T.Group()
    headboardMesh(scene, item, 'lowRobe', { threeFoot: true, opened }, true)
    scene.updateMatrixWorld(true)
    const extent = new T.Box3().setFromObject(scene, true)
    assert.ok(extent.getSize(new T.Vector3()).distanceTo(new T.Vector3(91.44, 175, 67)) < 0.001)
    const doors = []
    scene.traverse((obj) => {
      if (!obj.isMesh) return
      const b = new T.Box3().setFromObject(obj, true)
      const size = b.getSize(new T.Vector3())
      if (size.y > 155 && size.x > 40 && size.x < 48) {
        assert.ok(b.max.z < 27.47)
        doors.push(b)
      }
    })
    assert.equal(doors.length, 2)
    assert.ok(
      opened
        ? Math.abs(doors[0].min.x - doors[1].min.x) < 0.001
        : Math.abs(doors[0].min.x - doors[1].min.x) > 42,
    )
  }
})
