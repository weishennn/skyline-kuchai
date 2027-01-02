import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { block, cyl, group, mat, mesh } from './models.js'

// The local front faces +Z. A quarter-turn towards the bed puts the window
// at the right end of the cabinet when one is standing facing it.
const oak = (tone = '#bb9470') => mat(tone, 'wood')
const bronze = '#907052'
const dark = '#554334'
const linen = (tone) => mat(tone, 'fabric')
const lamp = () => mat('#ffebbd', '', true)
const flutes = new Map()
const ceramicRing = new T.TorusGeometry(9.2, 2.8, 14, 48)

// Continuous toe-kick across the padded base, scribe and wardrobe.
function plinth(p, w, d) {
  block(p, dark, 0, 2.5, -2, w, 5, d - 4)
  block(p, oak(), 0, 6, 0, w, 2, d)
}

// A single draw call for an entire band of oak reeds.
function reeding(p, x, y, z, count, height) {
  const key = count + '/' + height
  if (!flutes.has(key)) {
    const ribs = Array.from({ length: count }, (_, n) =>
      new T.BoxGeometry(0.78, height, 0.44).translate(1.25 * (n - (count - 1) / 2), 0, 0),
    )
    flutes.set(key, mergeGeometries(ribs))
  }
  mesh(p, flutes.get(key), oak('#cca782'), x, y, z)
}

function nightShelf(p) {
  // Stacked books on the storage ledge and a little frosted reading lamp.
  for (let k = 0; k < 2; k++) {
    const g = group(p, -48, 82.4 + k * 2, 21)
    g.rotation.y = k ? -0.065 : 0.02
    block(g, k ? '#777e6c' : '#ac8663', 0, 0, 0, 20, 1.96, 13, 0.23)
    block(g, '#f1e7ce', 0, 0, 6.43, 19.35, 1.43, 0.25)
  }
  cyl(p, bronze, -48, 86.2, 21, 4.3, 1.6, 4.8)
  cyl(p, bronze, -48, 88.3, 21, 1.7, 2.6, 2.6)
  cyl(p, mat('#ffe6af', '', true), -48, 93.9, 21, 4.8, 9, 5.55)
  cyl(p, bronze, -48, 98.55, 21, 4.8, 0.35)
  // USB charging recess and two volumes of different heights.
  block(p, '#695849', 0, 89, 12.65, 12, 5.8, 0.7, 0.24)
  for (const s of [-1, 1]) block(p, '#21221e', s * 2.6, 89, 13.04, 1.7, 0.5, 0.12)
  for (const [x, h, color] of [
    [62, 18, '#ccbc9f'],
    [65, 21, '#77685a'],
    [68, 19, '#ede3d3'],
  ]) {
    block(p, color, x, 81.5 + h / 2, 20, 2.95, h, 13, 0.26)
    block(p, '#e3ceac', x, 85, 26.52, 2.6, 0.65, 0.09)
  }
  const clock = group(p, 48, 87.4, 22)
  clock.rotation.y = -0.12
  block(clock, bronze, 0, -5.2, 0, 8, 1.4, 4, 0.24)
  cyl(clock, bronze, 0, 0, 0, 5.45, 3.5).rotation.x = Math.PI / 2
  cyl(clock, '#faf4e5', 0, 0, 1.8, 4.9, 0.21).rotation.x = Math.PI / 2
  block(clock, dark, 1.41, 1.23, 1.97, 0.34, 4.04, 0.1).rotation.z = -0.85
  block(clock, dark, -1.1, 0.76, 1.98, 0.38, 2.7, 0.1).rotation.z = 0.96
}

