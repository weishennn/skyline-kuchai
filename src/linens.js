// Soft goods use the same 195 × 210 × 100 cm reference envelope as the bed
// editor. The parent scales the frame, sheet, folds and pillows as one piece.
import * as T from 'three'
import { block, cyl, group, mat, mesh } from './models.js'
import { drawerSign, isDrawerBed, tray } from './drawer-bed.js'

const { sin, cos, abs, max, min, sqrt, exp, PI } = Math
const cache = new Map()
const once = (key, make) => {
  if (!cache.has(key)) cache.set(key, make())
  return cache.get(key)
}
const saturate = (v) => max(0, min(1, v))
const bell = (v) => exp(-v * v)
const fade = (v) => {
  const t = saturate(v)
  return t * t * (3 - 2 * t)
}

// A tightly woven, washed cotton surface. Keep the thread pitch in object
// space so it runs continuously around the rolled foot and down the sides.
function weave() {
  const n = 256,
    pixels = new Uint8Array(4 * n * n)
  let state = 1737
  const rand = () => (state = (state * 16807) % 2147483647) / 2147483647 - 0.5
  const threads = Array.from({ length: n }, () => rand() * 10)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const index = 4 * (y * n + x)
      const twill = sin(PI * (x + y) * 0.5) * 7 + cos(PI * (x - y) * 0.25) * 3
      const l = 226 + twill + threads[x] + threads[y] + rand() * 26
      pixels[index] = pixels[index + 1] = pixels[index + 2] = l
      pixels[index + 3] = 255
    }
  const t = new T.DataTexture(pixels, n, n)
  t.generateMipmaps = true
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.minFilter = T.LinearMipMapLinearFilter
  t.magFilter = T.LinearFilter
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}
function cotton(color) {
  return once('cotton' + color, () => {
    const tex = once('threads', weave)
    return new T.MeshStandardMaterial({
      color,
      map: tex,
      bumpMap: tex,
      bumpScale: 0.036,
      roughness: 0.93,
      vertexColors: true,
      side: T.DoubleSide,
    })
  })
}

