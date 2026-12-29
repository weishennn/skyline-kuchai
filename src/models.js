import * as T from 'three'
import { potPlant } from './styling.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
const geom = new Map(),
  mats = new Map(),
  maps = {}
const cached = (k, create) => {
  if (!geom.has(k)) geom.set(k, create())
  return geom.get(k)
}
export const group = (p, x = 0, y = 0, z = 0) => {
  const g = new T.Group()
  g.position.set(x, y, z)
  p.add(g)
  return g
}
function texture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  draw(ctx, w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  t.wrapS = t.wrapT = T.RepeatWrapping
  return t
}
let seed = 375
const rand = () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
function grain(c, w, h, amount) {
  const a = c.getImageData(0, 0, w, h)
  for (let i = 0; i < a.data.length; i += 4) {
    const n = (rand() - 0.5) * amount
    for (let j = 0; j < 3; j++) a.data[i + j] += n
  }
  c.putImageData(a, 0, 0)
}
function streaks(c, w, h, n) {
  for (let i = 0; i < n; i++) {
    const x = rand() * w,
      y = rand() * h,
      l = rand() * w * 0.63
    c.strokeStyle =
      rand() > 0.42 ? 'rgba(70,33,8,' + rand() * 0.115 + ')' : 'rgba(255,255,240,' + rand() * 0.28 + ')'
    c.lineWidth = rand() * 1.8 + 0.18
    c.beginPath()
    c.moveTo(x, y)
    c.bezierCurveTo(x + l * 0.3, y + rand() * 4, x + l * 0.57, y - rand() * 4, x + l, y)
    c.stroke()
  }
}
function map(type) {
  if (!type) return null
  if (maps[type]) return maps[type]
  let t
  if (type === 'oak' || type === 'deck')
    t = texture(1024, 1024, (c, w, h) => {
      for (let y = 0; y < h; y += 64) {
        for (let x = Math.round(rand() * -560); x < w; ) {
          const l = type === 'deck' ? 1100 : Math.floor(355 + rand() * 260)
          c.fillStyle = 'hsl(' + (29 + rand() * 5) + ' 42% ' + (65 + rand() * 10) + '%)'
          c.fillRect(x, y, l, 64)
          c.fillStyle = '#714a283b'
          c.fillRect(x, y, l, type === 'deck' ? 4 : 1.4)
          c.fillRect(x, y, 1.8, 64)
          c.fillStyle = '#ffffff50'
          c.fillRect(x, y + 1, l, 1)
          x += l
        }
      }
      streaks(c, w, h, 6700)
      grain(c, w, h, 11)
    })
  if (type === 'tile' || type === 'stone')
    t = texture(1024, 1024, (c, w, h) => {
      c.fillStyle = type === 'tile' ? '#bbb6ae' : '#e6dfd2'
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < 2600; i++) {
        c.fillStyle = rand() > 0.45 ? '#88716007' : '#ffffff0a'
        c.beginPath()
        c.arc(rand() * w, rand() * h, rand() * 12, 0, 7)
        c.fill()
      }
      let s = type === 'tile' ? 128 : 256
      c.strokeStyle = '#837d7288'
      c.lineWidth = 2
      for (let x = 0; x < w; x += s) for (let z = 0; z < h; z += s) c.strokeRect(x + 0.5, z + 0.5, s, s)
      grain(c, w, h, 8)
    })
  if (type === 'wood' || type === 'fabric')
    t = texture(512, 512, (c, w, h) => {
      c.fillStyle = '#fdfaf5'
      c.fillRect(0, 0, w, h)
      if (type === 'wood') {
        streaks(c, w, h, 4900)
        grain(c, w, h, 12)
      } else {
        grain(c, w, h, 44)
        c.fillStyle = '#60483a10'
        for (let i = 0; i < w; i += 3) {
          c.fillRect(i, 0, 1, h)
          c.fillRect(0, i, w, 1)
        }
      }
    })
  if (type === 'twill')
    t = texture(256, 256, (c, w, h) => {
      c.fillStyle = '#f9f7f4'
      c.fillRect(0, 0, w, h)
      for (let y = 0; y < h; y += 3) {
        c.fillStyle = 'rgba(95,62,43,' + (0.02 + rand() * 0.07) + ')'
        c.fillRect(0, y, w, 0.9)
        c.fillRect(y, 0, 0.9, h)
        for (let x = 0; x < w; x += 6) {
          c.fillStyle = rand() > 0.36 ? '#fff9eb6a' : '#674b3822'
          c.fillRect(x + (y % 6), y, 2, 1.7)
        }
      }
      grain(c, w, h, 36)
    })
  if (type === 'throw')
    t = texture(256, 512, (c, w, h) => {
      c.fillStyle = '#faf7ee'
      c.fillRect(0, 0, w, h)
      for (let y = 0; y < h; y += 4) {
        c.fillStyle = '#3a301510'
        c.fillRect(0, y, w, 1.6)
      }
      for (const y of [40, 56, 450, 465]) {
        c.fillStyle = '#6b4c3666'
        c.fillRect(0, y, w, 7)
      }
      grain(c, w, h, 41)
    })
  if (type === 'tvArt')
    t = texture(1024, 576, (c, w, h) => {
      // A quiet coastal landscape for the optional art display.
      const sky = c.createLinearGradient(0, 0, 0, h)
      sky.addColorStop(0, '#819ea6')
      sky.addColorStop(0.45, '#edd9b7')
      sky.addColorStop(0.61, '#daa16e')
      sky.addColorStop(1, '#3d585c')
      c.fillStyle = sky
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#fff4c5'
      c.beginPath()
      c.arc(676, 202, 66, 0, Math.PI * 2)
      c.fill()
      const water = 353
      for (const [j, tone] of ['#bc9576', '#8b8b74', '#537576', '#2d5054'].entries()) {
        c.fillStyle = tone
        c.beginPath()
        c.moveTo(0, water)
        for (let x = 0; x <= w; x += 2) {
          const coast = x / w,
            slope = j % 2 ? coast : 1 - coast
          const y =
            water +
            (j - 1) * 37 -
            175 * slope +
            Math.sin(x * 0.012 + j * 4) * 13 +
            Math.sin(x * 0.03 - j) * 6 +
            rand() * 2
          c.lineTo(x, Math.min(water, y))
        }
        c.lineTo(w, water)
        c.fill()
      }
      for (let i = 0; i < 1200; i++) {
        const y = rand() * (h - water),
          x = rand() * w
        c.fillStyle =
          Math.abs(x - 676) < 40 + y * 0.3 ? '#fff0c777' : rand() < 0.5 ? '#c5d6c528' : '#202d3126'
        c.fillRect(x, water + y, 3 + rand() * (18 + y * 0.12), 1.25)
      }
      grain(c, w, h, 8)
    })
  if (type === 'screen' || type === 'sky')
    t = texture(768, 512, (c, w, h) => {
      const bg = type === 'sky',
        grad = c.createLinearGradient(0, 0, 0, h)
      grad.addColorStop(0, bg ? '#bed4e4' : '#4c626a')
      grad.addColorStop(0.64, bg ? '#fff6e3' : '#e9ac79')
      grad.addColorStop(1, bg ? '#e4e6dc' : '#423431')
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#fff5d6'
      c.beginPath()
      c.arc(502, 228, 43, 0, 7)
      c.fill()
      for (let j = 0; j < 5; j++) {
        c.fillStyle = bg
          ? ['#dee2dd', '#d1d9d6', '#becdc9', '#b5c3bd', '#aab9b3'][j]
          : ['#c98d69', '#b06c4e', '#784433', '#45342f', '#262526'][j]
        c.beginPath()
        c.moveTo(0, h)
        for (let x = 0; x <= w; x += 3)
          c.lineTo(
            x,
            (bg ? 344 : 265) +
              j * 46 +
              Math.sin(j * 8 + x / 130) * 45 +
              Math.sin(x / 40 - j) * 12 +
              rand() * 6,
          )
        c.lineTo(w, h)
        c.fill()
      }
      if (bg)
        for (let x = 0; x < w; ) {
          let s = 16 + rand() * 44,
            y = 350 + rand() * 135
          c.fillStyle = rand() > 0.4 ? '#a7b4b6' : '#cbd2ce'
          c.fillRect(x, y, s, h - y)
          c.fillStyle = '#fff9f552'
          for (let a = x + 3; a < x + s - 3; a += 6) c.fillRect(a, y + 3, 3, h - y)
          x += s + rand() * 11
        }
    })
  if (type === 'shadow')
    t = texture(128, 128, (c, w, h) => {
      for (let i = 0; i < 18; i++) {
        c.filter = 'blur(' + (i + 1) * 0.77 + 'px)'
        c.fillStyle = '#301e120d'
        c.fillRect(20, 20, 88, 88)
      }
    })
  maps[type] = t
  return t
}
export function mat(color, tex = '', unlit = false, opacity = 1) {
  const id = color + tex + unlit + opacity
  if (!mats.has(id)) {
    const params = { color, map: map(tex), transparent: opacity < 1, opacity, depthWrite: opacity === 1 }
    const m = unlit
      ? new T.MeshBasicMaterial(params)
      : new T.MeshStandardMaterial({ ...params, roughness: 0.81 })
    mats.set(id, m)
  }
  return mats.get(id)
}
const cube = new T.BoxGeometry(1, 1, 1)
export function mesh(p, geo, color, x, y, z) {
  const m = new T.Mesh(geo, typeof color === 'string' ? mat(color) : color)
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = !m.material.transparent
  p.add(m)
  return m
}
export function block(p, c, x, y, z, w, h, d, rad = 0) {
  const geo = rad ? cached([w, h, d, rad].join(','), () => new RoundedBoxGeometry(w, h, d, 2, rad)) : cube
  const m = mesh(p, geo, c, x, y, z)
  if (!rad) m.scale.set(w, h, d)
  return m
}
export function cyl(p, c, x, y, z, r, h, b = r) {
  return mesh(
    p,
    cached('cy' + [r, h, b], () => new T.CylinderGeometry(r, b, h, 24)),
    c,
    x,
    y,
    z,
  )
}
function orb(p, c, x, y, z, w, h, d) {
  const m = mesh(
    p,
    cached('o', () => new T.SphereGeometry(0.5, 24, 16)),
    c,
    x,
    y,
    z,
  )
  m.scale.set(w, h, d)
  return m
}
export function plane(p, c, x, y, z, w, d) {
  const m = mesh(
    p,
    cached('plane', () => new T.PlaneGeometry(1, 1)),
    c,
    x,
    y,
    z,
  )
  m.rotation.x = -Math.PI / 2
  m.scale.set(w, d, 1)
  m.castShadow = false
  return m
}
export function shade(p, x, y, z, w, d, alpha = 0.55) {
  const m = plane(p, mat('#ffffff', 'shadow', true, alpha), x, y, z, w * 1.42, d * 1.42)
  m.renderOrder = 1
  return m
}
export function floor(p, type, x, z, w, d) {
  const g = new T.PlaneGeometry(w, d),
    uv = g.attributes.uv
  const scale = type === 'tile' ? 240 : type === 'stone' ? 240 : 240
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (x + w * (uv.getX(i) - 0.5)) / scale, (-z + d * (uv.getY(i) - 0.5)) / scale)
  const m = mesh(p, g, mat(type === 'deck' ? '#c7b49e' : '#ffffff', type), x, 0, z)
  m.castShadow = false
  m.rotation.x = -Math.PI / 2
}
export function windowScene(p, w, h, y, t, slider) {
  const n = slider ? 4 : w > 200 ? 3 : 2
  const frame = '#494940'
  block(p, '#eeeae2', 0, y, 0, w, 4, t + 5)
  for (let j = 0; j <= n; j++) block(p, frame, (j / n - 0.5) * w, y + h / 2, 0, 3, h, 5)
  for (let a of [1, h - 1]) block(p, frame, 0, y + a, 0, w, 3, 5)
  if (!slider && h > 120) block(p, frame, 0, y + 43, 0, w, 2, 4)
  const sky = plane(p, mat('#ffffff', 'sky', true), 0, y + h / 2, -t / 2 + 0.1, w, h)
  sky.rotation.x = 0
  sky.receiveShadow = false
  for (let j = 0; j < n; j++) block(p, '#888982', w * ((j + 0.92) / n - 0.5), y + h / 2, 3, 1.4, 10, 2, 0.45)
}
// Rounded, subtly uneven cloth surfaces keep the footprint accurate.
function linen(p, color, x, y, z, w, h, d, r, amount = 1) {
  const k = 'cloth' + [w, h, d, r, amount]
  const geo = cached(k, () => {
    const g = new RoundedBoxGeometry(w, h, d, 9, r),
      v = g.attributes.position
    for (let j = 0; j < v.count; j++) {
      const a = v.getX(j),
        b = v.getY(j),
        c = v.getZ(j),
        f = Math.min(1, Math.max(0, b / h + 0.5))
      const ridge =
        Math.sin(a * 0.26 + c * 0.06) * 0.55 +
        Math.sin(c * 0.28 + a * 0.07) * 0.32 +
        Math.sin(c * 0.12 + a * 0.13) * 0.64
      v.setY(j, b + amount * f * (ridge + Math.cos((a / w) * 3) * Math.cos((c / d) * 3) * h * 0.16))
    }
    g.computeVertexNormals()
    return g
  })
  return mesh(p, geo, mat(color, 'fabric'), x, y, z)
}
const ink = '#222226',
  steel = '#9ba1a0',
  white = '#faf8f1'
