import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { walls, doors } from './plan.js'
import { block, cyl, group, mesh } from './models.js'

// An opening's fixed plan corner is not the centre of the hinge barrel.
// Allow the existing 3 cm jambs and a few millimetres of reveal on both sides.
const inset = 3.4
const half = 1.9
const leaves = doors.map(([x, z, dx, dz, room]) => {
  const wall = walls.find(
    (w) =>
      (w.k === 'door' || w.k === 'entry') &&
      w.ids.includes(room) &&
      (w.v
        ? w.x === x && Math.min(z, z + dz) === w.z
        : w.z + (dz > 0 ? w.t : 0) === z && Math.min(x, x + dx) === w.x),
  )
  const sx = Math.sign(dx),
    sz = Math.sign(dz)
  const along = wall.v ? [0, sz] : [sx, 0]
  const open = wall.v ? [sx, 0] : [0, sz]
  return {
    room,
    wall,
    along,
    open,
    width: wall.l - inset * 2,
    x: x + along[0] * inset - open[0] * 2.8,
    z: z + along[1] * inset - open[1] * 2.8,
  }
})

// Use the same fully open leaf footprint for walking as for rendering.
export const walkDoorRects = leaves.map(({ x, z, open: [u, v], width }) => [
  x + Math.min(0, u * width) - Math.abs(v) * half,
  z + Math.min(0, v * width) - Math.abs(u) * half,
  x + Math.max(0, u * width) + Math.abs(v) * half,
  z + Math.max(0, v * width) + Math.abs(u) * half,
])

function orientation({ along, open }, room, walking) {
  if (walking) return open
  const angle = room ? (69 * Math.PI) / 180 : 0
  return along.map((a, k) => a * Math.cos(angle) + open[k] * Math.sin(angle))
}

// Quarter-sawn grain across a continuous leaf. The wet rooms use the same
// warm veneer with a darker stile, and the entrance has a smoked finish.
const templates = new Map()
let grain
function veneer(entry) {
  if (!grain) {
    const w = 256,
      h = 512,
      pixels = new Uint8Array(w * h * 4)
    let seed = 191
    const rand = () => (seed = Math.imul(16807, seed) >>> 0) / 4294967296
    const pores = Array.from({ length: w + 20 }, () => rand() * 8)
    for (let j = 0, k = 0; j < h; j++)
      for (let i = 0; i < w; i++, k += 4) {
        const b = j / h,
          a = i / w
        const s =
          i +
          3 * Math.sin(b * 6 + a * 9) +
          1.4 * Math.cos(b * 11 + a * 17) +
          5 * Math.exp(-((a - 0.55) ** 2 * 60 + (b - 0.34) ** 2 * 24))
        const value =
          220 +
          10 * Math.sin(s * 0.093) +
          7 * Math.cos(s * 0.47) +
          4 * Math.sin(1.2 * s) +
          pores[8 + Math.round(s)] +
          rand() * 9
        pixels[k] = value + 5
        pixels[k + 1] = value
        pixels[k + 2] = value - 4
        pixels[k + 3] = 255
      }
    grain = new T.DataTexture(pixels, w, h)
    grain.colorSpace = T.SRGBColorSpace
    grain.generateMipmaps = true
    grain.minFilter = T.LinearMipmapLinearFilter
    grain.magFilter = T.LinearFilter
    grain.anisotropy = 4
    grain.needsUpdate = true
  }
  return new T.MeshStandardMaterial({ map: grain, color: entry ? '#805a46' : '#ac8063', roughness: 0.61 })
}

// Batch the escutcheons, hardware and fine reveals once for each door size.
function batch(p) {
  p.updateMatrixWorld(true)
  const sets = new Map()
  p.traverse((part) => {
    if (!part.isMesh) return
    const g = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone()
    g.applyMatrix4(part.matrixWorld)
    if (!sets.has(part.material)) sets.set(part.material, [])
    sets.get(part.material).push(g)
  })
  const result = new T.Group()
  for (const [paint, parts] of sets) mesh(result, mergeGeometries(parts), paint, 0, 0, 0)
  return result
}

const metal = new T.MeshStandardMaterial({ color: '#333332', roughness: 0.42, metalness: 0.38 })
const bronze = new T.MeshStandardMaterial({ color: '#aa8e6a', roughness: 0.4, metalness: 0.46 })
function leafTemplate({ wall, width: w }) {
  const key = wall.k + w
  if (templates.has(key)) return templates.get(key)
  const p = new T.Group(),
    entry = wall.k === 'entry'
  const edge = entry ? '#513d31' : '#71503e'
  block(p, veneer(entry), w / 2, 107, 0, w, 211, 2 * half)
  block(p, edge, w / 2, 212.5, 0, w, 0.45, 2 * half)
  block(p, '#b88c69', w / 2, 212.78, 0, w - 1, 0.15, 2.35)
  for (const y of [22, 107, 192]) cyl(p, bronze, 0, y, 0, 0.83, 9)
  for (const side of [-1, 1]) {
    const disk = (material, x, y, z, r, h) => {
      cyl(p, material, x, y, z * side, r, h).rotation.x = Math.PI / 2
    }
    // Slim dark shadow groove and inset brass strip on each face.
    block(p, edge, w - 15, 107, half * side, 0.85, 210.8, 0.14)
    block(p, bronze, w - 15, 107, (half + 0.08) * side, 0.23, 210.8, 0.08)
    if (entry) {
      disk(bronze, w / 2, 151, 2, 1.55, 0.8)
      disk(metal, w / 2, 151, 2.42, 1, 0.45)
      block(p, metal, w - 7, 107, 2.6 * side, 7, 29, 1.6, 0.6)
    } else {
      disk(metal, w - 7, 100, 2.2, 2.9, 0.95)
      disk(metal, w - 7, 90, 2.2, 2.35, 0.95)
      block(p, bronze, w - 7, 90, 3 * side, 2.9, 0.8, 1.2, 0.25)
    }
    disk(bronze, w - 7, 100, 3.3, 1.72, 1.3)
    disk(metal, w - 7, 100, 5.8, 1.28, 4.6)
    block(p, metal, w - 12, 100, 8 * side, 12.5, 2.25, 2, 0.62)
  }
  const compiled = batch(p)
  templates.set(key, compiled)
  return compiled
}

