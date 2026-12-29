import test from 'node:test'
import assert from 'node:assert/strict'
import { products, priceOf } from '../src/catalogue-my.js'
import { familyPlan } from '../src/cloud.js'
import { defaultHome, deskChoices, make, problems, box, rects, contained, roomName } from '../src/plan.js'
import { supportedScreen } from '../src/placement.js'
import { sharedProductUrl } from '../src/products.js'
import {
  compareProducts,
  homeSet,
  listingProduct,
  listingUrl,
  previewProduct,
  sample,
} from '../src/shopping.js'
import { market, previewBar } from '../src/shopping-ui.js'
import { moveWalker } from '../src/walk.js'

function product(prefix) {
  const p = products.find((p) => p.name.startsWith(prefix))
  assert.ok(p, prefix)
  return p
}

test('five-piece home comparison preserves every original and parks only the replaced sofa and TV', () => {
  const items = defaultHome()
  const original = structuredClone(items)
  const { trials, parked, room, items: draft, reason } = compareProducts(items, homeSet)
  assert.ok(!reason, reason)
  assert.equal(room, 'all')
  assert.equal(trials.length, 5)
  assert.deepEqual(items, original)
  assert.deepEqual(problems(draft), [])
  assert.equal(draft.length, items.length + 3)
  assert.deepEqual(
    trials.map(({ piece: i }) => [i.room, i.key, i.w, i.d, i.h]),
    [
      ['living', 'tv', 122.6, 32.78, 78.54],
      ['living', 'sofa', 180, 88, 66],
      ['kitchen', 'fridge', 59.8, 65, 175.6],
      ['yard', 'washer', 60, 57.5, 85],
      ['yard', 'washer', 59.6, 66.2, 85],
    ],
  )
  const replacements = original.filter((i) => i.key === 'tv' || i.key === 'sofa')
  assert.equal(parked.length, 2)
  for (const i of replacements) {
    assert.deepEqual(
      parked.find((p) => p.id === i.id),
      { ...i, hidden: true, parked: true },
    )
  }
  assert.deepEqual(
    draft.filter((i) => items.some((source) => source.id === i.id)),
    original.filter((i) => !replacements.includes(i)),
  )
  const all = [...draft, ...parked]
  assert.equal(new Set(all.map((i) => i.id)).size, all.length)
  for (const { product, piece } of trials) {
    assert.equal(piece.url, product.url)
    assert.equal(listingProduct(piece), product)
  }
})

test('the fridge can open and both laundry machines clear the yard doorway', () => {
  const { items, trials } = compareProducts(defaultHome(), homeSet)
  const { piece: fridge, product: spec } = trials.find((t) => t.piece.key === 'fridge')
  const counter = items.find((i) => i.key === 'base')
  assert.equal(box(fridge)[1] - rects('kitchen')[0][1], 5)
  const gap = box(counter)[1] - box(fridge)[1] - spec.open
  assert.ok(Math.abs(gap - 64.1) < 0.01)
  const [washer, dryer] = items.filter((i) => i.room === 'yard')
  assert.equal(washer.r, 180)
  assert.equal(dryer.r, 0)
  assert.ok(Math.abs(box(washer)[1] - box(dryer)[3] - 109.3) < 0.01)
  assert.deepEqual(moveWalker([480, 905], -92, 0, items), [388, 905])
  const again = compareProducts(items, homeSet)
  assert.equal(again.items.length, items.length)
  assert.equal(again.parked.length, 0)
  assert.equal(again.items, items)
})

test('a blocked final appliance cancels the comparison without partial changes', () => {
  const blocker = make('custom', 'yard', 389, 832, 0, { w: 40, d: 35, h: 80 })
  const items = [...defaultHome(), blocker]
  const before = structuredClone(items)
  assert.deepEqual(problems(items), [])
  const failed = compareProducts(items, homeSet)
  assert.ok(failed.reason)
  assert.ok(failed.reason.includes(homeSet.at(-1)[1].name))
  assert.equal(failed.items, undefined)
  assert.deepEqual(items, before)
})

