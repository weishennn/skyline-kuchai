import test from 'node:test'
import assert from 'node:assert/strict'
import { legacyHome } from './fixtures/legacy-homes.js'
import { make, box } from '../src/plan.js'
import { findPlace, violation, safeItems, masterGap, noRoom } from '../src/placement.js'
test('No automatic placement of a second full-size desk in the existing master', () => {
  const list = legacyHome('plan'),
    piece = make('desk', 'master', 0, 0)
  assert.equal(findPlace(piece, list), null)
  assert.match(noRoom(piece, list), /320 cm.*310 cm.*10 cm short/)
  assert.equal(masterGap(list), 34)
  const other = findPlace({ ...piece, room: 'second' }, list)
  assert.ok(other)
  assert.equal(violation(other, list), '')
})
test('Oversize, rotated, duplicate and imported items cannot enter walls or existing furniture', () => {
  const list = legacyHome('plan')
  const desk = list.find((i) => i.key === 'desk')
  assert.ok(violation({ ...desk, r: 90 }, list))
  assert.ok(violation({ ...desk, x: desk.x - 12 }, list))
  assert.ok(violation({ ...desk, id: 'other' }, list))
  assert.equal(findPlace({ ...desk, w: 311 }, []), null)
  const old = make('desk', 'master', 250, 95)
  const migrated = safeItems([...list, old])
  assert.deepEqual(migrated.slice(0, -1), list)
  assert.equal(migrated.at(-1).parked, true)
  assert.equal(migrated.at(-1).hidden, true)
  assert.deepEqual(box(migrated.at(-1)), box(old))
  assert.equal(old.hidden, undefined)
})