function cover(p, throwBlanket, accent) {
  const geo = cached('cover' + throwBlanket, () => {
    const g = new T.PlaneGeometry(1, 1, 86, 76),
      vs = g.attributes.position
    for (let n = 0; n < vs.count; n++) {
      const u = vs.getX(n) * 2,
        v = -vs.getY(n) * 2
      const a = 1 - Math.abs(u),
        b = 1 - Math.abs(v)
      const ripple =
        0.38 * Math.sin(u * 17 + v * 4) + 0.31 * Math.sin(v * 16 + u * 6) + 0.26 * Math.sin(u * 35 - v * 3)
      const tuck = Math.max(0, 1 - a * 4) * Math.pow(Math.max(0, Math.sin(21 * v + u * 4)), 6)
      const hem = 1 - Math.min(1, Math.max(0, a * 19)),
        hang = 1 - Math.min(1, Math.max(0, b * 23))
      let x = u * 95,
        y = 63 + ripple * 1.4 + 1.65 * Math.cos(u * 3) * Math.cos(v * 2) - tuck * 2.7 - hem * hem * 8,
        z = v * 78 + 25
      if (throwBlanket) {
        z = 61 + 30 * v + 2 * Math.sin(4 * u) + Math.sin(10 * u) * 0.65
        x = u * 96.5
        y = 67 + ripple * 1.5 + Math.sin(v * 12 + u) * 0.65 - hem * hem * 23 - hang - 0.8 * tuck
      } else y -= hang * hang * 5
      vs.setXYZ(n, x, y, z)
    }
    g.computeVertexNormals()
    return g
  })
  const m = throwBlanket ? mat(accent, 'throw') : mat('#eee8db', 'fabric')
  mesh(p, geo, m, 0, 0, 0)
}
function bed(p, c, room) {
  const accent = { second: '#8a9e9e', third: '#bb8068' }[room] || '#7c8974'
  const wood = mat(c, 'wood')
  block(p, wood, 0, 20, 1, 195, 36, 208, 1)
  block(p, ink, 0, 2, 0, 187, 4, 198)
  block(p, wood, 0, 50, -102, 195, 100, 6, 1)
  block(p, mat('#f2e9da', 'fabric'), 0, 45, 1, 180, 23, 200, 6)
  linen(p, '#e7e0d3', 0, 55, 24, 189, 13, 158, 6, 0.6)
  cover(p, false)
  linen(p, '#f7f2e8', 0, 65.5, -39, 189, 8, 34, 4, 1.5)
  for (const s of [-1, 1]) {
    let a = linen(p, '#f4eee4', s * 45, 72, -80, 83, 27, 44, 13)
    a.rotation.x = 0.67
    a.rotation.y = s * 0.04
    a = linen(p, '#c4b8a3', s * 42, 74, -59, 71, 21, 39, 10)
    a.rotation.x = 0.6
    a.rotation.y = s * 0.04
  }
  linen(p, accent, 0, 78, -43, 67, 15, 25, 7).rotation.x = 0.37
  cover(p, true, accent)
}
function wardrobe(p, c, slim) {
  if (slim) {
    // Two overlapping sliding panels keep the narrow bedside aisle clear.
    const timber = mat(c, 'wood')
    block(p, '#493a30', 0, 4, 0, 185, 8, 55, 1)
    block(p, timber, 0, 121.2, -2.5, 200, 230.4, 61, 1)
    block(p, '#584133', 0, 120, 28, 195, 226, 1.3)
    for (const s of [-1, 1]) {
      const z = s === 1 ? 31.35 : 29.55
      block(p, s === 1 ? timber : mat('#d7cbb4', 'wood'), s * 48, 120, z, 98, 224, 1.7, 0.5)
      block(p, '#745741', s * 78, 117, z + 1.05, 7, 32, 0.5, 0.24)
      block(p, '#b69665', s * 78, 117, z + 1.4, 3, 29, 0.4, 0.18)
    }
    return
  }
  block(p, '#302e2d', 0, 118.2, -2.5, 200, 236.4, 61)
  for (let j = 0; j < 2; j++) {
    let g = group(p, j ? 49.7 : -49.7, 0, j ? 31.15 : 29)
    block(g, ink, 0, 118, 0, 100, 234, 2)
    for (let k = 0; k < 4; k++) block(g, mat(c, 'wood'), 0, 32 + k * 57.5, 1, 96, 55.7, 1.1)
    for (let s of [-1, 1]) block(g, '#18181a', 48 * s, 118, 1, 1.6, 230, 1.7)
  }
}
function workstation(p, c, decor, item) {
  block(p, c, 0, 72.2, 0, 160, 3.6, 80, 1.4)
  block(p, '#323236', 0, 66, 0, 140, 6, 9)
  for (let s of [-1, 1]) {
    block(p, c, s * 67, 2, 0, 9, 4, 69, 1)
    block(p, c, s * 67, 20, 0, 8, 36, 9, 1)
    block(p, '#38383a', s * 67, 51, 0, 6.8, 37, 7.8)
  }
  block(p, '#18181a', 53, 69.5, 37.5, 10, 2, 5)
  if (!decor) return
  const offset = item.room === 'second' && item.r === 0 ? -20 : 0
  const g = group(p, offset, 74, 0)
  sprig(p, offset ? 60 : -66, 74, -23, 0.48)
  block(g, '#39393b', 0, 1, -20, 26, 2, 16, 1)
  block(g, ink, 0, 17, -24, 5, 32, 4)
  block(g, '#141416', 0, 30, -20, 70, 40, 3, 1.2)
  block(g, mat('#ffffff', 'screen', true), 0, 30.5, -18.42, 68, 37, 0.14)
  block(g, '#454449', 3, 0.38, 13, 81, 0.7, 32, 0.3)
  block(g, '#18191c', -5, 1.4, 14, 42, 2, 15, 1)
  const keys = cached('keyboard', () => {
    const key = new T.BoxGeometry(2.3, 0.7, 2)
    return mergeGeometries(
      Array.from({ length: 69 }, (_, j) =>
        key.clone().translate(((j + 1) % 14) * 2.8 - 23, 2.7, 9 + Math.floor((j + 1) / 14) * 2.5),
      ),
    )
  })
  mesh(g, keys, '#525156', 0, 0, 0)
  block(g, '#b56346', -23, 2.7, 9, 2.3, 0.7, 2)
  orb(g, '#19191c', 25, 2, 14, 7, 4, 11)
  for (let s of [-1, 1]) {
    block(g, ink, s * 46, 8, -20, 10, 16, 10, 1.5)
    cyl(g, '#464548', s * 46, 7, -14.9, 3.6, 1).rotation.x = Math.PI / 2
  }
}
function titan(p, c, small) {
  const trim = '#454448',
    red = '#b45740'
  cyl(p, ink, 0, 23, 0, 4, 36)
  for (let j = 0; j < 5; j++) {
    const g = group(p)
    g.rotation.y = j * Math.PI * 0.4
    block(g, ink, 0, 11, 16, 5, 4, 31, 1.5).rotation.x = 0.13
    cyl(g, '#191919', 0, 4, 30, 4, 5).rotation.z = Math.PI / 2
  }
  block(p, c, 0, 45, 1, small ? 53 : 56, 11, 49, 5)
  const back = group(p, 0, 48, -21)
  back.rotation.x = -0.085
  block(back, c, 0, 41, 0, 41, 84, 12, 6)
  block(back, '#313135', 0, 63, -6, 33, 29, 2, 1)
  for (const sign of [-1, 1]) {
    block(back, '#865044', sign * 3, 68, -7.3, 1.1, 10, 1).rotation.z = -sign * 0.53
    block(back, '#524b48', sign * 16, 42, -6.3, 0.85, 53, 0.7).rotation.z = -sign * 0.055
  }
  for (let s of [-1, 1]) {
    block(back, c, s * 20, 38, 4, 10, 62, 13, 4.8).rotation.z = -s * 0.12
    block(back, trim, s * 16, 44, 10, 0.65, 46, 0.6).rotation.z = -s * 0.1
    block(p, c, s * 24, 50, 1, 7, 9, 46, 3)
    block(p, ink, s * 29, 53, 1, 4, 20, 6, 1.5)
    block(p, trim, s * 29, 64, 3, 10, 4, 27, 1.8)
  }
  block(back, '#303033', 0, 67, 9, 34, 16, 11, 5)
  for (let s of [-1, 1]) block(back, red, 2 * s, 69, 14.7, 0.95, 7, 1).rotation.z = s * 0.55
}
function cabinet(p, c, decor) {
  const wood = mat(c, 'wood')
  block(p, wood, 0, 75, -17, 120, 147, 2)
  block(p, '#574434', 0, 3.5, 0, 114, 7, 32, 0.6)
  for (let j = 0; j < 5; j++) block(p, wood, 0, 8 + j * 35, 0, 121, 3, 37)
  for (let s of [-1, 0, 1]) block(p, wood, s * 58, 76, 0, 3, 147, 36)
  block(p, wood, 0, 150, 0, 121, 4, 37)
  for (let j = 0; j < 3; j++) {
    const a = group(p, (j - 1) * 39, 0, 15)
    block(a, mat('#6b827f', '', false, 0.24), 0, 77, 0, 35, 132, 1)
    for (let s of [-1, 1]) block(a, wood, s * 17, 77, 0, 4, 137, 3)
    for (let t of [10, 143]) block(a, wood, 0, t, 0, 38, 5, 3)
    cyl(a, '#a48960', 13, 77, 2, 1.3, 3).rotation.x = Math.PI / 2
  }
  if (!decor) return
  const spines = ['#636e5f', '#b29776', '#cbb99b', '#aa735b', '#f3e5c8', '#646668']
  for (const [i, color] of spines.entries()) {
    const h = 21 + ((i * 7) % 10),
      x = -51 + i * 4.2
    block(p, color, x, 44.5 + h / 2, 0, 4, h, 19, 0.25)
    block(p, '#e2ca92', x, 48.5, 9.6, 3, 0.5, 0.25)
  }
  for (let i = 0; i < 3; i++) block(p, spines[4 - i], -20, 81.5 + i * 4, 2, 24 - i * 0.5, 3.9, 21, 0.2)
  pottery(p, '#c9b190', 36, 114.5, 0, [
    [0, 0],
    [6, 0],
    [10, 9],
    [9, 14],
    [4, 19],
    [4, 23],
    [3.5, 23],
    [3.5, 16],
    [0, 14],
  ])
  pottery(p, '#67816c', 20, 114.5, 4, [
    [0, 0],
    [4, 0],
    [6, 6],
    [4, 10],
    [2, 11],
    [2, 15],
    [1.5, 15],
    [0, 12],
  ])
}
function tap(g, z) {
  cyl(g, steel, 0, 12, z, 1.8, 24)
  const m = mesh(
    g,
    cached('tap', () => new T.TorusGeometry(8, 1.4, 8, 18, Math.PI)),
    steel,
    0,
    24,
    z + 8,
  )
  m.rotation.y = Math.PI / 2
  cyl(g, steel, 0, 22, z + 16, 1.5, 5)
}
// Puffed rectangular pads. Project a subdivided box onto a smooth
// superellipsoid so the loft stays within the measured dimensions.
function cushionGeometry(power) {
  return cached('puff' + power, () => {
    const g = new T.BoxGeometry(2, 2, 2, 12, 12, 12)
    const v = g.attributes.position,
      n = g.attributes.normal
    const normal = new T.Vector3()
    const slope = (k) => Math.sign(k) * Math.pow(Math.abs(k), power - 1)
    for (let j = 0; j < v.count; j++) {
      const a = v.getX(j),
        b = v.getY(j),
        c = v.getZ(j)
      const factor = (Math.abs(a) ** power + Math.abs(b) ** power + Math.abs(c) ** power) ** (-1 / power)
      v.setXYZ(j, a * factor, b * factor, c * factor)
      normal.set(slope(a), slope(b), slope(c)).normalize()
      n.setXYZ(j, normal.x, normal.y, normal.z)
    }
    return g
  })
}
function cushion(p, color, x, y, z, w, h, d, power = 6) {
  const m = mesh(p, cushionGeometry(power), mat(color, 'twill'), x, y, z)
  m.scale.set(w / 2, h / 2, d / 2)
  return m
}

