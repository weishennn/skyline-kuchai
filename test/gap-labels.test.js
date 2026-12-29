import test from 'node:test'
import assert from 'node:assert/strict'
import { make } from '../src/plan.js'
import { createMover } from '../src/redesign.js'

function setup(mode = '2d') {
  const desk = make('cfdrawer', 'second', 368, 134, 90)
  const bed = make('queen', 'second', 520, 271.5, 180)
  const state = {
    items: [desk, bed],
    tool: 'select',
    room: 'second',
    mode,
    selected: desk.id,
    dimensions: true,
  }
  const nodes = {}
  const noop = () => {}
  const classList = { add: noop, remove: noop, toggle: noop }
  const root = {
    body: { classList },
    querySelector: (id) =>
      (nodes[id] ??= {
        classList,
        setAttribute: noop,
        focus: noop,
        clientWidth: 390,
        clientHeight: 460,
        getBoundingClientRect: () => ({ left: 0, top: 0, bottom: 460, right: 390 }),
      }),
  }
  const view = {
    screen(x, z, y) {
      return mode === '2d'
        ? [90 + (x - 338) * 0.82, 120 + (z - 54) * 0.82]
        : [x * 0.7 - z * 0.3 - 82, x * 0.25 + z * 0.5 - y * 0.6]
    },
    move: noop,
    updateItems: noop,
  }
  const mover = createMover(state, view, { changeTool: noop }, root)
  return { state, desk, mover, nodes }
}

test('the floor plan and tilted 3D show metric and imperial clearances at their projected locations', () => {
  for (const mode of ['2d', '3d']) {
    const { state, desk, mover, nodes } = setup(mode)
    const areas = mover.draw()
    assert.ok(areas.length)
    assert.match(nodes['#footprint'].innerHTML, /44 cm/)
    assert.match(nodes['#footprint'].innerHTML, /1\.44 ft/)
    for (const [index, [x, y, r, b]] of areas.entries()) {
      assert.ok(x >= 0 && y >= 0 && r <= 390 && b <= 460)
      assert.ok(areas.slice(index + 1).every(([l, t, u, v]) => l >= r || t >= b || u <= x || v <= y))
    }
    mover.draw([{ ...desk, x: 378 }, state.items[1]])
    assert.match(nodes['#footprint'].innerHTML, /34 cm/)
    assert.equal(desk.x, 368)
    state.dimensions = false
    assert.deepEqual(mover.draw(), [])
    assert.equal(nodes['#footprint'].innerHTML, '')
  }
})

test('hiding measurements leaves the moving footprint and direction indicator visible', () => {
  const { state, desk, mover, nodes } = setup()
  mover.begin(desk, { drag: true })
  mover.draw()
  assert.match(nodes['#footprint'].innerHTML, /1\.44 ft/)
  assert.match(nodes['.live-preview'].textContent, /60 × 160 cm · 1\.97 × 5\.25 ft/)
  state.dimensions = false
  mover.aim(374, 134)
  assert.deepEqual(mover.draw(), [])
  assert.match(nodes['#footprint'].innerHTML, /<polygon/)
  assert.match(nodes['#footprint'].innerHTML, /<circle/)
  assert.doesNotMatch(nodes['#footprint'].innerHTML, /<text/)
  assert.doesNotMatch(nodes['.live-preview'].textContent, / cm/)
})
