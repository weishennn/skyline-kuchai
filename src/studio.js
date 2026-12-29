// Local axes in centimetres. The furniture group owns rotation and floor lift.
// Shared templates keep pairs of desks and repeated illuminated bays inexpensive.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { group, mesh } from './models.js'

const prototypes = new Map(),
  paints = new Map(),
  finishes = new Map()
const pi = Math.PI,
  signs = [-1, 1]
const black = '#151619',
  iron = '#252629',
  edge = '#48484a',
  brass = '#b69b70',
  gunmetal = '#353639'
const cube = new T.BoxGeometry(1, 1, 1),
  circle = new T.CylinderGeometry(1, 1, 1, 20)
const globe = new T.SphereGeometry(0.5, 14, 10)
const faceGeometry = new T.PlaneGeometry(1, 1)

function finish(name, options) {
  if (!finishes.has(name)) finishes.set(name, new T.MeshStandardMaterial(options))
  return finishes.get(name)
}
function paint(color) {
  if (typeof color !== 'string') return color
  if (!paints.has(color)) {
    const m = new T.MeshStandardMaterial({ color, roughness: 0.62 })
    m.userData.tint = true
    paints.set(color, m)
  }
  return paints.get(color)
}
function painted(key, w, h, paint, options = {}) {
  if (finishes.has(key)) return finishes.get(key)
  if (typeof document === 'undefined') return finish(key, options)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  paint(ctx, w, h)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 6
  return finish(key, { map, ...options })
}
function gradient(ctx, w, h, tones, diagonal = 0) {
  const fill = ctx.createLinearGradient(0, 0, diagonal * w, h)
  for (const [at, col] of tones) fill.addColorStop(at, col)
  ctx.fillStyle = fill
  ctx.fillRect(0, 0, w, h)
}
function walnut(color) {
  return painted(
    'veneer' + color,
    768,
    448,
    (c, w, h) => {
      let seed = 58
      const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
      const data = c.createImageData(w, h)
      for (let y = 0, k = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const u = x / w,
            v = y / h
          const rings =
            y +
            Math.sin(6 * u + 3 * v) * 6 +
            Math.cos(11 * u + 9 * v) * 2.1 +
            17 * Math.exp(-Math.pow((u - 0.53) * 6, 2) - Math.pow((v - 0.57) * 4, 2))
          const value =
            224 +
            12 * Math.sin(rings * 0.076) +
            6 * Math.sin(rings * 0.84) +
            4 * Math.cos(rings * 3) +
            5 * Math.cos(46 * v) +
            5 * Math.cos(rings * 1.6 + Math.sin(35 * u)) +
            rand() * 10
          data.data[k++] = value + 8
          data.data[k++] = value + 4
          data.data[k++] = value
          data.data[k++] = 255
        }
      c.putImageData(data, 0, 0)
      for (let j = 0; j < 2500; j++) {
        const x = rand() * w,
          y = rand() * h,
          l = 4 + rand() * 120
        c.strokeStyle = rand() < 0.65 ? '#24120924' : '#ffffff47'
        c.lineWidth = 0.15 + rand() * 0.62
        c.beginPath()
        c.moveTo(x, y)
        c.quadraticCurveTo(x + l * 0.43, y - 1, x + l, y + rand() * 3 - 1.5)
        c.stroke()
      }
    },
    { color, roughness: 0.52 },
  )
}
function led() {
  return finish('amber', { color: '#ffbe65', emissive: '#ffad58', emissiveIntensity: 1.15 })
}
function box(g, col, x, y, z, w, h, d, r = 0) {
  const m = mesh(g, r ? new RoundedBoxGeometry(w, h, d, 1, r) : cube, paint(col), x, y, z)
  if (!r) m.scale.set(w, h, d)
  return m
}
function disc(g, col, x, y, z, r, h, front = false) {
  const m = mesh(g, circle, paint(col), x, y, z)
  m.scale.set(r, h, r)
  if (front) m.rotation.x = pi / 2
  return m
}
function oval(g, col, x, y, z, w, h, d) {
  const m = mesh(g, globe, paint(col), x, y, z)
  m.scale.set(w, h, d)
  return m
}
function graphic(g, mat, x, y, z, w, h) {
  const m = mesh(g, faceGeometry, mat, x, y, z)
  m.scale.set(w, h, 1)
  m.castShadow = false
  return m
}
function rod(g, col, from, to, radius) {
  const a = new T.Vector3(...from),
    b = new T.Vector3(...to)
  const mid = a.clone().lerp(b, 0.5)
  const m = disc(g, col, mid.x, mid.y, mid.z, radius, a.distanceTo(b))
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize())
  return m
}
function tube(g, col, path, radius, steps = 20) {
  const line = new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p)))
  return mesh(g, new T.TubeGeometry(line, steps, radius, 6), paint(col), 0, 0, 0)
}

// Bake local part transforms and vertex colours once per design. Transparent
// panes stay separate from opaque parts so the renderer sorts them correctly.
function bake(root) {
  const groups = new Map()
  const anodized = finish('anodized', { vertexColors: true, roughness: 0.64, metalness: 0.09 })
  root.updateMatrixWorld(true)
  root.traverse((m) => {
    if (!m.isMesh) return
    const tinted = m.material.userData.tint === true
    const mat = tinted ? anodized : m.material
    if (!groups.has(mat)) groups.set(mat, [])
    const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    geo.applyMatrix4(m.matrixWorld)
    if (tinted) {
      const v = geo.attributes.position,
        colors = new Float32Array(v.count * 3)
      for (let i = 0; i < v.count; i++) m.material.color.toArray(colors, i * 3)
      geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    }
    groups.get(mat).push(geo)
  })
  const result = new T.Group()
  for (const [mat, geos] of groups) {
    const combined = mergeGeometries(geos)
    const item = mesh(result, combined, mat, 0, 0, 0)
    if (mat.transparent || mat.emissiveIntensity > 1) item.castShadow = false
    for (const geo of geos) geo.dispose()
  }
  return result
}