test('TV trials respect the actual stand footprint, console height and carried TV', () => {
  const items = defaultHome()
  const before = structuredClone(items)
  const tv = product('Sharp AQUOS')
  const consoleUnit = items.find((i) => i.key === 'tvunit')
  const trial = previewProduct(tv, 'living', items)
  assert.equal(supportedScreen(consoleUnit, trial.items), trial.piece)
  assert.equal(trial.piece.y, consoleUnit.y + consoleUnit.h)
  assert.ok(Math.abs(consoleUnit.d - trial.piece.d - 5.22) < 0.001)
  for (const size of [
    [181, 32, 78],
    [122, 38.1, 78],
  ]) {
    const rejected = previewProduct({ ...tv, size }, 'living', items)
    assert.ok(rejected.reason)
    assert.equal(rejected.items, undefined)
  }
  assert.ok(previewProduct(tv, 'living', []).reason)
  const bench = previewProduct(product('IKEA LACK'), 'living', trial.items)
  const carried = supportedScreen(bench.piece, bench.items)
  assert.equal(carried.id, trial.piece.id)
  assert.equal(carried.y, 36)
  assert.equal(trial.piece.y, 50)
  assert.deepEqual(items, before)
})

test('an empty living room can receive a TV bench and then a supported screen', () => {
  const { items, parked, reason } = compareProducts(
    [],
    [
      ['living', product('IKEA LACK')],
      ['living', product('Sony BRAVIA 2')],
    ],
  )
  assert.ok(!reason, reason)
  assert.deepEqual(parked, [])
  assert.deepEqual(problems(items), [])
  const bench = items.find((i) => i.key === 'tvunit')
  assert.equal(box(bench)[0], rects('living')[0][0])
  assert.equal(
    supportedScreen(bench, items),
    items.find((i) => i.key === 'tv'),
  )
})

test('bed clearance is recomputed after the original PAX has become a slim wardrobe', () => {
  const { trials, reason } = compareProducts(defaultHome(), [
    ['master', product('IKEA PAX / FORSAND')],
    ['master', product('IKEA MALM')],
  ])
  assert.ok(!reason, reason)
  const [wardrobe, bed] = trials
  assert.equal(wardrobe.piece.key, 'slim')
  assert.equal(box(bed.piece)[0] - box(wardrobe.piece)[2], 41)
  assert.match(wardrobe.warning, /40 cm/)
  assert.match(bed.warning, /41 cm/)
})

test('bedroom product trials respect door swings, neighbouring desks, walls and walking gaps', () => {
  const items = defaultHome()
  const roomBefore = structuredClone(rects('all'))
  const wardrobe = product('IKEA KLEPPSTAD · 推拉')
  for (const room of ['second', 'third']) {
    const trial = previewProduct(wardrobe, room, items)
    assert.ok(contained(trial.piece))
    assert.ok(problems([trial.piece]).some((p) => p.text === 'Inside the door swing'))
    assert.match(trial.reason, /门/)
    assert.equal(trial.items, undefined)
  }
  const desk = product('18 mm CF')
  assert.ok(previewProduct(desk, 'master', items).reason)
  assert.ok(previewProduct(desk, 'second', items).items)
  assert.equal(previewProduct(desk, 'living', items), null)
  const pax = previewProduct(product('IKEA PAX / MEHAMN'), 'master', items)
  assert.match(pax.warning, /34 cm/)
  assert.equal(pax.piece.d, 66)
  const tooWide = previewProduct({ ...desk, size: [261, 60, 74] }, 'second', items)
  assert.ok(!contained(tooWide.piece))
  assert.ok(tooWide.reason)
  assert.deepEqual(rects('all'), roomBefore)
})

