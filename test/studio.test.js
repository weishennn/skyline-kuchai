import test from 'node:test'
import assert from 'node:assert/strict'
import { legacyHome } from './fixtures/legacy-homes.js'
import { box, doors, gifts, masterFit, problems, rects, walls } from '../src/plan.js'
import { clearances, masterGap, safeItems, trialPose, violation } from '../src/placement.js'
import { isWalkable, moveWalker, roomAt, walkStart } from '../src/walk.js'

const scenes = ['twin', 'solo', 'roomy']
const shown = (items, key) => items.filter((i) => i.room === 'master' && i.key === key && !i.hidden)
const dims = ({ w, d, h }) => [w, d, h]
const shell = () => ({ walls, doors, master: rects('master') })

test('all studio layouts and drag previews leave the L-shaped bedroom, window and door swings fixed', () => {
  const before = structuredClone(shell())
  assert.deepEqual(rects('master'), [
    [10, 54, 320, 374],
    [10, 374, 210, 499],
  ])
  assert.deepEqual(
    doors.filter((d) => d[4] === 'master' || d[4] === 'bath'),
    [
      [210, 483, -82, -82, 'master'],
      [153, 517, -75, 75, 'bath'],
    ],
  )
  assert.deepEqual(
    walls
      .filter((w) => w.ids.includes('master') && w.k !== 'wall')
      .map(({ x, z, l, t, v, k }) => [x, z, l, t, v, k]),
    [
      [50, 36, 252, 18, false, 'window'],
      [210, 401, 82, 16, true, 'door'],
      [78, 499, 75, 18, false, 'door'],
    ],
  )
  for (const scene of scenes) {
    const items = legacyHome(scene)
    assert.deepEqual(problems(items), [], scene)
    assert.deepEqual(safeItems(items), items, scene)
    const desk = shown(items, 'magnus')[0]
    const original = { ...desk }
    assert.match(violation({ ...desk, x: 0 }, items), /wall/)
    const preview = trialPose(desk, -1000, desk.z, 'master', items)
    assert.equal(box(preview.item)[0], 10)
    assert.deepEqual(desk, original)
    assert.match(violation({ ...desk, x: 135, z: 450 }, items), /door swing/)
    assert.deepEqual(shell(), before)
  }
})

test('MAGNUS Pro stations use full desktops, chair bases, LED cabinets and pegboards', () => {
  for (const scene of scenes) {
    const items = legacyHome(scene)
    const solo = scene === 'solo'
    const desks = shown(items, 'magnus').sort((a, b) => a.x - b.x)
    const chairs = items
      .filter((i) => i.room === 'master' && i.form === 'chair' && !i.hidden)
      .sort((a, b) => a.x - b.x)
    assert.equal(desks.length, solo ? 1 : 2)
    assert.deepEqual(
      chairs.map((i) => i.key),
      solo ? ['regular'] : ['regular', 'small'],
    )
    for (const [index, desk] of desks.entries()) {
      const chair = chairs[index]
      assert.deepEqual(dims(desk), [150, 70, 74])
      assert.equal(desk.r, 0)
      assert.deepEqual([chair.w, chair.d, chair.r, chair.x], [70, 70, 180, desk.x])
      assert.equal(box(desk)[3] - box(chair)[1], scene === 'roomy' ? 26 : 21.5)
      const available = scene === 'roomy' ? 47 : 3.5
      assert.equal(clearances(chair, items)[3].gap, available)
      assert.equal(violation({ ...chair, z: chair.z + available }, items), '')
      assert.match(violation({ ...chair, z: chair.z + available + 1 }, items), /Overlaps/)
    }
    if (!solo) {
      assert.deepEqual(masterFit(items), { width: 310, needed: 300, shortfall: 0 })
      const [left, right] = desks.map(box)
      assert.deepEqual([left[0] - 10, right[0] - left[2], 320 - right[2]], [4, 2, 4])
    }
    assert.deepEqual(shown(items, 'cabinet').map(dims), Array(solo ? 2 : 1).fill([121, 37, 152]))
    assert.equal(shown(items, 'pegboard').length, solo ? 1 : 2)
    const [shelf] = shown(items, 'collectors')
    assert.deepEqual(dims(shelf), [180, 18, 23])
    assert.equal(shelf.y, 242)
    assert.equal(box(shelf)[1], 54)
    const displays = shown(items, 'showcase')
    assert.equal(displays.length, 2)
    assert.ok(displays.every((i) => i.y >= 200 && i.y + i.h <= 270 && i.d === 26))
  }
})

