import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { box, problems, rects } from '../src/plan.js'
import {
  headboardRoom,
  drawerStudy,
  fanStudy,
  joineryRun,
  carpentryDefault,
  requestedDesign,
  designURL,
  changeDesign,
} from '../src/room-design.js'
import { bedsideStudy, elevation } from '../src/bedside-study.js'
import { connectingPanels, fittedMesh } from '../src/joinery-3d.js'
import { roomDiagram } from '../src/joinery-plan.js'
const room = headboardRoom()
test('2.0 preserves the marked window coordinates, connects the cabinets and clears both door and AC', () => {
  const [ac, bed] = room,
    run = joineryRun(room)
  assert.deepEqual(rects('second'), [[338, 54, 598, 374]])
  assert.deepEqual(box(bed), [405, 57, 598, 214])
  assert.equal(bed.r, 90)
  assert.deepEqual(box(run.head), [338, 57, 405, 214])
  assert.deepEqual(box(run.robe), [338, 216, 405, 284])
  assert.deepEqual(box(run.loft), [338, 57, 373, 155])
  assert.equal(ac.x, 349.5)
  assert.equal(ac.y, 225)
  assert.equal(ac.z, 214)
  assert.deepEqual(problems(room), [])
  const s = bedsideStudy(room)
  assert.deepEqual([s.gap, s.plain, s.doorGap, s.height, s.lateral], [65.8, 44.6, 4, 50, 16.5])
  assert.ok(run.seam && run.niche && run.cap && run.study && run.portal)
  assert.match(elevation(room), /门顶饰板/)
  const pull = drawerStudy(room)
  assert.ok(pull.headOK && pull.footOK)
  assert.equal(pull.foot.gap - pull.depth, 5)
  const c = carpentryDefault()
  assert.equal(fanStudy(room, c).acGap, 53.7)
  assert.ok(fanStudy(room, { ...c, across: 66 }).acGap < 0)
  assert.doesNotMatch(roomDiagram(room, c), /NaN|undefined/)
  assert.equal(
    designURL('https://example.com/', requestedDesign('renovated2')),
    'https://example.com/?room=second&layout=renovated2',
  )
  const st = { items: [] }
  changeDesign(st, 'v2')
  assert.equal(st.cabinet.deskView, true)
})
test('window-wall snaps and the saved 3 and 5 cm offsets retain the continuous bed wall', () => {
  for (const z of [135.5, 137.5, 132.5]) {
    const copy = structuredClone(room)
    const { loft, head } = joineryRun(copy)
    loft.z = 103
    head.z = z
    const before = structuredClone(copy)
    const run = joineryRun(copy)
    assert.ok(run.niche && run.cap && run.portal)
    assert.equal(run.filler, z - 132.5)
    assert.equal(run.start, 54)
    assert.equal(run.stop, z + 78.5)
    assert.equal(bedsideStudy(copy).lateral, 19.5)
    assert.match(elevation(copy), /通长灯带层架/)
    assert.deepEqual(copy, before)
  }
})
test('removed or relocated pieces do not leave hanging infill', () => {
  const changed = structuredClone(room)
  const { robe, desk, loft } = joineryRun(changed)
  robe.hidden = true
  assert.ok(!joineryRun(changed).seam && !joineryRun(changed).cap && !joineryRun(changed).portal)
  desk.z -= 10
  assert.ok(!joineryRun(changed).study)
  loft.x += 45
  assert.ok(!joineryRun(changed).niche)
})
test('connected trim avoids the AC and door opening, and the desktop has a true 30 cm clipped corner', (t) => {
  const previous = globalThis.document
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
    if (previous) globalThis.document = previous
    else delete globalThis.document
  })
  const parent = new T.Group()
  connectingPanels(parent, room, false)
  parent.updateMatrixWorld(true)
  const bounds = []
  const unit = new T.Box3(new T.Vector3(338, 225, 179.28), new T.Vector3(361, 254, 264.28))
  const door = new T.Box3(new T.Vector3(346, 0, 288), new T.Vector3(432, 213, 374))
  parent.traverse((o) => {
    if (!o.isMesh) return
    const b = new T.Box3().setFromObject(o, true)
    assert.equal(b.intersectsBox(unit), false)
    assert.equal(b.intersectsBox(door), false)
    bounds.push(b)
  })
  assert.ok(bounds.some((b) => b.containsPoint(new T.Vector3(404, 90, 215))))
  assert.ok(bounds.some((b) => b.containsPoint(new T.Vector3(339, 145, 173))))
  assert.ok(bounds.some((b) => b.containsPoint(new T.Vector3(390, 243, 372))))
  assert.ok(bounds.some((b) => b.containsPoint(new T.Vector3(510, 100, 373))))
  const g = new T.Group()
  fittedMesh(g, joineryRun(room).desk, carpentryDefault(), false)
  const slab = g.children.find((o) => o.geometry?.type === 'ExtrudeGeometry')
  assert.ok(slab)
  const a = slab.geometry.getAttribute('position')
  for (let n = 0; n < a.count; n++) assert.ok(a.getX(n) + a.getZ(n) <= 80.001)
})
