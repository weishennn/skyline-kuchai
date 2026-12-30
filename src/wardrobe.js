import { box, rects, round } from './plan.js'
import { clearances, violation } from './placement.js'
import { drawerCheck, isDrawerBed } from './drawer-bed.js'

// The proposed wardrobe uses the window end of the left wall. Preserve a
// re-positioned compact wardrobe when replacing in place is still usable.
export function wardrobePose(piece, target, others) {
  if (piece.room !== 'second' || piece.w !== 120) return false
  const [left, top] = rects('second')[0]
  const windowEnd = { ...piece, r: 90, x: left + piece.d / 2, z: top + piece.w / 2, y: 0 }
  const aligned = target && target.r === 90 && Math.abs(box(target)[1] - top) < 2
  if (target && !aligned && !violation(piece, others)) return false
  if (violation(windowEnd, others)) return false
  Object.assign(piece, windowEnd)
  return true
}
export function closetBed(room, items) {
  return items.find((i) => !i.hidden && i.room === room && isDrawerBed(i))
}
// Check the two halves independently. For a wardrobe against the left wall,
// the window-side opening can face the desk while the other faces a chair.
export function wardrobeSpace(piece, items) {
  const quadrant = piece.r / 90
  const [tx, tz] = [
    [1, 0],
    [0, -1],
    [-1, 0],
    [0, 1],
  ][quadrant]
  const front = [3, 2, 1, 0][quadrant]
  const halves = [-1, 1].map((sign) => {
    const offset = (sign * piece.w) / 4
    const half = { ...piece, w: piece.w / 2, x: piece.x + offset * tx, z: piece.z + offset * tz }
    return clearances(half, items)[front].gap
  })
  const labels = [
    ['左', '右'],
    ['下', '上'],
    ['右', '左'],
    ['上', '下'],
  ][quadrant]
  const bed = closetBed(piece.room, items)
  const drawers = bed && drawerCheck(bed, items)
  const gaps = halves.map((gap, k) => ({ gap, side: labels[k] }))
  if (quadrant === 1 || quadrant === 2) gaps.reverse()
  const [near, far] = gaps
  const min = Math.min(...halves)
  const windowEnd =
    piece.room === 'second' && piece.r === 90 && Math.abs(box(piece)[1] - rects('second')[0][1]) < 1
  const summary =
    near.gap === far.gap
      ? '柜前净距 ' + min + ' cm'
      : windowEnd
        ? '靠窗侧 ' + near.gap + ' cm · 过道侧 ' + far.gap + ' cm'
        : '柜前' + near.side + '侧 ' + near.gap + ' cm · ' + far.side + '侧 ' + far.gap + ' cm'
  const issue =
    drawers && !drawers.canOpen
      ? '床抽屉还差 ' + round(-drawers.remaining) + ' cm'
      : min < 44
        ? '柜前较窄，建议从另一侧取衣'
        : ''
  return { gaps, min, drawers, summary, issue }
}