function keyboard(g, scale = 1) {
  const base = group(g)
  base.scale.setScalar(scale)
  box(base, '#141519', 0, 0.85, 0, 37, 1.7, 13.9, 0.65)
  for (let row = 0; row < 6; row++) {
    const n = [16, 16, 15, 15, 14, 10][row]
    const widths = Array.from({ length: n }, () => 1)
    if (row === 5) widths[3] = 6.25
    if (row === 4) widths[0] = 2
    if (row === 3 || row === 2) widths[0] = 1.5
    const unit = 35.25 / widths.reduce((a, b) => a + b)
    let x = -17.625
    for (let k = 0; k < n; k++) {
      const width = unit * widths[k],
        center = x + width / 2,
        z = (row - 2.5) * 2.15
      box(
        base,
        k === 0 && row === 0 ? '#776653' : k === n - 1 || row === 5 ? '#323336' : '#404044',
        center,
        1.9,
        z,
        width - 0.18,
        0.85,
        1.87,
      )
      if (row < 5) box(base, '#a4a29a', center, 2.345, z, 0.42, 0.042, 0.38)
      x += width
    }
  }
}
function monitor(g, side, wallpaper) {
  // Two opposing VESA arms, a ring clamp and the visible cable return.
  const anchor = side * 27
  rod(g, black, [0, 21, -30], [side * 16, 28, -31], 1.8)
  rod(g, iron, [side * 16, 28, -31], [anchor, 31, -22], 1.65)
  disc(g, gunmetal, side * 16, 28, -31, 2.05, 4.5)
  tube(
    g,
    black,
    [
      [anchor, 29, -19],
      [anchor * 0.78, 17, -24],
      [7 * side, 11, -28],
      [0, 1, -29],
    ],
    0.42,
  )
  const p = group(g, anchor, 31, -16.5)
  p.rotation.y = -side * 0.205
  box(p, iron, 0, 0, -2.8, 27, 18, 3, 1.4)
  box(p, black, 0, 0, 0, 54, 31.4, 3.2, 0.75)
  box(p, '#0d0e11', 0, 0, 1.6, 53.65, 31, 0.15)
  const screen =
    wallpaper ||
    painted(
      'smoke',
      480,
      270,
      (c, w, h) => {
        gradient(
          c,
          w,
          h,
          [
            [0, '#55585b'],
            [0.24, '#343537'],
            [0.55, '#252528'],
            [0.9, '#141517'],
            [1, '#202123'],
          ],
          0.55,
        )
        c.fillStyle = '#ffffff06'
        c.beginPath()
        c.moveTo(0, 0)
        c.lineTo(w * 0.87, 0)
        c.lineTo(w * 0.28, h)
        c.lineTo(0, h)
        c.fill()
      },
      { roughness: 0.36, metalness: 0.17, emissive: '#121318', emissiveIntensity: 0.48 },
    )
  graphic(p, screen, 0, 0.45, 1.72, 52.7, 29.3)
  box(p, '#767270', 0, -14.96, 1.76, 2, 0.2, 0.14)
  box(p, brass, 23.5, -14.97, 1.77, 0.3, 0.14, 0.15)
}
function magnus(g, c, decor) {
  const top = finish('matte' + c, { color: c, roughness: 0.69, metalness: 0.08 })
  box(g, black, 0, 61, -27.5, 145, 11, 14, 0.64)
  box(g, '#303034', 0, 67, -2, 140, 7, 10, 0.5)
  for (const s of signs) {
    const x = s * 65.5
    box(g, '#121315', x, 2.05, -0.5, 8.9, 3.5, 65, 0.66)
    for (const z of [-28, 28]) disc(g, black, x, 0.43, z, 2.7, 0.86)
    for (const [y, w] of [
      [17.25, 8],
      [38.6, 7.15],
      [58, 6.5],
    ])
      box(g, iron, x, y, 0, w, 27, w + 1, 0.42)
    box(g, black, x, 69.5, 0, 9.3, 3.4, 59, 0.43)
    box(g, gunmetal, x, 31.1, 0, 8.2, 1, 9.2)
  }
  box(g, '#171719', 0, 72.1, 0, 150, 3, 70, 0.68)
  box(g, top, 0, 73.8, 7, 149.7, 0.4, 55.8, 0.12)
  box(g, iron, 0, 73.76, -28.7, 149.7, 0.48, 12.45, 0.19)
  box(g, '#09090a', 0, 73.42, -21.7, 147, 0.22, 1.25)
  box(g, '#39393a', 0, 73.59, -21, 147, 0.17, 0.32)
  box(g, '#0f1013', 55, 71.95, 34.83, 22, 2.15, 0.32)
  for (let j = 0; j < 7; j++)
    box(g, j === 0 ? brass : '#8a8986', 47.4 + j * 2.5, 71.95, 34.995, 0.87, 0.19, 0.01)
  if (!decor) return
  const p = group(g, 0, 74, 0)
  box(p, '#141417', 0, 0.22, 13.2, 86, 0.44, 32, 0.21)
  box(p, '#1d1e21', 0, 0.45, 13.2, 85.25, 0.08, 31.3)
  keyboard(group(p, -9, 0.52, 14))
  oval(p, '#101114', 24.6, 2, 14, 6.8, 4.55, 11.8)
  box(p, edge, 24.6, 4.25, 12.3, 0.7, 0.6, 2.2, 0.23)
  deskMedia(p)
}

function deskMedia(p, shallow = false) {
  const mount = shallow ? group(p, 0, 0, 6) : p
  disc(mount, black, 0, 1, -30, 4.8, 2)
  disc(mount, iron, 0, 13, -30, 2.1, 23)
  for (const s of signs) {
    monitor(mount, s, shallow ? blueWave(s) : null)
    const speaker = group(p, s * (shallow ? 61 : 61.7), 0, -6)
    speaker.rotation.y = -s * 0.25
    box(speaker, black, 0, 1, 0, 10.3, 2, 12, 0.5)
    box(speaker, '#27272a', 0, 10, 0, 11, 18, 12, 1.15)
    for (const [y, r] of [
      [7, 4.2],
      [14.6, 1.87],
    ]) {
      disc(speaker, black, 0, y, 6, r, 0.45, true)
      disc(speaker, gunmetal, 0, y, 6.27, r * 0.81, 0.25, true)
      oval(speaker, '#151517', 0, y, 6.28, r * 1.03, r * 1.03, 1.4)
    }
  }
}

