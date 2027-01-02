import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { box, make, rects, problems } from '../src/plan.js'
import { violation } from '../src/placement.js'
import { walkStart, isWalkable } from '../src/walk.js'
import { familyPlan } from '../src/cloud.js'
import { sameLayout, mergePlans, identify } from '../src/coedit.js'
import { readTour } from '../src/guest-data.js'
import {
  changeDesign,
  packDesign,
  restoreDesign,
  designURL,
  carpentryDefault,
  fittedRoom,
  fanStudy,
  drawerStudy,
  arcs,
  partOf,
} from '../src/room-design.js'
import { roomDiagram } from '../src/joinery-plan.js'
import { fittedMesh } from '../src/joinery-3d.js'

const newRoom = () => fittedRoom([])
const original = () => [
  make('sofa', 'living', 816, 204, 270),
  ...newRoom()
    .slice(0, 2)
    .map((i) => ({ ...i, id: crypto.randomUUID() })),
]
const base = (items) => ({ items, layout: 'malm165', dirty: false, version: 4 })
const wire = (s) => familyPlan(JSON.stringify({ ...base([]), ...packDesign(s) }))

test('the window bed, split AC and all walls stay fixed while full-height joinery fits', () => {
  const source = original()
  const before = structuredClone(source)
  const walls = structuredClone(rects('second'))
  const items = fittedRoom(source)
  const [ac, bed, robe, desk, upper, chair] = items
  assert.deepEqual(source, before)
  assert.deepEqual(rects('second'), walls)
  assert.deepEqual(box(ac), box(source[1]))
  assert.deepEqual(box(bed), [405, 54, 598, 211])
  assert.deepEqual([robe.w, robe.d, robe.h, robe.r], [91.44, 60.96, 270, 270])
  assert.deepEqual([desk.w, desk.d, desk.h], [160, 60, 75])
  assert.equal(box(desk)[0] - (346 + 86), 6)
  assert.equal(upper.y + upper.h, 270)
  assert.equal(upper.y - desk.h, 80)
  assert.equal(upper.d, 32)
  assert.ok(box(upper)[1] - upper.w / 5 - box(robe)[3] > 4)
  assert.equal(box(chair)[3], box(desk)[1] - 1)
  assert.deepEqual(problems(items), [])
  for (const i of items) assert.equal(violation(i, items), '')
  const start = walkStart('second', items, 'malm165', true)
  assert.ok(start[0] < 405 && start[1] < 150)
  assert.ok(isWalkable(...start, items))
  assert.ok(isWalkable(395, 350, items))
})
test('blocked head drawer never opens, and the other checks the actual chair position', () => {
  const items = newRoom(),
    result = drawerStudy(items)
  assert.equal(result.head.gap, 3)
  assert.equal(result.headOK, false)
  assert.equal(result.depth, 46)
  assert.equal(result.foot.gap, 54)
  assert.equal(result.footOK, true)
  items[5].z -= 10
  assert.equal(drawerStudy(items).footOK, false)
  items[5].z += 10
  items[2].hidden = true
  assert.equal(drawerStudy(items).headOK, true)
})
test('blade disc vs closed fronts and 90 degree swings includes hinge travel between endpoints', () => {
  const items = newRoom(),
    opts = carpentryDefault()
  const {
    center,
    parts: { robe, bridge },
    wall,
  } = fanStudy(items, opts)
  assert.deepEqual(center, [468, 214])
  assert.equal(wall, 76.7)
  assert.equal(robe.slide, 15.7)
  assert.equal(robe.hinge, -30)
  assert.equal(bridge.hinge, 42.7)
  assert.equal(bridge.slide, 74.7)
  assert.equal(bridge.arcs.length, 5)
  assert.equal(robe.arcs.length, 0)
  const hinged = fanStudy(items, { ...opts, doors: 'hinge' }).parts.robe
  assert.equal(hinged.arcs.length, 2)
  assert.equal(hinged.clear, -30)
  assert.equal(fanStudy(items, { ...opts, diameter: 56 }).parts.robe.slide, -2.1)
  assert.equal(fanStudy(items, { ...opts, across: 110 }).parts.robe.slide, 35.7)
  assert.equal(
    fanStudy(items, { ...opts, along: 188, across: 161, diameter: 32, doors: 'hinge' }).parts.robe.hinge,
    -39.1,
  )
  assert.match(roomDiagram(items, opts), /circle/)
  assert.ok(!roomDiagram(items, opts).includes('NaN'))
  for (const r of [0, 90, 180, 270]) {
    const unit = { ...items[2], r }
    for (const arc of arcs(unit, 'hinge')) {
      assert.equal(Math.round(Math.hypot(...arc.open.map((a, k) => a - arc.hinge[k])) * 100), 4572)
    }
  }
})
test('fitted and original rooms retain different furniture, links and positions on switching and reloading', () => {
  const old = original()
  old[2].url = 'https://www.ikea.com/my/en/p/bed-99999999/'
  const state = { items: structuredClone(old) }
  changeDesign(state, true)
  state.items.find((i) => partOf(i) === 'desk').w = 150
  state.items[0].color = '#123456'
  state.cabinet.tray = true
  changeDesign(state, false)
  assert.deepEqual(state.items.slice(1), old.slice(1))
  assert.equal(state.items[0].color, '#123456')
  assert.equal(state.cabinet.tray, false)
  state.items[2].w = 153
  const p = packDesign(state)
  assert.ok(!('cabinet' in p))
  const next = { renovated: true }
  restoreDesign(next, p.items, p.builtins)
  assert.equal(next.items.find((i) => partOf(i) === 'desk').w, 150)
  assert.equal(next.items.find((i) => i.key === 'queen').w, 157)
  changeDesign(next, false)
  assert.equal(next.items[2].w, 153)
  assert.equal(next.items[2].url, old[2].url)
  assert.equal(designURL('https://example.com/', false), 'https://example.com/')
  assert.equal(
    designURL('https://example.com/view.html', true),
    'https://example.com/view.html?room=second&layout=renovated',
  )
})
test('simultaneous family edits in opposite layouts merge without false collisions or leaking product links', async () => {
  const state = { items: original() }
  const initial = wire(state)
  changeDesign(state, true)
  const root = wire(state)
  assert.ok(!sameLayout(initial, root))
  const a = structuredClone(root),
    b = structuredClone(root)
  a.builtins[3].w = 152
  b.items[2].color = '#baa593'
  const m = mergePlans(root, a, b)
  assert.ok(!m.issue, m.issue)
  assert.equal(m.plan.builtins[3].w, 152)
  assert.equal(m.plan.items[2].color, '#baa593')
  const first = mergePlans(initial, a, { ...initial, items: b.items })
  assert.ok(first.plan, first.issue)
  assert.equal(first.plan.builtins[3].w, 152)
  assert.equal(first.plan.items[2].color, '#baa593')
  const simultaneous = structuredClone(root)
  simultaneous.builtins[4].color = '#bea79a'
  const together = mergePlans(initial, a, simultaneous)
  assert.ok(together.plan, together.issue)
  assert.equal(together.plan.builtins[3].w, 152)
  assert.equal(together.plan.builtins[4].color, '#bea79a')
  assert.ok(sameLayout(identify(root), root))
  b.builtins[3].w = 154
  assert.ok(mergePlans(root, a, b).issue)
  a.builtins[3].url = 'https://example.com/'
  const tour = await readTour(null, async () => Response.json({ revision: 1, plan: a }))
  assert.equal(tour.builtins[3].detail, a.builtins[3].detail)
  assert.equal(tour.builtins[3].url, undefined)
  assert.equal(tour.builtins[3].w, 152)
  assert.equal(tour.items.length, initial.items.length)
})
test('3D carcasses respect the external cabinet sizes and projected door envelopes', (t) => {
  const old = globalThis.document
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
    if (old) globalThis.document = old
    else delete globalThis.document
  })
  for (const item of newRoom().filter(partOf)) {
    const build = (opts) => {
      const g = new T.Group()
      fittedMesh(g, item, opts, false)
      return new T.Box3().setFromObject(g, true)
    }
    const bounds = build(carpentryDefault())
    const dimensions = bounds.getSize(new T.Vector3())
    assert.ok(Math.abs(dimensions.x - item.w) < 0.1, item.name + ' width ' + dimensions.x)
    assert.ok(Math.abs(dimensions.y - item.h) < 0.1, item.name + ' height ' + dimensions.y)
    assert.ok(Math.abs(dimensions.z - item.d) < 0.1, item.name + ' depth ' + dimensions.z)
    if (partOf(item) === 'desk') continue
    const extended = build({ ...carpentryDefault(), opened: 1, doors: 'hinge' })
    assert.ok(extended.max.z <= item.d / 2 + arcs(item, 'hinge')[0].leaf)
    assert.ok(extended.max.z > item.d / 2 + arcs(item, 'hinge')[0].leaf - 2)
  }
})
