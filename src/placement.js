import {
  bounds,
  rects,
  box,
  size,
  fitInside,
  contained,
  problems,
  masterFit,
  round,
  gifts,
  acDetail,
  walls,
  cooling,
  make,
} from './plan.js'
import { snapTuck } from './tuck.js'

export const isAC = (i) => i.key === 'custom' && i.detail === acDetail
// Snap the back of the indoor unit to a solid section of wall. Use the actual
// wall faces, excluding glazing, openings and the imaginary edges between rooms.
function mountAC(i, items, near, auto) {
  const ref = !near && cooling().find((u) => u.room === i.room)
  const [l, t, r, b] = bounds(i.room)
  const target = near || ref || { x: (l + r) / 2, z: (t + b) / 2 }
  let best = null,
    distance = Infinity
  for (const wall of walls) {
    if (wall.k !== 'wall' || !wall.ids.includes(i.room) || i.w > wall.l) continue
    const { v, x, z, l: span, t: thick } = wall
    const start = (v ? z : x) + i.w / 2,
      end = start + span - i.w
    const goal = v ? target.z : target.x
    const across = v ? x : z
    const points = new Set([Math.min(end, Math.max(start, goal)), start, end])
    for (let j = start; j < end; j += 2) points.add(j)
    for (const rot of v ? [90, 270] : [0, 180]) {
      if (!auto && rot !== i.r) continue
      const fixed = across + (rot < 180 ? thick + i.d / 2 : -i.d / 2)
      for (const at of points) {
        const trial = { ...i, x: v ? fixed : at, z: v ? at : fixed, r: rot }
        const delta = Math.hypot(trial.x - target.x, trial.z - target.z)
        if (delta >= distance || violation(trial, items)) continue
        best = trial
        distance = delta
      }
    }
  }
  return best
}

// A television resting centrally on the console moves with it. The screen
// can still be selected separately and moved to a different position.
export function supportedScreen(unit, items) {
  if (unit?.key !== 'tvunit' || unit.hidden) return null
  return items.find(
    (j) =>
      j.key === 'tv' &&
      !j.hidden &&
      j.room === unit.room &&
      j.x === unit.x &&
      j.z === unit.z &&
      j.r === unit.r &&
      Math.abs(j.y - unit.y - unit.h) < 1e-6,
  )
}
export function carry(unit, pose, items) {
  const screen = supportedScreen(unit, items)
  return screen ? { ...screen, x: pose.x, z: pose.z, r: pose.r, room: pose.room, y: pose.y + pose.h } : null
}
export function relocate(unit, pose, items) {
  const screen = supportedScreen(unit, items)
  if (screen) Object.assign(screen, carry(unit, pose, items))
  Object.assign(unit, pose)
}

// All changes to an item run through the same geometry checks. The shell is read-only.
export function violation(item, items) {
  const trial = { ...item, hidden: false }
  if (item.key === 'tvunit') {
    const base = items.find((j) => j.id === item.id)
    const screen = carry(base, trial, items)
    if (screen) {
      const others = items.filter((j) => j.id !== item.id && j.id !== screen.id)
      const reason = violation(screen, others)
      if (reason) return 'TV · ' + reason
      return violation(trial, others)
    }
  }
  if (trial.y < 0) return 'Below the floor'
  if (!contained(trial)) return 'Crosses a fixed wall'
  const self = problems([trial])[0]
  if (self) return self.text
  for (const other of items) {
    if (other.id === item.id || other.hidden || other.room !== item.room) continue
    const clash = problems([trial, other]).find((p) => p.i === trial)
    if (clash) return clash.text
  }
  return ''
}

export function masterGap(items, pose) {
  const left = items.find((i) => i.room === 'master' && i.form === 'wardrobe' && !i.hidden)
  const bed = items.find((i) => i.room === 'master' && i.form === 'bed' && !i.hidden)
  if (!left || !bed) return null
  const [, z, right, end] = box(left),
    [x, top, , bottom] = box(bed)
  const nearTop = Math.max(z, top),
    nearBottom = Math.min(end, bottom)
  if (pose && (pose.z < nearTop - 27 || pose.z > nearBottom + 27 || pose.x < right - 22 || pose.x > x + 22))
    return null
  return nearBottom > nearTop && x >= right ? round(x - right) : null
}

