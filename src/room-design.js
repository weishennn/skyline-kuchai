import { make, rects, box, round } from './plan.js'
import { drawerCheck, isDrawerBed } from './drawer-bed.js'

export const joinery = {
  robe: 'Fitted · wardrobe',
  desk: 'Fitted · writing desk',
  bridge: 'Fitted · wall cupboard',
  head: 'Fitted · headboard',
  loft: 'Fitted · head loft',
  lowRobe: 'Fitted · low wardrobe',
  angled: 'Fitted · angled desk',
  entryDesk: 'Fitted · entry desk',
  entryRobe: 'Fitted · entry wardrobe',
}
export const partOf = (i) => i?.key === 'custom' && Object.keys(joinery).find((k) => joinery[k] === i.detail)
export const [west, north, east, south] = rects('second')[0]
const bedroom = (i) => i.room === 'second'
export const carpentryDefault = () => ({
  diameter: 42,
  across: 130,
  along: 160,
  doors: 'mixed',
  opened: 0,
  fan: false,
  tray: false,
})
const mm = (n) => Math.round(n * 100) / 100
// These stable piece identities allow two separate viewers to edit the same
// initial room before anyone has committed the design to the shared plan.
export function fittedRoom(items) {
  const saved = items.filter((i) => bedroom(i) && !i.hidden)
  const bed = saved.find((i) => i.key === 'queen' && i.w === 157 && i.d === 193 && isDrawerBed(i))
  const at = (n, key, x, z, r, patch) =>
    make(key, 'second', west + x, north + z, r, {
      ...patch,
      id: 'cb88b8d9-9705-4327-aa78-2115982e806' + n,
      hidden: false,
      parked: false,
    })
  const w = 3 * 30.48,
    d = 2 * 30.48
  return [
    // Assume the centre of the 320 cm left wall until measured on site.
    at(0, 'custom', 11.5, (south - north) / 2, 90, {
      name: 'Air conditioner · 冷气',
      detail: 'Split AC · indoor unit',
      y: 225,
      w: 85,
      d: 23,
      h: 29,
      color: '#f4f3ee',
      gift: true,
    }),
    at(1, 'queen', 163.5, 78.5, 270, {
      name: bed?.name || 'Queen · 双抽屉储物床',
      detail: 'Drawer R divan · 26.5 cm base + 13 cm mattress',
      w: 157,
      d: 193,
      h: 64.5,
      color: bed?.color || '#e9e6de',
      ...(bed?.mattress ? { mattress: bed.mattress } : {}),
      ...(bed?.url ? { url: bed.url } : {}),
      ...(bed?.padSpec ? { padSpec: bed.padSpec } : {}),
    }),
    at(2, 'custom', 260 - d / 2, 160 + w / 2, 270, {
      w,
      d,
      h: 270,
      name: '到顶推拉衣柜 · 3 × 2 尺',
      detail: joinery.robe,
      color: '#e6ded0',
    }),
    at(3, 'custom', 180, 290, 180, {
      w: 160,
      d: 60,
      h: 75,
      name: '悬浮书桌 · 暖橡木',
      detail: joinery.desk,
      color: '#ba906b',
    }),
    at(4, 'custom', 180, 304, 180, {
      w: 160,
      d: 32,
      h: 115,
      y: 155,
      name: '到顶吊柜 · 五扇窄门',
      detail: joinery.bridge,
      color: '#e6ded0',
    }),
    at(5, 'office', 141, 235, 0, { name: '书桌椅 · 米灰', w: 48, d: 48, h: 84, color: '#b29a81' }),
  ]
}
// User's window bed has its head against the left wall. Drawer L exposes
// storage to the aisle at this rotation, subject to the actual frame handing.
export function headboardRoom(items = []) {
  const [ac, bed, , , bridge, chair] = fittedRoom(items)
  const id = (n) => 'ac543180-3c8e-45db-aafc-60b07841741' + n
  const at = (n, part, name, x, z, w, d, h, y = 0, r = 90, color = '#e9e0d0') =>
    make('custom', 'second', west + x, north + z, r, {
      id: id(n),
      detail: joinery[part],
      name,
      w,
      d,
      h,
      y,
      color,
      hidden: false,
      parked: false,
    })
  const room = [
    { ...ac, id: id(0) },
    { ...bed, id: id(1), r: 90, z: north + 81.5, detail: bed.detail.replace('Drawer R', 'Drawer L') },
    at(2, 'head', '软包床头 · 储物矮柜', 33.5, 81.5, 157, 67, 110, 0, 90, '#bd9977'),
    at(3, 'loft', '床头上柜 · 靠窗推拉', 17.5, 52, 98, 35, 108, 162),
    at(4, 'lowRobe', '床头连柜 · 推拉衣柜', 33.5, 196, 68, 67, 175),
    at(5, 'angled', '斜角悬浮书桌 · 橡木', 180, 290, 160, 60, 75, 0, 180, '#bf9972'),
    { ...bridge, id: id(6) },
    { ...chair, id: id(7), x: west + 190 },
  ]
  return room
}
export const isHeadboardDesign = (active) => active === 'v2' || active === 'v3'
export function threeFootRoom(items = []) {
  // Leave the full headboard intact. The wardrobe now opens onto the entry
  // landing. Only the raised end extends beyond the plane of the headboard.
  const initial = headboardRoom(items)
  const width = 3 * 30.48,
    depth = 2 * 30.48
  initial[2].z = north + 83.5
  initial[3].z = north + 49
  Object.assign(initial[4], {
    w: width,
    d: depth,
    r: 0,
    x: west + width / 2,
    z: north + 162 + depth / 2,
    detail: joinery.entryRobe,
    name: '三尺推拉衣柜 · 面向入口',
  })
  Object.assign(initial[5], { detail: joinery.entryDesk, name: '门边斜角书桌 · 45 cm 切角' })
  initial[7] = make('duov3', 'second', west + 192.1, north + 270, 0, { hidden: false, parked: false })
  return initial.map((item, n) => ({ ...item, id: '25bb853a-0b5c-419c-bdda-d58849e9da8' + n }))
}
export const requestedDesign = (name) =>
  name === 'renovated3' ? 'v3' : name === 'renovated2' ? 'v2' : name === 'renovated'
