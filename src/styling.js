// Optional textiles and wall prints. The floor plant is an ordinary placed item.
import * as T from 'three'
import { group, plane, block, cyl, mesh, mat, shade } from './models.js'
import { box } from './plan.js'

const textiles = new Map()
function painted(key, w, h, paint, weave = false) {
  if (textiles.has(key)) return textiles.get(key)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  paint(ctx, w, h)
  const pixels = ctx.getImageData(0, 0, w, h)
  // A deterministic paper grain, with a broken twill on the rug.
  let seed = 1983
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let y = 0; y < h; y++) {
    const thread = weave ? (random() - 0.5) * 11 : 0
    for (let x = 0; x < w; x++) {
      let n = thread + (random() - 0.5) * (weave ? 33 : 12)
      if (weave) n += (x + (y >> 1)) % 4 === 0 ? -14 : y % 2 ? 9 : 0
      const i = 4 * (w * y + x)
      for (let j = i; j < i + 3; j++) pixels.data[j] += n
    }
  }
  ctx.putImageData(pixels, 0, 0)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 6
  const material = new T.MeshStandardMaterial({ map, roughness: 0.97 })
  textiles.set(key, material)
  return material
}

function flatweave(c, w, h) {
  c.fillStyle = '#bbafa0'
  c.fillRect(0, 0, w, h)
  c.lineJoin = 'round'
  // Staggered, softly contrasting diamond motifs on a natural flax ground.
  c.save()
  c.beginPath()
  c.rect(38, 55, w - 76, h - 110)
  c.clip()
  for (let row = -1; row < 10; row++) {
    for (let col = -2; col <= 2; col++) {
      const x = w / 2 + col * 278 + (row % 2) * 139,
        y = 70 + row * 140
      c.beginPath()
      c.moveTo(x - 137, y)
      c.lineTo(x, y - 138)
      c.lineTo(x + 137, y)
      c.lineTo(x, y + 138)
      c.closePath()
      c.strokeStyle = '#d7caba'
      c.lineWidth = 11
      c.stroke()
      c.strokeStyle = '#ae9981'
      c.lineWidth = 2
      c.stroke()
      c.beginPath()
      c.moveTo(x - 16, y)
      c.lineTo(x, y - 20)
      c.lineTo(x + 16, y)
      c.lineTo(x, y + 20)
      c.closePath()
      c.strokeStyle = row % 2 ? '#aa8464' : '#98927b'
      c.lineWidth = 5
      c.stroke()
    }
  }
  c.restore()
  for (const [offset, color, lineWidth] of [
    [4, '#a38a6d', 5],
    [13, '#e7d8bc', 10],
    [24, '#8d7865', 3],
    [32, '#f4e5cd', 5],
  ]) {
    c.strokeStyle = color
    c.lineWidth = lineWidth
    c.strokeRect(offset, offset, w - 2 * offset, h - 2 * offset)
  }
  for (const y of [43, h - 47]) {
    c.fillStyle = '#918674'
    for (let x = 38; x < w - 38; x += 16) c.fillRect(x, y, 8, 4)
  }
}

function landscape(c, w, h, variant) {
  c.fillStyle = '#fffaf0'
  c.fillRect(0, 0, w, h)
  c.save()
  const edge = w > h ? 27 : 31
  c.translate(edge, edge)
  c.scale(w - edge * 2, h - edge * 2)
  c.beginPath()
  c.rect(0, 0, 1, 1)
  c.clip()
  const palettes = [
    ['#eadbc4', '#976145', '#d1a376', '#977b66', '#626d58', '#364d46'],
    ['#dfd5c1', '#efdeb6', '#b2ab92', '#718172', '#435f5c', '#324647'],
    ['#eadacb', '#bd7047', '#d6aa8b', '#b57b60', '#8e684d', '#664f44'],
  ]
  const [sky, sun, ...tones] = palettes[variant]
  c.fillStyle = sky
  c.fillRect(0, 0, 1, 1)
  c.fillStyle = sun
  c.beginPath()
  const radius = w > h ? 0.067 : 0.17
  c.ellipse(
    [0.7, 0.34, 0.57][variant],
    0.29,
    radius,
    (radius * (w - edge * 2)) / (h - edge * 2),
    0,
    0,
    Math.PI * 2,
  )
  c.fill()
  for (let k = 0; k < tones.length; k++) {
    c.fillStyle = tones[k]
    c.beginPath()
    c.moveTo(0, 1)
    for (let j = 0; j <= 160; j++) {
      const x = j / 160,
        phase = k * 2.45 + variant * 1.32
      c.lineTo(
        x,
        0.44 +
          0.128 * k +
          0.09 * Math.sin(x * 4 + phase) +
          0.024 * Math.sin(x * 12 + phase) +
          0.002 * Math.cos(78 * x + phase),
      )
    }
    c.lineTo(1, 1)
    c.fill()
  }
  // A small negative-space shoreline.
  c.strokeStyle = '#f7e7c1a6'
  c.lineWidth = 0.006
  c.beginPath()
  c.moveTo(-0.1, 0.78)
  c.bezierCurveTo(0.35, 0.91, 0.42, 0.65, 1.1, 0.81)
  c.stroke()
  c.restore()
}