export function noRoom(i, items) {
  if (i.h + i.y > 270) return 'Too high for the 270 cm model ceiling.'
  const { width, needed, shortfall } = masterFit()
  if (
    i.form === 'desk' &&
    i.room === 'master' &&
    i.w === 160 &&
    items.some((j) => j.id !== i.id && !j.hidden && j.room === i.room && j.form === 'desk' && j.w === 160)
  )
    return (
      'Two desks cannot fit side by side. They need ' +
      needed +
      ' cm along a ' +
      width +
      ' cm wall, ' +
      shortfall +
      ' cm short.'
    )
  const [w, d] = size(i)
  if (!fitInside(i) && !fitInside({ ...i, r: (i.r + 90) % 360 }))
    return w + ' × ' + d + ' cm is too large for this room. Try Store.'
  return 'No clear spot found. Try Store.'
}

// Find a free position with the declared size and orientation. Include flush
// placement against walls and furniture as well as a 5 cm search grid.
export function findPlace(i, items, near) {
  if (i.y + i.h > 270 || !fitInside(i)) return null
  const [l, t, r, b] = bounds(i.room),
    [w, d] = size(i)
  const x0 = near?.x ?? (l + r) / 2,
    z0 = near?.z ?? (t + b) / 2
  const others = items.filter((j) => j.id !== i.id && !j.hidden && j.room === i.room)
  const xs = new Set([x0]),
    zs = new Set([z0])
  for (const [a, y, c, e] of rects(i.room)) {
    xs.add(a + w / 2).add(c - w / 2)
    zs.add(y + d / 2).add(e - d / 2)
  }
  for (const other of others) {
    const [a, y, c, e] = box(other)
    xs.add(a - w / 2)
      .add(c + w / 2)
      .add(other.x)
    zs.add(y - d / 2)
      .add(e + d / 2)
      .add(other.z)
  }
  for (let x = l + w / 2; x <= r - w / 2; x += 5) xs.add(x)
  for (let z = t + d / 2; z <= b - d / 2; z += 5) zs.add(z)
  let best = null,
    dist = Infinity
  for (const x of [...xs].sort((a, b) => Math.abs(a - x0) - Math.abs(b - x0))) {
    if ((x - x0) ** 2 >= dist) break
    for (const z of zs) {
      const q = (x - x0) ** 2 + (z - z0) ** 2
      if (q >= dist) continue
      const j = { ...i, x, z }
      if (!violation(j, i.key === 'tvunit' ? items : others)) {
        best = j
        dist = q
      }
    }
  }
  return best
}

// Prefer the original bed bay after a removal, including its headboard
// direction. Only the proposed item can change, never the walls or neighbours.
export function suggestPlacement(piece, items, { auto = true, near } = {}) {
  const i = { ...piece, hidden: false, parked: false }
  if (isAC(i)) return mountAC(i, items, near, auto)
  if (i.key === 'tv' && !near) {
    for (const base of items.filter(
      (j) => j.key === 'tvunit' && j.room === i.room && !j.hidden && j.w >= i.w && j.d >= i.d,
    )) {
      const top = { ...i, x: base.x, z: base.z, y: base.y + base.h, r: base.r }
      if ((auto || i.r === top.r) && !violation(top, items)) return top
    }
  }
  if (i.form === 'bed' && i.room === 'master' && !near) {
    const [, , right, bottom] = rects('master')[0]
    if (auto) i.r = 270
    const [w, d] = size(i)
    near = { x: right - w / 2, z: bottom - d / 2 - 1 }
  }
  for (const turn of auto ? [0, 90, 180, 270] : [0]) {
    const pose = findPlace({ ...i, r: (i.r + turn) % 360 }, items, near)
    if (pose) return pose
  }
  return null
}