// Parametric oriented patches. The top normal points along +Y. Near creases,
// the fourth component stores a small amount of ambient occlusion, independent
// of the directional shadows that change with the room lighting.
function patch(nx, nz, fn, underside = false, hem = 0) {
  const pos = [],
    uv = [],
    color = [],
    indices = []
  function vertex(x, y, z, ao, s, t) {
    pos.push(x, y, z)
    color.push(ao, ao, ao)
    uv.push(s / 72, t / 72)
  }
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      vertex(...fn(i / nx, j / nz))
      if (i < nx && j < nz) {
        const a = j * (nx + 1) + i,
          b = a + nx + 1
        if (underside) indices.push(a, a + 1, b, b, a + 1, b + 1)
        else indices.push(a, b, a + 1, b, b + 1, a + 1)
      }
    }
  if (hem) {
    const ring = []
    for (let i = 0; i < nx; i++) ring.push(i)
    for (let j = 0; j < nz; j++) ring.push(j * (nx + 1) + nx)
    for (let i = nx; i > 0; i--) ring.push(nz * (nx + 1) + i)
    for (let j = nz; j > 0; j--) ring.push(j * (nx + 1))
    const a0 = pos.length / 3
    for (const v of ring) {
      const k = 3 * v
      vertex(
        pos[k] * 0.995,
        pos[k + 1] - hem,
        pos[k + 2] * 0.996,
        color[k] * 0.55,
        uv[2 * v] * 72,
        uv[2 * v + 1] * 72 + hem,
      )
    }
    for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length
      indices.push(ring[i], ring[j], a0 + i, a0 + i, ring[j], a0 + j)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

// Crease coordinates on the flat cloth. A fold has a shaded trough, a high
// side and a tapered end. Its width and curvature vary with the tension.
const folds = [
  [-66, 22, 0.41, 25, 2.5, 2.5, 4],
  [-71, 18, 0.65, 20, 2.1, 1.7, -3],
  [-48, 47, 0.31, 31, 3.4, 2.2, 6],
  [-37, 38, 0.87, 22, 2.2, 1.5, 4],
  [-66, 66, -0.31, 32, 2.5, 2.6, -5],
  [-74, 72, -0.2, 22, 1.8, 1.5, 0],
  [-31, 74, -0.69, 23, 3.2, 1.2, -5],
  [-42, 95, 1.18, 17, 2.2, 1.9, 1],
  [-23, 92, 1.71, 19, 3.4, 1.8, -4],
  [14, 24, -0.46, 29, 3.8, 1.8, -5],
  [26, 16, -0.08, 26, 2.1, 2.2, 3],
  [31, 12, -0.29, 21, 1.9, 1.8, 1],
  [57, 15, -0.57, 25, 3.1, 2.6, 6],
  [80, 26, -0.18, 18, 2.6, 2.2, -2],
  [59, 51, 0.43, 33, 2.8, 1.6, 6],
  [36, 70, 0.76, 32, 2.2, 1.7, -3],
  [49, 78, 0.87, 27, 1.9, 1.1, -3],
  [71, 82, 0.42, 30, 3.3, 2.9, 5],
  [73, 89, 0.64, 19, 2.2, 1.6, 1],
  [6, 86, 2.37, 21, 2.2, 2.1, 4],
  [11, 91, 2.08, 23, 2.4, 1.1, 1],
  [-16, 8, 1.31, 19, 3.0, 1.2, -3],
  [60, -31, 2.9, 27, 2.8, 2, 1],
  [-47, -33, 1.92, 26, 2.2, 1.9, 3],
  [-28, -37, 2.34, 23, 2.4, 1.6, -2],
  [4, -32, 1.32, 23, 2.1, 1.5, 3],
].map(([x, z, a, l, w, h, k]) => ({ x, z, c: cos(a), s: sin(a), l, w, h, k }))

function gathered(x, z) {
  let height = 0
  for (const f of folds) {
    const u = x - f.x,
      v = z - f.z
    const t = (u * f.c + v * f.s) / f.l
    if (abs(t) > 1.8) continue
    const d = (v * f.c - u * f.s + f.k * t * t + 0.44 * sin(t * 4 + f.x)) / (f.w * (1 + 0.25 * t))
    if (abs(d) > 4) continue
    height += f.h * bell(t) * (bell(d - 1.08) * 0.76 - bell(d))
  }
  return height
}

function drape(u, v, turn, divan) {
  // The turn-back shares the deformed blanket below it. Widen and lift
  // its side rolls a little while leaving the edges inside the side rails.
  const x = 234 * (u - 0.5),
    a = abs(x)
  const bend = sin(0.058 * x) + 0.7 * sin(0.091 * x + 1) + 0.54 * sin(0.21 * x) + 1.25 * sin(0.025 * x)
  const z = turn ? -47 + v * 33 + bend * (v + 0.2) : -47 + v * 171 + bend * (1 - v) * 0.28
  const side = max(0, a - 83),
    foot = max(0, z - 93)
  const edge = (s) => min(s / 17, 1) * PI * 0.5
  const drop = (s) => 10.8 * (1 - cos(edge(s))) + max(0, s - 17)
  const sideRoll = fade(side / 17),
    footRoll = fade(foot / 17)
  const skirt = max(sideRoll, footRoll)
  const sx = sin(z * 0.2 + side * 0.04) + 0.6 * sin(z * 0.49 + x * 0.22) + 0.23 * sin(z * 0.77)
  const sz = 0.63 * sin(x * 0.17 + foot * 0.1) + 0.38 * sin(x * 0.41 - z * 0.09)
  const corners = sideRoll * footRoll
  let px =
    Math.sign(x) *
    (min(a, 83) + 11.4 * sin(edge(side)) + sideRoll * (0.79 * sx + (turn ? 1.15 : 0) - 1.7 * corners))
  let pz = min(z, 93) + 10.6 * sin(edge(foot)) + footRoll * (0.86 * sz - 2.3 * corners)
  if (divan) {
    // There are no projecting rails. Wrap the wider mattress all the way
    // down the edges, keeping the side hems inside the measured footprint.
    px += (Math.sign(x) * (97.15 + 0.14 * sx) - px) * sideRoll
    pz += (104.5 + 0.35 * sz - pz) * footRoll
  }
  const wrinkled = gathered(x, z)
  const ripples =
    0.77 * sin(x * 0.13 + z * 0.06) +
    0.68 * sin(z * 0.157 + 0.46 * sin(x * 0.16) + 0.042 * x) +
    0.34 * sin(z * 0.31 - 0.23 * x + sin(z * 0.21)) +
    0.15 * sin(z * 0.62 + 0.37 * x + sin(x * 0.26))
  const loft = 1.1 * cos(x * 0.04 - z * 0.03) + 0.97 * cos(x * 0.057 + z * 0.078) + 1.5 * cos(x * 0.019)
  const gather = (sx + 1) * sideRoll + sz * footRoll
  let y = 65.8 + loft + ripples + wrinkled - Math.hypot(drop(side), drop(foot)) + gather
  let ao = 0.98 + min(wrinkled, 0) * 0.105 - 0.08 * skirt
  if (turn) {
    y +=
      5.9 +
      1.1 * sin(v * PI) +
      0.54 * sin(v * 9 + 0.048 * x) +
      0.55 * cos(x * 0.2 + 0.63 * v) -
      3.1 * bell((1 - v) * 12) -
      1.35 * bell(v * 8)
    ao *= 1 - 0.13 * bell((v - 0.92) * 45) - 0.06 * bell(v * 22)
  } else {
    y -= 1.5 * bell(v * 28)
    ao *= 1 - 0.34 * bell((z + 15 - bend * 1.2) * 0.17)
  }
  y -= 1.2 * bell((a - 115.6) / 1.15)
  // The blanket comes to rest on the cap of the storage frame.
  const limit = 40.15 + (turn ? 4.6 : 0)
  y = limit + 0.5 * (y - limit + Math.hypot(y - limit, 2.4))
  // Press the exposed top seam down to the sheet behind the pillows.
  if (divan) y -= max(0, y - (turn ? 63.5 : 59.5)) * bell(v * 24)
  return [px, y, pz, ao, x, z]
}

// Pillow shells pull to points at the four corners. The two faces share
// the pinched perimeter, with fine channels just inside the sewn edge.
function pillow(back, bottom) {
  const w = back ? 82 : 70,
    d = back ? 42 : 39,
    fill = back ? 10.5 : 9.4
  return patch(
    36,
    22,
    (u, v) => {
      const x = u * 2 - 1,
        z = v * 2 - 1,
        ax = abs(x),
        az = abs(z)
      const tension = (1 - x * x) * (1 - z * z)
      const near = min((1 - ax) * w, (1 - az) * d)
      const side = sin(8 * x + 1.3 * z) + 0.85 * sin(14 * x + z * 3) + sin(x * 19 + 1.5 * z)
      const end = sin(11 * z + 2 * x) + 0.92 * sin(16 * z - x * 2)
      const gathers = 0.88 * side * az ** 3 + end * ax ** 3
      const puff = fill * tension ** 0.37
      const seam = 0.75 * bell((near - 2.1) * 0.71)
      const swell = max(0, puff + gathers - seam) * fade(near * 0.65)
      const h = (bottom ? -0.84 : 1) * swell + 0.75 * sin(x * 4 - z * 3) + 0.85 * sin(x * 8 + z * 4) * az
      const X = w * 0.5 * x * (1 - 0.047 * (1 - z * z)) + 0.24 * sin(z * 13 + 4 * x)
      const Z = d * 0.5 * z * (1 - 0.082 * (1 - x * x)) + 0.42 * sin(x * 5 + z) + 0.25 * sin(x * 9)
      return [X, h, Z, 0.99 - 0.17 * seam + min(gathers, 0) * 0.09 - 0.14 * bell(near * 0.58), X, Z]
    },
    bottom,
  )
}

const sets = {
  master: ['#383735', '#444340', '#373634', '#4a4844'],
  second: ['#75695b', '#8d7e6b', '#5b554e', '#a89b86'],
  third: ['#575451', '#706c65', '#4a4743', '#9a8f82'],
}

// Rounded piping and a woven side panel stay within the advertised dimensions.
// Reuse the quilt mesh across sizes. Its highest tufts touch the sleeping plane.
function bareMattress(p, w, d, h) {
  const rim = min(1.25, h * 0.15)
  const fabric = mat('#e0dcd5', 'twill')
  block(p, fabric, 0, h / 2, 0, w - 0.5, h - 1.5 * rim, d - 0.5, 2.7)
  for (const y of [rim / 2, h - rim]) {
    const piping = block(p, '#fffef9', 0, y, 0, w, 6, d, 3)
    piping.scale.y = rim / 6
  }
  const quilt = once('quilt', () =>
    patch(112, 144, (u, v) => {
      const x = (u - 0.5) * 14,
        z = (v - 0.5) * 18
      const seam = max(bell(3 * sin(PI * (x + z))), bell(3 * sin(PI * (x - z))))
      const edge = 1 - fade(min(7 - abs(x), 9 - abs(z)) * 5)
      const depth = max(edge, seam * 0.48)
      return [x * 10, -depth, z * 10, 1 - depth * 0.22, x * 10, z * 10]
    }),
  )
  mesh(p, quilt, cotton('#ffffff'), 0, h, 0).scale.set((w - 4) / 140, rim, (d - 4) / 180)
}

function fittedBed(p, i, pad, base, z) {
  // Undo the parent's frame scaling for the mattress. Its measurements are
  // independent of the outer rails, headboard and pillow allowance.
  const padGroup = group(p, 0, (base * 100) / i.h, z)
  padGroup.scale.set(195 / i.w, 100 / i.h, 210 / i.d)
  return coverPad(padGroup, i, pad, z)
}

function coverPad(padGroup, i, pad, z) {
  const [w, d, h] = pad
  if (i.showMattress === true) {
    bareMattress(padGroup, w, d, h)
    return null
  }
  block(padGroup, mat('#ebe6db', 'fabric'), 0, h / 2, 0, w, h, d, 4)
  // Anchor the reference sheet (y = 57) at the new surface, leaving the
  // pillow loft and blanket drop independent of changes in foam thickness.
  const loft = 0.69
  const bedding = group(padGroup, 0, h - 57 * loft, 0)
  // Allow the cover to roll over the mattress only where the rails leave room.
  const depth = i.d * (1 - z / 105)
  bedding.scale.set(min(i.w, w + 1.5) / 195, loft, min(depth, d + 1.5) / 210)
  return bedding
}

// Upholstered lift bed without a headboard. The deck and bedding share one
// pivot, so even in the open preview the mattress keeps its real dimensions.
function liftDivan(p, i, pad) {
  const base = min(75, max(14, Number(i.detail.match(/([0-9.]+) cm base/)?.[1]) || 32))
  const foam = pad?.[2] || min(45, max(5, Number(i.detail.match(/([0-9.]+) cm mattress/)?.[1]) || 20))
  const w = max(90, i.w),
    d = max(170, i.d)
  const frame = group(p)
  frame.scale.set(195 / w, 100 / (base + foam + 25), 210 / d)
  const fabric = mat(i.color, 'twill'),
    trim = '#39332f',
    lid = 4,
    rim = base - lid - 0.6
  // Full perimeter to the floor, a recessed liner and a centre support.
  block(frame, mat('#a59480', 'fabric'), 0, 1.25, 0, w - 2, 2.5, d - 2)
  block(frame, '#685e55', 0, rim / 2, 0, 2.4, rim, d - 5)
  for (const side of [-1, 1]) {
    block(frame, fabric, side * (w / 2 - 1.5), rim / 2, 0, 3, rim, d, 0.9)
    block(frame, fabric, 0, rim / 2, side * (d / 2 - 2), w - 5, rim, 3, 0.85)
  }
  const open = i.showStorage === true
  // A sliding hinge pulls the bedding clear of the wall at the head.
  // This is an illustrative lift, independent of the saved footprint.
  const angle = open ? (38 * PI) / 180 : 0
  const slide = (foam + lid + (i.showMattress ? 1 : 25)) * sin(angle)
  const pivot = group(frame, 0, rim + 0.6, -d / 2 + slide)
  pivot.rotation.x = -angle
  const deck = group(pivot, 0, 0, d / 2)
  block(deck, trim, 0, -0.25, 0, w - 1.6, 0.7, d - 1.6)
  block(deck, fabric, 0, lid / 2, 0, w, lid, d - 1, 1)
  // Leather pull at the foot, inset into the seam.
  block(deck, trim, 0, -0.8, d / 2 - 0.21, 4.2, 5.8, 0.4, 0.2)
  block(deck, '#b89968', 0, -2.7, d / 2 - 0.055, 3.6, 0.42, 0.1)
  if (open) {
    for (const side of [-1, 1]) {
      const x = side * (w / 2 - 4.6)
      const arm = (start, end, radius, color) => {
        const delta = end.clone().sub(start)
        const centre = start.clone().lerp(end, 0.5)
        const shaft = cyl(frame, color, ...centre.toArray(), radius, delta.length())
        shaft.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize())
      }
      const lower = new T.Vector3(x, 5, 5)
      const upper = new T.Vector3(x, 0, 57).applyQuaternion(pivot.quaternion).add(pivot.position)
      block(frame, trim, x, 5, 5, 3.2, 7, 10, 0.6)
      block(frame, trim, x, rim - 4, -d / 2 + 6, 3.2, 7, 7, 0.6)
      arm(new T.Vector3(x, rim - 4, -d / 2 + 6), pivot.position.clone().setX(x), 1.1, trim)
      arm(lower, upper, 0.62, '#b8b6b2')
      arm(lower, lower.clone().lerp(upper, 0.57), 1.22, '#242425')
    }
  }
  return coverPad(group(deck, 0, lid, 0), i, pad || [min(w, 152), min(d, 190), foam], 0)
}

