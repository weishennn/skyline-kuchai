import test from 'node:test'
import assert from 'node:assert/strict'
import { legacyHome } from './fixtures/legacy-homes.js'
import { make, roomIds } from '../src/plan.js'
import { isWalkable, roomAt, moveWalker, walkStart } from '../src/walk.js'

test('every habitable room starts on clear floor in the connected apartment', () => {
  for (const layout of ['shell', 'plan', 'aisle', 'compact', 'split']) {
    const items = legacyHome(layout)
    for (const id of roomIds) {
      const p = walkStart(id, items)
      if (id === 'ledge') {
        assert.equal(p, null)
        continue
      }
      assert.ok(p && isWalkable(...p, items), layout + ' ' + id)
      assert.equal(roomAt(...p), id)
    }
  }
})

test('the foyer opens into the home, the hallway opens into the master, and doors stay traversable', () => {
  const items = legacyHome('plan')
  let p = walkStart('all', items)
  assert.equal(roomAt(...p), 'foyer')
  p = moveWalker(p, 0, -560, items)
  assert.equal(roomAt(...p), 'dining')
  p = moveWalker(p, -700, 0, items, 'dining')
  assert.equal(roomAt(...p), 'master')
  assert.deepEqual(moveWalker(p, 200, 0, items, 'master'), [345, 445])
  for (const [x, z, dx, dz, id] of [
    [390, 445, 0, -140, 'second'],
    [545, 445, 0, 140, 'third'],
    [115, 445, 0, 120, 'bath'],
    [270, 445, 0, 120, 'bath2'],
    [550, 905, -160, 0, 'yard'],
  ]) {
    assert.equal(roomAt(...moveWalker([x, z], dx, dz, items)), id)
  }
})

test('only the open central slider panels allow passage and the balcony stops at the rail', () => {
  assert.deepEqual(moveWalker([770, 160], 0, -110), [770, 50])
  assert.equal(isWalkable(670, 91), false)
  assert.equal(isWalkable(860, 91), false)
  assert.equal(isWalkable(770, 91), true)
  assert.deepEqual(moveWalker([770, 160], 0, -500), [770, 30])
  assert.equal(roomAt(400, 15), null)
  assert.equal(isWalkable(845, 1035), false)
  assert.equal(roomAt(845, 1070), null)
})

test('motion slides along walls without tunnelling through partitions, windows or jambs', () => {
  assert.deepEqual(moveWalker([200, 200], 600, 100).map(Math.round), [298, 300])
  assert.deepEqual(moveWalker([200, 200], 0, -500), [200, 76])
  assert.equal(isWalkable(216, 420), false)
  assert.equal(isWalkable(216, 445), true)
  assert.equal(isWalkable(217, 345), true)
  assert.equal(isWalkable(217, 370), false)
})

test('the 34 cm PAX aisle is too tight, and furniture and plumbing stop walking', () => {
  const items = legacyHome('plan')
  assert.equal(isWalkable(93, 330, items), false)
  assert.equal(isWalkable(93, 330, legacyHome('shell')), true)
  assert.equal(isWalkable(38, 560, items), false)
  assert.equal(isWalkable(207, 640, items), false)
  assert.deepEqual(moveWalker([145, 445], 0, -350, items), [145, 395])
  const piece = make('custom', 'living', 750, 285)
  assert.equal(isWalkable(750, 285, [piece]), false)
  piece.hidden = true
  assert.equal(isWalkable(750, 285, [piece]), true)
  piece.hidden = false
  piece.y = 190
  assert.equal(isWalkable(750, 285, [piece]), true)
})

test('a blocked start relocates, and a blocked doorway does not strand the viewer', () => {
  const piece = make('custom', 'second', 390, 330)
  const p = walkStart('second', [piece])
  assert.ok(p && isWalkable(...p, [piece]))
  assert.equal(roomAt(...p), 'second')
  const barrier = make('custom', 'second', 468, 260, 0, { w: 260, d: 200 })
  assert.equal(walkStart('second', [barrier]), null)
  assert.equal(walkStart('unknown', []), null)
})

test('Clear aisle allows a continuous walk from the foyer up to the master desk chair', () => {
  const items = legacyHome('aisle')
  let p = walkStart('foyer', items)
  for (const [x, z] of [
    [845, 445],
    [79, 445],
    [79, 213],
  ]) {
    p = moveWalker(p, x - p[0], z - p[1], items)
    assert.deepEqual(p.map(Math.round), [x, z])
  }
  assert.equal(roomAt(...p), 'master')
})

test('Walking straight ahead in Clear aisle reaches the chair from the master door', () => {
  const items = legacyHome('aisle')
  const start = walkStart('master', items, 'aisle')
  assert.deepEqual(start, [80, 445])
  assert.deepEqual(moveWalker(start, 0, -234, items), [80, 211])
})
