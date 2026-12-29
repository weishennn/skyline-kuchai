// Wall, floor and first-person finishes. All structural positions come from the plan in centimetres.
import * as T from 'three'
import { group, block, mat, plane } from './models.js'
import { walls, rects } from './plan.js'

const height = 270
const aluminum = '#494940'
const finish = '#f8f4eb'
const lamps = [
  [88, 138],
  [242, 138],
  [88, 289],
  [242, 289],
  [145, 430],
  [402, 138],
  [534, 138],
  [402, 289],
  [534, 289],
  [402, 581],
  [534, 581],
  [402, 710],
  [534, 710],
  [90, 580],
  [90, 712],
  [250, 580],
  [250, 712],
  [316, 445],
  [523, 445],
  [768, 41],
  [692, 172],
  [844, 172],
  [692, 346],
  [844, 346],
  [692, 520],
  [844, 520],
  [692, 694],
  [844, 694],
  [388, 906],
  [522, 873],
  [674, 873],
  [844, 873],
  [838, 1003],
]

function paintedTexture(w, h, paint) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d'), w, h)
  const texture = new T.CanvasTexture(c)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

// A continuous backdrop avoids a stationary image at the window as the eye moves.
// Distant buildings are illustrative and do not represent the actual outlook.
function skyline(c, w, h) {
  const gradient = c.createLinearGradient(0, 0, 0, h)
  for (const [stop, color] of [
    [0, '#8fbbdc'],
    [0.37, '#cee4f3'],
    [0.5, '#fff4dc'],
    [0.6, '#c0c7ba'],
    [1, '#8e9b8e'],
  ])
    gradient.addColorStop(stop, color)
  c.fillStyle = gradient
  c.fillRect(0, 0, w, h)
  let seed = 234
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let k = 0; k < 3; k++) {
    c.fillStyle = ['#e0e6df', '#cedbd8', '#c0cecd'][k]
    c.beginPath()
    c.moveTo(0, h)
    for (let x = 0; x <= w; x += 2) {
      const a = (2 * Math.PI * x) / w
      c.lineTo(
        x,
        h * 0.47 + k * 19 + Math.sin(12 * a + k * 5) * 10 + Math.sin(37 * a + k * 3) * 3 + rand() * 2,
      )
    }
    c.lineTo(w, h)
    c.fill()
  }
  for (let k = 0; k < 3; k++) {
    for (let x = 0; x < w; ) {
      const width = Math.floor((10 + rand() * 16) * (1 + 0.7 * k))
      const top = Math.floor(h * 0.49 + k * k * 23 + rand() * 52 - (rand() < 0.18 ? 50 : 0))
      c.fillStyle = ['#bccacc', '#a6b9bc', '#9aafaf'][k]
      c.fillRect(x, top, width, h - top)
      c.fillStyle = rand() > 0.4 ? '#f4eadb89' : '#e9e9e197'
      c.fillRect(x, top, width * 0.67, h - top)
      c.fillStyle = '#526c781f'
      for (let i = 2; i < width * 0.63; i += 4 + k) c.fillRect(x + i, top + 2, 2 + k, h - top)
      c.fillStyle = '#fff3db65'
      for (let j = top + 4; j < top + 200; j += 5 + k * 2) c.fillRect(x, j, width, 1)
      x += width + Math.floor(rand() * 8)
    }
  }
  const haze = c.createLinearGradient(0, h * 0.58, 0, h * 0.77)
  haze.addColorStop(0, '#c2cbc000')
  haze.addColorStop(1, '#b5c2b3')
  c.fillStyle = haze
  c.fillRect(0, h * 0.58, w, h)
}

// A single light map for all the pools of light and wall-to-ceiling occlusion.
function ceiling(c) {
  c.translate(0, 1060)
  c.scale(1, -1)
  c.fillStyle = '#ebe7df'
  c.fillRect(0, 0, 940, 1060)
  c.shadowColor = '#5b483832'
  c.shadowBlur = 17
  c.fillStyle = '#d7d1c8'
  for (const { x, z, l, t, v, k } of walls) {
    if (k !== 'rail' && k !== 'edge') c.fillRect(x, z, v ? t : l, v ? l : t)
  }
  c.shadowBlur = 0
  for (const [x, z] of lamps) {
    const glow = c.createRadialGradient(x, z, 4, x, z, 57)
    glow.addColorStop(0, '#fffff3ed')
    glow.addColorStop(0.23, '#fffcefb4')
    glow.addColorStop(1, '#fffcec00')
    c.fillStyle = glow
    c.fillRect(x - 57, z - 57, 114, 114)
  }
}