// Low white platform with a recessed deck and two freestanding drawers.
// The 30 cm rim is 3.5 cm above the slats. Dimensions below are centimetres.
function drawerBed(p, i, pad, decor) {
  const { w, d } = i,
    sign = drawerSign(i)
  const foam =
    pad?.[2] || Math.max(5, Math.min(45, Number(i.detail.match(/([\d.]+) cm mattress/)?.[1]) || 13))
  const frame = group(p)
  frame.scale.set(195 / w, 100 / (26.5 + foam + 25), 210 / d)
  const white = i.color,
    edge = '#d2cfc6',
    inner = '#c8bcae'
  const rail = 1.5,
    half = w / 2,
    length = d / 2
  for (const end of [-1, 1]) {
    block(frame, white, 0, 15, end * (length - rail / 2), w, 30, rail, 0.21)
    block(frame, edge, end * (w / 6), 12.5, 0, rail, 25, d - 3)
  }
  block(frame, white, -sign * (half - rail / 2), 15, 0, rail, 30, d - 3, 0.2)
  block(frame, white, sign * (half - rail / 2), 22.5, 0, rail, 15, d - 3, 0.2)
  const pitch = (d - 13) / 5
  for (let j = -2; j <= 2; j++) block(frame, inner, 0, 25.75, j * pitch, w - 3, 1.5, Math.max(1, pitch - 10))
  const across = Math.min(tray.depth, w / 2),
    span = Math.min(tray.width, Math.max(2, length - 1))
  for (const end of [-1, 1]) {
    const offset =
      sign *
      (half -
        across / 2 +
        (i.showStorage === true || i.showStorage === (end > 0 ? 'foot' : 'head') ? across : 0))
    const drawer = group(frame, offset, 0, (end * (span + tray.gap)) / 2)
    block(drawer, edge, 0, 2.4, 0, across - 1.8, 1.2, span - 1.8, 0.16)
    for (const side of [-1, 1])
      block(drawer, white, 0, 7.8, side * (span / 2 - 0.65), across - 2.8, 12, 1.3, 0.22)
    block(drawer, white, -sign * (across / 2 - 0.65), 7.8, 0, 1.3, 12, span, 0.2)
    block(drawer, white, sign * (across / 2 - 0.75), 7.8, 0, 1.5, 12, span, 0.3)
    block(drawer, '#b4afa4', sign * (across / 2 - 1.6), 13.1, 0, 0.25, 0.58, 16, 0.08)
    if (decor && end > 0 && i.showStorage && i.showStorage !== 'head' && span > 77 && across >= 40) {
      for (const k of [-1, 1]) {
        for (let n = 0; n < 3; n++) {
          const y = 4.55 + n * 3.02
          const color = k === 1 ? ['#c1c7b8', '#d9d7c7', '#aec0b2'][n] : ['#b3a69b', '#efe8d9', '#cfbba3'][n]
          block(drawer, mat(color, 'fabric'), -sign * 1, y, k * 22, 32, 3.1, 35, 1.35)
          block(drawer, mat('#eee9df', 'fabric'), sign * 10, y + 1.52, k * 22, 1.1, 0.11, 32, 0.05)
        }
      }
    }
  }
  return coverPad(group(frame, 0, 26.5, 0), i, pad || [min(152, w), min(190, d), foam], 0)
}

