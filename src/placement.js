import { bounds, rects, box, size, fitInside, contained, problems, masterFit, round } from './plan.js'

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
  const left = items.find((i) => i.room === 'master' && i.key === 'pax' && !i.hidden)
  const bed = items.find((i) => i.room === 'master' && i.key === 'malm' && !i.hidden)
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
  const { width, needed, shortfall } = masterFit(items)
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
  if (!fitInside(i))
    return 'The ' + w + ' × ' + d + ' cm footprint does not fit inside these walls at this angle.'
  return 'No clear position found at this angle. Try another room or move a piece first.'
}

// Find a free position with the declared size and orientation. Include flush
// placement against walls and furniture as well as a 5 cm search grid.
export function findPlace(i, items) {
  if (i.y + i.h > 270 || !fitInside(i)) return null
  const [l, t, r, b] = bounds(i.room),
    [w, d] = size(i)
  const x0 = (l + r) / 2,
    z0 = (t + b) / 2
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
  const [w, d] = size(i)
  const xy = fitInside(i, round(x), round(z))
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
  for (const r of [i.r, (i.r + 90) % 360, (i.r + 180) % 360, (i.r + 270) % 360]) {
    const p = findPlace({ ...candidate, r }, items)
    if (p) return p
  }
  return null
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
    .map(box)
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