test('MALM and PAX fit but the full 34 cm aisle blocks a 44 cm walker in twin and solo', () => {
  for (const scene of ['twin', 'solo']) {
    const items = legacyHome(scene)
    const bed = shown(items, 'malm')[0],
      wardrobe = shown(items, 'pax')[0]
    assert.deepEqual(dims(bed), [195, 210, 100])
    assert.deepEqual(dims(wardrobe), [200, 66, 236.4])
    assert.equal(masterGap(items), 34)
    assert.equal(box(bed)[0] - box(wardrobe)[2], 34)
    const start = walkStart('master', items, scene)
    assert.ok(start && isWalkable(...start, items))
    assert.equal(roomAt(...start), 'master')
    for (let x = 10; x < 320; x++) assert.equal(isWalkable(x, 330, items), false)
    const entry = moveWalker([300, 445], -200, 0, items)
    assert.equal(roomAt(...entry), 'master')
    assert.ok(moveWalker(entry, 0, -300, items)[1] > box(bed)[3])
  }
})

test('a queen and slim sliding unit leave a 63.5 cm foot gap and a clear route from the foyer to both chairs', () => {
  const items = legacyHome('roomy')
  const bed = shown(items, 'queen')[0],
    wardrobe = shown(items, 'slimpax')[0]
  assert.deepEqual(dims(bed), [156, 205, 93])
  assert.deepEqual(dims(wardrobe), [200, 40, 236.4])
  assert.equal(box(bed)[0] - box(wardrobe)[2], 63.5)
  assert.equal(clearances(bed, items)[0].gap, 63.5)
  const stored = items.filter((i) => i.room === 'master' && i.parked && i.hidden)
  assert.deepEqual(stored.map((i) => i.key).sort(), ['malm', 'pax'])
  const aisle = Math.round((box(bed)[0] + box(wardrobe)[2]) / 2)
  const destination = box(shown(items, 'regular')[0])[3] + 24
  let p = [845, 1005]
  assert.equal(roomAt(...p), 'foyer')
  for (const [x, z] of [
    [845, 815],
    [876, 815],
    [876, 445],
    [aisle, 445],
    [aisle, destination],
    [165, destination],
    [241, destination],
    [165, destination],
    [165, 155],
  ]) {
    p = moveWalker(p, x - p[0], z - p[1], items)
    assert.deepEqual(p.map(Math.round), [x, z])
  }
  assert.equal(roomAt(...p), 'master')
  assert.ok(isWalkable(...p, items))
})

test('studio options retain the furnished rooms and every developer fitting at its original size and position', () => {
  const physical = ({ key, room, x, y, z, r, w, d, h }) => [room, key, x, y, z, r, w, d, h]
  const common = (items) =>
    items
      .filter((i) => !i.hidden && !i.gift && i.room !== 'master' && i.form !== 'chair' && i.key !== 'office')
      .map(physical)
      .sort()
  const original = common(legacyHome('home'))
  const fixtures = gifts().map(physical).sort()
  assert.equal(fixtures.filter((row) => row[1] !== 'glass').length, 14)
  assert.deepEqual(
    fixtures.filter((row) => row[1] === 'glass'),
    [
      ['bath', 'glass', 50, 0, 680, 0, 80, 3, 200],
      ['bath2', 'glass', 217, 0, 680, 0, 80, 3, 200],
    ],
  )
  for (const scene of scenes) {
    const items = legacyHome(scene)
    assert.deepEqual(common(items), original)
    assert.deepEqual(
      items
        .filter((i) => i.gift && !i.hidden)
        .map(physical)
        .sort(),
      fixtures,
    )
    assert.deepEqual(
      dims(items.find((i) => i.room === 'second' && i.key === 'office' && !i.hidden)),
      [48, 51, 82],
    )
  }
})