function storageFrame(p, i, pad) {
  const wood = mat(i.color, 'wood'),
    edge = '#191615'
  // Shorter frames can have only 5 cm behind a 200 cm mattress.
  const board = pad ? min(6, max(0.1, ((i.d - pad[1]) * 210) / i.d)) : 6
  block(p, edge, 0, 2, 0, 183, 4, 194)
  block(p, wood, 0, 50, -105 + board / 2, 195, 100, board, 0.5)
  block(p, edge, 0, 18, 1.5, 184, 30, 201)
  for (const sign of [-1, 1]) {
    block(p, wood, sign * 94, 18, 1, 6.5, 31, 200, 0.55)
    block(p, wood, sign * 48.7, 18, 102.8, 96.95, 31, 4.4, 0.45)
  }
  block(p, edge, 0, 34, 1.7, 194, 1.6, 205)
  block(p, wood, 0, 36, 1.5, 195, 2.5, 207, 0.48)
  if (pad) return fittedBed(p, i, pad, i.h * 0.3725, board / 2)
  block(p, mat('#ebe6db', 'fabric'), 0, 46, 1, 180, 22, 200, 5.5)
  return p
}

function raisedDivan(p, i, pad) {
  // Legacy tours specified only the mattress and used the 25 cm A+B base.
  // The catalogue height includes feet. The model height also budgets
  // 25 cm for pillows, independently of the mattress and base.
  const frameHeight = Number(i.detail.match(/([0-9.]+) cm base/)?.[1])
  const thickness = Number(i.detail.match(/([0-9.]+) cm mattress/)?.[1])
  const foam = pad ? pad[2] : [13, 15.24, 20, 20.32, 24.13, 25].includes(thickness) ? thickness : 20
  const base = pad ? i.h - foam - 25 : [20, 25, 29].includes(frameHeight) ? frameHeight : 25
  const surface = base + foam
  const height = surface + 25
  const leg = 10
  const frame = group(p)
  frame.scale.set(195 / 152, 100 / height, 210 / 190)
  const fabric = mat(i.color, 'fabric')
  for (const sign of [-1, 1]) {
    for (const x of [7, 69]) {
      for (const z of [-88, 88]) cyl(frame, '#27221f', sign * x, leg / 2, z, 3.2, leg, 2.6)
    }
    block(frame, fabric, sign * 38, (leg + base) / 2, 0, 76, base - leg, 190, 1.5)
  }
  if (pad) return fittedBed(p, i, pad, base, 0)
  // Allow half a centimetre for the fitted bedding around the foam.
  block(frame, mat('#ebe6db', 'fabric'), 0, base + foam / 2, -0.5, 151, foam, 189, 4)
  // Translate the sheet to the mattress top. Keep the same vertical drop
  // from that point for every frame instead of stretching the duvet.
  const bedding = group(p, 0, ((surface - 0.1 - 57 * 0.7) * 100) / height, 0)
  bedding.scale.y = 70 / height
  return bedding
}