// Local origin at the headboard cap, centred under the upper cabinet.
// This is a matched infill, so its two gables end at the loft footprint
// instead of covering any of the open wall around the air conditioner.
export function headNiche(parent, width, depth, gap, decor = true) {
  if (!(width > 0 && depth > 0 && gap > 0)) return
  const p = group(parent)
  const span = Math.max(width, 98)
  p.scale.set(width / span, gap / 52, depth / 35)
  block(p, oak('#735036'), 0, 26, -16.6, span - 4, 48.4, 1.8)
  reeding(p, 0, 26, -15.49, Math.floor((span - 4) / 1.25), 48.33)
  for (const x of [-span / 2 + 1, span / 2 - 1]) block(p, oak(), x, 26, 0, 2, 52, 35)
  for (const y of [0.9, 51.1]) block(p, oak(), 0, y, 0, span - 4, 1.8, 35)
  block(p, bronze, 0, 49.8, 12, span - 5, 0.8, 2.7)
  block(p, lamp(), 0, 49.38, 11.9, span - 6, 0.2, 2.35)
  for (const x of span >= 140 ? [-0.27 * span, 0.27 * span] : [0]) {
    const glow = new T.PointLight(0xffd196, 1020, 95, 1.64)
    glow.position.set(x, 44, 2)
    p.add(glow)
  }
  if (!decor) return
  // A matte ceramic pair and a stone ring catch the soft downlight.
  const porcelain = '#e3d4bd'
  if (span >= 140) {
    // A small vertical book stack anchors the wardrobe end of the long shelf.
    for (const [k, tone] of ['#918363', '#d6ceb8', '#f0e1cb', '#829080', '#744d36'].entries()) {
      const h = [16, 22, 18, 18, 24][k],
        x = -span / 2 + 10 + k * 3.4
      block(p, tone, x, 1.8 + h / 2, -2, 3.3, h, 15, 0.25)
      block(p, bronze, x, h - 2, 5.6, 2.1, 0.45, 0.15)
    }
    for (const [k, tone] of ['#ab9a87', '#f4edd9'].entries())
      block(p, tone, span / 2 - 20, 3 + k * 2.4, 0, 24, 2.4, 15, 0.3)
    cyl(p, oak('#875b42'), span / 2 - 20, 9.35, 0, 6.5, 5.5, 3.6)
  }
  block(p, '#937256', -24, 3.4, -2, 23, 3.2, 10, 0.48)
  const art = mesh(p, ceramicRing, porcelain, -24, 16.45, -2)
  art.rotation.y = 0.17
  art.scale.x = 0.83
  cyl(p, '#987757', 26, 4.8, -1, 7.4, 6, 5)
  cyl(p, '#987757', 26, 16.8, -1, 6.8, 18, 7.4)
  cyl(p, '#987757', 26, 28.8, -1, 3, 6, 6.8)
  cyl(p, '#987757', 26, 34, -1, 3, 4.4)
  cyl(p, dark, 26, 36.24, -1, 2.46, 0.08)
  cyl(p, porcelain, 12, 7.8, 5.5, 6.8, 12, 4.9)
  cyl(p, porcelain, 12, 15.8, 5.5, 4.1, 4, 6.8)
  cyl(p, '#9e8c75', 12, 17.84, 5.5, 3.58, 0.08)
}

function headboard(p, finish, opened, decor) {
  // 157 × 67 × 110. The upper shelf and gables bear on a fixed cap.
  // Pocket storage opens from the bed side of the niche on two tracks.
  plinth(p, 157, 67)
  block(p, oak(), 0, 57.5, -32.5, 153, 101, 2)
  block(p, oak(), 0, 57.5, -10.5, 1.8, 101, 42)
  block(p, oak(), 0, 109, -11.5, 157, 2, 44)
  block(p, oak(), 0, 80.25, -11.5, 153, 2.5, 44)
  block(p, oak(), 0, 94.4, 10.4, 15, 25.8, 3.8)
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      const x = s * 40.7 + (opened === 1 ? 1 : opened === 2 ? -1 : k) * 16.1
      const panel = group(p, x, 94.4, 10.4 + k * 0.96)
      block(panel, oak('#b28962'), 0, 0, 0, 34, 25.4, 1.6)
      block(panel, bronze, -k * 13.6, 0, 0.86, 0.8, 8, 0.16)
    }
    block(p, oak(), 77.5 * s, 57.5, 0, 2, 101, 67)
    block(p, oak('#906c4b'), s * 73.9, 43, 29.75, 5.2, 72, 6.5)
    reeding(p, s * 73.9, 43, 33.22, 4, 71.8)
    // Dark piping around the paired, softly upholstered backrests.
    block(p, linen('#92806e'), 35.55 * s, 56, 29.43, 70.85, 45.5, 5.95, 2.65)
    block(p, linen(finish), 35.55 * s, 56, 30.1, 70.1, 44.65, 6.8, 3.3)
    block(p, oak(), s * 76.2, 94.4, 22, 4.6, 25.8, 23)
  }
  block(p, oak('#956e4a'), 0, 43, 25.4, 153, 72, 2.2)
  block(p, oak(), 0, 80.25, 22, 157, 2.5, 23, 0.34)
  block(p, oak(), 0, 108.6, 22, 157, 2.8, 23, 0.38)
  block(p, lamp(), 0, 106.95, 26, 146, 0.5, 1.22)
  // A low-intensity source lets the actual shelf contents catch the light.
  const light = new T.PointLight(0xffd29c, 390, 68, 1.55)
  light.position.set(0, 103.7, 27)
  p.add(light)
  if (decor) nightShelf(p)
}

