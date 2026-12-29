import test from 'node:test'
import assert from 'node:assert/strict'
import { legacyHome } from './fixtures/legacy-homes.js'
import { box, make, problems, rects, walls } from '../src/plan.js'
import {
  bedSwap,
  clearances,
  findPlace,
  masterGap,
  previewItems,
  replaceBed,
  safeItems,
  stash,
  suggestPlacement,
  violation,
  withScreens,
} from '../src/placement.js'
import { createMover } from '../src/redesign.js'
import { isWalkable, moveWalker } from '../src/walk.js'

const masterBed = (items) => items.find((i) => i.room === 'master' && i.form === 'bed' && !i.hidden)

test('Queen auto-fit uses the clear bay after either removing or storing MALM', () => {
  const shell = structuredClone(walls)
  for (const mode of ['solo', 'twin'])
    for (const remove of [true, false]) {
      const items = legacyHome(mode)
      if (remove) items.splice(items.indexOf(masterBed(items)), 1)
      else stash(masterBed(items))
      const before = structuredClone(items)
      const queen = make('queen', 'master', 0, 0)
      assert.equal(findPlace(queen, items), null)
      assert.equal(suggestPlacement(queen, items, { auto: false }), null)
      const fit = suggestPlacement(queen, items)
      assert.equal(fit.r, 270)
      assert.deepEqual([fit.w, fit.d], [156, 205])
      assert.deepEqual(box(fit), [115, 217, 320, 373])
      assert.equal(masterGap([...items, fit]), 39)
      assert.deepEqual(
        clearances(fit, items).map((c) => c.gap),
        [39, 42.5, 0, 1],
      )
      assert.equal(violation(fit, items), '')
      assert.deepEqual(items, before)
    }
  assert.deepEqual(walls, shell)
})

test('Repeated swaps reuse stored beds and keep both headboard and other furniture in place', () => {
  const items = legacyHome('twin')
  const old = masterBed(items)
  const rest = structuredClone(items.filter((i) => i !== old))
  for (const key of ['queen', 'malm', 'queen', 'malm']) {
    const bed = masterBed(items)
    const { next, fit } = bedSwap(bed, items)
    assert.equal(violation(fit, items), '')
    replaceBed(bed, next, fit, items)
    assert.equal(masterBed(items).key, key)
    assert.equal(masterBed(items).r, 270)
    assert.deepEqual(box(next).slice(2), [320, 373])
    assert.equal(items.length, rest.length + 2)
    assert.deepEqual(problems(items), [])
  }
  assert.equal(masterBed(items), old)
  assert.deepEqual(
    items.filter((i) => i.room !== 'master' || i.form !== 'bed'),
    rest,
  )
})

test('A late screen upgrade respects saved layouts, custom pieces, hidden showers and subsequent deletions', () => {
  const legacy = legacyHome('twin').filter((i) => i.key !== 'glass')
  stash(masterBed(legacy))
  const custom = make('custom', 'bath', 62, 680, 0, { w: 16, d: 14, h: 82 })
  legacy.push(custom)
  const snapshot = structuredClone(legacy)
  for (const version of [1, 2, 3]) {
    const migrated = safeItems(withScreens(legacy, version))
    assert.deepEqual(migrated.slice(0, -2), snapshot)
    assert.ok(migrated.find((i) => i.key === 'glass' && i.room === 'bath').parked)
    assert.ok(!migrated.find((i) => i.key === 'glass' && i.room === 'bath2').hidden)
    assert.deepEqual(withScreens(migrated, version), migrated)
  }
  assert.deepEqual(withScreens(legacy, 4), snapshot)
  stash(legacy.find((i) => i.key === 'shower' && i.room === 'bath'))
  assert.deepEqual(
    withScreens(legacy, 3)
      .filter((i) => i.key === 'glass')
      .map((i) => i.room),
    ['bath2'],
  )
})

test('Wall faces bound the usable floor and both shower panels have a walkable side opening', () => {
  const items = legacyHome('shell')
  const [a, t, b, v] = rects('master')[0]
  const shared = walls.find((w) => w.v && w.ids.includes('master') && w.ids.includes('second'))
  assert.deepEqual([b - a, v - t, shared.t], [310, 320, 18])
  assert.equal(b, shared.x)
  assert.equal(shared.x + shared.t, rects('second')[0][0])
  for (const room of ['bath', 'bath2']) {
    const [left, , right] = rects(room)[0]
    const screen = items.find((i) => i.room === room && i.key === 'glass')
    assert.equal(right - box(screen)[2], room === 'bath' ? 70 : 63)
    const opening = left + 115
    // Enter through the centre of the open door and step past its leaf
    // before turning to the shower. At z=580 the second door is in the way.
    const entry = room === 'bath' ? 115 : 268
    assert.deepEqual(moveWalker([entry, 486], 0, 124, items), [entry, 610])
    assert.deepEqual(moveWalker([entry, 610], opening - entry, 0, items), [opening, 610])
    assert.deepEqual(moveWalker([opening, 610], 0, 114, items), [opening, 724])
    if (room === 'bath2') assert.equal(isWalkable(opening, 580, items), false)
    assert.deepEqual(moveWalker([opening, 724], -66, 0, items), [left + 49, 724])
    assert.ok(!isWalkable(left + 49, 680, items))
    assert.deepEqual(moveWalker([left + 49, 724], 0, -80, items), [left + 49, 704])
  }
})