// The monitors share one continuous wallpaper, split at the centre bezel.
function blueWave(side) {
  const screen = painted(
    'blue-wave-' + side,
    512,
    288,
    (ctx, w, h) => {
      ctx.translate(side > 0 ? -w : 0, 0)
      gradient(ctx, 2 * w, h, [
        [0, '#15263e'],
        [0.45, '#345b73'],
        [1, '#0c1c30'],
      ])
      for (let n = 0; n < 100; n++) {
        const t = n / 100
        ctx.strokeStyle = 'hsla(' + (181 + 39 * t) + ',69%,' + (73 - 48 * t) + '%,0.65)'
        ctx.lineWidth = n % 10 === 0 ? 3 : 1.6
        ctx.beginPath()
        ctx.moveTo(0, 186 + 140 * t)
        ctx.bezierCurveTo(210, -120 + 160 * t, 435, 219 - 65 * t, 610, 140 + 70 * t)
        ctx.bezierCurveTo(810, 60 + 183 * t, 885, 246 + 85 * t, 1024, -20 + 110 * t)
        ctx.stroke()
      }
    },
    { roughness: 0.35, emissive: '#a9d4e7', emissiveIntensity: 0.62 },
  )
  if (screen.map) screen.emissiveMap = screen.map
  return screen
}

function carbonTop(deck, color) {
  const twill = painted(
    'carbon-twill-' + color,
    128,
    128,
    (c) => {
      // Two over / two under weave. Fine parallel filaments follow each bundle.
      for (let row = 0; row < 8; row++)
        for (let col = 0; col < 8; col++) {
          c.save()
          c.translate(col * 16 + 8, row * 16 + 8)
          if ((row - col + 8) % 4 < 2) c.rotate(pi / 2)
          c.translate(-8, -8)
          gradient(c, 16, 16, [
            [0, '#949494'],
            [0.35, '#fcfcfc'],
            [0.8, '#b9b9b9'],
            [1, '#848484'],
          ])
          c.fillStyle = '#27272b2b'
          for (let y = 0; y < 16; y += 3) c.fillRect(0, y, 16, 1)
          c.restore()
        }
    },
    { color, roughness: 0.46, metalness: 0.1 },
  )
  if (twill.map) {
    twill.map.wrapS = twill.map.wrapT = T.RepeatWrapping
    twill.map.repeat.setScalar(1 / 8)
    twill.map.rotation = pi / 4
  }
  // The outside dimensions include the edge bevel. Shape Y becomes negative Z.
  const shape = new T.Shape()
  shape.moveTo(-77, 29.82)
  shape.lineTo(77, 29.82)
  shape.quadraticCurveTo(79.82, 29.82, 79.82, 27)
  shape.lineTo(79.82, -27)
  shape.quadraticCurveTo(79.82, -29.82, 77, -29.82)
  shape.lineTo(41, -29.82)
  shape.bezierCurveTo(38, -29.82, 36, -25.75, 32, -25.75)
  shape.lineTo(-32, -25.75)
  shape.bezierCurveTo(-36, -25.75, -38, -29.82, -41, -29.82)
  shape.lineTo(-77, -29.82)
  shape.quadraticCurveTo(-79.82, -29.82, -79.82, -27)
  shape.lineTo(-79.82, 27)
  shape.quadraticCurveTo(-79.82, 29.82, -77, 29.82)
  const top = new T.ExtrudeGeometry(shape, {
    depth: 1.5,
    bevelSize: 0.18,
    bevelThickness: 0.15,
    bevelSegments: 3,
    curveSegments: 10,
  })
  mesh(deck, top.rotateX(-pi / 2), twill, 0, -1.65, 0)
}

function comparisonSetup(deck, width) {
  // Keep the keyboard and screens in the same room position when the desk
  // is shortened from the right. All accessories stay within the 60 cm depth.
  const setup = group(deck, 68 - width / 2, 0, 0)
  deskMedia(setup, true)
  keyboard(group(setup, -6, 0, 12))
  box(setup, '#15171c', 29, 0.15, 11, 29, 0.3, 24, 0.13)
  oval(setup, iron, 28, 2.54, 11, 6.8, 4.55, 11.8)
  box(setup, edge, 28, 4.8, 9.5, 0.72, 0.56, 2.15, 0.22)
}