export function buildDoors(shell, room, walking) {
  const built = []
  for (const door of leaves) {
    if (room !== 'all' && !door.wall.ids.includes(room)) continue
    const own = room === 'all' || door.room === room
    const [u, v] = orientation(door, own, walking)
    const root = group(shell, door.x, 0, door.z)
    root.rotation.y = -Math.atan2(v, u)
    root.add(leafTemplate(door).clone())
    built.push({ root, room: door.room, own, restAngle: root.rotation.y })
  }
  return built
}

// Show an architectural section in the cutaway instead of hiding the door.
// Full-height doors in walking mode and high-wall mode clear the 213 cm jamb.
export function updateDoors(built, s, alt) {
  for (const { root, own, room, restAngle } of built) {
    const entry = s.renovated === 'v3' && s.room === 'second' && room === 'second'
    root.rotation.y = entry && s.cabinet?.opened && s.mode !== 'walk' ? 0 : restAngle
    const cut = s.overhead || s.wall === 'low' || alt >= 77 || (entry && !s.cabinet?.deskView)
    const fittedView = s.renovated && s.renovated !== 'v3' && s.room === 'second' && own
    root.scale.y =
      s.mode === 'walk' || s.wall === 'high' ? 1 : cut ? 0.15 : fittedView ? 1 : own ? 0.48 : 0.15
  }
}

export function doorPlan(room, k, closeSecond = false) {
  const pen = Math.max(0.65, 0.95 / k)
  let markup = ''
  for (const door of leaves) {
    const { x, z, width: w, along, open, wall } = door
    if (room !== 'all' && !wall.ids.includes(room)) continue
    const own = room === 'all' || room === door.room
    const [u, v] = closeSecond && door.room === 'second' ? along : orientation(door, own, false)
    const sweep = along[0] * open[1] - along[1] * open[0] > 0 ? 1 : 0
    markup += '<g data-door="' + door.room + '">'
    if (own)
      markup +=
        '<path d="M' +
        (x + w * along[0]) +
        ' ' +
        (z + w * along[1]) +
        ' A' +
        w +
        ' ' +
        w +
        ' 0 0 ' +
        sweep +
        ' ' +
        (x + w * open[0]) +
        ' ' +
        (z + w * open[1]) +
        '" fill="none" stroke="#816e58" stroke-width="' +
        pen +
        '" stroke-dasharray="' +
        4 / k +
        ' ' +
        3 / k +
        '"/>'
    markup +=
      '<g transform="translate(' +
      x +
      ' ' +
      z +
      ') rotate(' +
      (Math.atan2(v, u) * 180) / Math.PI +
      ')">' +
      '<rect x="0" y="-2" width="' +
      w +
      '" height="4" rx="0.5" fill="#c29a74" stroke="#6b4d37" stroke-width="' +
      pen +
      '"/>' +
      '<circle r="2.4" fill="#594637"/>' +
      '<path d="M' +
      (w - 16) +
      ' -8h9v16h-9" fill="none" stroke="#433e38" stroke-linecap="round" stroke-width="' +
      Math.max(2, pen) +
      '"/></g></g>'
  }
  const slider = walls.find((w) => w.k === 'slider')
  if (room === 'all' || slider.ids.includes(room)) {
    const q = slider.l / 4
    markup +=
      '<g data-slider="balcony" transform="translate(' +
      slider.x +
      ' ' +
      (slider.z + slider.t / 2) +
      ')" stroke="#485657" stroke-width="' +
      pen +
      '">'
    for (const sign of [-1, 1]) {
      const left = sign === 1 ? slider.l - q : 0
      markup +=
        '<rect x="' +
        left +
        '" y="-3.5" width="' +
        q +
        '" height="7" fill="#a4b9bd"/>' +
        '<path d="M' +
        left +
        ' 0h' +
        q +
        ' M' +
        (slider.l / 2 + 6 * sign) +
        ' 12h' +
        sign * 28 +
        'l' +
        -sign * 5 +
        ' -4m0 8l' +
        sign * 5 +
        ' -4" fill="none"/>'
    }
    markup += '</g>'
  }
  return markup
}
