import { walkDoorRects } from './doors.js'
import { cutDistanceSquared, deskCorner } from './desk-corner.js'
import { isHeadboardDesign } from './room-design.js'
import { studio, box, furnished, roomIds, rects, walls } from './plan.js'

// Coordinates are in cm. A standing walker is approximated by a vertical cylinder.
// A room is a starting point only, never an invisible boundary across an open door.
const radius = 22
const height = 180
const floors = roomIds.filter((id) => id !== 'ledge').flatMap((id) => rects(id).map((r) => ({ id, r })))
const openings = []
const structure = [...walkDoorRects]

for (const { x, z, l, t, v, k } of walls) {
  const span = (a, b) => (v ? [x, z + a, x + t, z + b] : [x + a, z, x + b, z + t])
  if (k === 'door' || k === 'entry' || k === 'slider') {
    // Hinged doors stand open with 3 cm jambs. The middle two slider panels are open.
    const end = k === 'slider' ? l / 4 : 3
    structure.push(span(0, end), span(l - end, l))
    openings.push(span(end, l - end))
  } else structure.push(span(0, l))
}

function inside(x, z, r) {
  return x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]
}

function distanceSquared(x, z, r) {
  const dx = Math.max(r[0] - x, 0, x - r[2])
  const dz = Math.max(r[1] - z, 0, z - r[3])
  return dx * dx + dz * dz
}

export function roomAt(x, z) {
  for (const floor of floors) if (inside(x, z, floor.r)) return floor.id
  // The thickness of a wall is separate from the room rectangles. Give the
  // threshold to the closer room so the position label stays valid in transit.
  if (!openings.some((r) => inside(x, z, r))) return null
  let nearest = null,
    min = Infinity
  for (const floor of floors) {
    const d = distanceSquared(x, z, floor.r)
    if (d < min) {
      min = d
      nearest = floor.id
    }
  }
  return nearest
}

function furniture(items) {
  return items
    .filter(({ hidden, y = 0, h }) => !hidden && y < height && y + h > 0)
    .map((item) => {
      const r = box(item)
      const cut = deskCorner(item)
      return cut ? { bounds: r, cut } : r
    })
}

function clear(x, z, solids) {
  for (const r of solids) {
    const d = distanceSquared(x, z, r.bounds ?? r)
    if (d >= radius * radius) continue
    if (!r.cut || cutDistanceSquared(r.cut, x, z, d) < radius * radius) return false
  }
  return true
}

function canStand(x, z, pieces) {
  return roomAt(x, z) !== null && clear(x, z, structure) && clear(x, z, pieces)
}

export function isWalkable(x, z, items = [], room = 'all') {
  return canStand(x, z, furniture(items))
}

export function moveWalker([x, z], dx, dz, items = [], room = 'all') {
  const pieces = furniture(items)
  if (!Number.isFinite(dx) || !Number.isFinite(dz) || !canStand(x, z, pieces)) return [x, z]
  // Divide large input deltas so even a dropped frame cannot jump through a
  // partition. Try the free axis when a diagonal would run into an obstacle.
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 2))
  const sx = dx / steps,
    sz = dz / steps
  for (let i = 0; i < steps; i++) {
    if (canStand(x + sx, z + sz, pieces)) {
      x += sx
      z += sz
    } else if (sx && canStand(x + sx, z, pieces)) x += sx
    else if (sz && canStand(x, z + sz, pieces)) z += sz
    else break
  }
  return [x, z]
}

// Prefer viewpoints with useful sight lines. A moved item can occupy any of
// these coordinates, so the actual start is always checked against the plan.
const viewpoints = {
  all: [845, 1005],
  foyer: [845, 1005],
  master: [145, 445],
  second: [460, 340],
  third: [545, 560],
  living: [762, 380],
  dining: [790, 728],
  hall: [555, 445],
  kitchen: [580, 835],
  yard: [390, 905],
  balcony: [768, 50],
  bath: [120, 530],
  bath2: [275, 530],
}

// A coarse flood fill runs only when entering a walk or choosing another room.
// Restrict starts to the largest connected component, so a gap behind a bed or
// a cabinet blocking a doorway never turns into a trapped starting position.
const spacing = 5
const cols = Math.ceil(Math.max(...floors.map((f) => f.r[2])) / spacing) + 1
const rows = Math.ceil(Math.max(...floors.map((f) => f.r[3])) / spacing) + 1
const xAt = (n) => (n % cols) * spacing
const zAt = (n) => Math.floor(n / cols) * spacing
let baseGrid

export function walkStart(room = 'all', items = [], layout = '', builtIn = false) {
  if (!Object.hasOwn(viewpoints, room)) return null
  const staged = {
    master: studio(layout) ? [135, 450] : [80, 445],
    second: [395, 350],
    third: [548, 530],
    living: [750, 428],
    dining: [829, 770],
  }
  const [targetX, targetZ] =
    builtIn && room === 'second'
      ? isHeadboardDesign(builtIn)
        ? [567, 267]
        : [374, 92]
      : furnished(layout) && staged[room]
        ? staged[room]
        : room === 'master' && layout === 'aisle'
          ? [80, 445]
          : viewpoints[room]
  const pieces = furniture(items)
  if (!baseGrid) {
    baseGrid = new Uint8Array(cols * rows)
    for (let i = 0; i < baseGrid.length; i++) {
      const x = xAt(i),
        z = zAt(i)
      if (clear(x, z, structure)) baseGrid[i] = roomIds.indexOf(roomAt(x, z)) + 1
    }
  }
  const grid = baseGrid.slice()
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] && !clear(xAt(i), zAt(i), pieces)) grid[i] = 0
  }
  const queue = new Int32Array(grid.length)
  const wanted = roomIds.indexOf(room) + 1
  let largest = 0,
    result = null
  for (let i = 0; i < grid.length; i++) {
    if (!grid[i]) continue
    let head = 0,
      tail = 0,
      best = null,
      distance = Infinity
    function visit(index) {
      if (!grid[index]) return
      if (room === 'all' || grid[index] === wanted) {
        const x = xAt(index),
          z = zAt(index)
        const d = (x - targetX) ** 2 + (z - targetZ) ** 2
        if (d < distance) {
          best = [x, z]
          distance = d
        }
      }
      grid[index] = 0
      queue[tail++] = index
    }
    visit(i)
    while (head < tail) {
      const index = queue[head++]
      visit(index - 1)
      visit(index + 1)
      visit(index - cols)
      visit(index + cols)
    }
    if (tail > largest) {
      largest = tail
      result = best
    }
  }
  return result
}