// Independent stages let the legs telescope without stretching the slab,
// drawer or screens. The tray, recess and frame are visual estimates.
function adjustableDesk(g, i, decor) {
  const carbon = i.key === 'cfdrawer'
  const width = i.key === 'arise140' ? 140 : 160
  const thickness = carbon ? 1.8 : 1.5
  const span = width - 30
  const id = [i.key, i.color, decor].join('/')
  if (!prototypes.has(id)) {
    const feet = new T.Group(),
      deck = new T.Group(),
      tray = new T.Group()
    if (carbon) carbonTop(deck, i.color)
    else box(deck, walnut(i.color), 0, -thickness / 2, 0, width, thickness, 60, 0.13)
    for (const s of signs) {
      const x = (span / 2) * s
      for (const z of [-24, 24]) disc(feet, black, x, 0.45, z, 2.7, 0.9)
      box(feet, iron, x, 2.3, 0, 8.6, 3.1, 57, 0.55)
      box(feet, black, x, 34, 0, 7.8, 61, 8.6, 0.56)
      box(feet, gunmetal, x, 64.2, 0, 8.1, 1.1, 8.9, 0.32)
      box(deck, iron, x, -32.6, 0, 6.85, 58, 7.7, 0.42)
      box(deck, black, x, -thickness - 1.15, 0, 9, 2.3, 48, 0.32)
      // Fixed slides on either side of the moving tray.
      box(deck, black, s * 31.4, -thickness - 2.15, 11.8, 0.8, 4.3, 26.4, 0.15)
      box(tray, iron, s * 30.53, -4.4, 11.6, 0.64, 4.4, 26.2, 0.14)
      box(tray, edge, s * 30.9, -4.2, 11.6, 0.2, 1.2, 25, 0.06)
    }
    box(deck, iron, 0, -thickness - 2.3, -10.5, span, 4.6, 8, 0.48)
    const controller = group(deck, width / 2 - 20, -thickness - 1.3, 28.2)
    box(controller, black, 0, 0, 0, 16, 2.6, 3.4, 0.52)
    for (let n = 0; n < 6; n++)
      box(
        controller,
        n === 0 ? '#8ec7da' : '#999b9f',
        -5.4 + n * 2.1,
        0.1,
        1.74,
        n === 0 ? 2.4 : 0.86,
        0.38,
        0.08,
      )
    // Tray face closed at z=25.5 and open at z=45.5. The underside
    // clears the Duo V3's 62 cm armrests at the lowest desk setting.
    box(tray, black, 0, -6.3, 12, 61.5, 0.6, 26.8, 0.14)
    box(tray, iron, 0, -4.35, -1.15, 61, 4.5, 0.7, 0.16)
    box(tray, iron, 0, -4.35, 25, 62, 4.5, 1, 0.23)
    box(tray, black, 0, -3.15, 25.45, 26, 0.77, 0.1, 0.04)
    if (decor) comparisonSetup(deck, width)
    const parts = new T.Group()
    parts.add(bake(feet), bake(deck), bake(tray))
    prototypes.set(id, parts)
  }
  const parts = prototypes.get(id).clone()
  const [, deck, tray] = parts.children
  const height = carbon ? T.MathUtils.clamp(i.h, 71, 118) : T.MathUtils.clamp(i.h, 70.5, 113)
  deck.position.y = tray.position.y = height
  tray.position.z = i.drawerOpen ? 20 : 0
  parts.scale.set(i.w / width, i.h / height, i.d / 60)
  g.add(parts)
  return true
}

// Fixed-height dark oak desk. The outlined drawer pedestal includes the
// right steel legs in its 40 cm width. Front reveals and slab are estimates.
function ankerDesk(g, color, decor) {
  const oak = walnut(color)
  box(g, oak, 0, 73.5, 0, 160, 2, 60, 0.18)
  for (const side of signs) {
    const x = 78 * side
    for (const z of [-28, 28]) {
      box(g, black, x, 36.5, z, 3, 72, 3, 0.12)
      box(g, iron, x, 0.25, z, 3.1, 0.5, 3.1, 0.09)
    }
    box(g, black, x, 2, 0, 3, 3, 53, 0.09)
    box(g, black, x, 71, 0, 3, 3, 53, 0.09)
    box(g, black, -18.25, 71, 28 * side, 116.5, 3, 3, 0.1)
  }
  box(g, iron, -18.25, 30, -28, 116.5, 6, 2.6, 0.14)
  box(g, black, 59.5, 1.5, 0, 36, 3, 49, 0.2)
  box(g, oak, 58.25, 37.75, -0.7, 36.5, 69.5, 54.5, 0.14)
  box(g, oak, 78, 37.75, 0, 3, 69.5, 53, 0.14)
  box(g, black, 58.25, 37.75, 26.95, 36.5, 69.5, 0.9)
  for (let row = 0; row < 3; row++) {
    const y = 14.5 + 23.1 * row
    box(g, oak, 58.25, y, 28.35, 35.9, 22.3, 2, 0.16)
    box(g, black, 58.25, y + 9.5, 29.33, 14, 1.65, 0.18, 0.07)
    box(g, gunmetal, 58.25, y + 10.14, 29.43, 13.8, 0.25, 0.13, 0.05)
  }
  if (decor) comparisonSetup(group(g, 0, 74.5, 0), 160)
}

function casterBase(g) {
  // Twin-wheel castors on a five-spoke tapered spider. The envelope used by
  // the planner includes the swivel clearance, not just the upholstered seat.
  disc(g, black, 0, 15.2, 0, 5.3, 12)
  disc(g, gunmetal, 0, 24, 0, 3.35, 19)
  disc(g, edge, 0, 33, 0, 2.25, 9)
  for (let k = 0; k < 5; k++) {
    const leg = group(g)
    leg.rotation.y = (k + 0.5) * pi * 0.4
    box(leg, iron, 0, 12.2, 16, 4.5, 3.4, 29, 0.62).rotation.x = 0.21
    box(leg, gunmetal, 0, 13.92, 16, 2.3, 0.2, 26).rotation.x = 0.21
    disc(leg, black, 0, 7.7, 30.2, 2.4, 5.4)
    for (const s of signs) {
      disc(leg, black, s * 1.65, 3.6, 31.25, 3.6, 2.65).rotation.z = pi / 2
      disc(leg, gunmetal, s * 3, 3.6, 31.25, 2.35, 0.18).rotation.z = pi / 2
    }
  }
}

