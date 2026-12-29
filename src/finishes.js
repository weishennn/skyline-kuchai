import * as T from 'three'
import { mesh, plane, block, mat } from './models.js'

// Materials use the apartment's centimetre coordinates. The same board runs
// unbroken across both legs of the master bedroom in every viewing mode.
const surfaces = new Map()
function seeded(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
function texture(w, h, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d'), w, h)
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 6
  return t
}

// A board has a long, bending grain, a handful of dark open pores and
// occasional knots. Each plank has independent grain and a bevel at the joint.
function oak(c, w, h, deck) {
  const random = seeded(deck ? 2907 : 972)
  const image = c.createImageData(w, h),
    pixels = image.data
  const width = deck ? 64 : 96
  const length = deck ? h : h / 3
  const tableSize = 2048
  const rings = Float32Array.from({ length: tableSize }, (_, i) => {
    const theta = (i * 2 * Math.PI) / tableSize
    return 2.5 * Math.sin(theta) - 7 * Math.pow(0.5 + Math.cos(theta) * 0.5, 10)
  })
  const light = deck ? [149, 113, 85] : [188, 148, 110]
  for (let left = 0; left < w; left += width) {
    const first = deck ? 0 : Math.floor(random() * length)
    for (let board = 0; board < (deck ? 1 : 3); board++) {
      const top = first + board * length
      const hue = (random() - 0.5) * 6
      const value = (random() - 0.5) * 22
      const r = light[0] + value + hue,
        g = light[1] + value,
        b = light[2] + value - hue
      const pitch = 5 + random() * 7,
        drift = random() * Math.PI * 2
      const cut = 0.14 + 0.74 * random()
      const pith = width * (random() * 1.6 - 0.3)
      const grain = Float32Array.from({ length: width + 60 }, () => (random() - 0.5) * 10)
      const knot = deck || random() > 0.56
      const knotX = width * (0.18 + random() * 0.64),
        knotY = length * (0.12 + random() * 0.76)
      const radius = (0.025 + random() * 0.055) * width
      for (let n = 0; n < length; n++) {
        const wave = n / length
        const sway =
          3 * Math.sin(9 * wave + drift) +
          1.3 * Math.sin(17 * wave + drift) +
          0.8 * Math.sin(n * 0.04 + drift)
        const center = pith + Math.sin(7 * wave + drift) * 8
        const arch = wave - cut
        const bevel = n === 0 ? -42 : n === 1 ? 18 : n === length - 1 ? -12 : 0
        const kz = ((n - knotY) * 0.29) / radius
        const row = (n + top) % h
        for (let j = 0; j < width; j++) {
          const p = (row * w + left + j) * 4
          let warp = sway,
            spot = 0
          if (knot && Math.abs(kz) < 5) {
            const kx = (j - knotX) / radius
            const rr = kx * kx + kz * kz
            if (rr < 25) {
              warp -= (kx * radius * (1 - rr * 0.04)) / (1 + rr * 0.28)
              spot =
                rr < 0.6
                  ? -23 - 16 * random()
                  : (rings[(Math.sqrt(rr) * 2700) & 2047] * 2.7 - 2.8) * (1 - rr * 0.04)
            }
          }
          const x = j + warp
          const distance = x - center
          const ray = Math.sqrt(distance * distance + width * width * (0.013 + arch * arch * 0.55))
          const index = ((ray * tableSize) / pitch + x * 17 + n * 1.3) & 2047
          const fiber = x + 30
          const u = Math.floor(fiber)
          const streak = grain[u] + (grain[u + 1] - grain[u]) * (fiber - u)
          const edge = j === 0 ? (deck ? -66 : -32) : j === 1 ? 12 : j === width - 1 ? -8 : 0
          const shade =
            bevel +
            edge +
            spot +
            streak +
            rings[index] +
            rings[(x * 476 + n * 1.45) & 2047] * 0.58 +
            (random() - 0.5) * 13
          pixels[p] = r + shade
          pixels[p + 1] = g + shade
          pixels[p + 2] = b + shade
          pixels[p + 3] = 255
        }
      }
    }
  }
  c.putImageData(image, 0, 0)
  // Broken, tapered streaks along the fibres of the wood.
  for (let i = 0; i < (deck ? 1100 : 17500); i++) {
    const x = random() * w,
      z = random() * h
    const l = random() * random() * 28 + 1
    c.fillStyle = random() < 0.56 ? '#45231231' : '#ffe5b939'
    c.fillRect(x, z, 0.25 + random() * 0.95, l)
  }
}

function stone(c, w, h, bath) {
  const random = seeded(bath ? 873 : 981)
  const pitch = w / 4
  const color = bath ? [188, 182, 171] : [211, 204, 194]
  const pixels = c.createImageData(w, h),
    out = pixels.data
  const cloud = new Float32Array(w * h)
  // Multiple scales of mineral clouding, with a slight bias along the vein.
  for (const [span, amp] of [
    [128, 8],
    [32, 6],
    [8, 4],
    [2, 3],
  ]) {
    const side = w / span,
      noise = Float32Array.from({ length: side * side }, () => amp * (random() - 0.5))
    for (let z = 0; z < h; z++) {
      const a = Math.floor(z / span),
        b = (a + 1) % side,
        f = z / span - a
      for (let x = 0; x < w; x++) {
        const tx = (x + 0.33 * z) / span,
          j = Math.floor(tx) % side,
          k = (j + 1) % side
        const s = tx - Math.floor(tx)
        cloud[z * w + x] +=
          (1 - f) * (noise[a * side + j] * (1 - s) + noise[a * side + k] * s) +
          f * (noise[b * side + j] * (1 - s) + noise[b * side + k] * s)
      }
    }
  }
  const tiles = Float32Array.from({ length: (w / pitch) ** 2 }, () => (random() - 0.5) * 6)
  for (let z = 0; z < h; z++)
    for (let x = 0; x < w; x++) {
      const j = x % pitch,
        k = z % pitch
      const base = tiles[Math.floor(z / pitch) * (w / pitch) + Math.floor(x / pitch)]
      const inset =
        j === 0 || k === 0 ? -42 : j === 1 || k === 1 ? 13 : j === pitch - 1 || k === pitch - 1 ? -6 : 0
      const p = z * w + x
      const granule = random()
      const v = cloud[p] + base + inset + (granule - 0.5) * 8 - (granule < 0.009 ? 15 : 0)
      for (let s = 0; s < 3; s++) out[p * 4 + s] = color[s] + v
      out[p * 4 + 3] = 255
    }
  c.putImageData(pixels, 0, 0)
}

function surface(type) {
  if (!surfaces.has(type)) {
    const timber = type === 'oak' || type === 'deck'
    const map =
      type === 'oak'
        ? texture(1536, 2016, oak)
        : type === 'deck'
          ? texture(512, 512, (c, w, h) => oak(c, w, h, true))
          : type === 'tile'
            ? texture(512, 512, (c, w, h) => stone(c, w, h, true))
            : texture(768, 768, stone)
    surfaces.set(
      type,
      new T.MeshStandardMaterial({
        map,
        roughness: timber ? 0.69 : 0.8,
        bumpMap: map,
        bumpScale: timber ? 0.09 : 0.046,
      }),
    )
  }
  return surfaces.get(type)
}

export function floor(p, type, x, z, w, d) {
  const g = new T.PlaneGeometry(w, d),
    uv = g.attributes.uv
  const [tw, th] =
    type === 'oak' ? [256, 360] : type === 'deck' ? [96, 96] : type === 'tile' ? [120, 120] : [240, 240]
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (x + w * (uv.getX(i) - 0.5) - 10) / tw, (-z + d * (uv.getY(i) - 0.5) + 54) / th)
  const m = mesh(p, g, surface(type), x, 0, z)
  m.castShadow = false
  m.rotation.x = -Math.PI / 2
}