test('every listed item keeps its dimensions and link through a shared save', () => {
  const items = defaultHome()
  const before = structuredClone(items)
  for (const p of products) {
    const i = sample(p, p.rooms[0])
    const [w, d, h] = p.size
    assert.deepEqual(
      [i.w, i.d, i.h],
      [w, d, p.drawers ? 64.5 : p.divan ? h + (p.frame === 'austex' ? 50 : 45) : h],
      p.name,
    )
    assert.equal(sharedProductUrl(p.url), p.url, p.name)
    const [wire] = familyPlan(JSON.stringify({ items: [i] })).items
    assert.equal(wire.url, p.url, p.name)
    assert.equal(listingProduct(wire), p, p.name)
    for (const room of p.rooms) {
      const trial = previewProduct(p, room, items)
      if (trial.reason) assert.equal(trial.items, undefined)
      else assert.deepEqual(problems(trial.items), [], p.name)
    }
  }
  assert.deepEqual(items, before)
})

test('only the exact 160 × 60 carbon desk regains the dropped Shopee variant from old saves', () => {
  const original = deskChoices.cfdrawer.url
  const bare = original.split('?')[0]
  const i = make('cfdrawer', 'second', 420, 86, 0, { url: bare })
  const [wire] = familyPlan(JSON.stringify({ items: [i] })).items
  assert.equal(listingUrl(wire), original)
  assert.equal(listingUrl(i), original)
  assert.equal(i.url, bare)
  assert.equal(listingProduct(wire).key, 'cfdrawer')
  for (const patch of [{ w: 140 }, { d: 70 }, { key: 'custom' }]) {
    assert.equal(listingUrl({ ...i, ...patch }), bare)
  }
  const chosen = bare + '?rModelId=112233'
  assert.equal(listingUrl({ ...i, url: chosen }), chosen)
  assert.equal(listingUrl({ ...i, url: '' }), '')
})

test('shopping links refuse active schemes or credentials, and preserve only approved Sony SKUs', () => {
  for (const url of [
    'javascript:alert(1)',
    'data:text/html,test',
    'https://someone@shopee.com.my/product/1',
  ]) {
    assert.equal(listingUrl({ key: 'custom', url }), '')
    assert.equal(sharedProductUrl(url), '')
  }
  const sony = product('Sony BRAVIA 2')
  assert.equal(sharedProductUrl(sony.url + '&utm_source=list#fragment'), sony.url)
  const nonSony = 'https://www.ikea.com/my/en/p/test/'
  assert.equal(sharedProductUrl(nonSony + '?sku=k-50s20m2-my1'), nonSony)
  assert.equal(priceOf(sony, '2027-01-01'), 2099)
  assert.equal(priceOf(sony, '2027-01-02'), 2499)
})

test('family View lists active and stored links and offers previews without write actions', () => {
  const items = defaultHome()
  const desk = items.find((i) => i.key === 'cfdrawer')
  desk.url = deskChoices.cfdrawer.url.split('?')[0]
  const stored = make('custom', 'second', 0, 0, 0, {
    parked: true,
    hidden: true,
    url: 'https://my.shp.ee/NJ75ckJL',
  })
  items.push(stored)
  const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
  const helpers = { esc, roomName, thumb: () => null }
  const saved = market('saved', items, false, helpers)
  assert.ok(saved.includes('href="' + deskChoices.cfdrawer.url + '"'))
  assert.ok(saved.includes('href="' + stored.url + '"'))
  assert.match(saved, /noopener noreferrer/)
  const view = market('living', items, false, helpers)
  assert.match(view, /tryProduct:home/)
  assert.doesNotMatch(view, /storeProduct|applyProduct/)
  const trial = compareProducts(items, homeSet)
  assert.doesNotMatch(previewBar(trial, false, esc), /applyProduct/)
  assert.match(previewBar(trial, true, esc), /applyProduct/)
})