// Duo V3 at the lowest setting. Chair measurements come from the maker's
// diagram. The back profile, stitching and fittings are visual approximations.
function duoV3(g, color) {
  const base = group(g)
  base.scale.set(65.5 / 70, 6 / 7.2, 65.5 / 70)
  casterBase(base)
  const trim = finish('duo-leather' + color, { color, roughness: 0.58 })
  const fabric = finish('duo-mesh', { color: '#16181b', roughness: 0.92 })
  box(g, iron, 0, 32, 0, 24, 5, 23, 1.2)
  rod(g, iron, [-9, 32, 3], [-24, 30, 6], 0.8)
  box(g, black, -25, 29.8, 6, 5, 2.6, 4, 1)
  box(g, trim, 0, 37.2, 1, 50, 8.4, 49, 4)
  box(g, fabric, 0, 40, 3, 30, 4, 44, 1.95)
  // Extrude a continuous upholstered shell with two open shoulder slots.
  const shell = group(g, 0, 39.33, -25)
  shell.rotation.x = -0.089
  const outline = new T.Shape()
  outline.moveTo(-20, 1)
  outline.lineTo(20, 1)
  outline.bezierCurveTo(26, 5, 21, 22, 25.9, 42)
  outline.bezierCurveTo(27, 49, 18, 50, 13, 66)
  outline.quadraticCurveTo(12, 71.7, 5, 71.7)
  outline.lineTo(-5, 71.7)
  outline.quadraticCurveTo(-12, 71.7, -13, 66)
  outline.bezierCurveTo(-18, 50, -27, 49, -25.9, 42)
  outline.bezierCurveTo(-21, 22, -26, 5, -20, 1)
  for (const s of signs) {
    const slot = new T.Path()
    slot.moveTo(s * 2, 51)
    slot.lineTo(s * 7, 51)
    slot.lineTo(s * 13, 45)
    slot.lineTo(s * 11.5, 42.7)
    slot.lineTo(s * 2, 49)
    slot.closePath()
    outline.holes.push(slot)
  }
  mesh(
    shell,
    new T.ExtrudeGeometry(outline, {
      depth: 5.7,
      bevelThickness: 0.8,
      bevelSize: 0.74,
      bevelSegments: 3,
      curveSegments: 12,
    }),
    trim,
    0,
    0,
    0,
  )
  box(shell, fabric, 0, 21, 6.4, 27, 41, 4.8, 2.35)
  box(shell, trim, 0, 61, 7.5, 23.5, 18.5, 8.8, 4.3)
  for (const s of signs) {
    const bolster = oval(shell, trim, s * 18.2, 24, 6.7, 10.2, 43, 10)
    bolster.rotation.z = -s * 0.1
    for (const z of [-0.65, 6.35]) {
      tube(
        shell,
        gunmetal,
        [
          [2 * s, 51, z],
          [7 * s, 51, z],
          [13 * s, 45, z],
          [11.5 * s, 42.7, z],
          [2 * s, 49, z],
          [2 * s, 51, z],
        ],
        0.68,
        32,
      )
    }
    tube(
      shell,
      '#48494b',
      [
        [15 * s, 2, 7.9],
        [13.8 * s, 25, 9.1],
        [14 * s, 43, 8],
        [9 * s, 52, 6.8],
      ],
      0.23,
    )
    tube(
      shell,
      '#424349',
      [
        [19 * s, 3, -0.75],
        [17 * s, 28, -0.86],
        [23 * s, 44, -0.84],
        [14 * s, 55, -0.82],
        [9 * s, 69, -0.77],
      ],
      0.19,
    )
    oval(g, trim, 19 * s, 40.7, 1, 11, 4.5, 44)
    // Fixed, padded loop arms are 41 cm long. Top of the pad is at 62 cm.
    const x = 28 * s
    tube(
      g,
      iron,
      [
        [23 * s, 43, -17],
        [x, 55, -17],
        [x, 56, 16],
        [x, 40, 11],
        [23 * s, 37, 5],
      ],
      2.15,
      24,
    )
    box(g, iron, x, 57.2, 0, 6.6, 4, 40, 1.9)
    box(g, trim, x, 59.4, 0, 7, 5.2, 41, 2.55)
    disc(g, gunmetal, 25 * s, 38, 5, 2.3, 0.9).rotation.z = pi / 2
  }
  const thread = painted(
    'duo-monogram',
    256,
    72,
    (ctx, w, h) => {
      ctx.font = 'italic 800 38px sans-serif'
      ctx.fillStyle = '#c24045'
      ctx.fillText('T', 10, 49)
      ctx.fillStyle = '#eceae1'
      ctx.fillText('TRACING', 35, 49)
    },
    { transparent: true, depthWrite: false },
  )
  graphic(shell, thread, 0, 63.2, 12.05, 14, 3.9)
}

