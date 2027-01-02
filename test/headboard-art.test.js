import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { headboardMesh, headNiche } from '../src/headboard-3d.js'

const parts = {
  head: [157, 67, 110],
  loft: [98, 35, 108],
  lowRobe: [68, 67, 175],
}

function mockTextures(t) {
  const original = globalThis.document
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
    if (original) globalThis.document = original
    else delete globalThis.document
  })
}

test('headboard, upper cupboard and wardrobe stay inside their envelope in all sliding positions', (t) => {
  mockTextures(t)
  for (const [part, [width, depth, height]] of Object.entries(parts)) {
    for (const scale of [1, 0.94]) {
      const w = width * scale,
        d = depth * scale,
        h = height * scale
      for (const opened of [0, 1, 2]) {
        const root = new T.Group()
        root.position.set(d / 2, 0, w / 2)
        root.rotation.y = Math.PI / 2
        headboardMesh(root, { w, d, h, color: '#e6ded0' }, part, { opened }, true)
        const bounds = new T.Box3().setFromObject(root, true)
        assert.ok(
          bounds.min.distanceTo(new T.Vector3()) < 0.01,
          part + ' lower corner ' + bounds.min.toArray(),
        )
        assert.ok(
          bounds.max.distanceTo(new T.Vector3(d, h, w)) < 0.01,
          part + ' upper corner ' + bounds.max.toArray(),
        )
        if (part !== 'head') {
          const faces = []
          root.traverse((child) => {
            if (!child.isMesh) return
            const size = new T.Box3().setFromObject(child, true).getSize(new T.Vector3())
            if (size.x < 2 && size.y > h * 0.8 && size.z > w * 0.4 && size.z < w * 0.6)
              faces.push(child.getWorldPosition(new T.Vector3()))
          })
          assert.equal(faces.length, 2)
          assert.ok(Math.abs(faces[0].x - faces[1].x) > 2)
          if (opened === 0) assert.ok(Math.abs(faces[0].z - faces[1].z) > w * 0.4)
          else {
            assert.ok(Math.abs(faces[0].z - faces[1].z) < 0.01)
            assert.equal(faces[0].z < w / 2, opened === 1)
          }
        }
      }
    }
  }
})

test('both bases share the same recessed toe-kick and the lit niche terminates at the upper cabinet', (t) => {
  mockTextures(t)
  for (const part of ['head', 'lowRobe']) {
    const [w, d, h] = parts[part]
    const root = new T.Group()
    headboardMesh(root, { w, d, h, color: '#e9e0d0' }, part, { opened: 0 }, false)
    const blocks = root.children[0].children.filter((o) => o.isMesh)
    const plinth = blocks.find((o) => o.position.y === 2.5)
    const base = blocks.find((o) => o.position.y === 6)
    assert.deepEqual(plinth.scale.toArray(), [w, 5, 63])
    assert.equal(plinth.position.z, -2)
    assert.deepEqual(base.scale.toArray(), [w, 2, 67])
  }
  for (const decor of [true, false]) {
    const g = new T.Group()
    g.rotation.y = Math.PI / 2
    g.position.set(17.5, 110, 52)
    headNiche(g, 98, 35, 52, decor)
    const box = new T.Box3().setFromObject(g, true)
    assert.ok(box.min.distanceTo(new T.Vector3(0, 110, 3)) < 0.01)
    assert.ok(box.max.distanceTo(new T.Vector3(35, 162, 101)) < 0.01)
    assert.ok(g.children[0].children.some((o) => o.isPointLight))
  }
})