const materials = new Map()
let limewash
function plaster(y, h) {
  // Align the falloff on lintels and under sills with the neighbouring solid wall.
  const key = y + '/' + h
  if (!materials.has(key)) {
    limewash ??= paintedTexture(512, 512, (c, w, n) => {
      const g = c.createLinearGradient(0, 0, 0, n)
      for (const [a, b] of [
        [0, '#cecac4'],
        [0.045, '#eeeae6'],
        [0.25, '#fffdfa'],
        [0.67, '#fffefd'],
        [0.9, '#f4f0ec'],
        [1, '#c7c4c0'],
      ]) {
        g.addColorStop(a, b)
      }
      c.fillStyle = g
      c.fillRect(0, 0, w, n)
      // Faint mineral texture also breaks up colour banding near the ceiling.
      let seed = 83
      const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
      for (let i = 0; i < 16000; i++) {
        c.fillStyle = i % 2 ? '#8667520b' : '#fffffd14'
        c.fillRect(rand() * w, rand() * n, 1 + rand() * 2, 1 + rand() * 2)
      }
    })
    const texture = limewash.clone()
    texture.offset.y = (y - h / 2) / height
    texture.repeat.y = h / height
    materials.set(key, new T.MeshStandardMaterial({ color: finish, map: texture, roughness: 0.94 }))
  }
  return materials.get(key)
}

// Keep the same GPU instance buffers when a room change rebuilds the editor shell.
const envelopes = new WeakMap()
function envelope(parent, scene) {
  const cached = envelopes.get(scene)
  if (cached) {
    parent.add(cached)
    return
  }
  const p = group(parent)
  const dome = new T.Mesh(
    new T.SphereGeometry(1490, 48, 32),
    new T.MeshBasicMaterial({
      map: paintedTexture(2048, 1024, skyline),
      side: T.BackSide,
      depthWrite: false,
    }),
  )
  dome.position.set(465, 157, 520)
  dome.renderOrder = -5
  const ceilingMat = new T.MeshBasicMaterial({ map: paintedTexture(940, 1060, ceiling) })
  const lampGeometry = new T.CircleGeometry(1, 24)
  p.add(dome)
  const roof = plane(p, ceilingMat, 470, height, 530, 940, 1060)
  roof.rotation.x = Math.PI / 2
  roof.receiveShadow = false
  roof.castShadow = true
  // Two draw calls for the entire downlight array.
  for (const [radius, y, color] of [
    [6.5, 269.85, '#a8a299'],
    [5.7, 269.7, '#fffff9'],
  ]) {
    const lights = new T.InstancedMesh(lampGeometry, mat(color, '', true), lamps.length)
    const transform = new T.Matrix4().makeRotationX(Math.PI / 2).scale(new T.Vector3(radius, radius, 1))
    lamps.forEach(([x, z], j) => lights.setMatrixAt(j, transform.setPosition(x, y, z)))
    lights.instanceMatrix.needsUpdate = true
    p.add(lights)
  }
  const bounce = new T.DirectionalLight(0xe6f0ff, 0.76)
  bounce.position.set(240, 340, -490)
  p.add(bounce)
  envelopes.set(scene, p)
}

function surround(parent, { x, z, l, t, v }) {
  const jamb = group(parent, x + (v ? t : l) / 2, 0, z + (v ? l : t) / 2)
  if (v) jamb.rotation.y = Math.PI / 2
  const oak = mat('#ab8667', 'wood')
  for (const s of [-1, 1]) {
    block(jamb, oak, s * (l / 2 + 0.5), 107.5, 0, 5, 215, t + 3.8)
    block(jamb, '#73563e', s * (l / 2 - 0.8), 107.5, 0, 0.55, 215, t + 4)
  }
  block(jamb, oak, 0, 217.5, 0, l + 6, 5, t + 3.8)
  block(jamb, '#73563e', 0, 216, 0, l + 6, 0.6, t + 4)
}