// The panorama is a soft, high-key illustration seen through the windows.
export function daylightVista(c, w, h, panorama = true) {
  const random = seeded(8234)
  const horizon = panorama ? 0.5 : 0.56
  const grad = c.createLinearGradient(0, 0, 0, h)
  for (const [offset, shade] of [
    [0, '#c5dbe7'],
    [horizon - 0.12, '#edf7fb'],
    [horizon, '#fffdf5'],
    [horizon + 0.17, '#eae7d7'],
    [1, '#c5ccbf'],
  ])
    grad.addColorStop(offset, shade)
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  const base = h * horizon,
    unit = panorama ? w / 4096 : w / 970
  c.save()
  c.translate(0, base)
  c.scale(unit, unit)
  const span = w / unit
  for (let band = 0; band < 3; band++) {
    c.fillStyle = ['#e6ebe6', '#dde4df', '#dae0d6'][band]
    c.beginPath()
    c.moveTo(0, 1000)
    for (let x = 0; x <= span; x += 3) {
      const phase = (x * 2 * Math.PI) / span
      c.lineTo(
        x,
        band * 14 + 10 * Math.sin(5 * phase + band) + 5 * Math.sin(17 * phase + band) + 2 * random(),
      )
    }
    c.lineTo(span, 1000)
    c.fill()
  }
  for (let band = 0; band < 3; band++) {
    const step = band + 2.8
    for (let x = 0; x < span; ) {
      const width = step * (3.5 + random() * 7)
      const top = Math.round(band * band * 29 + random() * 54 - random() * (band === 0 ? 35 : 80))
      const facade = width * (0.55 + random() * 0.3)
      c.fillStyle = ['#cbd7d7', '#bfcac9', '#aebeba'][band]
      c.fillRect(x, top, width, 1000)
      c.fillStyle = '#fbf8efa4'
      c.fillRect(x, top, facade, 1000)
      if (random() > 0.54) c.fillRect(x + 2, top - 3, facade * 0.6, 3)
      c.fillStyle = '#657d812e'
      for (let u = x + 1; u < x + width - 1; u += step) c.fillRect(u, top + step * 0.5, step * 0.64, 570)
      for (let v = top + step; v < 550; v += step) {
        c.fillStyle = random() > 0.36 ? '#fffcf780' : '#fffcf758'
        c.fillRect(x, v, facade, step * 0.39)
        c.fillStyle = '#ffffff4a'
        c.fillRect(x + facade, v, width - facade, step * 0.39)
      }
      x += width + random() * (band === 2 ? 13 : 6)
    }
    if (band === 0) continue
    for (let x = 0; x < span; x += 3) {
      const y = band * band * 56 + Math.sin(x * 0.024 + band) * 20 + random() * 30
      c.fillStyle = band === 1 ? '#b6c3aabf' : '#a5b4a0ae'
      c.beginPath()
      c.ellipse(x, y, 5 + random() * 10, 15 + random() * 12, 0, 0, Math.PI * 2)
      c.fill()
    }
  }
  c.restore()
  const haze = c.createLinearGradient(0, h * (horizon - 0.12), 0, h * (horizon + 0.3))
  haze.addColorStop(0, '#fffffb8e')
  haze.addColorStop(0.52, '#fcfcf226')
  haze.addColorStop(1, '#cbd1c6')
  c.fillStyle = haze
  c.fillRect(0, 0, w, h)
}

