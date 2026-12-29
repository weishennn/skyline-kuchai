import test from 'node:test'
import assert from 'node:assert/strict'
import { make, preset, problems, modelKey, deskChoices, box } from '../src/plan.js'
import { deskAt, deskBedGap, drawerIssue } from '../src/desks.js'
import { familyPlan } from '../src/cloud.js'

test('Bedroom 2 keeps its queen, chair and relocated cupboard when swapping the 80 cm desk', () => {
  const items = preset('malm165').filter((i) => i.room === 'second')
  Object.assign(
    items.find((i) => i.key === 'slim'),
    { x: 538.6, z: 104.5, r: 90 },
  )
  const old = make('desk', 'second', 420, 96)
  const saved = structuredClone(items)
  assert.equal(deskBedGap(old, items), 31)
  for (const key of Object.keys(deskChoices)) {
    const desk = deskAt(old, key)
    const placed = items.map((i) => (i.key === 'cfdrawer' ? desk : i))
    assert.equal(deskBedGap(desk, placed), 51)
    assert.deepEqual(box(desk), [340, 56, key === 'arise140' ? 480 : 500, 116])
    assert.deepEqual(problems(placed), [])
    if (deskChoices[key].range) assert.equal(drawerIssue(desk, placed), '')
  }
  assert.deepEqual(items, saved)
})

test('cycling desk widths does not shift the back corner in any rotation', () => {
  for (const [r, x, z] of [
    [0, 410, 86],
    [90, 410, 106],
    [180, 430, 106],
    [270, 430, 86],
  ]) {
    const source = make('desk', 'second', 420, 96, r)
    const preview = deskAt(source, 'arise140')
    assert.deepEqual([preview.x, preview.z, preview.r, preview.id], [x, z, r, source.id])
    assert.deepEqual(deskAt(preview, 'desk'), source)
  }
})

test('drawer check accounts for desk height, the low Duo arms, and obstacles', () => {
  const desk = make('cfdrawer', 'second', 420, 86, 0, { h: 71 })
  const chair = make('duov3', 'second', 400, 145, 180)
  assert.equal(drawerIssue(desk, [chair]), '')
  assert.deepEqual(problems([desk, chair]), [])
  assert.ok(drawerIssue(desk, [{ ...chair, h: 125 }]))
  const box = make('custom', 'second', 420, 126, 0, { w: 10, d: 10, h: 75 })
  assert.ok(drawerIssue(desk, [box]))
  assert.equal(drawerIssue({ ...desk, h: 118 }, [box]), '')
  assert.equal(drawerIssue(desk, [{ ...box, hidden: true }]), '')
})

test('the right drawer pedestal stops a chair from tucking beneath it', () => {
  const desk = make('anker160', 'second', 420, 86)
  const chair = make('duov3', 'second', 450, 142, 180)
  assert.equal(problems([desk, chair]).length, 1)
  assert.deepEqual(problems([desk, { ...chair, x: 390 }]), [])
})

test('family saves the desk and height but never a local drawer preview', () => {
  for (const key of Object.keys(deskChoices)) {
    const desk = make(key, 'second', 420, 86, 0, { drawerOpen: true })
    if (deskChoices[key].range) desk.h = 96.5
    const [wire] = familyPlan(
      JSON.stringify({ version: 4, layout: 'malm165', dirty: true, items: [desk] }),
    ).items
    assert.equal(wire.key, 'desk')
    assert.equal(wire.h, desk.h)
    assert.equal(wire.url, deskChoices[key].url)
    assert.equal(modelKey(wire), key)
    assert.equal(modelKey({ ...wire, model: undefined }), key)
    assert.equal(wire.drawerOpen, undefined)
    assert.equal(wire.id, undefined)
  }
  assert.equal(modelKey({ key: 'desk', model: 'bogus' }), 'desk')
})