// Swap only the selected bed. Reuse its matching stored counterpart when
// possible, retaining any custom finish and avoiding a new copy on every swap.
export function bedSwap(bed, items, malm = 'malm') {
  const replacement = make(bed.key === 'queen' ? malm : 'queen', bed.room, bed.x, bed.z, bed.r, {
    color: bed.color,
  })
  const saved = items.find(
    (i) =>
      i.key === replacement.key &&
      i.parked &&
      i.room === bed.room &&
      i.w === replacement.w &&
      i.d === replacement.d &&
      i.h === replacement.h &&
      !i.y,
  )
  const next = saved || replacement
  const proposal = { ...next, hidden: false, parked: false, r: bed.r, x: bed.x, z: bed.z, id: bed.id }
  const [x, z, r, b] = box(bed)
  const [a, t, u, v] = rects(bed.room)[0]
  const [w, d] = size(proposal)
  const near = {
    x: bed.r === 90 || (bed.r % 180 === 0 && x - a < u - r) ? x + w / 2 : r - w / 2,
    z: bed.r === 0 || (bed.r % 180 !== 0 && z - t < v - b) ? z + d / 2 : b - d / 2,
  }
  const fit = suggestPlacement(proposal, items, { near })
  return { next, proposal, fit }
}

export function replaceBed(bed, next, pose, items) {
  stash(bed)
  if (!items.includes(next)) items.push(next)
  Object.assign(next, pose, { id: next.id })
}

// A draft can replace an existing piece or represent a new, unsaved item.
// Draw it last so an overlap remains visible in the flat plan.
export function previewItems(items, trial) {
  if (!trial) return items
  const changed = [trial.item, trial.screen].filter(Boolean)
  const rest = items.filter((i) => !changed.some((j) => j.id === i.id))
  return trial.storing ? rest : [...rest, ...changed]
}

// Upgrade older plans once. Keep user pieces first so any conflict parks
// only the new screen. A version 4 deletion or a cleared bath stays cleared.
export function withScreens(items, version) {
  if (version >= 4) return items
  const extra = gifts().filter(
    (panel) =>
      panel.key === 'glass' &&
      items.some((i) => i.room === panel.room && i.key === 'shower' && !i.hidden) &&
      !items.some((i) => i.room === panel.room && i.key === panel.key),
  )
  return [...items, ...extra]
}

// Legacy layouts may contain pieces through a wall. Preserve those entries
// for the owner to edit, but exclude them from the rendered apartment.
export function safeItems(list) {
  const safe = []
  for (const i of list) {
    if (!i.hidden && violation(i, safe)) safe.push({ ...i, hidden: true, parked: true })
    else safe.push(i)
  }
  return safe
}

// A trial position is independent of the saved item. Occupied space can be
// crossed freely while dragging. Only a valid final pose can be committed.
export function trialPose(piece, x, z, room, items, snap = true) {
  const i = { ...piece, room, hidden: false, parked: false }
  if (isAC(i) && snap) {
    const mounted = mountAC(i, items, { x, z }, true)
    if (mounted) return { item: mounted, reason: '' }
    return { item: { ...i, x: round(x), z: round(z) }, reason: 'No clear wall for this AC' }
  }
  const [w, d] = size(i)
  const xy = fitInside(i, x === piece.x ? x : round(x), z === piece.z ? z : round(z))
  if (!xy)
    return { item: { ...i, x: round(x), z: round(z) }, reason: 'Too large for this room at this angle' }
  ;[i.x, i.z] = xy
  if (snap) {
    const xs = [i.x],
      zs = [i.z]
    for (const [a, t, b, u] of rects(room)) {
      xs.push(a + w / 2, b - w / 2)
      zs.push(t + d / 2, u - d / 2)
    }
    for (const other of items) {
      if (other.hidden || other.room !== room || other.id === i.id) continue
      const tucked = snapTuck(i, other)
      if (tucked && !violation(tucked, items)) return { item: tucked, reason: '' }
      const [a, t, b, u] = box(other)
      xs.push(a - w / 2, b + w / 2)
      zs.push(t - d / 2, u + d / 2)
    }
    const near = (ns, n) =>
      [...new Set(ns.filter((a) => Math.abs(a - n) < 5))].sort((a, b) =>
        a === n ? 1 : b === n ? -1 : Math.abs(a - n) - Math.abs(b - n),
      )
    for (const xx of near(xs, i.x))
      for (const zz of near(zs, i.z)) {
        const trial = { ...i, x: xx, z: zz }
        if (!violation(trial, items)) return { item: trial, reason: '' }
      }
  }
  return { item: i, reason: violation(i, items) }
}
export function stash(item, items = []) {
  const screen = supportedScreen(item, items)
  if (screen) stash(screen)
  item.hidden = true
  item.parked = true
}
export function returnPose(i, room, items) {
  const candidate = { ...i, room, hidden: false, parked: false }
  if (i.key === 'tv' && i.parked) {
    for (const base of items.filter((j) => j.key === 'tvunit' && !j.hidden && j.room === room)) {
      const onTop = { ...candidate, x: base.x, z: base.z, y: base.y + base.h, r: base.r }
      if (!violation(onTop, items)) return onTop
    }
  }
  if (room === i.room && !violation(candidate, items)) return candidate
  return suggestPlacement(candidate, items)
}

