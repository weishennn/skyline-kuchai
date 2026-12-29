import test from 'node:test'
import assert from 'node:assert/strict'
import { familyPlan, rebaseStack } from '../src/cloud.js'
import { identify, mergePlans, validId } from '../src/coedit.js'
import { familyCache } from '../src/family-ui.js'
import { make } from '../src/plan.js'

function example() {
  const items = [make('plant', 'second', 380, 100), make('plant', 'second', 550, 100)]
  return familyPlan(JSON.stringify({ version: 4, layout: 'malm165', dirty: true, items }))
}
test('undo reverts a local move and retains other family changes', () => {
  const start = example(),
    before = structuredClone(start)
  before.items[0].x = 402
  const after = structuredClone(before)
  after.items[0].color = '#abc123'
  after.items[1].name = 'Fern'
  const [undo] = rebaseStack([JSON.stringify(start)], before, after)
  const saved = JSON.parse(undo)
  assert.equal(saved.items[0].x, 380)
  assert.equal(saved.items[0].color, '#abc123')
  assert.equal(saved.items[1].name, 'Fern')
  after.items[0].x = 430
  assert.deepEqual(rebaseStack([JSON.stringify(start)], before, after), [])
})
test('matching legacy furniture gets stable and distinct IDs only within the same revision', () => {
  const old = example()
  old.items.forEach((i) => delete i.uid)
  const a = identify(old, 83),
    b = identify(old, 83),
    other = identify(old, 84)
  assert.deepEqual(a, b)
  assert.ok(a.items.every((i) => validId(i.uid)))
  assert.notEqual(a.items[0].uid, a.items[1].uid)
  assert.notEqual(a.items[0].uid, other.items[0].uid)
  assert.ok(mergePlans(a, b, other).issue)
  assert.ok(mergePlans(a, b, { ...b, epoch: crypto.randomUUID() }).issue)
})
test('two different drags cannot create a third position and only the disputed placement needs review', () => {
  const base = example(),
    a = structuredClone(base),
    b = structuredClone(base)
  a.items[0].x = 407
  a.items[0].name = 'Plant by window'
  b.items[0].z = 125
  b.items[1].name = 'Fern'
  const { ours, theirs, issue } = mergePlans(base, a, b)
  assert.match(issue, /placement/)
  assert.equal(ours.items[0].x, 407)
  assert.equal(ours.items[0].z, 100)
  assert.equal(theirs.items[0].x, 380)
  assert.equal(theirs.items[0].z, 125)
  for (const plan of [ours, theirs]) {
    assert.equal(plan.items[0].name, 'Plant by window')
    assert.equal(plan.items[1].name, 'Fern')
  }
  assert.deepEqual(mergePlans(base, a, a).plan, a)
})
test('each offline tab reopens its own pending draft before the shared browser cache', () => {
  const store = { getItem: () => 'last edit' }
  const tab = { getItem: (key) => (key === 'shared' ? 'my draft' : null) }
  assert.equal(familyCache(store, 'shared', null, tab), 'my draft')
  assert.equal(familyCache(store, 'other', null, tab), 'last edit')
})
