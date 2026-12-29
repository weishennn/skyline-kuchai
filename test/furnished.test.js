import test from 'node:test'
import assert from 'node:assert/strict'
import { legacyHome } from './fixtures/legacy-homes.js'
import { bounds, box, make, problems } from '../src/plan.js'
import { clearances, relocate, returnPose, safeItems, stash, trialPose, violation } from '../src/placement.js'
import { isWalkable, moveWalker, roomAt, walkStart } from '../src/walk.js'

const piece = (items, room, key) => items.find((i) => i.room === room && i.key === key)
const dimensions = (i) => [i.w, i.d, i.h]

test('both furnished plans respect the shell, doors and full-size furniture', () => {
  assert.deepEqual(bounds('second'), [338, 54, 598, 374])
  assert.deepEqual(bounds('third'), [338, 517, 598, 773])
  for (const layout of ['home', 'entry']) {
    const items = legacyHome(layout)
    assert.deepEqual(problems(items), [])
    assert.deepEqual(safeItems(items), items)
    const stored = items.filter((i) => i.hidden || i.parked)
    assert.deepEqual(
      stored.map((i) => i.key),
      ['pax'],
    )
    assert.ok(stored[0].parked && stored[0].hidden)
    assert.deepEqual(dimensions(stored[0]), [200, 66, 236.4])
    for (const room of ['second', 'third']) {
      assert.deepEqual(dimensions(piece(items, room, 'queen')), [156, 205, 93])
    }
    assert.deepEqual(dimensions(piece(items, 'second', 'desk')), [160, 80, 74])
    assert.deepEqual(dimensions(piece(items, 'second', 'slim')), [60, 40, 200])
    assert.deepEqual(dimensions(piece(items, 'third', 'slim')), [80, 40, 200])
    assert.deepEqual(dimensions(piece(items, 'third', 'vanity')), [80, 40, 75])
    const stand = piece(items, 'living', 'tvunit')
    const tv = piece(items, 'living', 'tv')
    assert.deepEqual([tv.x, tv.z, tv.y], [stand.x, stand.z, stand.y + stand.h])
    assert.equal(box(piece(items, 'living', 'sofa'))[0] - box(stand)[2], 168)
    assert.deepEqual(dimensions(piece(items, 'dining', 'table')), [160, 85, 75])
    assert.equal(items.filter((i) => i.room === 'dining' && i.key === 'diningchair').length, 4)
  }
})

test('Bedroom 3 keeps a 60 cm side aisle, 49 cm at the foot and space under the drawer', () => {
  const items = legacyHome('home')
  const bed = box(piece(items, 'third', 'queen'))
  assert.equal(bounds('third')[3] - bed[3], 49)
  for (const key of ['slim', 'vanity']) assert.equal(box(piece(items, 'third', key))[0] - bed[2], 60)
  const stool = piece(items, 'third', 'stool')
  const table = piece(items, 'third', 'vanity')
  assert.deepEqual([stool.x, stool.z], [table.x, table.z])
  assert.equal(violation(stool, items), '')
  assert.match(violation({ ...stool, h: 65 }, items), /Writing table/)
  assert.match(violation({ ...stool, z: stool.z - 16 }, items), /Writing table/)
})

// Reserve strips of floor at the perimeter for a conservative fit check. Shift
// wall-side pieces inward without resizing anything or changing the shell.
function reducedClearances(items) {
  for (const room of ['third', 'living', 'dining']) {
    const [, t, r, b] = bounds(room)
    const w = room === 'third' ? 4 : 11
    items.push(make('custom', room, r - w / 2, (t + b) / 2, 0, { w, d: b - t, h: 260 }))
  }
  for (const key of ['slim', 'vanity', 'stool']) piece(items, 'third', key).x -= 4
  piece(items, 'living', 'sofa').x -= 11
  items.push(make('custom', 'second', 468, 55, 0, { w: 260, d: 2, h: 260 }))
}