// The rails and both leaves are contained within the quoted outer depth.
// Keep a 2 cm overlap in the middle when shut. The handles are recessed.
function slidingFront(p, w, d, sill, top, finish, opened, tall) {
  const clear = w - 4,
    leaf = clear / 2 + 1,
    travel = (clear - leaf) / 2
  const height = top - sill - 1.6
  for (const s of [-1, 1]) {
    const x = (opened === 1 ? 1 : opened === 2 ? -1 : s) * travel
    const z = d / 2 - (s === 1 ? 1.6 : 4.3)
    for (const y of [sill + 0.31, top - 0.31]) block(p, bronze, 0, y, z, clear, 0.62, 1.95)
    const g = group(p, x, (sill + top) / 2, z)
    const fluted = tall && s === -1
    block(g, fluted ? oak('#906c4b') : finish, 0, 0, 0, leaf, height, 1.85, 0.24)
    if (fluted) reeding(g, -leaf / 2 + 6, 0, 1.12, 9, height - 0.8)
    const handleX = -s * (leaf / 2 - 4)
    const handleY = tall ? 0 : -height / 2 + 14
    block(g, dark, handleX, handleY, 0.98, 1.44, tall ? 65 : 16, 0.12, 0.05)
    block(g, bronze, handleX + s * 0.51, handleY, 1.1, 0.36, tall ? 64.7 : 15.7, 0.2, 0.09)
  }
}

function closetInterior(p, decor) {
  // The split drawers match the two narrow sliding-door openings.
  block(p, oak(), 0, 43, -3.5, 64, 2, 56)
  block(p, oak(), 0, 24.5, -3, 2, 35, 55)
  for (const x of [-15, 15]) {
    block(p, oak(), x, 25.8, 23.3, 27.5, 31, 2.4, 0.36)
    block(p, dark, x, 36.2, 24.67, 9, 1.6, 0.35, 0.16)
  }
  cyl(p, bronze, 0, 154, -3, 1.34, 64).rotation.z = Math.PI / 2
  block(p, lamp(), 0, 171, 16, 60, 0.9, 1)
  if (!decor) return
  const colors = ['#646a5b', '#d6cabe', '#b48d73', '#dfdbca', '#878786', '#cbbda2', '#836458']
  colors.forEach((color, k) => {
    const g = group(p, (k - 3) * 8.55, 145, -3)
    cyl(g, bronze, 0, 4.5, 0, 0.4, 9)
    const h = 75 + ((k * 13) % 18)
    block(g, linen(color), 0, -h / 2 - 3, 0, 6.3, h, 36, 2.86)
    for (const end of [-1, 1]) {
      block(g, oak(), 0, -3.2, end * 9, 1.4, 1.6, 19.2).rotation.x = end * 0.34
      block(g, linen(color), 0, -23, end * 18, 6, 35, 6.3, 2.5).rotation.x = -end * 0.083
    }
  })
}

function loftInterior(p, decor) {
  block(p, oak(), 0, 52, -2.53, 94, 2, 25.8)
  block(p, oak(), 0, 53, -2.53, 1.8, 102, 25.8)
  if (!decor) return
  for (const x of [-23.6, 23.6]) {
    for (let n = 0; n < 3; n++)
      block(p, linen(['#a59c87', '#e2d6c6', '#b39174'][n]), x, 8 + n * 12, -2, 39, 12, 22.4, 3.4)
    block(p, linen('#bba688'), x, 70, -2.5, 39, 34, 23.5, 0.9)
    block(p, oak('#866748'), x, 73, 9.45, 10, 4, 0.52, 0.24)
    block(p, '#e9e2d6', x, 73, 9.8, 8, 2.5, 0.32)
    block(p, linen('#a68c73'), x, 88, -2.5, 40.2, 2.1, 24.5, 0.75)
  }
}

function cabinet(p, tall, finish, opened, decor) {
  const w = tall ? 68 : 98,
    d = tall ? 67 : 35
  const lower = tall ? 7 : 0,
    upper = tall ? 173 : 104
  if (tall) plinth(p, w, d)
  else block(p, finish, 0, 106, 0, w, 4, d)
  block(p, oak('#937356'), 0, (lower + upper) / 2, -d / 2 + 1, w - 4, upper - lower, 2)
  for (const s of [-1, 1]) {
    block(p, oak(), s * (w / 2 - 1), (lower + upper) / 2, 0, 2, upper - lower, d)
  }
  // Set the underside just back from the LED diffuser.
  if (!tall) block(p, oak(), 0, 1.08, 0, w, 1.84, d)
  block(p, oak(), 0, upper - 1, 0, w, 2, d)
  if (tall) block(p, oak(), 0, 174, 0, w, 2, d, 0.42)
  else block(p, lamp(), 0, 0.08, d / 2 - 3, w - 5, 0.16, 1.4)
  if (opened) {
    if (tall) closetInterior(p, decor)
    else loftInterior(p, decor)
  }
  slidingFront(p, w, d, tall ? lower : 2, upper - 2, finish, opened, tall)
}

