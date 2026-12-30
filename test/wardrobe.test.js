import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { box, make, rects, problems } from '../src/plan.js'
import { market, selection, previewBar } from '../src/shopping-ui.js'
import { wardrobeId } from '../src/wardrobe-panel.js'
import { slidingWardrobe } from '../src/models.js'
import { wardrobeSpace } from '../src/wardrobe.js'
import { compareProducts, previewProduct, listingProduct } from '../src/shopping.js'
import { products } from '../src/catalogue-my.js'
import { libraryPiece } from '../src/library.js'
import { familyPlan } from '../src/cloud.js'
import { readTour } from '../src/guest-data.js'
import { drawerCheck } from '../src/drawer-bed.js'
import { createAccess } from '../src/access.js'

function middleRoom() {
  return [
    make('pax', 'second', 394, 154, 90),
    make('queen', 'second', 519.5, 275.5, 180, {
      w: 157,
      d: 193,
      h: 64.5,
      detail: 'Drawer R divan · 26.5 cm base + 13 cm mattress',
      mattress: 'plush',
    }),
    make('cfdrawer', 'second', 518, 84),
    make('duov3', 'second', 522.2, 146.25, 180),
    make('custom', 'second', 349.5, 221.784, 90, {
      y: 225,
      h: 29,
      w: 85,
      d: 23,
      gift: true,
      detail: 'Split AC · indoor unit',
    }),
  ]
}
const stock = products.filter((p) => p.closet)
const helpers = { esc: String, roomName: String, thumb: () => '' }
test('a 117 cm KLEPPSTAD can gain 3 cm toward the bed while keeping its depth and original purchase link', () => {
  const items = middleRoom()
  const old = products.find((p) => p.kind === '衣柜' && p.size[0] === 117)
  items[0] = make('slim', 'second', 365.5, 112.5, 90, { w: 117, d: 55, h: 176, url: old.url })
  const before = structuredClone(items)
  const trial = compareProducts(items, selection(wardrobeId('second', '6985')))
  assert.ok(!trial.reason, trial.reason)
  const { piece, fit } = trial.trials[0]
  assert.deepEqual(box(items[0]), [338, 54, 393, 171])
  assert.deepEqual(box(piece), [338, 54, 393, 174])
  assert.equal(fit.min, 45)
  assert.equal(fit.drawers.remaining, 57)
  assert.deepEqual(problems(trial.items), [])
  assert.equal(trial.parked[0].url, old.url)
  assert.deepEqual(items, before)
})
test('120 cm sliding wardrobes leave the actual desk, chair, bed, AC and walls in place', () => {
  const items = middleRoom()
  const [pax, bed, ...rest] = items
  const initial = structuredClone(items),
    walls = structuredClone(rects('second'))
  assert.equal(drawerCheck(bed, items).remaining, -32)
  assert.equal(stock.length, 10)
  assert.equal(new Set(stock.map((p) => p.url)).size, stock.length)
  for (const p of stock) {
    assert.equal(p.size[0], 120)
    assert.ok(p.size[1] >= 50)
    const id = wardrobeId('second', p.closet)
    assert.equal(selection(id)[0][1], p)
    const t = compareProducts(items, selection(id))
    assert.ok(!t.reason, t.reason)
    const { piece, fit } = t.trials[0]
    assert.deepEqual(box(piece), [338, 54, 338 + p.size[1], 174])
    assert.equal(piece.r, 90)
    assert.equal(t.parked.length, 1)
    assert.equal(t.parked[0].id, pax.id)
    assert.deepEqual(
      t.items.filter((i) => i.id !== piece.id),
      [bed, ...rest],
    )
    assert.deepEqual(problems(t.items), [])
    assert.equal(fit.drawers.remaining, 57)
    assert.equal(fit.drawers.door, '床头')
    assert.equal(fit.min, Math.round((100 - p.size[1]) * 10) / 10)
    if (p.size[1] === 55)
      assert.deepEqual(fit.gaps, [
        { gap: 45, side: '上' },
        { gap: 96.5, side: '下' },
      ])
    const again = compareProducts(t.items, selection(id))
    assert.equal(again.parked.length, 0)
    assert.equal(again.items, t.items)
    assert.equal(listingProduct(piece), p)
  }
  assert.equal(wardrobeId('second', 'undefined'), '')
  assert.deepEqual(items, initial)
  assert.deepEqual(rects('second'), walls)
})
test('an obstructed wardrobe cannot auto-apply or push other furniture, and other room presets persist', () => {
  const items = middleRoom()
  const p = stock.find((p) => p.closet === '6985')
  const rooms = items.slice(1)
  const t = previewProduct(p, 'second', rooms)
  assert.equal(t.target, undefined)
  const blocked = previewProduct(p, 'second', [
    ...rooms,
    make('custom', 'second', 380, 98, 0, { w: 10, d: 10 }),
  ])
  assert.ok(blocked.reason)
  assert.equal(blocked.items, undefined)
  for (const depth of [50, 55, 60]) {
    const unit = libraryPiece('slide' + depth, 'all')
    assert.deepEqual([unit.room, unit.w, unit.d, unit.h], ['second', 120, depth, 200])
    assert.equal(unit.url, undefined)
    for (const r of [0, 90, 180, 270]) {
      const pose = { ...unit, x: 468, z: 214, r }
      assert.equal(wardrobeSpace(pose, []).min, (r % 180 ? 130 : 160) - depth / 2)
    }
  }
})
test('a dedicated category exposes exact sizes, colour links, depth filters, previews and safe View actions', () => {
  const items = middleRoom()
  const content = market('wardrobe.second', items, false, helpers)
  for (const p of stock) assert.ok(content.includes(p.url), p.name)
  assert.doesNotMatch(content, /单独添加|KLEPPSTAD|应用并保存/)
  assert.ok(content.indexOf('RM 450') < content.indexOf('RM 479'))
  assert.match(content, /西马包送装/)
  assert.match(market('wardrobe.second.50', items, false, helpers), /ALUX/)
  assert.doesNotMatch(market('wardrobe.second.50', items, false, helpers), /6985/)
  assert.match(market('wardrobe.third.569', [], true, helpers), /Orlin/)
  assert.match(market('wardrobe.master.other', [], false, helpers), /KLEPPSTAD/)
  assert.match(market('wardrobe.second.55', items, true, helpers), /单独添加/)
  assert.match(market('second', items, true, helpers), /products:wardrobe.second/)
  const access = createAccess({}, false)
  for (const action of ['slideDoor', 'closetDrawers'])
    assert.ok(access.allows(action) && access.allowsPreview(action))
  assert.ok(!access.allows('applyProduct'))
  const t = compareProducts(items, selection(wardrobeId('second', '6985')))
  const bar = previewBar({ ...t, drawerBed: items[1] }, false, String, 'second')
  assert.match(bar, /滑开柜门/)
  assert.match(bar, /拉床抽屉/)
  assert.doesNotMatch(bar, /应用并保存/)
})
test('linked wardrobe style survives family and guest rendering without sharing private or preview data', async () => {
  for (const p of stock) {
    const { piece } = previewProduct(p, 'second', middleRoom())
    const saved = familyPlan(JSON.stringify({ items: [{ ...piece, slideOpen: 1 }] })).items[0]
    assert.ok(!('slideOpen' in saved))
    assert.equal(saved.url, p.url)
    const tour = await readTour(null, async () =>
      Response.json({ revision: 25, plan: { layout: 'malm165', items: [saved] } }),
    )
    assert.equal(tour.items[0].detail, piece.detail)
    assert.equal(tour.items[0].url, undefined)
    assert.equal(tour.items[0].slideOpen, undefined)
  }
})
test('doors on both tracks and compartment details stay within the model envelope', (t) => {
  const prev = globalThis.document
  const ctx = {
    fillRect() {},
    getImageData() {
      return { data: [] }
    },
    putImageData() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    stroke() {},
    bezierCurveTo() {},
    quadraticCurveTo() {},
  }
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  t.after(() => {
    if (prev) globalThis.document = prev
    else delete globalThis.document
  })
  for (const p of stock)
    for (const slideOpen of [-1, 0, 1]) {
      const { piece } = previewProduct(p, 'second', middleRoom())
      const model = new T.Group()
      model.scale.set(piece.w / 200, piece.h / 236.4, piece.d / 66)
      slidingWardrobe(model, { ...piece, slideOpen })
      const bounds = new T.Box3().setFromObject(model, true)
      const dims = bounds.getSize(new T.Vector3())
      assert.ok(
        Math.abs(dims.x - piece.w) < 0.02 &&
          Math.abs(dims.y - piece.h) < 0.02 &&
          Math.abs(dims.z - piece.d) < 0.02,
        p.name + ' bounds ' + dims.toArray().join(),
      )
    }
})