function titan(g, c, small) {
  casterBase(g)
  box(g, iron, 0, 38, 0, 25, 7, 26, 2)
  const seat = group(g)
  if (small) seat.scale.x = 0.955
  const leather = finish('leather' + c, { color: c, roughness: 0.72 })
  const piping = '#79716a'
  box(seat, leather, 0, 46, 2, 54.7, 12, 48, 5.8)
  box(seat, leather, 0, 50, 3, 40, 6, 44, 2.9)
  for (const s of signs) {
    box(seat, leather, 23 * s, 51, 1, 8.1, 10, 45, 3.8).rotation.z = s * 0.13
    box(seat, iron, s * 28, 45, -2, 5, 9, 8, 1)
    box(seat, black, s * 28.6, 55, -2, 4.5, 16, 6, 1.2)
    box(seat, '#151617', s * 28.6, 62.8, 1, 8, 3, 22, 1)
    box(seat, '#37383a', s * 28.6, 65.4, 1.5, 9.4, 4.2, 26, 1.85)
    box(seat, edge, s * 32.7, 62, 3, 1.1, 1.6, 4.7, 0.48)
    tube(
      seat,
      '#665e54',
      [
        [s * 19.5, 52.1, 22],
        [s * 19.4, 53, 14],
        [s * 19, 53.4, -4],
        [s * 19, 53, -15],
      ],
      0.13,
    )
    rod(seat, black, [8 * s, 38, 6], [21 * s, 35, 8], 0.75)
    box(seat, gunmetal, 21 * s, 35, 8, 6, 1.5, 4, 0.7)
  }
  // A smoothly varying, winged back shell with curved lumbar support.
  const profile = [
    [0, 17],
    [0.05, 20],
    [0.2, 22],
    [0.47, 25],
    [0.62, 25.5],
    [0.72, 23],
    [0.84, 18],
    [0.95, 16],
    [0.99, 14],
    [1, 11],
  ]
  const point = (t, phi) => {
    const idx = profile.findIndex(([v]) => v >= t)
    const [b, d] = profile[Math.max(0, idx)],
      [a, w] = profile[Math.max(0, idx - 1)]
    const width = a === b ? w : w + ((d - w) * (t - a)) / (b - a)
    const power = (x) => Math.sign(x) * Math.pow(Math.abs(x), 0.54)
    const u = power(Math.sin(phi)),
      v = power(Math.cos(phi))
    const x = width * u,
      y = 47.5 + t * 84.5
    const z =
      -19 -
      t * 8.5 +
      2.2 * Math.sin(t * 6.28) +
      (6.3 - 1.6 * t) * v +
      7.5 * Math.pow(u, 4) * Math.pow(Math.sin(t * pi), 0.85)
    return [x, y, z]
  }
  const skin = new T.PlaneGeometry(1, 1, 36, 36)
  const position = skin.attributes.position
  for (let k = 0; k < position.count; k++) {
    const row = Math.floor(k / 37),
      col = k % 37
    position.setXYZ(k, ...point(1 - row / 36, 2 * pi * (col / 36 - 0.5)))
  }
  skin.computeVertexNormals()
  mesh(seat, skin, leather, 0, 0, 0)
  oval(seat, leather, 0, 131.36, -27.5, 24.2, 1.28, 10.1)
  for (const s of signs) {
    for (const phi of [0.85, pi - 0.84]) {
      const pts = Array.from({ length: 18 }, (_, k) => {
        const [x, y, z] = point(0.025 + k * 0.055, s * phi)
        return [x, y, z + Math.sign(Math.cos(phi)) * 0.26]
      })
      tube(seat, piping, pts, 0.165, 27)
    }
    box(seat, iron, s * 25.65, 53, -16.8, 4, 15, 7, 1.8).rotation.x = -0.18
    disc(seat, edge, s * 27.65, 50, -16.3, 2.5, 0.5).rotation.z = pi / 2
  }
  const pillow = box(seat, '#303032', 0, 116, -19.3, 31, 16, 10.4, 4.98)
  pillow.rotation.x = -0.125
  for (const s of signs) {
    box(seat, brass, s * 2, 116, -13.96, 0.69, 6.8, 0.4).rotation.z = 0.61 * s
    box(seat, brass, s * 3.7, 118.7, -14, 0.57, 3.2, 0.38).rotation.z = -0.72 * s
  }
  // Embroidered crest and compact lettering on the rear upholstery.
  const fabric = painted(
    'seat thread',
    320,
    196,
    (ctx, w, h) => {
      ctx.strokeStyle = '#d0ad79'
      ctx.lineWidth = 7
      ctx.lineJoin = 'round'
      ctx.beginPath()
      ctx.moveTo(139, 52)
      ctx.lineTo(111, 12)
      ctx.lineTo(205, 12)
      ctx.lineTo(158, 83)
      ctx.lineTo(132, 40)
      ctx.lineTo(175, 40)
      ctx.stroke()
      ctx.fillStyle = '#b49a76'
      ctx.font = '600 42px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('T I T A N', w / 2, h - 20)
    },
    { transparent: true, opacity: 0.88, depthWrite: false, roughness: 0.9 },
  )
  const badge = graphic(seat, fabric, 0, 115, -33.5, 14.4, 8.8)
  badge.rotation.y = pi
}

function pax(g, c) {
  const wood = walnut(c)
  const graphite = finish('wardrobe', { color: '#302f2f', roughness: 0.52 })
  box(g, black, 0, 4, 0, 195, 8, 61, 0.25)
  box(g, graphite, 0, 120.2, -2.6, 200, 232.4, 60.8, 0.27)
  for (const s of signs) {
    const door = group(g, 49.4 * s, 119, s < 0 ? 29.5 : 31.6)
    box(door, '#232222', 0, 0, 0, 100.25, 231.8, 1.85, 0.27)
    for (let j = 0; j < 4; j++) {
      box(door, wood, 0, (j - 1.5) * 57.1, 0.79, 96.7, 56.38, 1, 0.24)
    }
    for (const side of signs) box(door, '#181819', side * 49.12, 0, 0.9, 1.5, 230, 1)
  }
  box(g, iron, 0, 234.7, 30.6, 199, 2.7, 4.1)
  box(g, gunmetal, 0, 2.8, 30.6, 197, 2, 4.5)
}

function pegboard(g, c, decor) {
  const blackBoard = painted(
    'perforation' + c,
    640,
    560,
    (ctx, w, h) => {
      ctx.fillStyle = c
      ctx.fillRect(0, 0, w, h)
      for (let i = 12; i < w; i += 22)
        for (let j = 12; j < h; j += 22) {
          ctx.fillStyle = '#47484b'
          ctx.fillRect(i - 4, j - 6, 8, 14)
          ctx.fillStyle = '#0d0e10'
          ctx.fillRect(i - 4, j - 7, 8, 14)
        }
    },
    { roughness: 0.57, metalness: 0.19 },
  )
  box(g, black, 0, 32, -6.1, 69.8, 64, 2.6, 0.85)
  graphic(g, blackBoard, 0, 32, -4.75, 68.4, 62.6)
  if (!decor) return
  const arrangement = group(g)
  // Routed cable, headphone hanger, spare keyboard and controller dock.
  box(arrangement, edge, -16, 55, -1, 3, 1.4, 9, 0.45)
  const headphones = group(arrangement, -16, 43, 1.2)
  const arc = [
    [-9, -4, 0],
    [-10, 5, 0],
    [-7, 10, 0],
    [0, 12, 0],
    [7, 10, 0],
    [10, 5, 0],
    [9, -4, 0],
  ]
  tube(headphones, black, arc, 1.45)
  tube(
    headphones,
    gunmetal,
    arc.map(([x, y, z]) => [x, y + 0.68, z + 0.82]),
    0.66,
  )
  for (const s of signs) {
    box(headphones, edge, s * 9.8, -2, 0, 2, 6, 3, 0.65)
    oval(headphones, black, 8 * s, -5.8, 0, 6.9, 11, 9)
    oval(headphones, gunmetal, 6.5 * s, -5.8, 0, 4.4, 10, 8)
    oval(headphones, black, 5.9 * s, -5.8, 0, 3.5, 7.3, 6)
  }
  const tray = group(arrangement, -10, 15, -3.1)
  tray.rotation.x = 1.26
  keyboard(tray, 1.06)
  box(arrangement, black, -10, 7, -1, 39, 1.6, 7, 0.35)
  for (let k = 0; k < 2; k++) {
    const y = 48 - k * 20,
      p = group(arrangement, 18, y, 0)
    const shell = k ? '#e1dfd8' : '#343639'
    box(p, black, 0, -6, -1.4, 20, 1.5, 6)
    box(p, shell, 0, 1.3, 0.3, 15, 6.7, 5.6, 2.66)
    for (const s of signs) {
      oval(p, shell, 6 * s, -0.7, 0.5, 5.7, 10, 5.4).rotation.z = s * 0.32
      disc(p, black, s * 2.8, -0.4, 3.35, 1.14, 0.98, true)
    }
    for (let j = 0; j < 4; j++)
      disc(p, black, 5.4 + Math.cos((j * pi) / 2), 2.3 + Math.sin((j * pi) / 2), 3, 0.4, 0.6, true)
    box(p, black, -5, 2, 3.2, 3, 0.95, 0.54)
    box(p, black, -5, 2, 3.2, 0.95, 3, 0.54)
  }
  const wire = Array.from({ length: 65 }, (_, k) => {
    const theta = (k * pi) / 10
    return [21 + Math.sin(theta) * 4, 12 + Math.cos(theta) * 6, -2 + k / 20]
  })
  tube(arrangement, black, wire, 0.34, 80)
  box(arrangement, edge, 21, 18, -0.6, 2.55, 1.5, 7)
}

