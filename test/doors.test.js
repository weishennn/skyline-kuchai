import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { doors, walls } from '../src/plan.js'
import { buildDoors, doorPlan, updateDoors, walkDoorRects } from '../src/doors.js'
import { isWalkable } from '../src/walk.js'

test('each hinged opening has one detailed leaf in the full model and one scaled swing arc in plan', () => {
  const all = buildDoors(new T.Group(), 'all', false)
  const markup = doorPlan('all', 1)
  assert.equal(all.length, 7)
  assert.equal(all.length, walls.filter((w) => ['entry', 'door'].includes(w.k)).length)
  assert.equal(markup.match(/data-door=/g).length, all.length)
  assert.equal(markup.match(/stroke-dasharray=/g).length, all.length)
  assert.equal(markup.match(/data-slider=/g).length, 1)
  assert.doesNotMatch(markup, /NaN|undefined/)
  for (const [n, { root, room }] of all.entries()) {
    const [, , dx, dz, id] = doors[n]
    const freeEdge = root.localToWorld(new T.Vector3(Math.abs(dx) - 6.8, 0, 0))
    assert.equal(room, id)
    assert.ok((freeEdge.x - root.position.x) * dx > 0)
    assert.ok((freeEdge.z - root.position.z) * dz > 0)
    assert.match(markup, new RegExp('data-door="' + id + '"'))
  }
  const cut = () => new T.Box3().setFromObject(all[0].root).max.y
  updateDoors(all, { mode: '3d', overhead: true, wall: 'auto' }, 90)
  assert.ok(cut() < 34)
  updateDoors(all, { mode: '3d', overhead: false, wall: 'high' }, 45)
  assert.ok(cut() > 212 && cut() < 213)
})

test('isolated room views keep both sides of a doorway but never swing into an omitted room', () => {
  for (const [id, count] of Object.entries({
    master: 2,
    bath: 1,
    bath2: 1,
    second: 1,
    third: 1,
    hall: 4,
    yard: 1,
    kitchen: 2,
    foyer: 1,
    living: 0,
    balcony: 0,
  })) {
    const built = buildDoors(new T.Group(), id, false)
    const drawing = doorPlan(id, 0.48)
    assert.equal(built.length, count, id)
    assert.equal((drawing.match(/data-door=/g) || []).length, count)
    assert.equal((drawing.match(/stroke-dasharray=/g) || []).length, built.filter((i) => i.own).length)
    assert.equal(drawing.includes('data-slider'), id === 'living' || id === 'balcony')
    for (const { own, root } of built) if (!own) assert.ok(Math.abs(Math.sin(2 * root.rotation.y)) < 1e-6)
  }
})

test('walk mode uses 90 degree leaves in the same footprint used for collision detection', () => {
  const built = buildDoors(new T.Group(), 'all', true)
  for (const [n, { root }] of built.entries()) {
    const [l, t, r, b] = walkDoorRects[n]
    const slab = root.children[0].children.find((m) => m.material.map)
    const bounds = new T.Box3().setFromObject(root)
    assert.ok(bounds.max.y < 213)
    const panel = new T.Box3().setFromObject(slab)
    for (const [i, actual] of [panel.min.x, panel.min.z, panel.max.x, panel.max.z].entries()) {
      assert.ok(Math.abs(actual - walkDoorRects[n][i]) < 0.001)
    }
    assert.ok(!isWalkable((l + r) / 2, (t + b) / 2))
  }
  for (const { x, z, l, t, v, k } of walls.filter(
    (w) => w.k === 'door' || w.k === 'entry' || w.k === 'slider',
  )) {
    assert.ok(isWalkable(x + (v ? t : l) / 2, z + (v ? l : t) / 2), k)
  }
})
