import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { dressedBed } from '../src/linens.js'

test('drawer and hydraulic bed meshes respect the footprint, opening travel and sleeping height', (t) => {
  const previous = globalThis.document
  // Canvas drawing isn't needed for geometry and ray intersections.
  const context = { fillRect() {}, getImageData: () => ({ data: [] }), putImageData() {} }
  globalThis.document = { createElement: () => ({ getContext: () => context }) }
  t.after(() => {
    if (previous) globalThis.document = previous
    else delete globalThis.document
  })
  const close = (value, target) => assert.ok(Math.abs(value - target) < 0.01, value + ' ≠ ' + target)
  for (const side of ['R', 'L'])
    for (const showStorage of [false, true]) {
      const model = new T.Group()
      model.scale.set(157 / 195, 64.5 / 100, 193 / 210)
      dressedBed(
        model,
        {
          w: 157,
          d: 193,
          h: 64.5,
          room: 'second',
          key: 'queen',
          color: '#e9e6de',
          detail: 'Drawer ' + side + ' divan · 26.5 cm base + 13 cm mattress',
          padSpec: [152, 190, 13],
          showMattress: true,
          showStorage,
        },
        true,
      )
      const bounds = new T.Box3().setFromObject(model, true)
      close(bounds.min.x, showStorage && side === 'L' ? -124.5 : -78.5)
      close(bounds.max.x, showStorage && side === 'R' ? 124.5 : 78.5)
      close(bounds.min.z, -96.5)
      close(bounds.max.z, 96.5)
      close(bounds.min.y, 0)
      close(bounds.max.y, 39.5)
    }
  for (const [w, d, base] of [
    [152, 190, 32],
    [153, 190, 33],
    [153, 196, 42.5],
    [156, 195, 29],
  ]) {
    for (const thickness of [13, 20, 24.13, 25]) {
      const h = base + thickness + 25
      for (const showStorage of [true, false]) {
        const model = new T.Group()
        model.scale.set(w / 195, h / 100, d / 210)
        dressedBed(model, {
          w,
          d,
          h,
          room: 'second',
          key: 'queen',
          color: '#76543d',
          detail: 'Storage divan · ' + base + ' cm base + ' + thickness + ' cm mattress',
          padSpec: [152, 190, thickness],
          showMattress: true,
          showStorage,
        })
        const bounds = new T.Box3().setFromObject(model, true)
        close(bounds.min.y, 0)
        close(bounds.min.x, -w / 2)
        close(bounds.max.x, w / 2)
        close(bounds.min.z, -d / 2)
        close(bounds.max.z, d / 2)
        if (showStorage) assert.ok(bounds.max.y > 145 && bounds.max.y < 200)
        else close(bounds.max.y, base + thickness)
        // Looking across the foot, the near wall reaches the floor. From
        // inside, a vertical ray meets the deck only in the closed state.
        const hit = (y, z, dy, dz) =>
          new T.Raycaster(new T.Vector3(24, y, z), new T.Vector3(0, dy, dz)).intersectObject(model)[0]
        assert.ok(hit(1, d / 2 + 10, 0, -1).distance < 11)
        close(hit(9, 42, -1, 0).point.y, 2.5)
        const clearToLid = hit(9, 42, 1, 0).distance
        if (showStorage) assert.ok(clearToLid > 50)
        else close(clearToLid, base - 4 - 0.6 - 9)
      }
    }
  }
})
