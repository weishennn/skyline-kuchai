import assert from 'node:assert/strict'
import test from 'node:test'
import { pinchPair, nextPanel } from '../src/mobile.js'

test('a two-finger gesture tracks both midpoint and span, ignoring extra contacts', () => {
  const fingers = new Map([[2, [80, 200]]])
  assert.equal(pinchPair(fingers), null)
  fingers.set(8, [140, 280])
  assert.deepEqual(pinchPair(fingers), { mid: [110, 240], span: 100 })
  fingers.set(2, [100, 120])
  fingers.set(8, [220, 280])
  assert.deepEqual(pinchPair(fingers), { mid: [160, 200], span: 200 })
  fingers.set(8, [100, 120])
  assert.ok(pinchPair(fingers).span > 0)
  fingers.set(7, [210, 130])
  assert.equal(pinchPair(fingers), null)
})

test('the portrait panel responds to taps, short swipes and full-height swipes', () => {
  assert.equal(nextPanel('dock', 0), 'full')
  assert.equal(nextPanel('full', 5), 'dock')
  assert.equal(nextPanel('dock', 57), 'peek')
  assert.equal(nextPanel('peek', -37), 'dock')
  assert.equal(nextPanel('dock', -82), 'full')
  assert.equal(nextPanel('full', 72), 'dock')
  assert.equal(nextPanel('full', 215), 'peek')
  assert.equal(nextPanel('peek', -190), 'full')
  assert.equal(nextPanel('peek', 44), 'peek')
  assert.equal(nextPanel('full', -38), 'full')
})