// Small articulated sculpture on a turned base. Slightly different poses
// and enamel colours break up repetition across a row of glazed bays.
function collector(g, index) {
  const colors = ['#ae5234', '#8da1a3', '#d8ba85', '#5c6a77', '#c4a998', '#bc7751', '#a49b80']
  const accent = colors[index % colors.length],
    ivory = '#c8b59a'
  const visor = index % 3 ? '#e9b65f' : '#c8e6ee'
  disc(g, iron, 0, 0.65, 0, 6.85, 1.3)
  disc(g, brass, 0, 1.33, 0, 5.7, 0.14)
  const torso = group(g, 0, 11, 0)
  torso.rotation.y = ((index % 3) - 1) * 0.37
  box(torso, iron, 0, 0, 0, 5.6, 3.7, 3.6)
  box(torso, accent, 0, 4.6, 0, 7.3, 6, 4.6)
  box(torso, ivory, 0, 5.45, 2.38, 4.4, 1.2, 0.58)
  box(torso, black, 0, 8.26, 0, 3, 3, 3)
  oval(torso, accent, 0, 10.85, 0, 5.8, 6.2, 5.4)
  box(torso, black, 0, 10.9, 2.35, 4, 1.95, 1.42)
  box(torso, visor, 0, 11, 3.12, 3.5, 0.63, 0.23)
  for (const s of signs) {
    const bend = (index + (s > 0 ? 1 : 0)) % 3
    const knee = [3.8 * s, 6.2, s === 1 ? 1.95 : -0.3],
      ankle = [s * 4, 2, s * 1.4]
    rod(g, gunmetal, [s * 1.5, 10, 0], knee, 1.25)
    rod(g, accent, knee, ankle, 1.5)
    box(g, iron, s * 4, 2.06, s * 1.3 + 0.8, 3.2, 1.32, 4.2)
    box(torso, accent, 4.6 * s, 6, 0, 3.5, 3.8, 4).rotation.z = 0.22 * s
    const joint = [(6.2 + bend * 0.8) * s, 2.5 + bend * 0.87, 1],
      hand = [s * 5.5, -0.8 + bend * 4.1, 3.6]
    rod(torso, gunmetal, [s * 4.8, 5, 0], joint, 1.2)
    rod(torso, accent, joint, hand, 1.45)
    box(torso, ivory, ...hand, 2.1, 2.5, 2)
  }
}
function windowShelf(g, c, decor) {
  const shelf = walnut(c)
  for (const sign of signs) {
    box(g, shelf, sign * 47, 1.5, 0, 86, 3, 18)
    if (!decor) continue
    const pack = group(g, sign * 47, 3, 0)
    for (let j = 0; j < 3; j++) {
      const width = [17, 34, 17][j],
        height = [17, 14, 18][j]
      const x = (j - 1) * 29
      // Individually glazed presentation boxes with miniature figurines.
      const border = j === 1 ? iron : sign === 1 ? '#745540' : '#56493c'
      box(pack, border, x, height / 2, -6.5, width, height, 1)
      box(pack, border, x, height - 0.6, 0, width, 1.2, 14)
      box(pack, border, x, 1, 0, width, 2, 14)
      for (const side of signs)
        box(pack, border, x + side * (width / 2 - 0.6), height / 2, 0, 1.2, height, 14)
      box(pack, brass, x, 1, 7.05, width * 0.43, 0.45, 0.08)
      for (let k = 0; k < (j === 1 ? 2 : 1); k++) {
        const toy = group(pack, x + (j === 1 ? (k - 0.5) * 14 : 0), 2, 0)
        toy.scale.setScalar((height - 4) / 26)
        collector(toy, j + 3 * k + sign + 2)
      }
    }
  }
}
function display(g, c, decor, hung, w) {
  const width = hung ? w : 121,
    height = hung ? 52 : 152,
    depth = hung ? 26 : 37
  const casing = hung ? finish('casing' + c, { color: c, roughness: 0.47 }) : walnut(c)
  const bays = hung ? Math.max(1, Math.round(w / 44)) : 3,
    rows = hung ? 1 : 4
  const span = width / bays,
    kick = hung ? 0 : 7,
    pitch = (height - kick - 3) / rows
  const z = depth / 2
  const glass = painted(
    'glass',
    128,
    256,
    (ctx, w, h) => {
      gradient(
        ctx,
        w,
        h,
        [
          [0, '#dedfdb'],
          [0.24, '#acb4b2'],
          [0.25, '#586564'],
          [0.6, '#798580'],
          [1, '#9b9582'],
        ],
        0.8,
      )
    },
    { transparent: true, opacity: 0.092, roughness: 0.2, metalness: 0.27, depthWrite: false },
  )
  const interior = painted(
    'cabinetLight',
    192,
    192,
    (ctx, w, h) => {
      gradient(ctx, w, h, [
        [0, '#ffd08b'],
        [0.15, '#c18d5b'],
        [0.45, '#856142'],
        [0.8, '#5e4634'],
        [1, '#422c22'],
      ])
      const dark = ctx.createLinearGradient(0, 0, w, 0)
      for (const [p, a] of [
        [0, 0.65],
        [0.13, 0.15],
        [0.48, 0.02],
        [0.87, 0.15],
        [1, 0.65],
      ]) {
        dark.addColorStop(p, 'rgba(28,13,4,' + a + ')')
      }
      ctx.fillStyle = dark
      ctx.fillRect(0, 0, w, h)
    },
    { emissive: '#95582d', emissiveIntensity: 0.78 },
  )
  if (interior.map) {
    interior.emissiveMap = interior.map
    interior.emissive.set('#ffd29d')
    interior.emissiveIntensity = 0.85
  }
  box(g, casing, 0, (height + kick) / 2, -z + 0.9, width - 1, height - kick, 1.8)
  if (!hung) {
    for (const s of signs) for (const t of signs) box(g, casing, s * 56, 4, t * 14, 4.4, 8, 4.4)
    box(g, casing, 0, 6, 0, 116, 3.6, 33)
  }
  for (let r = 0; r <= rows; r++) {
    const y = kick + 1.5 + r * pitch
    box(
      g,
      casing,
      0,
      y,
      r === rows || r === 0 ? 0 : -1.7,
      width,
      r === rows || r === 0 ? 3 : 1.65,
      r === rows || r === 0 ? depth : depth - 4,
    )
  }
  for (let b = 0; b <= bays; b++) {
    const x = -width / 2 + b * span
    box(
      g,
      casing,
      x + (b === 0 ? 1 : b === bays ? -1 : 0),
      (height + kick) / 2,
      -1.75,
      2,
      height - kick - 5,
      depth - 3.5,
    )
    if (b === bays) continue
    const center = x + span / 2,
      door = group(g, center, (height + kick) / 2, z - 2.65)
    const h = height - kick - 5.8,
      frame = hung ? 1.45 : 3.35
    for (const s of signs) {
      box(door, casing, s * (span / 2 - frame / 2 - 0.16), 0, 0, frame, h, 2.18)
      box(door, casing, 0, s * (h / 2 - frame / 2), 0, span - 0.45, frame, 2.22)
    }
    if (!hung) disc(door, '#ac8d65', span / 2 - 2.1, 1, 1.8, 0.93, 1.65, true)
    box(door, glass, 0, 0, 0.24, span - frame * 2, h - frame * 2, 0.5)
    for (let r = 0; r < rows; r++) {
      const bottom = kick + 1.5 + pitch * r
      if (!decor) continue
      graphic(g, interior, center, bottom + pitch / 2, -z + 1.9, span - 1.6, pitch - 1.2)
      for (const sign of signs)
        graphic(
          g,
          interior,
          center + sign * (span / 2 - 2.08),
          bottom + pitch / 2,
          -0.9,
          depth - 6,
          pitch - 4,
        ).rotation.y = (-sign * pi) / 2
      box(g, led(), center, bottom + pitch - 2.6, z - 5.2, span - 5, 1, 1.7)
      for (const sign of signs)
        box(g, led(), center + sign * (span / 2 - 1.6), bottom + pitch / 2, -0.6, 0.5, pitch - 5, 0.6)
      const sculpture = group(g, center, bottom + (r === 0 ? 1.55 : 0.88), hung ? -0.85 : 7.15)
      const scale = hung ? 1.46 : r % 2 ? 0.97 : 1.09
      sculpture.scale.setScalar(scale)
      collector(sculpture, r * bays + b + (hung ? 4 : 0))
    }
  }
}