// The real placement controller runs with tiny DOM and rendering adapters.
// Count each persistence call to prevent requiring a second confirmation.
function editor(items, room = 'master') {
  const state = { items, room, snap: false, mode: '3d' }
  const noop = () => {}
  const classList = { toggle: noop, add: noop, remove: noop }
  const nodes = {}
  const root = {
    body: { classList },
    querySelector: (id) =>
      (nodes[id] ??= {
        classList,
        focus: noop,
        setAttribute: noop,
        getBoundingClientRect: () => ({ left: 800, right: 900, top: 800, bottom: 900 }),
      }),
  }
  const history = []
  const mover = createMover(
    state,
    { move: noop, updateItems: noop },
    {
      changeTool: noop,
      toast: noop,
      ui: noop,
      commit: (edit) => {
        history.push(structuredClone(items))
        edit()
      },
    },
    root,
  )
  const pointer = { clientX: 200, clientY: 200, buttons: 1 }
  return { mover, state, nodes, history, pointer }
}

test('Blocked rotations stay editable. A legal drag saves once after either a drag, Move or Storage', () => {
  for (const path of ['direct', 'move', 'storage']) {
    const items = legacyHome('twin')
    const bed = masterBed(items)
    if (path === 'storage') stash(bed)
    const snapshot = structuredClone(items)
    const { mover, state, nodes, history, pointer } = editor(items)
    mover.begin(bed, { drag: path === 'direct' })
    mover.aim(215, 178, pointer)
    mover.finish()
    assert.ok(state.trial.reason)
    assert.equal(nodes['#placeDone'].textContent, 'Find fit')
    for (const angle of [0, 90, 180, 270]) {
      mover.rotate()
      assert.equal(state.trial.item.r, angle)
      assert.match(nodes['#placeStatus'].textContent, new RegExp('^' + angle + '°'))
    }
    assert.deepEqual(items, snapshot)
    assert.equal(history.length, 0)
    mover.aim(211, 275.5, pointer)
    mover.finish()
    assert.equal(history.length, 1)
    assert.ok(!mover.active())
    assert.equal(masterBed(items).x, 211)
    assert.deepEqual(problems(items), [])
  }
})

test('A newly added draft can rotate through a conflict, be cancelled, saved by tap or stored even if oversized', () => {
  const items = legacyHome('twin')
  stash(masterBed(items))
  const { mover, state, history } = editor(items)
  const q = make('queen', 'master', 0, 0)
  mover.begin(q, { added: true })
  assert.ok(state.trial.reason)
  assert.equal(previewItems(items, state.trial).length, items.length + 1)
  mover.cancel()
  assert.equal(items.includes(q), false)
  mover.begin(q, { added: true })
  mover.rotate()
  assert.equal(state.trial.item.r, 90)
  mover.findFit()
  assert.ok(!state.trial.reason)
  mover.finish()
  assert.equal(history.length, 1)
  assert.equal(masterBed(items).id, q.id)
  const huge = make('custom', 'master', 0, 0, 0, { w: 600, d: 500 })
  mover.begin(huge, { added: true })
  mover.rotate()
  mover.finish()
  assert.ok(mover.active())
  assert.equal(history.length, 1)
  mover.save(true)
  assert.equal(history.length, 2)
  assert.ok(huge.parked && huge.hidden)
  assert.deepEqual([huge.w, huge.d, huge.r], [600, 500, 90])
})

test('Direct angle choices and a pinch interruption preserve the preview without saving a partial drag', () => {
  const items = legacyHome('twin')
  const bed = masterBed(items)
  const { mover, state, nodes, history, pointer } = editor(items)
  const before = structuredClone(items)
  mover.begin(bed, { rotate: true })
  assert.ok(state.trial.reason)
  mover.rotate(270)
  assert.deepEqual(box(state.trial.item), box(bed))
  const start = state.trial
  mover.aim(125, 190, pointer)
  assert.ok(state.trial.reason)
  mover.interrupt(start)
  assert.equal(nodes['#placeDone'].disabled, false)
  assert.deepEqual(box(state.trial.item), box(bed))
  mover.rotate(0)
  assert.ok(state.trial.reason)
  mover.rotate(90)
  assert.equal(state.trial.reason, '')
  mover.cancel()
  assert.equal(history.length, 0)
  assert.deepEqual(items, before)
})

test('Storing a blocked dimension edit retains the new size and the original return point', () => {
  const items = legacyHome('twin')
  const bed = masterBed(items)
  const { mover, state, history } = editor(items)
  const { x, z } = bed
  mover.begin(bed, { proposal: { ...bed, w: 400, d: 500 } })
  assert.ok(state.trial.reason)
  mover.rotate(90)
  mover.save(true)
  assert.equal(history.length, 1)
  assert.ok(bed.parked && bed.hidden)
  assert.deepEqual([bed.w, bed.d, bed.x, bed.z, bed.r], [400, 500, x, z, 90])
})

test('Storing an obstructed bed swap leaves the existing bed in its room', () => {
  const items = legacyHome('twin')
  const original = masterBed(items)
  const { next, proposal } = bedSwap(original, items)
  const { mover, state } = editor(items)
  const originalPose = structuredClone(original)
  mover.begin(original, { proposal, replacement: next })
  mover.rotate(0)
  assert.ok(state.trial.reason)
  mover.save(true)
  assert.deepEqual(masterBed(items), originalPose)
  assert.ok(next.parked && next.hidden)
  assert.equal(next.r, 0)
  assert.equal(new Set(items.map((i) => i.id)).size, items.length)
})
