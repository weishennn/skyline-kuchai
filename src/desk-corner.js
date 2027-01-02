import { box, round, deskCutCm } from './plan.js'
export { cutCm, entryCutCm, deskCutCm } from './plan.js'

// Room placement still reserves the whole cabinet rectangle. Only the entry
// measurement and the walking cylinder use the clipped front-right corner.
export function deskCorner(item) {
  const cutCm = deskCutCm(item)
  if (!cutCm) return null
  const [x, z, right, bottom] = box(item)
  const cutRight = item.r === 0 || item.r === 90
  const cutBottom = item.r === 0 || item.r === 270
  const dw = (cutCm * item.w) / 160
  const dd = (cutCm * item.d) / 60
  return {
    x: cutRight ? right : x,
    z: cutBottom ? bottom : z,
    sx: cutRight ? -1 : 1,
    sz: cutBottom ? -1 : 1,
    dx: item.r % 180 ? dd : dw,
    dz: item.r % 180 ? dw : dd,
  }
}

// Inward distances from the cut corner. If even the farthest point of an
// opposing rectangle projects into the removed triangle, its nearest point
// on the worktop lies on the finite cut edge (including either endpoint).
export function cutDistanceSquared(cut, x, z, rectangleDistance) {
  const u = (x - cut.x) * cut.sx
  const v = (z - cut.z) * cut.sz
  const { dx, dz } = cut
  if (Math.max(0, u) * dz + Math.max(0, v) * dx >= dx * dz) return rectangleDistance
  const fraction = ((dx - u) * dx + v * dz) / (dx * dx + dz * dz)
  const t = Math.min(1, Math.max(0, fraction))
  return (u - dx * (1 - t)) ** 2 + (v - dz * t) ** 2
}

export function entryGap(wardrobe, desk) {
  if (!wardrobe || !desk || wardrobe.hidden || desk.hidden) return null
  const [a, b, c, d] = box(wardrobe)
  const [l, t, r, s] = box(desk)
  const nearest = Math.max(0, a - r, l - c) ** 2 + Math.max(0, b - s, t - d) ** 2
  const cut = deskCorner(desk)
  const squared = cut ? cutDistanceSquared(cut, cut.sx > 0 ? c : a, cut.sz > 0 ? d : b, nearest) : nearest
  return round(Math.sqrt(squared))
}