function botanical(c, w, h) {
  c.fillStyle = '#fffaf0'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#d6d4b8'
  c.fillRect(31, 31, w - 62, h - 62)
  c.fillStyle = '#e8ddb6'
  c.beginPath()
  c.arc(233, 147, 68, 0, 7)
  c.fill()
  // Slender, tapering eucalyptus leaves curving off a single stem.
  c.strokeStyle = '#435345'
  c.lineWidth = 3
  c.beginPath()
  c.moveTo(121, 481)
  c.bezierCurveTo(176, 376, 193, 228, 192, 115)
  c.stroke()
  for (const [x, y, angle, length, color] of [
    [146, 420, -0.9, 125, '#41594b'],
    [156, 393, 1.15, 135, '#6b7b59'],
    [171, 342, -1.03, 117, '#859066'],
    [178, 300, 1.04, 135, '#496348'],
    [185, 250, -0.89, 137, '#516446'],
    [190, 201, 0.97, 95, '#738455'],
    [192, 171, -0.72, 98, '#959755'],
    [192, 127, 0.5, 76, '#566b50'],
  ]) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.scale(length, length)
    c.fillStyle = color
    c.beginPath()
    c.moveTo(0, 0)
    c.bezierCurveTo(-0.32, -0.4, -0.12, -0.73, 0, -1)
    c.bezierCurveTo(0.18, -0.76, 0.31, -0.27, 0, 0)
    c.fill()
    c.strokeStyle = '#f5eaca99'
    c.lineWidth = 0.01
    c.beginPath()
    c.moveTo(0, 0)
    c.quadraticCurveTo(0.04, -0.47, 0, -0.88)
    c.stroke()
    c.restore()
  }
}

function print(parent, x, width, height, material) {
  const frame = group(parent, x, 0, 0)
  shade(frame, 0.6, -0.85, 0.07, width + 1, height + 1, 0.32).rotation.x = 0
  block(frame, mat('#73503a', 'wood'), 0, 0, 1.4, width, height, 2.65)
  plane(frame, material, 0, 0, 2.78, width - 2.6, height - 2.6).rotation.x = 0
}

function hang(model, items, walls3, item) {
  const sofa = item.form === 'sofa'
  if (item.w < (sofa ? 182 : 120) || item.y + item.h > 117) return
  const vertical = item.r % 180 !== 0
  const sign = item.r === 0 || item.r === 90 ? 1 : -1
  const center = vertical ? item.z : item.x
  const back = (vertical ? item.x : item.z) - (sign * item.d) / 2
  const width = sofa ? 166 : Math.min(108, item.w * 0.65)
  const wall = walls3.find((p) => {
    const segment = p.userData.cut?.segment
    if (!segment || segment.k !== 'wall' || !segment.ids.includes(item.room) || segment.v !== vertical)
      return false
    const along = vertical ? segment.z : segment.x
    const face = (vertical ? segment.x : segment.z) + (sign > 0 ? segment.t : 0)
    return (
      Math.abs(back - face) <= 10 &&
      center - width / 2 >= along + 3 &&
      center + width / 2 <= along + segment.l - 3
    )
  })
  if (!wall) return
  const { high, segment } = wall.userData.cut
  const face = (vertical ? segment.x : segment.z) + (sign > 0 ? segment.t : 0)
  if (
    items.some((i) => {
      if (i === item || i.room !== item.room || i.y > 195 || i.y + i.h < 118) return false
      const [a, b, c, d] = box(i)
      const [l, r, t, e] = vertical ? [b, d, a, c] : [a, c, b, d]
      return r > center - width / 2 && l < center + width / 2 && t < face + 3 && e > face - 3
    })
  )
    return
  // The prints inherit the high wall's cutaway visibility. Their lifetime, however,
  // belongs to this furniture model so toggling decor never accumulates frames.
  const u = vertical ? wall.position.z - center : center - wall.position.x
  const mount = group(high, u, sofa ? 155 : 159, (sign * segment.t) / 2)
  if (sign < 0) mount.rotation.y = Math.PI
  model.addEventListener('removed', () => mount.removeFromParent())
  if (sofa) {
    print(
      mount,
      -59,
      48,
      64,
      painted('ochre', 384, 512, (c, w, h) => landscape(c, w, h, 0)),
    )
    print(mount, 0, 48, 64, painted('leaves', 384, 512, botanical))
    print(
      mount,
      59,
      48,
      64,
      painted('olive', 384, 512, (c, w, h) => landscape(c, w, h, 1)),
    )
  } else {
    const variant = item.room === 'master' ? 1 : item.room === 'second' ? 2 : 0
    print(
      mount,
      0,
      width,
      width * 0.5,
      painted('vista' + variant, 640, 320, (c, w, h) => landscape(c, w, h, variant)),
    )
  }
}