let sky
export function windowScene(p, w, h, y, t, slider) {
  const tall = !slider && h > 120
  const frames = slider ? 4 : w > 200 ? 3 : 2
  const splits =
    frames === 3 ? [0, 0.305, 0.695, 1] : Array.from({ length: frames + 1 }, (_, n) => n / frames)
  const frame = mat('#434544'),
    rubber = mat('#232522'),
    inner = mat('#a09f97')
  const center = y + h / 2
  const sill = slider ? 1.6 : 3
  block(p, slider ? frame : '#e9e7e1', 0, y + sill / 2, 0, w, sill, t + (slider ? 0 : 3))
  for (const sign of [-1, 1]) {
    const x = sign * (w / 2 - 1.5)
    block(p, frame, x, center, 0, 3, h, 6)
    block(p, inner, x - sign * 1.25, center, 3.1, 0.45, h, 0.5)
    const bar = sign === 1 ? y + h - 1.4 : y + sill + 1.4
    block(p, frame, 0, bar, 0, w - 6, 2.8, 6)
  }
  if (!slider) block(p, '#e3e0d9', 0, y - 0.35, t / 2, w, 1.8, 4)
  for (let i = 1; i < frames; i++) {
    const x = w * (splits[i] - 0.5)
    block(p, frame, x, center, 0, 4.4, h - 4, 6)
    block(p, rubber, x + 0.5, center, 3.05, 0.72, h - 5, 0.45)
    block(p, inner, x - 1.7, center, 3.05, 0.5, h - 5, 0.48)
  }
  if (tall) block(p, frame, 0, y + 43, 0, w, 2.2, 5.7)
  for (let i = 0; i < frames; i++) {
    if (frames === 3 && i === 1) continue
    const handleX = w * ((i < frames / 2 ? splits[i + 1] : splits[i]) - 0.5) + (i < frames / 2 ? -1 : 1) * 3
    const handleY = y + h * 0.5 - (tall ? 10 : 0)
    block(p, rubber, handleX, handleY, 3.4, 2.4, 9, 1.3, 0.55)
    block(p, '#8b8c89', handleX, handleY + 2.5, 4.9, 1.4, 2, 2.8, 0.35)
    block(p, frame, handleX, handleY - 1, 6, 1.6, 9, 1.3, 0.52)
  }
  sky ??= new T.MeshBasicMaterial({ map: texture(1024, 672, (c, w, h) => daylightVista(c, w, h, false)) })
  sky.map.wrapS = sky.map.wrapT = T.ClampToEdgeWrapping
  const vista = plane(p, sky, 0, center, -t / 2 + 0.1, w, h)
  vista.rotation.x = 0
  vista.userData.daylight = true
  vista.receiveShadow = false
  const glass = plane(p, mat('#effaff', '', true, 0.08), 0, center, 0, w - 4, h - 4)
  glass.rotation.x = 0
  glass.receiveShadow = false
}
