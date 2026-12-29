import test from 'node:test'
import assert from 'node:assert/strict'
import { legacyHome } from './fixtures/legacy-homes.js'
import {
  make,
  bounds,
  doors,
  problems,
  box,
  parseSizes,
  contained,
  walls,
  masterFit,
  fitInside,
  rooms,
} from '../src/plan.js'
test('Reference layout keeps one real desk and chair inside the unmodified master bedroom', () => {
  const layout = legacyHome('plan')
  assert.deepEqual(bounds('master'), [10, 54, 320, 499])
  const [bed, pax, ...rest] = layout
  assert.deepEqual([bed.w, bed.d], [195, 210])
  assert.equal(box(bed)[0] - box(pax)[2], 34)
  const personal = rest.filter((i) => !i.gift)
  assert.deepEqual(
    personal.map((i) => i.key),
    ['desk', 'regular'],
  )
  const [desk, chair] = personal
  assert.deepEqual([desk.w, desk.d], [160, 80])
  assert.ok(box(chair)[2] < box(bed)[0])
  assert.deepEqual(problems(layout), [])
})
test('The full-size desk pair remains 10 cm too wide, in each legacy home', () => {
  const shell = structuredClone({ walls, rooms })
  for (const mode of ['plan', 'aisle', 'compact', 'split', 'shell']) {
    const items = legacyHome(mode)
    assert.deepEqual(masterFit(items), { width: 310, needed: 320, shortfall: 10 })
    for (const item of items) assert.deepEqual(fitInside(item), [item.x, item.z])
  }
  assert.deepEqual({ walls, rooms }, shell)
})
test('Clamping a second desk against the wall yields an overlap, never a moved partition', () => {
  const desk = make('desk', 'master', 90, 94)
  const other = make('desk', 'master', 250, 94)
  const before = structuredClone(other)
  const [x, z] = fitInside(other)
  assert.deepEqual([x, z], [240, 94])
  assert.deepEqual(other, before)
  assert.equal(problems([desk, { ...other, x, z }])[0].text, 'Overlaps UTMANING')
  assert.equal(fitInside({ ...desk, w: 320 }), null)
})
test('L-shaped spaces use the nearest valid leg, including valid placements across floor seams', () => {
  const piece = make('custom', 'master', 100, 374, 0, { w: 80, d: 50 })
  assert.deepEqual(fitInside(piece), [100, 374])
  assert.deepEqual(fitInside(piece, 180, 391), [170, 391])
  assert.deepEqual(fitInside(piece, 258, 382), [258, 349])
  assert.deepEqual(fitInside(piece, 400, 0), [280, 79])
  assert.equal(fitInside({ ...piece, w: 201, d: 321 }), null)
  const worktop = make('custom', 'kitchen', 738, 920, 0, { w: 100, d: 60 })
  assert.deepEqual(fitInside(worktop), [738, 920])
  assert.deepEqual(fitInside(worktop, 810, 930), [810, 923])
})
test('Rotated and hidden items obey the same bounds, including sub-centimetre positions', () => {
  const desk = make('desk', 'master', 400, 0, 90, { hidden: true })
  assert.deepEqual(fitInside(desk), [280, 134])
  const rotated = { ...desk, w: 320, d: 80.1 }
  const [x, z] = fitInside(rotated)
  assert.deepEqual([x, z], [279.95, 214])
  assert.ok(contained({ ...rotated, x, z }))
  assert.equal(fitInside({ ...rotated, r: 0 }), null)
  assert.equal(fitInside({ ...rotated, w: 446 }), null)
  assert.equal(fitInside(desk, NaN, 0), null)
})
test('Developer shell keeps the original groups and two provisional screens, with optional bedrooms empty', () => {
  const shell = legacyHome('shell')
  assert.equal(shell.filter((i) => i.key !== 'glass').length, 14)
  assert.equal(shell.filter((i) => i.key === 'glass').length, 2)
  assert.equal(shell.filter((i) => !i.gift).length, 0)
  assert.equal(shell.filter((i) => i.key === 'shower').length, 2)
  assert.equal(shell.filter((i) => i.key === 'washer' || i.key === 'fridge').length, 0)
  assert.equal(legacyHome('plan').filter((i) => ['second', 'third'].includes(i.room)).length, 0)
  assert.deepEqual(problems(shell), [])
})
test('Split setup includes all eight requested pieces with clear footprints', () => {
  const items = legacyHome('split')
  assert.equal(items.filter((i) => !i.gift).length, 8)
  assert.equal(items.filter((i) => i.key === 'cabinet' && i.room === 'master').length, 2)
  assert.equal(items.filter((i) => i.key === 'desk' && i.w === 160).length, 2)
  assert.deepEqual(problems(items), [])
})
test('Compact substitutes retain both chairs, MALM and PAX in master', () => {
  const items = legacyHome('compact')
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

test('Clear aisle keeps original sizes, both workstations and cabinets, and Bedroom 3 empty', () => {
  const items = legacyHome('aisle')
  const own = items.filter((i) => !i.gift)
  assert.deepEqual(problems(items), [])
  assert.deepEqual(own.map((i) => i.key).sort(), [
    'cabinet',
    'cabinet',
    'desk',
    'desk',
    'malm',
    'pax',
    'regular',
    'small',
  ])
  assert.equal(own.filter((i) => i.room === 'third').length, 0)
  assert.equal(own.filter((i) => i.room === 'second').length, 3)
  for (const i of own) {
    const normal = make(i.key, i.room, i.x, i.z)
    assert.deepEqual([i.w, i.d, i.h], [normal.w, normal.d, normal.h])
  }
  const foot = box(own.find((i) => i.key === 'malm'))[0]
  for (const i of own.filter((i) => i.key === 'cabinet')) assert.equal(foot - box(i)[2], 62)
})
