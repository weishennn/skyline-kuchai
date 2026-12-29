import { clearances } from './placement.js'
import { problems, round } from './plan.js'

// Measurements in cm. Positive side is the bed's local +X axis.
// A room can be rotated, so the near wall is not always on the same side.
export const tray = { width: 94, depth: 46, height: 12, gap: 1 }
export const isDrawerBed = (i) => i?.key === 'queen' && /^Drawer [RL] divan/.test(i.detail)
export const drawerSign = (i) => (i.detail?.startsWith('Drawer L') ? -1 : 1)
export function drawerDetail(bed, sign) {
  return bed.detail.replace(/^Drawer [RL]/, sign > 0 ? 'Drawer R' : 'Drawer L')
}
export const divanSpec = (style, base, foam) =>
  style + ' divan · ' + base + ' cm base + ' + foam + ' cm mattress'
export function drawerCheck(bed, items, sign = drawerSign(bed)) {
  const side = ((sign === 1 ? 2 : 0) + 4 - bed.r / 90) % 4
  const [nx, nz] = [
    [-1, 0],
    [0, -1],
    [1, 0],
    [0, 1],
  ][side]
  const [fx, fz] = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ][bed.r / 90]
  const depth = Math.min(tray.depth, bed.w / 2)
  const width = Math.min(tray.width, Math.max(2, bed.d / 2 - 1))
  const trays = [-1, 1].map((k) => {
    const along = (k * (width + tray.gap)) / 2
    const section = { ...bed, d: width, h: 15, x: bed.x + fx * along, z: bed.z + fz * along }
    const gap = clearances(section, items)[side].gap
    const box = {
      ...section,
      w: depth,
      x: section.x + (nx * (bed.w + depth)) / 2,
      z: section.z + (nz * (bed.w + depth)) / 2,
    }
    const door = problems([box]).some((problem) => problem.text === 'Inside the door swing')
    return { gap, box, door, along, name: k > 0 ? '床尾' : '床头' }
  })
  const free = Math.min(...trays.map((t) => t.gap))
  const remaining = round(free - depth)
  const door = trays
    .filter((t) => t.door)
    .map((t) => t.name)
    .join('、')
  return {
    sign,
    side: ['左', '上', '右', '下'][side],
    trays,
    free,
    depth,
    remaining,
    door,
    canOpen: remaining >= 0,
  }
}
export function preferredDrawers(bed, items) {
  const a = drawerCheck(bed, items, 1),
    b = drawerCheck(bed, items, -1)
  if (a.canOpen && b.canOpen && !!a.door !== !!b.door) return a.door ? b : a
  return b.free > a.free ? b : a
}
export function drawerNotice(check) {
  const { side, free, depth, remaining, door } = check
  const lead = '平面图' + side + '侧净宽 ' + free + ' cm，'
  if (remaining < 0) return lead + '抽屉还差 ' + -remaining + ' cm 才能拉开。'
  return (
    lead +
    '拉出 ' +
    depth +
    ' cm 后余 ' +
    remaining +
    ' cm。' +
    (door ? door + '抽屉会挡房门转动，开关门前先收回。' : '')
  )
}
