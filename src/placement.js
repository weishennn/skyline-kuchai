import { bounds, rects, box, size, fitInside, contained, problems, masterFit, round } from './plan.js'

// All changes to an item run through the same geometry checks. The shell is read-only.
export function violation(item, items) {
  const trial = { ...item, hidden: false }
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
      if (!violation(j, others)) {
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
