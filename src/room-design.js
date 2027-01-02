import { make, rects, box, round } from './plan.js'
import { drawerCheck, isDrawerBed } from './drawer-bed.js'

export const joinery = {
  robe: 'Fitted · wardrobe',
  desk: 'Fitted · writing desk',
  bridge: 'Fitted · wall cupboard',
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
  const cooling = saved.find((i) => i.key === 'custom' && i.detail === 'Split AC · indoor unit')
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
    at(0, 'custom', 11.5, 167.78418731590065, 90, {
      name: 'Air conditioner · 冷气',
      detail: 'Split AC · indoor unit',
      y: 225,
      w: 85,
      d: 23,
      h: 29,
      color: '#f4f3ee',
      gift: true,
      ...(cooling && cooling.x === 349.5 && cooling.z > 220 && cooling.z < 223 ? { z: cooling.z } : {}),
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
// Only Bedroom 2 is swapped. The rest of the apartment always shares one set
// of furniture. The inactive room never becomes Storage, a collision or a link
// visible in the wrong room. Switching itself is a local camera choice.
export function changeDesign(state, active) {
  if (!!state.renovated === active) return
  const current = state.items.filter(bedroom)
  const other = state.reserve ?? fittedRoom(current)
  state.items = state.items.filter((i) => !bedroom(i)).concat(other)
  state.reserve = current
  state.renovated = active
  state.cabinet = carpentryDefault()
  state.selected = null
}
export function restoreDesign(state, items, builtins) {
  const active = !!state.renovated
  const cabinet = state.cabinet
  state.items = items
  state.reserve = builtins ?? null
  state.renovated = false
  if (active) {
    changeDesign(state, true)
    if (cabinet) state.cabinet = cabinet
  }
}
export function packDesign(state) {
  if (!state.renovated) return { items: state.items, ...(state.reserve ? { builtins: state.reserve } : {}) }
  return {
    items: state.items.filter((i) => !bedroom(i)).concat(state.reserve),
    builtins: state.items.filter(bedroom),
  }
}
export function designItem(items, part) {
  return items.find((i) => bedroom(i) && !i.hidden && partOf(i) === part)
}
export function designURL(base, renovated) {
  if (!renovated) return base
  const u = new URL(base)
  u.searchParams.set('room', 'second')
  u.searchParams.set('layout', 'renovated')
  return u.href
}
export function isSlider(part, style) {
  return style === 'slide' || (part === 'robe' && style !== 'hinge')
}
export function countDoors(part, style) {
  return part === 'robe' ? 2 : style === 'slide' ? 4 : 5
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
  for (const part of ['robe', 'bridge']) {
    const piece = designItem(items, part)
    if (!piece) continue
    const [a, b, c, d] = box(piece)
    const distance = Math.hypot(x - Math.min(c, Math.max(a, x)), z - Math.min(d, Math.max(b, z)))
    const sw = arcs(piece, 'hinge')
    const swing = Math.min(...sw.map((s) => gapToLeaf(center, s)))
    const slide = round(distance - radius),
      hinge = round(Math.min(distance, swing) - radius)
    const slider = isSlider(part, doors)
    parts[part] = { piece, slide, hinge, slider, clear: slider ? slide : hinge, arcs: slider ? [] : sw }
  }
  return { center, radius, wall, parts }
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