export function buildInterior(root, { walking = true, styled = false, room = 'all' } = {}) {
  const flatSky = mat('#ffffff', 'sky', true)
  const paint = mat(finish)
  for (const p of root.children) {
    if (p.geometry?.type === 'PlaneGeometry' && p.geometry.parameters.width > 1) floorEdges(p)
    const cut = p.userData.cut
    if (!cut) continue
    cut.high.traverse((m) => {
      if (walking && m.material === flatSky) {
        // Frosted clerestories retain privacy between wet areas and service spaces.
        if (cut.k === 'high') m.material = mat('#e4eee9', '', true, 0.83)
        else m.visible = false
      }
      if (m.material === paint) m.material = plaster(m.position.y, m.scale.y)
    })
    const w = cut.segment
    if (!w || !styled) continue
    if (w.k === 'window' || w.k === 'slider' || (w.k === 'high' && w.ids.includes('third')))
      blind(cut.high, w)
    if (w.k === 'wall' || w.k === 'high') tilePanels(cut.high, w, room)
  }
  if (!walking) return
  const p = group(root)
  envelope(p, root.parent || root)
  for (const wall of walls) if (wall.k === 'entry' || wall.k === 'door') surround(p, wall)
  // Finish the view beyond the open entrance, outside the walkable apartment.
  block(p, '#bfb6a8', 837, 128, 1165, 550, 304, 12)
  block(p, '#d8d1c6', 837, -8.2, 1109, 550, 16, 102)
  block(p, '#c5bdb0', 837, 278.2, 1110, 550, 16, 104)
}

export function balconySlider(parent, segment, styled = false) {
  const { x, z, l, t } = segment
  // Both leaves are parked in the outer quarters. The centre 152 cm stays open.
  const p = group(parent, x + l / 2, 0, z + t / 2)
  if (styled) blind(p, segment)
  block(p, plaster(254, 32), 0, 254, 0, l, 32, t)
  for (const y of [1, 237]) block(p, aluminum, 0, y, 0, l, 2, t)
  for (const s of [-1, 1]) {
    const centre = (s * l * 3) / 8
    for (const dx of [-1, 1]) block(p, aluminum, centre + dx * (l / 8 - 2), 119, 0, 4, 234, 6)
    for (const y of [4, 234]) block(p, aluminum, centre, y, 0, l / 4 - 8, 4, 6)
    block(p, mat('#aac1c5', '', true, 0.19), centre, 119, 0, l / 4 - 8, 226, 1)
    block(p, '#84837b', s * (l / 4 + 2), 102, 5, 1.5, 20, 4, 0.6)
  }
}

// One atlas for the whole apartment. This keeps the floor shading continuous
// across the seams of the L-shaped rooms and clear through every doorway.
const floorMats = new WeakMap()
let edgeMap
function floorEdges(surface) {
  if (!edgeMap) {
    edgeMap = paintedTexture(980, 1130, (c, width, depth) => {
      c.fillStyle = '#fff'
      c.fillRect(0, 0, width, depth)
      c.translate(20, 50)
      c.fillStyle = '#484848'
      for (const [blur, color] of [
        [35, '#000000a8'],
        [10, '#00000096'],
        [3, '#00000085'],
      ]) {
        c.shadowColor = color
        c.shadowBlur = blur
        for (const { x, z, l, t, v, k } of walls) {
          if (k === 'wall' || k === 'window' || k === 'high') c.fillRect(x, z, v ? t : l, v ? l : t)
        }
      }
    })
    edgeMap.colorSpace = T.NoColorSpace
    edgeMap.channel = 1
  }
  const { geometry, material, position } = surface
  const uv = geometry.attributes.uv.clone()
  const vertices = geometry.attributes.position
  for (let i = 0; i < vertices.count; i++)
    uv.setXY(i, (position.x + vertices.getX(i) + 20) / 980, 1 - (position.z - vertices.getY(i) + 50) / 1130)
  geometry.setAttribute('uv1', uv)
  if (!floorMats.has(material)) {
    const floor = material.clone()
    floor.aoMap = edgeMap
    floor.aoMapIntensity = 0.91
    floorMats.set(material, floor)
  }
  surface.material = floorMats.get(material)
}