export function styleRoom(model, items, room, walls3) {
  if ((room === 'all' || room === 'living') && items.some((i) => i.room === 'living' && i.form === 'sofa')) {
    shade(model, 759, 0.04, 246, 178, 247, 0.38)
    block(model, '#af987e', 759, 0.08, 246, 176, 0.14, 245)
    plane(model, painted('wool', 704, 980, flatweave, true), 759, 0.18, 246, 176, 245)
  }
  for (const item of items) {
    if (item.form === 'sofa' || (item.form === 'bed' && item.room !== 'master'))
      hang(model, items, walls3, item)
    // A small accent on a clear desk stays with its parent during drag.
    if (item.form !== 'vanity' || item.w < 58 || item.d < 32) continue
    const tabletop = model.children.find((p) => p.userData.item?.id === item.id)
    const surface = item.y + item.h
    if (!tabletop || surface > 240) continue
    const [l, t, r, b] = box(item)
    const busy = items.some((other) => {
      if (other === item || other.y + other.h <= surface || other.y >= surface + 30) return false
      const [x, y, u, v] = box(other)
      return l < u && t < v && r > x && b > y
    })
    if (busy) continue
    const vase = group(tabletop, -item.w / 2 + 9, item.h, -item.d / 2 + 9)
    vase.scale.setScalar(0.205)
    potPlant(vase)
    shade(vase, 0, 0.25, 0, 27, 27, 0.6)
  }
}

let leaves, planter, foliage
// Mesh the stems and cupped, ribbed leaves together so each plant needs
// just one draw for all its greenery. Measurements are centimetres.
function makeLeaves() {
  const vertices = [],
    colors = [],
    indices = []
  const vertex = (x, y, z, color) => {
    vertices.push(x, y, z)
    colors.push(color.r, color.g, color.b)
  }
  const strip = (base, rows, cols) => {
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        const a = base + i * (cols + 1) + j,
          b = a + cols + 1
        indices.push(a, a + 1, b, a + 1, b + 1, b)
      }
  }
  const green = new T.Color('#627437')
  for (let n = 0; n < 15; n++) {
    const a = n * 2.4,
      cs = Math.cos(a),
      sn = Math.sin(a),
      t = n / 14
    const reach = 6.2 + 15.8 * t
    const bottom = 80 - 43 * t + Math.sin(n * 4.3) * 4
    const rise = 126 - bottom - 78 * t
    const width = 5.1 + 2.4 * Math.sin(t * 3.4)
    const root = reach * 0.48
    const stem = vertices.length / 3
    for (let r = 0; r <= 4; r++) {
      const u = r / 4,
        radius = 0.68 - u * 0.23
      for (let j = 0; j <= 6; j++) {
        const angle = (j * Math.PI) / 3
        vertex(
          cs * root * (0.35 + 0.65 * u * u) + radius * Math.cos(angle),
          28 + (bottom - 28) * u,
          sn * root * (0.35 + 0.65 * u * u) + radius * Math.sin(angle),
          green,
        )
      }
    }
    strip(stem, 4, 6)
    const base = vertices.length / 3
    const tone = new T.Color(['#657b40', '#4d6b3b', '#557039', '#7d8a4c', '#3d603d'][n % 5])
    const sections = [-1, -0.67, -0.33, -0.035, 0, 0.035, 0.33, 0.67, 1]
    for (let i = 0; i <= 18; i++) {
      const u = i / 18
      const envelope = Math.pow(Math.max(0.001, Math.sin(u * Math.PI)), 0.67) * (0.75 + 0.48 * u)
      const elevation = bottom + u * rise + 18 * t * Math.sin(Math.PI * u)
      const depth = root + (reach - root) * u
      for (const side of sections) {
        const across = side * width * envelope
        const curl = 1.6 * Math.abs(side) * envelope
        const fold = depth - curl + Math.sin(a + u * 4) * across * 0.18
        const y = elevation + side * envelope * (1 + Math.sin(u * 8 + a)) + curl
        const c = tone
          .clone()
          .multiplyScalar((side < 0 ? 0.82 : 1.05) * (0.7 + 0.45 * u) + Math.sin(u * 51) * 0.05)
        if (side === 0) c.lerp(new T.Color('#c1c878'), 0.52)
        vertex(cs * fold - sn * across, Math.min(126, y), sn * fold + cs * across, c)
      }
    }
    strip(base, 18, sections.length - 1)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function potPlant(parent, color = '#d5c3aa') {
  if (!leaves) {
    leaves = makeLeaves()
    planter = new T.LatheGeometry(
      [
        [0, 0],
        [10, 0],
        [10, 0.95],
        [12, 1.4],
        [13.6, 3],
        [14.5, 9],
        [15, 26],
        [15.4, 29],
        [15, 30.2],
        [13.9, 30.2],
        [13.7, 27],
      ].map(([x, y]) => new T.Vector2(x, y)),
      36,
    )
  }
  mesh(parent, planter, mat(color, 'fabric'), 0, 0, 0)
  cyl(parent, '#493320', 0, 27.6, 0, 13.9, 1)
  if (!foliage)
    foliage = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.75 })
  mesh(parent, leaves, foliage, 0, 0, 0)
}