// Tapered furniture legs and stems with explicit end positions.
function spindle(p, color, from, to, top, base = top) {
  const a = new T.Vector3(...from),
    b = new T.Vector3(...to)
  const middle = a.clone().lerp(b, 0.5)
  const m = cyl(p, color, middle.x, middle.y, middle.z, top, a.distanceTo(b), base)
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize())
  return m
}
function feet(p, wood, x, z, h, r, spread = 1.5) {
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const u = i * (x + spread),
        v = j * (z + spread)
      const rise = (r * 0.71 * Math.SQRT2 * spread) / (h - 1)
      spindle(p, wood, [u, rise, v], [i * x, h, j * z], r, r * 0.71)
      cyl(p, '#594739', u, 0.32, v, r * 0.67, 0.64)
      shade(p, u, 0.27, v, 9, 9, 0.48)
    }
}
function drape(p) {
  // Knit laid on the right cushion, falling over the upholstered front.
  const cloth = cached('sofaThrow', () => {
    const g = new T.PlaneGeometry(1, 1, 36, 44),
      v = g.attributes.position
    for (let n = 0; n < v.count; n++) {
      const u = v.getX(n) * 2,
        t = 0.5 - v.getY(n)
      const folds = 0.55 * Math.sin(13 * u + t * 3) + 0.25 * Math.sin(25 * u - 8 * t) + 0.33 * Math.cos(5 * u)
      const s = t * 79
      let y = 49.1 + folds + 0.4 * Math.cos(s / 12),
        z = -9 + s
      if (s > 43) {
        const theta = Math.min(Math.PI / 2, (s - 43) / 9)
        y =
          39.7 +
          (9 + folds) * Math.cos(theta) ** 0.55 -
          Math.max(0, s - 43 - (9 * Math.PI) / 2) +
          1.2 * Math.sin(6 * u) * t ** 8
        z = 34 + (9.9 + folds * 0.7) * Math.sin(theta) ** 0.55
      }
      v.setXYZ(n, 55 + 20 * u + 2 * Math.cos(t * 3.5 + u * 0.27), y, z)
    }
    g.computeVertexNormals()
    return g
  })
  const clothMaterial = mat('#c69a76', 'throw')
  clothMaterial.side = T.DoubleSide
  mesh(p, cloth, clothMaterial, 0, 0, 0)
}
function couch(p, c, decor) {
  const upholstery = mat(c, 'twill'),
    wood = mat('#856249', 'wood')
  feet(p, wood, 91, 31, 12, 3.6, 2.1)
  block(p, wood, 0, 10, 0, 197, 4, 76, 1.6)
  block(p, upholstery, 0, 21, -1, 214, 21, 86, 4)
  block(p, upholstery, 0, 48, -37, 188, 46, 16, 5)
  for (const side of [-1, 1]) {
    block(p, upholstery, side * 98.5, 38, 0, 18, 54, 90, 6)
    cushion(p, c, side * 98.5, 62, 0, 18, 9, 88, 5)
  }
  for (const j of [-1, 0, 1]) {
    const x = j * 59.5
    cushion(p, c, x, 39, 10, 59.3, 17, 66, 7.5)
    const back = cushion(p, c, x, 61.75, -24, 59.3, 43.5, 22, 5)
    back.rotation.x = -0.16
  }
  if (!decor) return
  drape(p)
  const accent = (x, y, z, w, h, d, col, angle) => {
    const m = cushion(p, col, x, y, z, w, h, d, 3.1)
    m.rotation.set(-0.35, -Math.sign(x) * 0.2, angle)
  }
  accent(-67, 63, -3, 39, 39, 15, '#81917b', 0.21)
  accent(-46, 57, 7, 33, 24, 13, '#b76e50', -0.14)
  accent(68, 62, -3, 38, 38, 14, '#efe1c8', -0.24)
  accent(47, 55, 9, 40, 21, 13, '#7a8974', 0.08)
}
// Turned stoneware. All dimensions are centimetres from the supporting surface.
function pottery(p, color, x, y, z, profile) {
  const shape = cached(
    'lathe' + profile,
    () =>
      new T.LatheGeometry(
        profile.map(([u, v]) => new T.Vector2(u, v)),
        36,
      ),
  )
  return mesh(p, shape, color, x, y, z)
}
function sprig(p, x, y, z, scale = 1) {
  const g = group(p, x, y, z)
  g.scale.setScalar(scale)
  pottery(g, '#d7c7af', 0, 0, 0, [
    [0, 0],
    [5, 0],
    [6, 0.7],
    [7, 5],
    [6.8, 10],
    [4, 14],
    [3.1, 15],
    [3.1, 18],
    [2.6, 18],
    [2.6, 15],
    [0, 14],
  ])
  cyl(g, '#665343', 0, 17.1, 0, 2.6, 0.4)
  const stems = [
    [-11, 36, 4],
    [5, 44, 1],
    [12, 32, -5],
    [-3, 39, -6],
  ]
  for (const tip of stems) spindle(g, '#6c7050', [0, 16, 0], tip, 0.17, 0.27)
  for (const [hue, col] of ['#798565', '#556747', '#9ca077'].entries()) {
    const foliage = cached('leaves' + hue, () => {
      const leaves = []
      const base = new T.SphereGeometry(0.5, 10, 8).scale(3.6, 7, 0.75)
      for (const [i, [u, v, d]] of stems.entries()) {
        for (let j = 0; j < 5; j++) {
          if ((i + j) % 3 !== hue) continue
          const side = j % 2 ? 1 : -1,
            t = 0.28 + j * 0.18
          leaves.push(
            base
              .clone()
              .rotateZ(-side * 0.87)
              .rotateY(0.35 * i)
              .rotateX(i * 0.38)
              .translate(u * t + side * 2, 16 + t * (v - 16) + 1.6, d * t),
          )
        }
      }
      return mergeGeometries(leaves)
    })
    mesh(g, foliage, col, 0, 0, 0)
  }
}
function dinner(p, c, decor) {
  const oak = mat(c, 'wood')
  feet(p, oak, 68, 31, 72, 3.7, 4.6)
  block(p, oak, 0, 68.5, 0, 140, 6, 66, 1.8)
  block(p, oak, 0, 73.1, 0, 160, 3.8, 85, 1.8)
  if (!decor) return
  const top = group(p, 0, 75, 0)
  sprig(top, 0, 0, 0, 0.84)
  shade(top, 0, 0.11, 0, 16, 13, 0.43)
  for (const s of [-1, 1])
    for (const x of [-40, 40]) {
      const g = group(top, x, 0, s * 23)
      if (s === -1) g.rotation.y = Math.PI
      cyl(g, mat('#cfb792', 'twill'), 0, 0.15, 0, 17.6, 0.3)
      pottery(g, '#f3ede3', 0, 0.3, 0, [
        [0, 0],
        [8, 0],
        [11.7, 1.4],
        [11.7, 1.8],
        [8, 0.65],
        [0, 0.65],
      ])
      pottery(g, '#d9d5bd', 0, 1, 0, [
        [0, 0],
        [4, 0],
        [6.7, 3],
        [6.9, 4],
        [6.5, 4],
        [6, 3.2],
        [3.5, 0.65],
        [0, 0.65],
      ])
      block(g, mat('#889174', 'fabric'), -15.1, 0.6, 0, 5.2, 0.6, 19, 0.27)
      block(g, steel, 14, 0.54, 0, 1, 0.48, 19, 0.23)
      block(g, steel, -15.1, 1.15, 0, 0.93, 0.5, 17, 0.2)
      orb(g, steel, -15.1, 1.12, -8.7, 2.9, 0.5, 5)
      cyl(g, '#c0c9bd', 15, 3.9, -16, 3.2, 7.8, 2.6)
      cyl(g, '#6b786d', 15, 7.81, -16, 2.8, 0.08)
    }
}
function diningSeat(p, c) {
  const wood = mat('#95684a', 'wood')
  feet(p, wood, 17, 16, 42, 2.2, 2.7)
  block(p, wood, 0, 40, 0, 44, 4, 45, 1.9)
  cushion(p, c, 0, 44, 1.5, 48, 9, 48, 5.2)
  // Wrap the upholstered back around the sitter with a gentle horizontal bow.
  const back = cached('chair-back', () => {
    const geo = cushionGeometry(6).clone().scale(24, 18, 3.5)
    const a = geo.attributes.position
    for (let i = 0; i < a.count; i++) {
      const u = a.getX(i) / 24
      a.setZ(i, a.getZ(i) + u * u * 9 - a.getY(i) * 0.045)
    }
    geo.computeVertexNormals()
    return geo
  })
  mesh(p, back, mat(c, 'twill'), 0, 64, -21.4)
}
function vanity(p, c) {
  const wood = mat(c, 'wood')
  feet(p, wood, 26, 11, 68, 2.1, 1.65)
  block(p, wood, 0, 73.65, 0, 65, 2.7, 35, 0.65)
  block(p, wood, 0, 68.25, -1, 60, 8.3, 30, 1)
  block(p, wood, 0, 68.25, 14.4, 56.5, 7.6, 1.8, 0.55)
  cyl(p, '#a7895d', 0, 68, 16, 1.05, 2).rotation.x = Math.PI / 2
}
function stool(p, c) {
  const oak = mat('#9f7955', 'wood')
  for (let j = 0; j < 3; j++) {
    const a = (j * 2 * Math.PI) / 3
    spindle(
      p,
      oak,
      [14 * Math.cos(a), 0.2, 14 * Math.sin(a)],
      [10 * Math.cos(a), 36, 10 * Math.sin(a)],
      2,
      1.5,
    )
  }
  cyl(p, oak, 0, 35, 0, 15.5, 3)
  cyl(p, mat(c, 'twill'), 0, 39.6, 0, 16.5, 7.6)
  cyl(p, mat(c, 'twill'), 0, 43.4, 0, 15.9, 1.2, 16.45)
}
function tvUnit(p, c, decor) {
  const walnut = mat(c, 'wood')
  block(p, '#473a2f', 0, 4, 0, 164, 8, 31, 1)
  block(p, walnut, 0, 9.15, 0, 180, 2.3, 38, 0.65)
  block(p, walnut, 0, 48.85, 0, 180, 2.3, 38, 0.65)
  block(p, mat('#584431', 'wood'), 0, 28.5, -17.5, 178, 37, 2)
  for (const x of [-88, -30, 30, 88]) block(p, walnut, x, 29, 0, 2, 38, 36, 0.45)
  block(p, walnut, 0, 28.5, 0, 60, 2, 36, 0.55)
  // Repeated solid flutes share a single draw call across both doors.
  const slats = cached('fluted-front', () => {
    const flute = new RoundedBoxGeometry(2.4, 36, 1.65, 1, 0.62)
    return mergeGeometries(
      Array.from({ length: 42 }, (_, j) =>
        flute.clone().translate((j < 21 ? -1 : 1) * (32 + (j % 21) * 2.7), 29, 18.15),
      ),
    )
  })
  for (const s of [-1, 1]) block(p, mat('#573e31', 'wood'), s * 59, 29, 16.6, 58, 37, 1.4)
  mesh(p, slats, walnut, 0, 0, 0)
  block(p, '#292826', 0, 33.5, 1, 43, 8, 28, 0.7)
  block(p, '#464644', 0, 35.8, 15.02, 38, 1.5, 0.4)
  if (!decor) return
  for (const [i, col] of ['#b7a695', '#ead9c4', '#7a8878'].entries()) {
    block(p, col, -8 + i, 12.5 + i * 3.7, 0, 27 - i * 1.5, 3.6, 24, 0.3)
  }
  sprig(p, -75, 50, -3, 0.61)
  pottery(p, '#b48263', 76, 50, 1, [
    [0, 0],
    [4, 0],
    [5, 1],
    [7, 7],
    [7, 10],
    [3, 14],
    [2.5, 17],
    [2, 17],
    [2, 15],
    [0, 14],
  ])
}
function television(p, c, decor) {
  for (const x of [-43, 43]) {
    block(p, c, x, 0.55, 0, 3.2, 1.1, 26, 0.55)
    block(p, c, x, 5, -2.5, 2.7, 9, 3, 0.55)
  }
  block(p, c, 0, 41.75, -1.75, 123, 70.5, 2.9, 1.25)
  block(p, c, 0, 39, -4.4, 91, 41, 3.7, 1.8)
  block(p, '#101419', 0, 41.75, -0.22, 122.5, 69.8, 0.4)
  const screen = plane(p, decor ? mat('#ffffff', 'tvArt', true) : mat('#1d2528'), 0, 42, 0.04, 121.7, 68.45)
  screen.rotation.x = 0
  screen.receiveShadow = false
  block(p, '#69696b', 0, 7, 0, 6, 0.48, 0.12)
}
function simple(p, form, c) {
  const b = (col, ...args) => block(p, col, ...args)
  switch (form) {
    case 'base':
      b('#655e53', 0, 4, 0, 274, 8, 50)
      b(c, 0, 46, -1, 282, 77, 57)
      for (let j = 0; j < 6; j++) b(c, j * 47 - 117.5, 45, 28, 46.5, 75, 3, 0.6)
      b(white, 0, 86, 0, 282, 4, 60, 0.6)
      break
    case 'hob':
      b(c, 0, 1, 0, 60, 2, 51, 1)
      for (let x of [-14, 14])
        for (let z of [-12, 12])
          mesh(
            p,
            cached('ring', () => new T.TorusGeometry(9, 0.35, 6, 32)),
            steel,
            x,
            2,
            z,
          ).rotation.x = 1.57
      break
    case 'hood':
      b(c, 0, 7, 0, 60, 14, 41)
      b('#353538', 0, 4, 20, 58, 3, 1)
      break
    case 'sink':
      b(steel, 0, 0.55, 0, 58, 1, 44)
      b('#656968', 0, 1.1, 2, 53, 0.4, 35, 1)
      cyl(p, steel, 0, 1.7, 0, 3, 0.4)
      tap(p, -19)
      break
    case 'basin':
      b(c, 0, 9, 0, 55, 18, 45, 6)
      orb(p, '#c6c7c4', 0, 18, 3, 45, 1, 30)
      cyl(p, steel, 0, 18.7, 2, 2, 1)
      tap(group(p, 0, 18, 0), -18)
      break
    case 'toilet':
      b(c, 0, 40, -24, 39, 74, 20, 4)
      orb(p, c, 0, 22, 8, 35, 44, 50)
      orb(p, c, 0, 44, 7, 39, 5, 52)
      cyl(p, steel, 0, 76.7, -22, 2, 0.6)
      break
    case 'heater':
      b(c, 11, 77, -3, 28, 44, 13, 6)
      cyl(p, steel, 11, 68, 4, 5, 2).rotation.x = 1.57
      cyl(p, steel, -18, 76, -3, 1, 73)
      cyl(p, steel, -18, 104, 3, 6, 5).rotation.x = 1
      mesh(
        p,
        cached(
          'pipe',
          () =>
            new T.TubeGeometry(
              new T.CatmullRomCurve3([
                new T.Vector3(11, 60, -3),
                new T.Vector3(4, 10, 9),
                new T.Vector3(-18, 13, 6),
                new T.Vector3(-18, 98, 5),
              ]),
              32,
              1,
              8,
            ),
        ),
        steel,
        0,
        0,
        0,
      )
      break
    case 'roll':
      b(c, 0, 3, 0, 16, 3, 3)
      break
    case 'spray':
      cyl(p, c, 1, 31, 1, 1.5, 55)
      b(c, 0, 56, 0, 6, 4, 7)
      break
    case 'fridge':
      b(c, 0, 90, -2, 90, 180, 68, 3)
      for (let s of [-1, 1]) b(c, s * 22.5, 90, 33, 44, 179, 6, 2)
      break
    case 'washer':
      b(c, 0, 42.5, -0.75, 60, 85, 58.5, 2)
      cyl(p, ink, 0, 41, 29, 21, 2).rotation.x = Math.PI / 2
      b(ink, 9, 77, 29, 25, 6, 1)
      break
    default:
      b(mat(c, 'wood'), 0, 40, 0, 80, 80, 45, 1)
  }
}
const basic = {
  bed: [195, 210, 100],
  sofa: [215, 90, 84],
  plant: [45, 45, 126],
  table: [160, 85, 75],
  seat: [48, 51, 82],
  vanity: [65, 35, 75],
  stool: [33, 33, 44],
  tvunit: [180, 38, 50],
  tv: [123, 26, 77],
  wardrobe: [200, 66, 236.4],
  desk: [160, 80, 74],
  chair: [70, 70, 132],
  cabinet: [121, 37, 152],
  box: [80, 45, 80],
}
export function furniture(parent, i, decor = true) {
  const g = group(parent, i.x, i.y, i.z)
  g.rotation.y = (i.r * Math.PI) / 180
  g.userData.item = i
  const p = group(g),
    f = i.form,
    c = i.color
  const [w, d, h] = basic[f] || i.original || [i.w, i.d, i.h]
  p.scale.set(i.w / w, i.h / h, i.d / d)
  if (f === 'bed') bed(p, c, i.room)
  else if (f === 'wardrobe') wardrobe(p, c, i.w <= 120)
  else if (f === 'desk') workstation(p, c, decor, i)
  else if (f === 'chair') titan(p, c, i.key === 'small')
  else if (f === 'cabinet') cabinet(p, c, decor)
  else if (f === 'sofa') couch(p, c, decor)
  else if (f === 'table') dinner(p, c, decor)
  else if (f === 'seat') diningSeat(p, c)
  else if (f === 'vanity') vanity(p, c)
  else if (f === 'stool') stool(p, c)
  else if (f === 'tvunit') tvUnit(p, c, decor)
  else if (f === 'tv') television(p, c, decor)
  else if (f === 'plant') potPlant(p, c)
  else simple(p, f, c)
  if (i.y === 0) {
    const raised = ['desk', 'table', 'seat', 'vanity', 'stool', 'chair'].includes(f)
    const contact = i.room === 'living' ? 0.46 : 0.24
    shade(g, 0, contact, 0, i.w, i.d, raised ? 0.25 : 0.72)
    if (!raised) shade(g, 0, contact - 0.02, 0, i.w * 1.14, i.d * 1.16, 0.22)
  }
  return g
}