// Measure from each side of the footprint, using the closest overlapping
// segment of furniture or floor edge. A doorway is still a room boundary.
// Split at floor seams so an internal return in an L-shaped room is respected.
export function clearances(item, items) {
  const footprint = box(item)
  const floors = rects(item.room)
  const neighbors = items
    .filter(
      (j) =>
        j.id !== item.id &&
        !j.hidden &&
        item.room === j.room &&
        Math.min(item.y + item.h, j.y + j.h) > Math.max(item.y, j.y),
    )
    .map((j) => {
      // Only the low part of the entry wardrobe stops a bed drawer.
      // Its upper case spans the full width at 64 cm above the floor.
      if (
        j.key !== 'custom' ||
        j.detail !== 'Fitted · entry wardrobe' ||
        item.y + item.h > j.y + (64 * j.h) / 175
      )
        return box(j)
      const baseW = (67 * j.w) / 91.44,
        shift = (j.w - baseW) / 2
      const a = (j.r * Math.PI) / 180
      return box({ ...j, w: baseW, x: j.x - shift * Math.cos(a), z: j.z + shift * Math.sin(a) })
    })
  return [0, 1, 2, 3].map((side) => {
    const axis = side % 2,
      across = 1 - axis,
      dir = side < 2 ? -1 : 1
    const edge = footprint[side],
      low = footprint[across],
      high = footprint[across + 2]
    let gap = Infinity,
      along = (low + high) / 2
    function compare(limit, start, end) {
      const distance = dir * (limit - edge)
      if (start < end && distance >= -1e-6 && distance < gap) {
        gap = Math.max(distance, 0)
        along = (start + end) / 2
      }
    }
    const breaks = [
      low,
      high,
      ...floors.flatMap((r) => [r[across], r[across + 2]]).filter((a) => a > low && a < high),
    ].sort((a, b) => a - b)
    for (let i = 1; i < breaks.length; i++) {
      const mid = (breaks[i - 1] + breaks[i]) / 2
      const band = floors.filter((r) => mid >= r[across] && mid <= r[across + 2])
      let limit = edge
      for (let k = 0; k < band.length; k++)
        for (const r of band) {
          if (r[axis] <= limit + 1e-6 && r[axis + 2] >= limit - 1e-6 && dir * (r[side] - limit) > 0)
            limit = r[side]
        }
      compare(limit, breaks[i - 1], breaks[i])
    }
    for (const r of neighbors)
      compare(r[(side + 2) % 4], Math.max(low, r[across]), Math.min(high, r[across + 2]))
    const at = (n) => (axis === 0 ? [n, along] : [along, n])
    return { gap: round(gap), start: at(edge), end: at(edge + dir * gap) }
  })
}
