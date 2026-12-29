// Fixtures are built within their catalogue envelopes before the user's scale.
import * as T from 'three'
import { block, cyl, group, mat, mesh } from './models.js'

const parts = new Map()
function cached(key, make) {
  if (!parts.has(key)) parts.set(key, make())
  return parts.get(key)
}

// A small studio reflection map keeps polished metal readable in both the
// cutaway and the shaded bathroom without adding any lights to the scene.
function chrome(tint = '#e4e6e6') {
  const reflection = cached('brushed steel', () => {
    const n = 128,
      pixels = new Uint8Array(n * n * 4)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const u = x / n,
          v = y / n
        const bar = (center, w) => Math.exp(-(((u + v * 0.11 - center) / w) ** 2))
        const b =
          83 +
          v * 85 +
          bar(0.35, 0.075) * 117 -
          bar(0.49, 0.063) * 69 +
          bar(0.74, 0.055) * 152 -
          bar(0.85, 0.065) * 55 +
          bar(0.13, 0.032) * 130
        const i = (y * n + x) * 4
        for (let k = 0; k < 3; k++) pixels[i + k] = Math.min(255, Math.max(18, b + (v - 0.35) * k * 12))
        pixels[i + 3] = 255
      }
    const tex = new T.DataTexture(pixels, n, n)
    tex.colorSpace = T.SRGBColorSpace
    tex.magFilter = tex.minFilter = T.LinearFilter
    tex.needsUpdate = true
    return tex
  })
  return cached('steel' + tint, () => new T.MeshMatcapMaterial({ color: tint, matcap: reflection }))
}
function porcelain(color) {
  return cached(
    'ceramic' + color,
    () => new T.MeshStandardMaterial({ color, vertexColors: true, roughness: 0.32 }),
  )
}

