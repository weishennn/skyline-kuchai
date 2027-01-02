import test from 'node:test'
import assert from 'node:assert/strict'
import { compareBedrooms } from '../src/room-compare.js'
import { fittedRoom, headboardRoom, changeDesign } from '../src/room-design.js'

test('actual saved orientation, blocked drawers and the chamfered tabletop are compared at equal scale', () => {
  const state = { items: [], fitted: fittedRoom([]), headboard: headboardRoom() }
  Object.assign(state.fitted[1], { z: 135.5, r: 90 })
  state.headboard[0].z = 209.318
  state.headboard[3].z = 103
  state.headboard[4].name = '<noscript>Secret</noscript>'
  state.headboard[4].url = 'https://example.com'
  const old = structuredClone(state)
  const text = compareBedrooms(state)
  assert.equal((text.match(/viewBox="-7 -9 274 338"/g) || []).length, 2)
  assert.match(text, /91.44 × 60.96 × 270/)
  assert.match(text, /68 × 67 × 175/)
  assert.match(text, /窗侧 · 0\/2<\/td><td>过道侧 · 2\/2/)
  assert.match(text, /过道侧 · 1\/2<\/td><td>窗侧 · 0\/2/)
  assert.match(text, /100 cm<\/td><td>100 cm/)
  assert.match(text, /51 cm<\/td><td>51 cm/)
  assert.match(text, /M468 314 H598 V374 H438 V344Z/)
  assert.doesNotMatch(text, /Secret|noscript|https:|NaN|undefined/)
  assert.deepEqual(state, old)
  for (const selection of [true, 'v2', false]) {
    changeDesign(state, selection)
    assert.equal(compareBedrooms(state), text)
  }
})
test('comparison respects empty variants, parked pieces and current edits', () => {
  const state = { items: [], fitted: [], headboard: headboardRoom() }
  state.headboard[4].hidden = true
  state.headboard[5].w = 148
  const text = compareBedrooms(state)
  assert.match(text, /未选抽屉床/)
  assert.match(text, /148 × 60 × 75/)
  assert.doesNotMatch(text, /91.44 × 60.96|68 × 67 × 175/)
  assert.doesNotMatch(
    compareBedrooms({ items: [], fitted: [{ room: 'second', x: 2 }], headboard: [] }),
    /NaN|undefined/,
  )
})