// Shallow woven shades sit in the recess above eye height. The slider shade
// ends at 218 cm, above both the walker and the sliding panel opening.
function blind(parent, { l, t, k }) {
  const side = k === 'high' ? -1 : 1
  const count = k === 'slider' ? 2 : l > 200 ? 3 : 1
  const materialKey = 'flax'
  if (!materials.has(materialKey)) {
    const map = paintedTexture(512, 128, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, '#89715b')
      g.addColorStop(0.19, '#d1b594')
      g.addColorStop(0.95, '#ebd7b9')
      g.addColorStop(1, '#bf9e76')
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
      for (let y = 0; y < h; y += 3) {
        c.fillStyle = y % 2 ? '#60341966' : '#7447314a'
        c.fillRect(0, y, w, 1)
        c.fillStyle = '#fff7dc66'
        c.fillRect(0, y + 1, w, 1)
      }
      for (let x = 0; x < w; x += 5) {
        c.fillStyle = x % 3 ? '#5b402625' : '#fff3df33'
        c.fillRect(x, 0, 1, h)
      }
    })
    materials.set(materialKey, new T.MeshStandardMaterial({ map, roughness: 0.93, emissive: 0x392919 }))
  }
  const fabric = materials.get(materialKey)
  const oak = mat('#b79370', 'wood')
  const z = side * (t / 2 - (k === 'slider' ? 0.25 : 1))
  block(parent, oak, 0, 235.6, z, l - 0.4, 4.8, 3.2)
  for (let j = 0; j < count; j++) {
    const x = ((j + 0.5) / count - 0.5) * l
    const span = l / count - 1
    const drop = k === 'slider' ? 14 : k === 'high' ? 10 : 19 + (j % 2) * 5
    block(parent, fabric, x, 233.2 - drop / 2, z, span, drop, 0.35)
    block(parent, oak, x, 232.55 - drop, z, span, 1.3, 1.4)
  }
}

// The continuous wall coordinates keep grout lines aligned around windows
// and shared partitions. Each finish faces the wet area only.
function ceramic(length, bottom, top, left, kitchen) {
  const key = kitchen ? 'sage' : 'travertine'
  if (!materials.has(key)) {
    const map = paintedTexture(512, 512, (c, w, h) => {
      const dx = kitchen ? 64 : 256
      const dy = kitchen ? 256 : 128
      let seed = 54871
      const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
      c.fillStyle = kitchen ? '#e1ded3' : '#b5ac9e'
      c.fillRect(0, 0, w, h)
      for (let y = 0; y < h; y += dy)
        for (let x = 0; x < w; x += dx) {
          c.fillStyle = kitchen
            ? 'hsl(100 10% ' + (64 + rand() * 10) + '%)'
            : 'hsl(35 23% ' + (80 + rand() * 4) + '%)'
          c.fillRect(x + 1, y + 1, dx - 1, dy - 1)
          c.fillStyle = '#fff7df66'
          c.fillRect(x + 1, y + 1, dx - 1, 1)
          c.fillRect(x + 1, y + 1, 1, dy - 1)
          c.fillStyle = '#62584a25'
          c.fillRect(x, y + dy - 1, dx, 1)
        }
      for (let n = 0; n < 4500; n++) {
        c.fillStyle = rand() > 0.46 ? '#7757350a' : '#ffffed14'
        c.fillRect(rand() * w, rand() * h, 1 + rand() * 9, rand() * 3)
      }
    })
    map.wrapS = map.wrapT = T.RepeatWrapping
    materials.set(key, new T.MeshStandardMaterial({ map, roughness: kitchen ? 0.45 : 0.78 }))
  }
  const id = [key, length, bottom, top, left].join('/')
  if (!materials.has(id)) {
    const m = materials.get(key).clone()
    m.map = m.map.clone()
    const scale = kitchen ? 60 : 120
    m.map.repeat.set(length / scale, (top - bottom) / scale)
    m.map.offset.set(left / scale, bottom / scale)
    materials.set(id, m)
  }
  return materials.get(id)
}

function tilePanels(parent, { x, z, l, t, v, k, ids }, room) {
  for (const id of ids) {
    if (room !== 'all' && room !== id) continue
    const kitchen = id === 'kitchen'
    if (!kitchen && id !== 'bath' && id !== 'bath2') continue
    for (const [a, b, c, d] of rects(id)) {
      if (kitchen && (v || z !== d)) continue
      const side = v ? (x + t === a ? 1 : x === c ? -1 : 0) : z + t === b ? 1 : z === d ? -1 : 0
      if (!side) continue
      const origin = v ? z : x
      const start = Math.max(origin, v ? b : a)
      const end = Math.min(origin + l, v ? d : c)
      if (end <= start) continue
      const offset = ((start + end) / 2 - origin - l / 2) * (v ? -1 : 1)
      const intervals = kitchen
        ? [[88, 153]]
        : k === 'high'
          ? [
              [11, 156],
              [238, 270],
            ]
          : [[11, 270]]
      for (const [low, high] of intervals) {
        const tile = ceramic(end - start, low, high, side * (v ? -1 : 1) > 0 ? start : -end, kitchen)
        const face = plane(
          parent,
          tile,
          offset,
          (low + high) / 2,
          side * (t / 2 + 0.05),
          end - start,
          high - low,
        )
        face.rotation.set(0, side > 0 ? 0 : Math.PI, 0)
      }
    }
  }
}
