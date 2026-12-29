import test from 'node:test'
import assert from 'node:assert/strict'
import { preset, make, bounds, doors, problems, box, parseSizes, contained, walls } from '../src/plan.js'
test('Reference plan preserves true furniture sizes and reports the 10 cm overrun', () => {
  const layout = preset('plan')
  assert.deepEqual(bounds('master'), [10, 54, 320, 499])
  const [bed, pax, ...rest] = layout
  assert.deepEqual([bed.w, bed.d], [195, 210])
  assert.equal(box(bed)[0] - box(pax)[2], 34)
  assert.equal(rest.filter((i) => i.key === 'desk' && i.w === 160 && i.d === 80).length, 2)
  assert.deepEqual(
    problems(layout).map((p) => p.text),
    ['10 cm past the room boundary'],
  )
})
test('Developer shell contains only marked groups, and optional bedrooms start empty', () => {
  const shell = preset('shell')
  assert.equal(shell.length, 14)
  assert.equal(shell.filter((i) => !i.gift).length, 0)
  assert.equal(shell.filter((i) => i.key === 'shower').length, 2)
  assert.equal(shell.filter((i) => i.key === 'washer' || i.key === 'fridge').length, 0)
  assert.equal(preset('plan').filter((i) => ['second', 'third'].includes(i.room)).length, 0)
  assert.deepEqual(problems(shell), [])
})
test('Split setup includes all eight requested pieces with clear footprints', () => {
  const items = preset('split')
  assert.equal(items.filter((i) => !i.gift).length, 8)
  assert.equal(items.filter((i) => i.key === 'cabinet' && i.room === 'master').length, 2)
  assert.equal(items.filter((i) => i.key === 'desk' && i.w === 160).length, 2)
  assert.deepEqual(problems(items), [])
})
test('Compact substitutes retain both chairs, MALM and PAX in master', () => {
  const items = preset('compact')
  assert.equal(items.filter((i) => i.room === 'master').length, 6)
  assert.equal(items.filter((i) => i.w === 140 && i.d === 60).length, 2)
  assert.deepEqual(problems(items), [])
})
test('Every hinged opening matches its frame in the shell', () => {
  for (const [x, z, dx, dz, id] of doors) {
    const wall = walls.find((w) => w.ids.includes(id) && w.k === (id === 'kitchen' ? 'entry' : 'door'))
    assert.ok(wall)
    assert.equal(wall.l, Math.abs(dx))
    assert.equal(wall.v ? wall.z : wall.x, wall.v ? Math.min(z, z + dz) : Math.min(x, x + dx))
  }
})
test('Detects corner, swing, height and overlap issues without flagging hidden pieces', () => {
  const a = make('custom', 'master', 180, 388)
  assert.equal(contained(a), false)
  const i = make('custom', 'master', 164, 459)
  assert.ok(problems([i]).some((p) => p.text.includes('swing')))
  const j = make('custom', 'second', 440, 230)
  assert.ok(problems([j, { ...j }]).some((p) => p.j))
  assert.equal(problems([j, { ...j, hidden: true }]).length, 0)
  assert.ok(problems([{ ...j, h: 280 }]).length)
})
test('Pasted listing dimensions convert to centimetres without inventing absent sizes', () => {
  assert.deepEqual(parseSizes('450 × 350 × 750 mm'), [45, 35, 75])
  assert.deepEqual(parseSizes('1.2m x 600mm x 75cm'), [120, 60, 75])
  assert.deepEqual(parseSizes('https://example.org/Oak-Table-110x80x74cm'), [110, 80, 74])
  assert.deepEqual(parseSizes('H 80 cm W 35 cm D 45 cm'), [35, 45, 80])
  assert.equal(parseSizes('https://example.org/a.134538.9504040'), null)
})
