import test from 'node:test'
import assert from 'node:assert/strict'
import { defaultHome, box, make, problems, cooling, acDetail } from '../src/plan.js'
import { bedInfo, currentBed, surfaceHeight, tryPad, pairing } from '../src/bed-pairing.js'
import { mattresses, padProduct } from '../src/mattress-products.js'
import { familyPlan } from '../src/cloud.js'
import { sharedProductUrl } from '../src/products.js'
import { market, previewBar } from '../src/shopping-ui.js'
import { readTour } from '../src/guest-data.js'
import { sameLayout, mergePlans } from '../src/coedit.js'

const helpers = { esc: String, thumb: () => '', roomName: String }
function example() {
  const items = defaultHome()
  const i = currentBed(items, 'second')
  Object.assign(i, { d: 195, z: 276.5 })
  return items
}
test('195 cm outside length rules out an IKEA 200 cm pad even with a stale Queen label', () => {
  const items = example(),
    before = structuredClone(items)
  const bed = currentBed(items, 'second')
  assert.deepEqual(bedInfo(bed).size, [152, 190])
  assert.deepEqual(bedInfo(currentBed(items, 'third')).size, [150, 200])
  assert.deepEqual(bedInfo(make('malm', 'master', 0, 0)).size, [180, 200])
  assert.ok(tryPad(items, 'pad.second.current.vesteroy').reason)
  for (const p of mattresses) assert.equal(sharedProductUrl(p.url), p.url)
  const trial = tryPad(items, 'pad.second.current.cabana', true)
  assert.equal(trial.bed.id, bed.id)
  assert.equal(trial.bed.showMattress, true)
  assert.equal(trial.bed.mattress, 'cabana')
  assert.deepEqual(box(trial.bed), box(bed))
  assert.equal(trial.parked.length, 0)
  assert.deepEqual(items, before)
  assert.ok(!previewBar(trial, false, String).includes('applyProduct'))
  assert.equal(problems(trial.items).length, 0)
  const html = market('mattress.second', items, false, helpers)
  assert.ok(html.includes('DEOKETTI') && !html.includes('VESTERÖY'))
  assert.ok(tryPad(items, 'pad.second.malm.abygda').reason)
})
test('a mattress and frame share a footprint, keep both shopping links and save with no preview flags', () => {
  const items = example()
  const result = tryPad(items, 'pad.second.edda.cabana', true)
  assert.ok(!result.reason, result.reason)
  assert.equal(result.parked.length, 1)
  assert.equal(result.total, 1649)
  assert.equal(surfaceHeight(result.bed, result.mattress), 49)
  assert.equal(result.bed.h, 74)
  const saved = familyPlan(JSON.stringify({ items: result.items }))
  const piece = saved.items.find((i) => i.uid === result.bed.id)
  assert.equal(piece.showMattress, undefined)
  assert.match(piece.url, /edda/)
  assert.equal(padProduct(piece).code, 'cabana')
  const savedPanel = market('saved', result.items, false, helpers)
  assert.ok(savedPanel.includes(piece.url) && savedPanel.includes(result.mattress.url))
  const change = tryPad(result.items, 'pad.second.edda.hotel')
  assert.equal(change.bed.id, result.bed.id)
  assert.equal(change.bed.h, 78.13)
  assert.equal(change.parked.length, 0)
  assert.equal(pairing([], 'second', 'current'), null)
})
test('the mattress is an independent change during family sync', () => {
  const items = example()
  const wire = (items) => familyPlan(JSON.stringify({ items, layout: 'malm165', version: 4, dirty: true }))
  const base = wire(items)
  const next = wire(tryPad(items, 'pad.second.current.plush').items)
  assert.ok(!sameLayout(base, next))
  const remote = structuredClone(base)
  remote.items.find((i) => i.key === 'queen' && i.room === 'second').color = '#123123'
  const merged = mergePlans(base, next, remote).plan
  assert.equal(merged.items.find((i) => i.mattress === 'plush').color, '#123123')
})
test('guest data contains only dimension and AC style hints', async () => {
  const unit = cooling()[0]
  const bed = make('queen', 'third', 418, 621.5, 0, {
    detail: 'Mattress · 150x200x20',
    url: 'https://example.com/',
    mattress: 'private',
  })
  const result = await readTour(null, async () =>
    Response.json({ revision: 3, plan: { items: [unit, bed], layout: 'malm165' } }),
  )
  assert.deepEqual(result.items[1].padSpec, [150, 200, 20])
  assert.equal(result.items[1].url, undefined)
  assert.equal(result.items[1].mattress, undefined)
  assert.equal(result.items[0].detail, acDetail)
})
test('wall units are elevated gifts and avoid walls and tall furniture', () => {
  const units = cooling()
  assert.deepEqual(
    units.map((i) => i.room),
    ['living', 'master', 'second', 'third'],
  )
  assert.ok(units.every((i) => i.y >= 220 && i.y + i.h <= 270 && i.gift && i.detail === acDetail))
  assert.deepEqual(problems(defaultHome()), [])
  for (const unit of units) {
    const face = box(unit)
    assert.equal(
      unit.r === 90 ? face[0] : unit.r === 270 ? face[2] : face[3],
      { living: 616, master: 10, second: 598, third: 773 }[unit.room],
    )
  }
})