// Face the room entrance. The lower bank ends at the headboard line.
// The last 24.44 cm over the bed drawer is completely open up to y=64.
function entryWardrobe(p, finish, opened, decor) {
  const w = 91.44,
    d = 60.96,
    inside = w - 4,
    baseWidth = 67
  const base = group(p, (baseWidth - w) / 2)
  plinth(base, baseWidth, d)
  for (const sign of [-1, 1]) block(base, oak(), sign * (baseWidth / 2 - 1), 35.5, 0, 2, 57, d)
  block(base, dark, 0, 35.5, -1.25, baseWidth - 4, 57, d - 2.5)
  for (const y of [16.5, 35.5, 54.5]) {
    block(base, oak('#c19b76'), 0, y, d / 2 - 1.25, baseWidth - 4.6, 18.4, 2, 0.24)
    block(base, dark, 0, y + 5.7, d / 2 - 0.19, 15, 1.2, 0.12, 0.06)
    block(base, bronze, 0, y + 5.35, d / 2 - 0.1, 14.8, 0.42, 0.1)
  }

  block(p, oak(), 0, 65, 0, w, 2, d, 0.15)
  block(p, oak('#8d6b4b'), 0, 119.5, 1 - d / 2, inside, 107, 2)
  block(p, oak(), 1 - w / 2, 119.5, 0, 2, 107, d, 0.65)
  block(p, oak(), w / 2 - 1.14, 119.5, 0, 1.72, 107, d, 0.65)
  // A recess in the exposed end gable keeps the edge clean beside the
  // pillows. The thin reeded face remains within the overall width.
  const facing = group(p, w / 2 - 0.24, 119.5, -5)
  facing.rotation.y = Math.PI / 2
  block(facing, oak('#976d4c'), 0, 0, 0.065, 43, 91, 0.23)
  for (let n = -15; n <= 15; n++) block(facing, oak('#bb936d'), n * 1.34, 0, 0.207, 0.9, 90, 0.055)
  block(p, oak(), 0, 174, 0, w, 2, d, 0.28)
  slidingFront(p, w, d, 66, 173, finish, opened, true)
  if (opened) {
    // The uninterrupted rail lets the hangers travel the full width of
    // the bay while the two leaves stack over either half of the opening.
    const clothes = group(p, 0, 0, -2.5)
    cyl(clothes, bronze, 0, 162, 0, 1.28, inside).rotation.z = Math.PI / 2
    block(clothes, lamp(), 0, 172.45, 24, inside - 2, 1, 1.55)
    if (decor) {
      const colors = [
        '#60695d',
        '#c3a583',
        '#9c8876',
        '#dedaca',
        '#69757e',
        '#987358',
        '#eadfcc',
        '#88877b',
        '#7b6050',
        '#d5cab5',
        '#aca78e',
      ]
      colors.forEach((tone, k) => {
        const hanger = group(clothes, (k - 5) * 7.68, 152, 0)
        cyl(hanger, bronze, 0, 5, 0, 0.4, 10)
        const h = 68 + ((k * 11) % 13)
        block(hanger, linen(tone), 0, -h / 2 - 3, 0, 6.45, h, 38, 2.8)
        for (const s of [-1, 1]) {
          block(hanger, oak(), 0, -3.2, s * 9, 1.4, 1.6, 19.2).rotation.x = s * 0.34
          block(hanger, linen(tone), 0, -24, s * 18.7, 6, 38, 6.15, 2.6).rotation.x = -s * 0.07
        }
      })
    }
  }
}

export function headboardMesh(g, i, part, config = {}, decor = true) {
  const p = group(g)
  const tall = part === 'lowRobe'
  if (part === 'entryRobe') {
    p.scale.set(i.w / 91.44, i.h / 175, i.d / 60.96)
    entryWardrobe(p, i.color, config.opened, decor)
    return
  }
  const [w, d, h] = part === 'head' ? [157, 67, 110] : tall ? [68, 67, 175] : [98, 35, 108]
  p.scale.set(i.w / w, i.h / h, i.d / d)
  if (part === 'head') headboard(p, i.color, config.opened, decor)
  else cabinet(p, tall, i.color, config.opened, decor)
}
