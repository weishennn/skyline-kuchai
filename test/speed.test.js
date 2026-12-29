import test from 'node:test'
import assert from 'node:assert/strict'
import { walkMotion } from '../src/tour.js'
import { isWalkable, moveWalker } from '../src/walk.js'
import { make } from '../src/plan.js'

test('walking pace is frame independent with no diagonal boost and a proportional joystick', () => {
  for (const fps of [10, 30, 60, 120]) {
    for (const pace of [1, 1.5, 2]) {
      for (const [right, forward, amount] of [
        [0, 1, 1],
        [1, 0, 1],
        [1, 1, 1],
        [0, 0.25, 0.25],
      ]) {
        const [x, z] = walkMotion(0.7, right, forward, 1 / fps, pace)
        assert.ok(Math.abs(Math.hypot(x, z) * fps - 115 * pace * amount) < 1e-8)
      }
    }
  }
})
test('tap to walk uses the same pace and stops at its goal even at two times speed', () => {
  assert.deepEqual(walkMotion(0, 0, 0, 0.1, 1.5, [0, -100]), [0, -17.25, false])
  assert.deepEqual(walkMotion(0, 0, 0, 0.1, 2, [3, -4]), [3, -4, true])
  assert.deepEqual(walkMotion(0, 0, 0, 0.1, 2, [0, 0]), [0, 0, true])
})
test('fast movement stays clear of the entrance panel and stops before furniture', () => {
  const [dx, dz] = walkMotion(0, 1, 0, 0.1, 2)
  const pieces = [make('custom', 'kitchen', 845, 840, 0, { w: 70, h: 75, d: 10 })]
  let pos = [845, 916]
  for (let i = 0; i < 10; i++) pos = moveWalker(pos, dx, dz, pieces)
  assert.ok(isWalkable(...pos, pieces) && pos[0] > 845 && pos[0] < 870)
  const ahead = walkMotion(0, 0, 1, 0.1, 2)
  pos = [845, 916]
  for (let i = 0; i < 10; i++) pos = moveWalker(pos, ahead[0], ahead[1], pieces)
  assert.ok(isWalkable(...pos, pieces) && pos[1] >= 867 && pos[1] < 870)
})
