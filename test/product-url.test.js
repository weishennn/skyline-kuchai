import test from 'node:test'
import assert from 'node:assert/strict'
import { sharedProductUrl } from '../src/products.js'
import { familyPlan } from '../src/cloud.js'
import { deskChoices, duoListing, make } from '../src/plan.js'
import { studyItems, studies } from '../src/middle.js'

test('short shop URLs survive a family edit, another save and a move', () => {
  for (const url of [
    'https://my.shp.ee/NJ75ckJL',
    'https://shope.ee/Example',
    'https://s.shopee.com.my/Example',
    'https://s.lazada.com.my/s.Example',
    'https://www.amazinghome.my/products/desk',
    'https://www.fortytwo.my/bedroom-furniture/beds/divan.html',
  ]) {
    const initial = make('cfdrawer', 'second', 420, 86, 0, { url: url + '?utm_source=share#fragment' })
    const saved = familyPlan(JSON.stringify({ items: [initial] }))
    assert.equal(saved.items[0].url, url)
    saved.items[0].x++
    const [moved] = familyPlan(JSON.stringify(saved)).items
    assert.equal(moved.url, url)
    assert.equal(moved.model, 'cfdrawer')
    assert.equal(moved.uid, initial.id)
  }
})

test('only numeric product selectors survive tracking parameters and fragments', () => {
  const shopee = deskChoices.cfdrawer.url
  assert.equal(sharedProductUrl(shopee + '&tracking=test#fragment'), shopee)
  const base = 'https://www.lazada.com.my/products/desk.html'
  assert.equal(
    sharedProductUrl(base + '?skuId=01234&spm=tracking&modelId=9876543210987654321&variant=text'),
    base + '?skuId=01234&modelId=9876543210987654321',
  )
  assert.equal(sharedProductUrl(base + '?sku_id=3&model_id=123&sku_id=4'), base + '?sku_id=3&model_id=123')
  assert.equal(sharedProductUrl(base + '?token=123&redirect=https%3A%2F%2Fexample.org'), base)
})

test('the product filter preserves the existing catalogue and Bedroom 2 shopping links', () => {
  const pieces = Object.keys(studies).flatMap(studyItems)
  const urls = [duoListing, ...Object.values(deskChoices).map((p) => p.url), ...pieces.map((p) => p.url)]
  for (const url of urls.filter(Boolean)) assert.equal(sharedProductUrl(url), url)
})

test('invalid, private and unsupported URLs are never included in family snapshots', () => {
  for (const url of [
    undefined,
    'not a URL',
    'javascript:alert(1)',
    'http://my.shp.ee/Example',
    'https://my.shp.ee.example.org/Example',
    'https://example.org@shopee.com.my/Example',
    'https://127.0.0.1/private',
    'https://seller.shopee.com.my/dashboard',
    'https://shopee.com.my/user/purchase/order/123',
    'https://www.ikea.com/my/en/%61ccount/orders/123',
    'https://www.ikea.com:9999/my/en/p/desk/',
    'https://shopee.com.my/product/' + 'x'.repeat(1200),
  ]) {
    assert.equal(sharedProductUrl(url), '')
    assert.equal(familyPlan(JSON.stringify({ items: [{ key: 'desk', url }] })).items[0].url, undefined)
  }
})
