import test from 'node:test'
import assert from 'node:assert/strict'
import { feet, lengthLabel, sizeLabel } from '../src/units.js'
import { dimensionOverlay } from '../src/dimensions.js'
import { measurementList } from '../src/measurements.js'
import { make, defaultHome, roomIds } from '../src/plan.js'

const items = defaultHome()
const base = { room: 'second', mode: '3d', overhead: true, tool: 'select', dimensions: true, items }
const screen = (x, z) => [x + 80, z + 120]
const draw = (s) => dimensionOverlay({ ...base, ...s }, screen, 1080, 960)

test('display decimal feet alongside centimetres without rounding the model first', () => {
  assert.equal(feet(30.48), '1.00')
  assert.equal(lengthLabel(44), '44 cm · 1.44 ft')
  assert.equal(sizeLabel([160, 60, 74]), '160 × 60 × 74 cm · 5.25 × 1.97 × 2.43 ft')
  assert.equal(feet(65.5), '2.15')
})
test('2D and overhead 3D share the same clear spans, model dimensions and toggle', () => {
  for (const mode of ['2d', '3d']) {
    const markup = draw({ mode })
    assert.match(markup, /260 cm · 8.53 ft/)
    assert.match(markup, /320 cm · 10.50 ft/)
    assert.match(markup, /160 × 60 cm/)
    assert.match(markup, /5.25 × 1.97 ft/)
    assert.match(markup, /86 cm/)
    assert.equal(draw({ mode, dimensions: false }), '')
    assert.equal(draw({ mode, tool: 'measure' }), '')
  }
  assert.equal(draw({ mode: 'walk' }), '')
  assert.match(draw({ room: 'master' }), /200 cm · 6.56 ft/)
  assert.match(draw({ room: 'master' }), /125 cm · 4.10 ft/)
})
test('rotated desk uses product order and updates with the active preview', () => {
  const desk = make('cfdrawer', 'second', 368, 134, 90)
  assert.match(draw({ items: [desk] }), /160 × 60 cm/)
  assert.doesNotMatch(draw({ items: [{ ...desk, hidden: true }] }), /160 × 60 cm/)
  const html = draw({ items: [desk, ...items], selected: desk.id })
  assert.doesNotMatch(html, /156 × 205 cm/)
  assert.match(draw({ items: [{ ...desk, w: 140 }] }), /140 × 60 cm/)
})
test('the measurements list includes every space, both entry spans, fixed door openings, and safe names', () => {
  const html = measurementList('master', [
    ...items,
    make('custom', 'master', 10, 20, 0, { name: '<script>unsafe</script>' }),
    make('custom', 'master', 30, 40, 0, { name: 'Stored object', hidden: true, parked: true }),
  ])
  assert.equal(html.match(/class="measure-room"/g).length, roomIds.length)
  for (const expected of [
    '930 × 1050 cm',
    '30.51 × 34.45 ft',
    '310 × 320 cm',
    '200 × 125 cm',
    '82 × 16 cm',
    '86 × 16 cm',
    '160 × 60 × 74 cm',
    '5.25 × 1.97 × 2.43 ft',
    '&lt;script&gt;',
  ])
    assert.ok(html.includes(expected), expected)
  assert.doesNotMatch(html, /<script|Stored object|NaN|undefined/)
})
test('whole-apartment plan distinguishes both bathroom spans on a phone', () => {
  const svg = dimensionOverlay(
    { ...base, room: 'all', mode: '2d' },
    (x, z) => [37 + x / 3, 127 + z / 3],
    390,
    545,
  )
  assert.match(svg, /930 cm · 30.51 ft/)
  assert.match(svg, /1050 cm · 34.45 ft/)
  assert.match(svg, /150×256 cm/)
  assert.match(svg, /143×256 cm/)
})