// Revolve a stack of rounded rectangles. Per-ring colours represent shaded
// undercuts and the gradual darkening from ceramic rim to bowl.
function shell(p, key, material, profile, power) {
  const geometry = cached('shell' + key, () => {
    const pos = [],
      rgb = [],
      indices = [],
      steps = 72
    for (const [row, [w, d, y, z, light = 1]] of profile.entries()) {
      for (let j = 0; j < steps; j++) {
        const a = (j * 2 * Math.PI) / steps
        const curve = (n) => Math.sign(n) * Math.pow(Math.abs(n), power)
        const x = curve(Math.cos(a)),
          v = curve(Math.sin(a))
        pos.push(x * w * 0.5, y, z + v * d * 0.5)
        const t = light * (key === 'sink' ? 1 + 0.11 * x - 0.13 * v : 1)
        rgb.push(t, t, t)
        if (row) {
          const a = (row - 1) * steps + j,
            b = (row - 1) * steps + ((j + 1) % steps)
          indices.push(a, a + steps, b + steps, a, b + steps, b)
        }
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    return g
  })
  return mesh(p, geometry, material, 0, 0, 0)
}
function hose(p, name, coords, radius, finish = chrome()) {
  const geo = cached(
    'pipe' + name,
    () =>
      new T.TubeGeometry(
        new T.CatmullRomCurve3(coords.map(([x, y, z]) => new T.Vector3(x, y, z))),
        48,
        radius,
        10,
      ),
  )
  mesh(p, geo, finish, 0, 0, 0)
}
function drain(p, y, z, r) {
  cyl(p, chrome(), 0, y, z, r, 0.16)
  cyl(p, '#3d4141', 0, y + 0.09, z, r * 0.77, 0.05)
  cyl(p, chrome(), 0, y + 0.16, z, r * 0.6, 0.12)
}
function basin(p, color) {
  shell(
    p,
    'basin',
    porcelain(color),
    [
      [0, 0, 0, 2, 0.6],
      [39, 30, 0, 2, 0.7],
      [45, 34, 1, 2, 0.76],
      [51, 41, 6, 0, 0.8],
      [54.9, 44.9, 10, 0],
      [55, 45, 12.2, 0],
      [54.4, 44.4, 13, 0],
      [53.5, 43.5, 13.3, 0],
      [48, 33, 13.3, 3],
      [47, 32, 13, 3, 0.92],
      [46, 31, 12.4, 3, 0.82],
      [43, 28, 8.2, 3, 0.78],
      [37, 23, 5.6, 3, 0.7],
      [29, 17, 4.4, 3, 0.69],
      [13, 9, 3.7, 3, 0.61],
      [0, 0, 3.6, 3, 0.55],
    ],
    0.49,
  )
  drain(p, 3.78, 3, 2.56)
  const silver = chrome()
  cyl(p, silver, 0, 13.6, -17.7, 2.2, 0.6)
  cyl(p, silver, 0, 15.8, -17.7, 1.75, 4)
  block(p, silver, 0, 17.35, -12.7, 3.2, 1.65, 11.8, 0.66)
  cyl(p, silver, 0, 16.32, -8, 1.05, 1.15)
  cyl(p, '#353636', 0, 18.16, -17.7, 1.2, 0.6)
  block(p, silver, 0, 18.88, -16.1, 2.75, 0.96, 6.2, 0.4)
  block(p, '#434645', 0, 11.2, -12.4, 4, 1, 0.65, 0.25)
}
function sink(p, color) {
  // A recess drawn entirely above the solid countertop leaves it intact when
  // the sink is edited or moved. The dark floor simulates the depth of steel.
  shell(
    p,
    'sink',
    porcelain(color),
    [
      [57, 43, 0, 0, 0.55],
      [58, 44, 0.3, 0, 0.8],
      [57.6, 43.6, 0.64, 0, 1.18],
      [56, 42, 0.79, 0, 1.02],
      [54, 35, 0.79, 2.6, 1.08],
      [53.4, 34.4, 0.76, 2.6, 0.63],
      [52.8, 33.8, 0.7, 2.6, 0.21],
      [44, 27, 0.28, 2.5, 0.26],
      [43, 26, 0.2, 2.5, 0.33],
      [39, 22, 0.17, 2.5, 0.49],
      [4, 3, 0.06, 2, 0.27],
      [0, 0, 0.05, 2, 0.2],
    ],
    0.27,
  )
  drain(p, 0.22, 2, 3.5)
  const steel = chrome()
  cyl(p, steel, 0, 1.3, -18, 2.72, 1)
  cyl(p, steel, 0, 6.8, -18, 2.3, 10.5)
  cyl(p, '#444745', 0, 12.1, -18, 2.2, 0.48)
  hose(
    p,
    'kitchen',
    [
      [0, 12, -18],
      [0, 24, -18],
      [0, 31, -16],
      [0, 35, -9],
      [0, 35, -3],
      [0, 31, 2],
      [0, 24, 3],
    ],
    1.35,
  )
  cyl(p, steel, 0, 23.2, 3, 1.74, 4.8)
  cyl(p, '#484948', 0, 20.76, 3, 1.25, 0.19)
  cyl(p, steel, 2.5, 9, -18, 1.9, 4.6).rotation.z = Math.PI / 2
  block(p, steel, 4.6, 12.8, -18, 0.9, 9, 1.2, 0.38).rotation.x = 0.17
}
function wc(p, color) {
  const ceramic = porcelain(color)
  shell(
    p,
    'pan',
    ceramic,
    [
      [21, 39, 0, -1, 0.72],
      [22, 39, 1, -1, 0.78],
      [19, 34, 15, -4, 0.82],
      [23, 41, 23, 2, 0.82],
      [32, 47, 31, 7, 0.91],
      [36, 50, 36, 9],
      [36, 50, 39, 9],
      [35, 49, 40, 9],
      [0, 0, 40, 9],
    ],
    0.86,
  )
  shell(
    p,
    'seat',
    ceramic,
    [
      [33, 47, 40, 9, 0.44],
      [36, 50, 41, 9, 0.74],
      [36.5, 50, 42.7, 9],
      [35, 49, 43, 9],
      [35, 49, 43.45, 9, 0.36],
      [37, 50, 44.1, 9],
      [37.4, 50, 45.8, 9],
      [36, 49, 46.6, 9],
      [0, 0, 47, 9],
    ],
    0.82,
  )
  block(p, color, 0, 45, -24, 39, 59, 19.6, 3.3)
  block(p, '#a9a8a2', 0, 74.3, -24, 38, 1, 18, 1)
  block(p, color, 0, 75.3, -24, 40, 2.3, 20, 1.13)
  cyl(p, chrome(), 0, 76.53, -24, 3.15, 0.38)
  block(p, '#555857', 0, 76.79, -24, 0.16, 0.08, 5.8)
}
function heater(p, color) {
  const steel = chrome(),
    dark = '#343737'
  block(p, dark, 10, 75, -4, 29, 45, 13, 3.8)
  block(p, color, 10, 75, -2.9, 28.85, 44.7, 13, 3.85)
  block(p, '#353939', 10, 83, 3.7, 11, 9, 0.8, 0.36)
  block(p, '#a2c4c1', 10, 83.4, 4.2, 6, 2.4, 0.2)
  for (const [radius, z, tone] of [
    [5.3, 3.7, dark],
    [4.86, 4.3, steel],
    [4.1, 5.3, color],
  ]) {
    cyl(p, tone, 10, 68, z, radius, 1.2).rotation.x = Math.PI / 2
  }
  block(p, dark, 10, 70.8, 5.93, 0.28, 1.6, 0.25)
  for (const x of [5, 15]) cyl(p, steel, x, 51, -5, 1.8, 6)
  cyl(p, steel, -17, 73, -6, 1.22, 78)
  for (const y of [38, 107]) cyl(p, steel, -17, y, -7, 2.35, 7).rotation.x = Math.PI / 2
  block(p, steel, -17, 90, -2.8, 4, 5, 10, 1.5)
  const head = group(p, -17, 104, 3.8)
  head.rotation.x = -0.86
  cyl(head, steel, 0, 0, 0, 6.7, 3.5)
  cyl(head, dark, 0, -1.85, 0, 6.25, 0.5)
  cyl(head, color, 0, -2.2, 0, 4.26, 0.34)
  const holes = cached('jets', () => {
    const g = new T.RingGeometry(2.5, 3.5, 32)
    return g
  })
  mesh(head, holes, mat('#717574'), 0, -2.39, 0).rotation.x = Math.PI / 2
  hose(
    p,
    'shower',
    [
      [5, 48, -5],
      [6, 14, 0],
      [-5, 2, 2],
      [-16, 12, 3],
      [-17, 58, 2],
      [-17, 85, 2],
    ],
    0.78,
  )
  hose(
    p,
    'wand',
    [
      [-17, 83, 2],
      [-17, 94, 2],
      [-17, 104, 3.8],
    ],
    1.58,
  )
}
function hob(p, color) {
  block(p, chrome(), 0, 0.44, 0, 59.93, 0.86, 50.9, 0.35)
  block(p, color, 0, 1.14, 0, 60, 1.49, 51, 0.7)
  const silver = mat('#a7aaa9')
  for (const [x, z, r] of [
    [-14.9, -12, 10],
    [14.7, -12.5, 8],
    [-14.9, 10, 8],
    [14.7, 9.5, 10],
  ]) {
    for (const radius of [r, r * 0.93]) {
      const ring = cached('burner' + radius, () => new T.RingGeometry(radius - 0.135, radius, 64))
      mesh(p, ring, silver, x, 1.92, z).rotation.x = -Math.PI / 2
    }
    block(p, silver, x, 1.92, z, 3, 0.05, 0.16)
    block(p, silver, x, 1.92, z, 0.16, 0.05, 3)
  }
  for (const x of [-12, -7, -2, 3, 8, 13]) {
    block(p, silver, x, 1.92, 22, 0.95, 0.07, 0.85)
  }
}
function hood(p, color) {
  const metal = chrome(color),
    dark = '#25282a'
  block(p, metal, 0, 8, -3, 60, 12, 35, 0.72)
  block(p, dark, 0, 2, 0, 59.98, 4, 41, 0.67)
  block(p, metal, 0, 2.35, 20, 59, 2.71, 0.72, 0.33)
  for (let j = -2; j < 3; j++) block(p, dark, j * 3, 2.4, 20.4, 1.6, 0.76, 0.16, 0.075)
  for (const x of [-14, 14]) {
    block(p, '#505151', x, 0.15, -3, 26, 0.3, 26)
    for (let j = 0; j < 10; j++) block(p, '#989997', x, 0.04, -15 + j * 2.6, 25, 0.08, 1.05)
    block(p, mat('#fff9e5', '', true), x, 0.17, 16.4, 13, 0.34, 3, 0.15)
  }
}
// Partial walk-in screen. The 3 cm footprint covers the mounting clamps.
// The glass itself is narrower, with a polished aqua edge and reflected light.
function showerGlass(p, color) {
  const metal = chrome('#e0e5e7')
  const pane = cached('screen-' + color, () => {
    const w = 96,
      h = 240
    const data = new Uint8Array(w * h * 4)
    for (let v = 0; v < h; v++) {
      for (let u = 0; u < w; u++) {
        const light = u / w - (v / h) * 0.66
        const reflection =
          Math.exp(-(((light - 0.08) / 0.055) ** 2)) * 0.15 + Math.exp(-(((light - 0.29) / 0.16) ** 2)) * 0.35
        data.set([236, 250, 255, Math.round(255 * (0.13 + reflection + (0.12 * v) / h))], (v * w + u) * 4)
      }
    }
    const map = new T.DataTexture(data, w, h)
    map.magFilter = map.minFilter = T.LinearFilter
    map.colorSpace = T.SRGBColorSpace
    map.needsUpdate = true
    return new T.MeshStandardMaterial({
      color,
      map,
      transparent: true,
      depthWrite: false,
      roughness: 0.16,
      metalness: 0.08,
    })
  })
  const edge = cached(
    'polished edge',
    () => new T.MeshStandardMaterial({ color: '#6b9c9e', roughness: 0.2, metalness: 0.3 }),
  )
  const glass = block(p, pane, 0, 100, 0, 79.6, 198.8, 0.95)
  glass.userData.pickGlass = true
  glass.renderOrder = 2
  block(p, metal, -39, 100, 0, 2, 200, 2.5, 0.3)
  block(p, metal, 0, 0.6, 0, 80, 1.2, 1.8, 0.2)
  block(p, edge, 0, 199.7, 0, 80, 0.6, 1.05, 0.16)
  block(p, edge, 39.7, 100, 0, 0.6, 199.8, 1.05, 0.15)
  block(p, metal, 39.3, 100, 0, 0.25, 198.5, 1.06)
  for (const y of [24, 173]) {
    block(p, metal, -36.9, y, 0, 6, 5.4, 3, 0.43)
    for (const side of [-1, 1]) block(p, '#6b7477', -36.2, y, side * 1.48, 0.95, 0.95, 0.04, 0.14)
  }
  for (const x of [-23, 27]) block(p, metal, x, 2, 0, 5, 4, 2.85, 0.39)
}

export function premiumFitting(p, i, decor) {
  switch (i.form) {
    case 'glass':
      showerGlass(p, i.color)
      break
    case 'basin':
      basin(p, i.color)
      break
    case 'toilet':
      wc(p, i.color)
      break
    case 'heater':
      heater(p, i.color)
      break
    case 'sink':
      sink(p, i.color)
      break
    case 'hob':
      hob(p, i.color)
      break
    case 'hood':
      hood(p, i.color)
      break
    case 'spray':
      hose(
        p,
        'bidet',
        [
          [-2, 47, -2],
          [-3, 8, 0],
          [0, 1, 1],
          [3, 6, 1],
          [2, 49, 2],
        ],
        0.74,
      )
      block(p, chrome(i.color), 0, 46, -1, 7, 4, 6, 1)
      cyl(p, chrome(), 2, 52, 2, 1.27, 15)
      cyl(p, chrome(), 2, 57, 2, 2, 4).rotation.x = 1.57
      break
    case 'roll':
      block(p, chrome(i.color), 0, 3, -3.5, 15, 4, 3, 0.71)
      cyl(p, '#efece6', 0, 3, 1, 3, 12).rotation.z = Math.PI / 2
      cyl(p, chrome(), 0, 3, 1, 0.65, 15.8).rotation.z = Math.PI / 2
      break
    default:
      return false
  }
  return true
}
