import * as T from 'three'
import { cutCm, deskCutCm, entryCutCm } from './desk-corner.js'
import { headboardMesh, headNiche } from './headboard-3d.js'
import { group, block, mat, cyl, mesh } from './models.js'
import { potPlant } from './styling.js'
import { partOf, isSlider, countDoors, fanStudy, joineryRun, west, south } from './room-design.js'
import { box } from './plan.js'

// Dimensions are local cm. Cabinet fronts face +Z. The two upper runs use
// exactly the same pivot positions and panel counts as the plan sweep test.
const brass = '#998066',
  outline = '#58483a',
  timber = '#ad8566',
  light = '#fff0c9',
  dark = '#2b2d2c'
const wood = (tone = timber) => mat(tone, 'wood')
const strip = (g, x, y, z, w) => block(g, mat(light, '', true), x, y, z, w, 0.76, 1.06)
const paper = ['#d2b79a', '#a1a592', '#ede4d2', '#73574a', '#d0d2ca', '#766855']
function books(g, x, y, z, n = 5) {
  for (let k = 0; k < n; k++) {
    const h = [17, 20, 15, 19, 16, 15][k % 6],
      a = x + 2.8 * k
    block(g, paper[k % 6], a, y + h / 2, z, 2.67, h, 12, 0.27)
    block(g, '#f2e8d5', a, y + h - 4, z + 6, 1.86, 0.38, 0.07)
  }
}
function ceramics(p, x, y, z, scale = 1) {
  const g = group(p, x, y, z)
  g.scale.setScalar(scale)
  cyl(g, '#c9b492', 0, 4, 0, 6, 8, 4.5)
  cyl(g, '#dbc7aa', 0, 9.5, 0, 3, 3, 6)
  cyl(g, '#dbc7aa', 0, 12, 0, 2.8, 3)
  cyl(g, '#88735b', 0, 13.51, 0, 2.2, 0.05)
}
function greenery(p, x, y, z, s) {
  const g = group(p, x, y, z)
  potPlant(g, '#b3a695')
  g.scale.setScalar(s)
}
function faces(g, i, part, bottom, height, w, d, config, base = false) {
  const slide = base || isSlider(part, config.doors)
  const count = base ? 2 : countDoors(part, config.doors)
  const span = w / count,
    side = config.opened || 0
  for (let n = 0; n < count; n++) {
    const shift = n - count / 2 + 0.5
    const recessed = slide && n % 2 === 0
    const swung = !slide && side
    const pivot = part === 'robe' && n === 1 ? 1 : -1
    const center = slide && side ? Math.floor(n / 2) * 2 + (0.5 - count / 2) + (side === 1 ? 1 : 0) : shift
    const hinge = group(
      g,
      center * span + (slide ? 0 : (pivot * span) / 2),
      bottom + height / 2,
      d / 2 - (recessed ? 4.8 : 1.1),
    )
    if (swung) hinge.rotation.y = (pivot * Math.PI) / 2
    const door = group(hinge, slide ? 0 : (-pivot * span) / 2)
    const tone = base && n === 0 ? wood('#bd9978') : i.color
    block(door, tone, 0, 0, 0, span - 0.41, height - 0.38, 1.82, 0.17)
    if (base) {
      const x = (n ? 1 : -1) * (span / 2 - 3)
      if (!n) {
        for (let k = 0; k < 12; k++)
          block(door, wood('#987253'), x + 1.12 * k, 0, 0.92, 0.58, height - 1, 0.12)
      }
      block(door, outline, -x, -7, 0.93, 1.62, 82, 0.18, 0.08)
      block(door, brass, -x + 0.35, -7, 1.01, 0.46, 81, 0.12)
    } else {
      const handle = (n % 2 === 0 ? 1 : -1) * (span / 2 - 4.5)
      block(door, brass, handle, -height / 2 + 1.12, 0.94, 6, 0.53, 0.12)
    }
  }
}
function wardrobe(g, i, scene, decor) {
  const w = 91.44,
    d = 60.96
  g.scale.set(i.w / w, i.h / 270, i.d / d)
  const panel = wood('#987352')
  block(g, outline, 0, 4, -2, w - 4, 8, d - 4)
  block(g, panel, 0, 138, -d / 2 + 1, w, 260, 2)
  for (const side of [-1, 1]) block(g, wood('#b39170'), side * (w / 2 - 1), 137, -0.4, 2, 258, d - 0.81)
  for (const y of [9, 208, 265]) block(g, panel, 0, y, -0.6, w - 1, 2, d - 1.2)
  block(g, i.color, 0, 268, 0, w, 4, d)
  // Full-width hanging rail, lower shelves and a separate luggage compartment.
  if (scene.opened) {
    const inner = w - 4
    for (const y of [36, 60, 182]) block(g, wood('#c69569'), 0, y, -4, inner, 2, d - 11)
    cyl(g, brass, 0, 173, -2, 1.2, inner).rotation.z = Math.PI / 2
    if (decor) {
      for (let k = 0; k < 11; k++) {
        const a = (k - 5) * 7.5,
          tone = paper[k % 6],
          h = 77 + (k % 3) * 8
        const hanger = group(g, a, 0, -4)
        cyl(hanger, brass, 0, 167, 0, 0.36, 13)
        block(hanger, mat(tone, 'fabric'), 0, 158 - h / 2, 0, 6, h, 38, 2.5)
        block(hanger, mat(tone, 'fabric'), 0.1, 137.5, 18, 5.9, 35, 6, 2.5).rotation.x = -0.08
      }
      for (const x of [-21, 21]) {
        for (let n = 0; n < 3; n++)
          block(g, mat(paper[n + 1], 'fabric'), x, 40 + n * 5.7, -1, 36, 5.5, 38, 1.7)
        for (const y of [21, 195, 222]) {
          block(g, mat('#c9b8a0', 'fabric'), x, y, -2, 37, 19, 41, 0.45)
          block(g, outline, x, y + 3, 18.61, 7, 1.4, 0.28, 0.1)
        }
      }
    }
  }
  strip(g, 0, 180, 21, w - 5)
  faces(g, i, 'robe', 10, 197, w - 2, d, scene, true)
  faces(g, i, 'robe', 209, 55.7, w, d, scene)
}
// Local +X,+Z is the entry corner after a half turn. Share one slab
// geometry for each fixed cut and let the parent scale edited desks.
function slab(cut) {
  const profile = new T.Shape()
  profile.moveTo(-80, -30)
  profile.lineTo(80 - cut, -30)
  profile.lineTo(80, cut - 30)
  profile.lineTo(80, 30)
  profile.lineTo(-80, 30)
  profile.closePath()
  const top = new T.ExtrudeGeometry(profile, { depth: 4, bevelEnabled: false }).rotateX(-Math.PI / 2)
  const coord = top.getAttribute('position'),
    uv = top.getAttribute('uv')
  for (let v = 0; v < coord.count; v++) uv.setXY(v, coord.getX(v) / 160 + 0.5, coord.getZ(v) / 60 + 0.5)
  return top
}
const cutSlab = slab(cutCm)
const entrySlab = slab(entryCutCm)
function desk(g, i, decor, angled = false) {
  g.scale.set(i.w / 160, i.h / 75, i.d / 60)
  const cut = angled ? deskCutCm(i) : 0
  const entry = cut === entryCutCm
  if (angled) {
    mesh(g, entry ? entrySlab : cutSlab, wood(i.color), 0, 71, 0)
    block(g, wood('#936b4f'), -cut / 2, 70.3, -4, 156 - cut, 1.4, 52, 0.2)
    block(g, wood(i.color), 78.9, 35.5, -cut / 2, 2.2, 71, 60 - cut, 0.25)
    block(g, outline, 79.93 - cut / 2, 73, 29.93 - cut / 2, cut * Math.SQRT2 - 0.25, 0.38, 0.17).rotation.y =
      Math.PI / 4
  } else {
    block(g, wood(i.color), 0, 73, 0, 160, 4, 60, 0.44)
    block(g, wood('#936b4f'), 0, 70.3, -4, 158, 1.4, 52, 0.2)
    block(g, wood(i.color), 78.9, 35.5, 0, 2.2, 71, 60, 0.28)
  }
  block(g, wood('#976e50'), 0, 61, -27.6, 159, 18, 4.8, 0.3)
  block(g, outline, -cut / 2, 73, 29.91, angled ? 159 - cut : 157, 0.38, 0.17)
  if (!decor) return
  // Shallow monitor base and the actual open knee space, without a pedestal.
  const work = group(g, angled ? -10 : 28, 75, 0)
  block(work, dark, 0, 0.8, -12, 25, 1.6, 16, 0.7)
  block(work, dark, 0, 12, -14, 5, 24, 3, 0.42)
  block(work, '#242725', 0, 28.6, -13.2, 63, 37, 3, 0.9)
  block(work, mat('#f9f1e6', 'screen', true), 0, 28.8, -11.62, 61.2, 34.5, 0.13)
  block(work, mat('#726862', 'fabric'), -3, 0.32, 10, 78, 0.64, 30, 0.32)
  block(work, '#242725', 2, 1.14, 10, 39, 1.28, 13, 0.63)
  for (let k = 0; k < 5; k++) block(work, '#585955', 2, 1.82, 5 + 2.35 * k, 36, 0.24, 1.5)
  block(work, '#d7d0c4', -26, 1.75, 8, 5.3, 2.65, 8.2, 1.25)
  cyl(work, '#f7f0dc', 41, 5, 2, 4.1, 10, 3.57)
  cyl(work, '#584339', 41, 10.02, 2, 3.48, 0.2)
  cyl(g, dark, entry ? 70 : 61, 75.12, -24, 2.7, 0.28)
  greenery(g, -61, 75, -5, 0.53)
  books(g, angled ? 46 : -44, 75, -19, 6)
  for (let n = 0; n < 2; n++)
    block(
      g,
      paper[n + 1],
      angled ? 50 : -39,
      76.1 + n * 2.2,
      entry ? -5 : angled ? -1 : 9,
      entry ? 18 : 24,
      2,
      entry ? 13 : 17,
      0.4,
    ).rotation.y = 0.12
}
function bridge(g, i, config, decor) {
  g.scale.set(i.w / 160, i.h / 115, i.d / 32)
  const frame = wood('#b8926e')
  block(g, frame, 0, 57, -15, 160, 114, 2)
  for (const s of [-1, 1]) block(g, frame, 79 * s, 57, 0, 2, 114, 32)
  block(g, i.color, 0, 113, 0, 160, 4, 32)
  for (const y of [1, 28, 110]) block(g, frame, 0, y, 0, 160, 2, 32)
  strip(g, 0, 0.36, 12, 154)
  strip(g, 0, 26.6, 8, 155)
  block(g, mat('#ffdc9e', '', true, 0.28), 0, 14, -13.84, 156, 24, 0.2)
  if (decor) {
    books(g, 47, 2, 1, 8)
    ceramics(g, 18, 2, -1, 0.95)
    ceramics(g, 29, 2, 1, 0.63)
    greenery(g, -58, 2, -4, 0.29)
    for (let n = 0; n < 3; n++) block(g, paper[n + 1], -32, 3.1 + n * 2.4, 0, 26, 2.4, 17, 0.24)
    block(g, brass, -4, 11, -7, 15, 18, 1.6, 0.42)
    block(g, mat('#f9f9f2', 'tvArt'), -4, 11, -6, 12, 15, 0.4)
  }
  if (config.opened) {
    for (let k = 0; k < 4; k++) block(g, frame, (k - 1.5) * 32, 69, -2, 1.4, 80, 26)
    block(g, frame, 0, 68, -2, 158, 2, 26)
    if (decor)
      for (let k = 0; k < 5; k++) {
        const x = (k - 2) * 32
        block(g, mat('#c6b59f', 'fabric'), x, 80, -3, 26, 21, 22, 0.5)
        block(g, outline, x, 84, 8.4, 6, 1, 0.35, 0.17)
        books(g, x - 8, 29, -2, 7)
      }
  }
  faces(g, i, 'bridge', 29, 80.3, 160, 32, config)
}
export function fittedMesh(g, i, config, decor) {
  const part = partOf(i)
  if (['head', 'loft', 'lowRobe', 'entryRobe'].includes(part)) headboardMesh(g, i, part, config, decor)
  if (part === 'angled' || part === 'entryDesk') desk(g, i, decor, true)
  if (part === 'robe') wardrobe(g, i, config, decor)
  if (part === 'desk') desk(g, i, decor)
  if (part === 'bridge') bridge(g, i, config, decor)
}
export function connectingPanels(parent, items, decor) {
  const {
    head,
    robe,
    loft,
    desk,
    bridge,
    seam,
    niche,
    cap,
    study,
    portal,
    start,
    stop,
    filler: reveal,
  } = joineryRun(items)
  const cutaway = (g, r) => {
    g.userData.trimFace = r
    return g
  }
  const oak = wood('#bb9470')
  if (seam) {
    const end = box(head)[3],
      span = box(robe)[1] - end,
      depth = head.d
    if (span > 0.01) {
      const filler = group(parent, west, robe.y, end + span / 2)
      block(filler, '#554334', (depth - 4) / 2, 2.5, 0, depth - 4, 5, span)
      block(filler, oak, depth / 2, (robe.h + 5) / 2, 0, depth, robe.h - 5, span)
    }
  }
  if (niche) {
    if (reveal > 0.01) {
      block(parent, oak, loft.x, head.y + head.h / 2, start + reveal / 2, loft.d, head.h, reveal)
    }
    const nicheRoot = cutaway(group(parent, loft.x, head.y + head.h, (start + stop) / 2), 90)
    nicheRoot.rotation.y = Math.PI / 2
    headNiche(nicheRoot, stop - start, loft.d, loft.y - head.h - head.y, decor)
  }
  if (cap) {
    const left = box(head)[3],
      right = box(loft)[3],
      width = left - right
    const h = robe.y + robe.h - loft.y
    if (h > 0.01 && width > 0.01) {
      // Keep a single datum under the wall cabinet. The return steps up
      // only above the light strip, below the AC outlet.
      const fascia = cutaway(group(parent, west, loft.y, (left + right) / 2), 90)
      block(fascia, oak, loft.d / 2, h / 2, 0, loft.d, h, width)
      if (h > 4) block(fascia, brass, loft.d + 0.03, 1.75, 0, 0.08, 0.3, width)
    }
  }
  if (study) {
    const y = desk.y + desk.h,
      h = bridge.y - y,
      w = desk.w,
      d = Math.min(bridge.d, desk.d * 0.5)
    const panel = cutaway(group(parent, desk.x, y, box(desk)[3]), 180)
    panel.rotation.y = Math.PI
    block(panel, mat('#d1bfaa', 'fabric'), 0, h / 2, 1, w, h, 2)
    for (const s of [-1, 1]) {
      const length = s > 0 && partOf(desk) === 'entryDesk' ? Math.min(d, desk.d * 0.25) : d
      block(panel, oak, s * (w / 2 - 1), h / 2, length / 2, 2, h, length)
    }
    for (let n = 0; n < 12; n++) block(panel, oak, w / 2 - 3 - n * 1.35, h / 2, 2.34, 0.9, h, 0.7)
    strip(panel, 0, h - 0.64, 4, w - 5)
  }
  if (portal) {
    // Connect the end gable to the desk with a timber return above the
    // door. No floor cabinet, track or overhead storage crosses the entry.
    const back = cutaway(group(parent, west, 0, south), 180)
    const left = cutaway(group(parent, west, 0, south), 90)
    const length = south - box(robe)[3]
    block(left, oak, 0.65, 211, -length / 2, 1.3, 118, length)
    block(left, wood('#936d50'), 1.36, 175, -length / 2, 0.15, 0.65, length)
    block(left, wood('#caab85'), 1.36, 224, -length / 2, 0.15, 0.65, length)
    block(back, oak, 50, 246.5, -2, 100, 47, 4)
    block(back, wood('#986e4c'), 50, 224, -2.1, 100, 2, 4.2)
    strip(back, 50, 223.8, -4.24, 95)
    for (const x of [2.2, 97.8]) block(back, oak, x, 114, -1.6, 4.4, 218, 3.2)
    block(back, wood('#b18966'), 50, 221, -1.6, 100, 4, 3.2)
  }
}
export function joineryLights(parent, items) {
  const head = items.find((i) => partOf(i) === 'head')
  if (head) {
    const g = group(parent, head.x, head.y, head.z)
    g.rotation.y = (head.r * Math.PI) / 180
    const glow = new T.PointLight(0xffd5a5, 440, 81, 1.55)
    glow.position.set(-0.28 * head.w, 0.84 * head.h, 0.44 * head.d)
    g.add(glow)
  }
  const bridge = items.find((i) => partOf(i) === 'bridge')
  if (!bridge) return
  const g = group(parent, bridge.x, bridge.y, bridge.z)
  g.rotation.y = (bridge.r * Math.PI) / 180
  for (const x of [-0.3, 0.3]) {
    const light = new T.PointLight(0xffd29a, 900, 117, 1.6)
    light.position.set(x * bridge.w, -5, bridge.d / 2 - 4)
    g.add(light)
  }
}
const circle = new T.CircleGeometry(1, 96)
export function trialFan(parent, items, config) {
  const {
    center: [x, z],
    radius,
    parts,
    acGap,
    wall,
  } = fanStudy(items, config)
  const clash = wall <= 0 || (acGap !== null && acGap <= 0) || Object.values(parts).some((p) => p.clear <= 0)
  const g = group(parent, x, 240, z)
  const disk = mesh(g, circle, mat(clash ? '#e36339' : '#79b3ad', '', true, 0.145), 0, -1.8, 0)
  disk.rotation.x = -Math.PI / 2
  cyl(g, dark, 0, 26, 0, 9, 8, 7)
  cyl(g, dark, 0, 13, 0, 1.35, 21)
  cyl(g, outline, 0, 3, 0, 10, 7, 9)
  cyl(g, dark, 0, -1.8, 0, 9, 3, 8)
  cyl(g, mat('#fff3ce', '', true), 0, -3.36, 0, 6.7, 0.25)
  for (let k = 0; k < 3; k++) {
    const rotor = group(g)
    rotor.rotation.y = (Math.PI * 2 * k) / 3 + 0.2
    const blade = block(rotor, wood('#966849'), radius * 0.54, 0, 0, radius * 0.9, 1.15, 10, 0.53)
    blade.rotation.x = -0.115
  }
}