export function studioFurniture(g, i, decor = true) {
  const key = i.key
  if (['cfdrawer', 'arise160', 'arise140'].includes(key)) return adjustableDesk(g, i, decor)
  const defaults = {
    magnus: [150, 70, 74],
    anker160: [160, 60, 74.5],
    collectors: [180, 18, 23],
    pegboard: [70, 15, 64],
    showcase: [Math.max(34, i.w), 26, 52],
    cabinet: [121, 37, 152],
    pax: [200, 66, 236.4],
    pax46: [200, 66, 236.4],
    duov3: [65.5, 65.5, 112],
    slimpax: [200, 66, 236.4],
    small: [70, 70, 132],
    regular: [70, 70, 132],
  }
  if (!Object.hasOwn(defaults, key)) return false
  const [w, d, h] = defaults[key]
  const cacheKey = [key, w, i.color, decor].join('/')
  if (!prototypes.has(cacheKey)) {
    const p = new T.Group()
    switch (key) {
      case 'anker160':
        ankerDesk(p, i.color, decor)
        break
      case 'magnus':
        magnus(p, i.color, decor)
        break
      case 'duov3':
        duoV3(p, i.color)
        break
      case 'small':
      case 'regular':
        titan(p, i.color, key === 'small')
        break
      case 'pax':
      case 'pax46':
      case 'slimpax':
        pax(p, i.color)
        break
      case 'collectors':
        windowShelf(p, i.color, decor)
        break
      case 'pegboard':
        pegboard(p, i.color, decor)
        break
      case 'showcase':
      case 'cabinet':
        display(p, i.color, decor, key === 'showcase', w)
        break
    }
    prototypes.set(cacheKey, bake(p))
  }
  const parts = prototypes.get(cacheKey).clone()
  parts.scale.set(i.w / w, i.h / h, i.d / d)
  g.add(parts)
  return true
}
