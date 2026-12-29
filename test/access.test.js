import test from 'node:test'
import assert from 'node:assert/strict'
import { createAccess } from '../src/access.js'

test('each visit opens in View and only deliberate switching enables editing', () => {
  const state = { room: 'second', items: [{ key: 'queen', x: 100, z: 130 }], mode: '2d' }
  const access = createAccess(state, true)
  const commands = [
    'add',
    'rotate',
    'move',
    'step',
    'nudge',
    'item',
    'store',
    'hide',
    'delete',
    'undo',
    'redo',
    'import',
    'restoreVersion',
    'confirmVersion',
    'chooseMine',
    'reviewEdits',
    'restart',
    'preset',
    'applyStudy',
    'storeProduct',
    'applyProduct',
    'shareFamily',
    'futureEdit',
  ]
  for (const editable of [false, true, false]) {
    access.switchTo(editable)
    for (const action of commands) assert.equal(access.allows(action), editable, action)
    for (const action of [
      'walk',
      'products',
      'tryProduct',
      '3d',
      '2d',
      'measure',
      'room',
      'jump',
      'dimensions',
      'shareView',
      'editMode',
      'viewMode',
    ])
      assert.ok(access.allows(action))
    assert.equal(state.room, 'second')
    assert.equal(access.allowsPreview('applyProduct'), editable)
    for (const command of [
      'storeProduct',
      'products',
      'item',
      'move',
      'delete',
      'undo',
      'redo',
      'restoreVersion',
    ])
      assert.equal(access.allowsPreview(command), false)
    for (const command of ['walk', 'room', 'backProducts', 'stopProduct', 'editMode'])
      assert.equal(access.allowsPreview(command), true)
    assert.equal(state.mode, '2d')
    assert.deepEqual(state.items, [{ key: 'queen', x: 100, z: 130 }])
  }
  access.switchTo(true)
  assert.equal(createAccess(state, true).editing, false)
})
test('selection clears on return to View and display preferences stay separate', () => {
  const state = {}
  const access = createAccess(state, true)
  assert.equal(access.editing, false)
  assert.equal(state.pins, false)
  assert.equal(state.labels, true)
  assert.equal(state.dimensions, false)
  access.switchTo(true)
  assert.equal(state.dimensions, true)
  state.selected = 'chair'
  state.pins = false
  access.switchTo(false)
  assert.equal(state.selected, null)
  assert.equal(state.dimensions, false)
  access.switchTo(true)
  assert.equal(state.pins, false)
})