export function dressedBed(p, i, decor = true) {
  const lift = i.key === 'queen' && i.detail?.startsWith('Storage divan')
  const drawers = isDrawerBed(i)
  const divan = drawers || lift || (i.key === 'queen' && i.detail?.startsWith('Raised divan'))
  const pad =
    Array.isArray(i.padSpec) && i.padSpec.length === 3 && i.padSpec.every((n) => Number.isFinite(n) && n > 0)
      ? i.padSpec
      : null
  p = drawers
    ? drawerBed(p, i, pad, decor)
    : lift
      ? liftDivan(p, i, pad)
      : divan
        ? raisedDivan(p, i, pad)
        : storageFrame(p, i, pad)
  if (!p) return
  const [duvet, cuff, rear, front] = sets[i.room] || sets.third
  const fitted = divan || !!pad
  for (const turn of [false, true]) {
    const shape = once((fitted ? 'divan-' : '') + (turn ? 'turn' : 'duvet'), () =>
      patch(128, turn ? 26 : 104, (x, z) => drape(x, z, turn, fitted), false, turn ? 4.2 : 2.8),
    )
    mesh(p, shape, cotton(turn ? cuff : duvet), 0, 0, 0)
  }
  const single = (pad?.[0] ?? i.w) < 120
  for (const sign of single ? [0] : [-1, 1]) {
    for (const back of [true, false]) {
      if (!back && !decor) continue
      for (const bottom of [false, true]) {
        const shell = once('pillow' + back + bottom, () => pillow(back, bottom))
        const m = mesh(
          p,
          shell,
          cotton(back ? rear : front),
          sign * (back ? 44.5 : 39),
          back ? 73.8 : 69.7,
          back ? -81.9 : -59.5,
        )
        m.rotation.set((back ? 0.88 : 0.54) + sign * 0.055, sign * 0.032, -0.03 * sign)
        if (single) m.scale.x = 1.53
      }
    }
  }
}
