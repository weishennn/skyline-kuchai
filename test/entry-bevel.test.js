import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { box, kneeSpace, problems } from '../src/plan.js'
import { headboardRoom, threeFootRoom, joineryRun, carpentryDefault } from '../src/room-design.js'
import { deskCorner, deskCutCm, entryGap } from '../src/desk-corner.js'
import { joineryPlan, planHit, roomDiagram } from '../src/joinery-plan.js'
import { fittedMesh } from '../src/joinery-3d.js'
import { tuckPose, isTucked } from '../src/tuck.js'
import { isWalkable } from '../src/walk.js'

test('the renewed entry desk leaves a 64.1 cm diagonal aisle and full knee space for the Duo', () => {
  const items = threeFootRoom()
  const { desk, robe } = joineryRun(items)
  const prior = joineryRun(headboardRoom()).desk
  const chair = items.find((i) => i.key === 'duov3')
  assert.equal(deskCutCm(prior), 30)
  assert.equal(deskCutCm(desk), 45)
  assert.equal(entryGap(robe, desk), 64.1)
  assert.equal(entryGap(robe, prior), 53.5)
  assert.deepEqual(box(desk), box(prior))
  assert.deepEqual(deskCorner(desk), { x: 438, z: 314, sx: 1, sz: 1, dx: 45, dz: 45 })
  assert.equal(planHit(items, 462, 329, 1), undefined)
  assert.equal(planHit(items, 475, 329, 1), desk.id)
  assert.equal(isWalkable(445, 324, items), false)
  assert.equal(isWalkable(442, 317, items), true)
  assert.equal(kneeSpace(chair, desk).limit, 42.75)
  assert.ok(isTucked(chair, desk))
  assert.deepEqual(problems(items), [])
  const tucked = tuckPose({ ...chair, z: 281.25 }, desk, items)
  assert.equal(tucked.reason, '')
  assert.deepEqual([tucked.piece.x, tucked.piece.z], [530.1, 324])
  // The shell of the clipped end must remain free of chairs and drawers.
  assert.equal(isTucked({ ...chair, x: 516 }, desk), false)
  assert.equal(isTucked({ ...chair, x: 516 }, prior), true)
  let profile
  joineryPlan(
    desk,
    {},
    {
      draw: () => '',
      rect: () => '',
      oval: () => '',
      shape: (d) => {
        profile = d
        return ''
      },
    },
  )
  assert.equal(profile, 'M-80 -30H80V-15L35 30H-80Z')
  assert.match(roomDiagram(items, carpentryDefault()), /M483 314H598V374H438V359Z/)
})

test('the slab, edge inlays, support and accessories all stay behind the entry bevel', (t) => {
  const old = globalThis.document
  const ctx = {
    fillRect() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    stroke() {},
    arc() {},
    fill() {},
    bezierCurveTo() {},
    getImageData: () => ({ data: [] }),
    putImageData() {},
    createLinearGradient: () => ({ addColorStop() {} }),
  }
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  t.after(() => {
    if (old) globalThis.document = old
    else delete globalThis.document
  })
  const { desk } = joineryRun(threeFootRoom())
  const model = new T.Group()
  fittedMesh(model, desk, carpentryDefault(), true)
  model.updateMatrixWorld(true)
  const slab = model.children.find((m) => m.geometry?.type === 'ExtrudeGeometry')
  assert.ok(slab)
  const corner = new T.Vector3()
  let maxSum = -Infinity
  model.traverse((m) => {
    if (!m.isMesh) return
    const a = m.geometry.getAttribute('position')
    for (let k = 0; k < a.count; k++) {
      corner.fromBufferAttribute(a, k).applyMatrix4(m.matrixWorld)
      assert.ok(corner.x + corner.z <= 65.001, 'at local ' + corner.toArray())
      if (m === slab) maxSum = Math.max(maxSum, corner.x + corner.z)
    }
  })
  assert.equal(maxSum, 65)
})