export const designParam = (active) =>
  active === 'v3' ? 'renovated3' : active === 'v2' ? 'renovated2' : active ? 'renovated' : ''
export const fromSwitch = (name) => (isHeadboardDesign(name) ? name : name === 'fitted')
// Only Bedroom 2 is swapped. The rest of the apartment always shares one set
// of furniture. The inactive room never becomes Storage, a collision or a link
// visible in the wrong room. Switching itself is a local camera choice.
export function changeDesign(state, active) {
  if ((state.renovated || false) === active) return
  const { items, builtins, builtins2, builtins3 } = packDesign(state)
  const base = items.filter(bedroom)
  const next =
    active === 'v3'
      ? (builtins3 ?? threeFootRoom(base))
      : active === 'v2'
        ? (builtins2 ?? headboardRoom(base))
        : active
          ? (builtins ?? fittedRoom(base))
          : base
  state.items = items.filter((i) => !bedroom(i)).concat(next)
  state.reserve = active ? base : null
  state.fitted = active === true ? null : builtins
  state.headboard = active === 'v2' ? null : builtins2
  state.threeFoot = active === 'v3' ? null : builtins3
  state.renovated = active
  state.cabinet = { ...carpentryDefault(), deskView: active === 'v2' }
  state.chairTrial = null
  state.selected = null
}
export function restoreDesign(state, items, builtins, builtins2, builtins3) {
  const active = state.renovated
  const cabinet = state.cabinet
  state.items = items
  state.reserve = null
  state.fitted = builtins
  state.headboard = builtins2
  state.threeFoot = builtins3
  state.chairTrial = null
  state.renovated = false
  if (active) {
    changeDesign(state, active)
    if (cabinet) state.cabinet = { ...state.cabinet, ...cabinet }
  }
}
export function packDesign(state) {
  const fitted = state.renovated === true ? state.items.filter(bedroom) : state.fitted
  const head = state.renovated === 'v2' ? state.items.filter(bedroom) : state.headboard
  const three = state.renovated === 'v3' ? state.items.filter(bedroom) : state.threeFoot
  return {
    items: state.renovated ? state.items.filter((i) => !bedroom(i)).concat(state.reserve) : state.items,
    ...(fitted ? { builtins: fitted } : {}),
    ...(head ? { builtins2: head } : {}),
    ...(three ? { builtins3: three } : {}),
  }
}
export function designItem(items, part) {
  return items.find((i) => bedroom(i) && !i.hidden && partOf(i) === part)
}
// Only join modules that still meet after an edit. A moved or removed
// cabinet cannot leave a floating rail across the room or an AC opening.
export function joineryRun(items) {
  const get = (k) => designItem(items, k)
  const head = get('head'),
    loft = get('loft'),
    robe = get('entryRobe') || get('lowRobe'),
    desk = get('entryDesk') || get('angled'),
    bridge = get('bridge')
  const left = (i) => i?.r === 90 && Math.abs(box(i)[0] - west) < 0.2
  const end = head && box(head)[3]
  const top = head && head.y + head.h
  // The window reveal is 3 cm in the saved room. The upper unit can sit
  // flush with the end wall while the bed and low unit stay clear of it.
  // Use a scribed end panel for up to one snap increment, never relocate
  // the furniture or the air conditioner to achieve the join.
  const reveal = head && loft ? box(head)[1] - box(loft)[1] : 0
  const free = (x1, z1, x2, z2, y1, y2) =>
    !items.some((i) => {
      if (!bedroom(i) || i.hidden || i.y >= y2 || i.y + i.h <= y1) return false
      const [l, t, r, b] = box(i)
      return Math.min(r, x2) - Math.max(l, x1) > 0.01 && Math.min(b, z2) - Math.max(t, z1) > 0.01
    })
  const front = partOf(robe) === 'entryRobe' && robe.r === 0 && Math.abs(box(robe)[0] - west) < 0.2
  const seam =
    left(head) &&
    (left(robe) || front) &&
    head.y === robe.y &&
    robe.h >= head.h &&
    (front ? robe.w >= head.d : Math.abs(robe.d - head.d) < 0.2) &&
    box(robe)[1] >= end - 0.001 &&
    box(robe)[1] - end <= 6 &&
    free(west, end, west + head.d, box(robe)[1], robe.y, robe.y + robe.h)
  // Beyond a small reveal, use the actual supported overlap rather than
  // extending a filler or making the entire wall disappear.
  const fillEnd =
    left(head) &&
    left(loft) &&
    reveal > 0 &&
    reveal <= 5.01 &&
    free(west, box(loft)[1], west + loft.d, box(head)[1], head.y, top)
  const overlapStart = head && loft ? (fillEnd ? box(loft)[1] : Math.max(box(head)[1], box(loft)[1])) : null
  const niche =
    left(head) &&
    left(loft) &&
    box(loft)[3] - overlapStart >= Math.max(10, loft.w * 0.65) &&
    box(loft)[3] <= end &&
    loft.y - top >= 10 &&
    loft.d <= head.d &&
    free(west, overlapStart, west + loft.d, box(loft)[3], top, loft.y)
  const cap =
    seam &&
    niche &&
    robe.y + robe.h >= loft.y &&
    box(robe)[1] - box(loft)[3] > 2 &&
    free(west, box(loft)[3], west + loft.d, end, top, robe.y + robe.h)
  const start = niche ? overlapStart : null
  const stop = niche ? (cap ? end : box(loft)[3]) : null
  const filler = niche && fillEnd ? reveal : 0
  const study =
    desk?.r === 180 &&
    bridge?.r === 180 &&
    Math.abs(desk.x - bridge.x) < 0.2 &&
    Math.abs(box(desk)[3] - box(bridge)[3]) < 0.2 &&
    Math.abs(desk.w - bridge.w) < 0.2 &&
    bridge.y > desk.y + desk.h
  // Shallow cladding returns around the jamb only when both built-ins
  // are in their wall positions. The opening itself stays unobstructed.
  const portal =
    cap &&
    study &&
    Math.abs(box(desk)[3] - south) < 0.2 &&
    Math.abs(box(desk)[0] - west - 100) < 0.2 &&
    Math.abs(box(robe)[3] - north - (front ? 222.96 : 230)) < 0.2 &&
    robe.h >= 155 &&
    robe.h <= 200 &&
    bridge.y + bridge.h >= 225
  return { head, robe, loft, desk, bridge, seam, niche, cap, study, portal, start, stop, filler }
}
export function designURL(base, renovated) {
  if (!renovated) return base
  const u = new URL(base)
  u.searchParams.set('room', 'second')
  u.searchParams.set('layout', designParam(renovated))
  return u.href
}
export function isSlider(part, style) {
  return (
    part === 'entryRobe' ||
    part === 'loft' ||
    part === 'lowRobe' ||
    style === 'slide' ||
    (part === 'robe' && style !== 'hinge')
  )
}
export function countDoors(part, style) {
  return part === 'bridge' ? (style === 'slide' ? 4 : 5) : 2
}
// The tip of a hinged leaf sweeps a quarter circle. Work in the cabinet's
// local axes to handle both runs, including edits and arbitrary 90° turns.
export function facePoint(piece, u, v = 0) {
  const r = (piece.r * Math.PI) / 180
  return [
    mm(piece.x + u * Math.cos(r) + (piece.d / 2 + v) * Math.sin(r)),
    mm(piece.z - u * Math.sin(r) + (piece.d / 2 + v) * Math.cos(r)),
  ]
}
export function arcs(piece, style) {
  const part = partOf(piece)
  if (!part || isSlider(part, style)) return []
  const n = countDoors(part, style),
    leaf = piece.w / n
  return Array.from({ length: n }, (_, j) => {
    const sign = part === 'robe' && j === 1 ? 1 : -1,
      origin = -piece.w / 2 + (j + (sign > 0 ? 1 : 0)) * leaf
    const hinge = facePoint(piece, origin),
      closed = facePoint(piece, origin - sign * leaf),
      open = facePoint(piece, origin, leaf)
    return { hinge, closed, open, leaf, sign, origin }
  })
}
function gapToLeaf([x, z], { hinge: [hx, hz], closed: [ex, ez], open: [ox, oz], leaf }) {
  const u = ((x - hx) * (ex - hx) + (z - hz) * (ez - hz)) / leaf
  const v = ((x - hx) * (ox - hx) + (z - hz) * (oz - hz)) / leaf
  if (u >= 0 && v >= 0) return Math.max(0, Math.hypot(u, v) - leaf)
  return Math.hypot(u - Math.min(leaf, Math.max(0, u)), v - Math.min(leaf, Math.max(0, v)))
}
export function fanStudy(items, config = carpentryDefault()) {
  const { diameter, across, along, doors } = config
  const center = [west + across, north + along],
    radius = diameter * 1.27
  const [x, z] = center
  const wall = round(Math.min(x - west, east - x, z - north, south - z) - radius)
  const parts = {}
  for (const part of ['robe', 'loft', 'bridge']) {
    const piece = designItem(items, part)
    if (!piece || piece.y > 240 || piece.y + piece.h < 240) continue
    const [a, b, c, d] = box(piece)
    const distance = Math.hypot(x - Math.min(c, Math.max(a, x)), z - Math.min(d, Math.max(b, z)))
    const sw = arcs(piece, 'hinge')
    const swing = Math.min(...sw.map((s) => gapToLeaf(center, s)))
    const slide = round(distance - radius),
      hinge = round(Math.min(distance, swing) - radius)
    const slider = isSlider(part, doors)
    parts[part] = { piece, slide, hinge, slider, clear: slider ? slide : hinge, arcs: slider ? [] : sw }
  }
  const unit = items.find(
    (i) =>
      bedroom(i) &&
      !i.hidden &&
      i.key === 'custom' &&
      i.detail === 'Split AC · indoor unit' &&
      i.y <= 240 &&
      i.y + i.h >= 240,
  )
  let acGap = null
  if (unit) {
    const [a, b, c, d] = box(unit)
    acGap = round(Math.hypot(Math.max(0, a - x, x - c), Math.max(0, b - z, z - d)) - radius)
  }
  return { center, radius, wall, parts, acGap }
}
export function drawerStudy(items) {
  const bed = items.find((i) => bedroom(i) && !i.hidden && isDrawerBed(i))
  if (!bed) return null
  const check = drawerCheck(bed, items)
  const [head, foot] = check.trays
  return {
    bed,
    head,
    foot,
    headOK: head.gap >= check.depth && !head.door,
    footOK: foot.gap >= check.depth && !foot.door,
    depth: check.depth,
  }
}