test('the walk from entry past the table to the balcony and Bedroom 3 survives tighter finishes', () => {
  for (const layout of ['home', 'entry']) {
    for (const narrow of [false, true]) {
      const items = legacyHome(layout)
      if (narrow) reducedClearances(items)
      assert.deepEqual(problems(items), [])
      for (const room of ['master', 'second', 'third', 'dining', 'living']) {
        const start = walkStart(room, items, layout)
        assert.ok(start && isWalkable(...start, items))
        assert.equal(roomAt(...start), room)
      }
      let p = walkStart('foyer', items, layout)
      for (const [x, z] of [
        [845, 815],
        [876, 815],
        [876, 445],
        [752, 445],
        [752, 43],
        [752, 445],
        [545, 445],
        [545, 560],
        [524, 560],
        [524, 748],
        [412, 748],
      ]) {
        p = moveWalker(p, x - p[0], z - p[1], items)
        assert.deepEqual(p.map(Math.round), [x, z])
      }
      assert.equal(roomAt(...p), 'third')
    }
  }
})

test('a drag can cross an occupied bed before finding a clear landing without changing the saved piece', () => {
  const items = legacyHome('home')
  const stool = piece(items, 'third', 'stool')
  const original = { ...stool }
  const bed = piece(items, 'third', 'queen')
  const blocked = trialPose(stool, bed.x, bed.z, bed.room, items)
  assert.match(blocked.reason, /Queen bed/)
  assert.deepEqual([blocked.item.x, blocked.item.z], [bed.x, bed.z])
  const clear = trialPose(blocked.item, bed.x, 750, bed.room, items)
  assert.equal(clear.reason, '')
  assert.equal(clear.item.id, stool.id)
  assert.deepEqual(stool, original)
  assert.match(trialPose(stool, 560, 545, 'third', items).reason, /door swing/)
  assert.equal(trialPose(stool, 750, 330, 'living', items).reason, '')
})

test('storing a bed frees its footprint and restoring checks for new obstructions', () => {
  const items = legacyHome('home')
  const bed = piece(items, 'third', 'queen')
  const footprint = box(bed)
  assert.equal(isWalkable(bed.x, bed.z, items), false)
  stash(bed)
  assert.ok(bed.parked && bed.hidden)
  assert.ok(isWalkable(bed.x, bed.z, items))
  const restored = returnPose(bed, bed.room, items)
  assert.deepEqual(box(restored), footprint)
  assert.equal(restored.id, bed.id)
  assert.ok(!restored.hidden && !restored.parked)
  items.push(make('queen', bed.room, bed.x, bed.z))
  assert.equal(returnPose(bed, bed.room, items), null)
  const other = returnPose(bed, 'living', items)
  assert.equal(other.room, 'living')
  assert.equal(violation(other, items), '')
  assert.deepEqual(dimensions(other), dimensions(bed))
  assert.ok(bed.parked && bed.hidden)
})

test('plan gaps measure to the nearest overlapping furniture or room edge and respond to storage', () => {
  const items = legacyHome('home')
  const queen = piece(items, 'third', 'queen')
  const gaps = () => clearances(queen, items).map((m) => m.gap)
  assert.deepEqual(gaps(), [2, 2, 60, 49])
  items.filter((i) => i.room === 'third' && i !== queen).forEach((i) => stash(i))
  assert.deepEqual(gaps(), [2, 2, 102, 49])
  const acrossReturn = make('custom', 'master', 120, 336, 0, { w: 52, d: 60 })
  assert.equal(clearances(acrossReturn, [])[3].gap, 133)
  assert.equal(clearances({ ...acrossReturn, x: 207 }, [])[3].gap, 8)
})

test('the TV moves with its cabinet and both can be stored and retrieved separately', () => {
  const items = legacyHome('home')
  const base = piece(items, 'living', 'tvunit'),
    tv = piece(items, 'living', 'tv')
  const pose = { ...base, r: 180, x: 731, z: 396 }
  assert.equal(violation(pose, items), '')
  const fixtures = [...items, make('custom', 'living', 731, 396, 0, { y: 90, w: 10, d: 10, h: 25 })]
  assert.match(violation(pose, fixtures), /TV/)
  relocate(base, pose, items)
  assert.deepEqual([tv.x, tv.z, tv.r], [731, 396, 180])
  stash(base, items)
  assert.ok(tv.parked && base.parked)
  Object.assign(base, returnPose(base, 'living', items))
  Object.assign(tv, returnPose(tv, 'living', items))
  assert.deepEqual([tv.x, tv.z, tv.y], [base.x, base.z, base.y + base.h])
  assert.deepEqual(problems(items), [])
})
