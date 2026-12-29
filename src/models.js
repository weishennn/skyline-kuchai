import * as T from 'three'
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
        for (let x = Math.round(rand() * -560); x < w;) {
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
        for (let x = 0; x < w;) {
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
    const g = new RoundedBoxGeometry(w, h, d, 15, r),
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
function cover(p, throwBlanket) {
  const geo = cached('cover' + throwBlanket, () => {
    const g = new T.PlaneGeometry(1, 1, 110, 100),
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
  const m = mat(throwBlanket ? '#7c8974' : '#eee8db', 'fabric')
  mesh(p, geo, m, 0, 0, 0)
}
function bed(p, c) {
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
  linen(p, '#788168', 0, 78, -43, 67, 15, 25, 7).rotation.x = 0.37
  cover(p, true)
  const edge = group(p, 0, 65, 61)
  for (const z of [18, 22]) linen(edge, '#c8ccb7', 0, 3.35, z, 188, 1, 1.8, 0.45, 0.5)
}
function wardrobe(p, c) {
  block(p, '#302e2d', 0, 118, -2, 200, 236, 60)
  for (let j = 0; j < 2; j++) {
    let g = group(p, j ? 49.7 : -49.7, 0, j ? 31.3 : 29)
    block(g, ink, 0, 118, 0, 100, 234, 2)
    for (let k = 0; k < 4; k++) block(g, mat(c, 'wood'), 0, 32 + k * 57.5, 1, 96, 55.7, 1.1)
    for (let s of [-1, 1]) block(g, '#18181a', 48 * s, 118, 1, 1.6, 230, 1.7)
  }
}
function workstation(p, c, decor) {
  block(p, c, 0, 72.2, 0, 160, 3.6, 80, 1.4)
  block(p, '#323236', 0, 66, 0, 140, 6, 9)
  for (let s of [-1, 1]) {
    block(p, c, s * 67, 2, 0, 9, 4, 69, 1)
    block(p, c, s * 67, 20, 0, 8, 36, 9, 1)
    block(p, '#38383a', s * 67, 51, 0, 6.8, 37, 7.8)
  }
  block(p, '#18181a', 53, 69, 38, 10, 2, 5)
  if (!decor) return
  const g = group(p, 0, 74, 0)
  block(g, '#39393b', 0, 1, -20, 26, 2, 16, 1)
  block(g, ink, 0, 17, -24, 5, 32, 4)
  block(g, '#141416', 0, 30, -20, 70, 40, 3, 1.2)
  block(g, mat('#ffffff', 'screen', true), 0, 30.5, -18.42, 68, 37, 0.14)
  block(g, '#454449', 3, 0.38, 13, 81, 0.7, 32, 0.3)
  block(g, '#18191c', -5, 1.4, 14, 42, 2, 15, 1)
  for (let a = 0; a < 5; a++)
    for (let b = 0; b < 14; b++)
      block(g, a === 0 && b === 0 ? '#b56346' : '#525156', b * 2.8 - 23, 2.7, 9 + a * 2.5, 2.3, 0.7, 2)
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
  back.rotation.x = -0.108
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
function cabinet(p, c) {
  const wood = mat(c, 'wood')
  block(p, wood, 0, 75, -17, 120, 147, 2)
  for (let j = 0; j < 5; j++) block(p, wood, 0, 8 + j * 35, 0, 121, 3, 37)
  for (let s of [-1, 0, 1]) block(p, wood, s * 58, 76, 0, 3, 147, 36)
  block(p, wood, 0, 150, 0, 121, 4, 37)
  for (let j = 0; j < 3; j++) {
    const a = group(p, (j - 1) * 39, 0, 17)
    block(a, mat('#6b827f', '', false, 0.24), 0, 77, 0, 35, 132, 1)
    for (let s of [-1, 1]) block(a, wood, s * 17, 77, 0, 4, 137, 3)
    for (let t of [10, 143]) block(a, wood, 0, t, 0, 38, 5, 3)
    cyl(a, '#a48960', 13, 77, 2, 1.3, 3).rotation.x = Math.PI / 2
  }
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
      b('#353538', 0, 4, 20.5, 58, 3, 1)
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
      orb(p, c, 0, 21, 8, 35, 44, 50)
      orb(p, c, 0, 44, 7, 39, 5, 52)
      cyl(p, steel, 0, 77, -22, 2, 0.6)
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
    case 'table':
      b(mat(c, 'wood'), 0, 72, 0, 160, 6, 85, 2)
      for (let x of [-71, 71]) for (let z of [-34, 34]) b(c, x, 35, z, 6, 70, 6)
      break
    case 'seat':
      for (let x of [-19, 19]) for (let z of [-19, 19]) b(ink, x, 21, z, 3, 42, 3)
      b(c, 0, 43, 0, 48, 8, 50, 4)
      b(c, 0, 63, -21, 48, 38, 8, 4)
      break
    case 'sofa':
      b(c, 0, 22, 0, 214, 28, 88, 8)
      for (let s of [-1, 1]) b(c, s * 98, 39, 0, 18, 51, 90, 8)
      for (let j of [-1, 0, 1]) {
        b(c, j * 59, 59, -29, 59, 49, 30, 10)
        b(c, j * 59, 40, 12, 59, 17, 64, 7)
      }
      break
    case 'fridge':
      b(c, 0, 90, -2, 90, 180, 68, 3)
      for (let s of [-1, 1]) b(c, s * 22.5, 90, 33, 44, 179, 6, 2)
      break
    case 'washer':
      b(c, 0, 42.5, 0, 60, 85, 60, 2)
      cyl(p, ink, 0, 41, 30, 21, 2).rotation.x = 1.57
      b(ink, 9, 77, 31, 25, 6, 1)
      break
    default:
      b(mat(c, 'wood'), 0, 40, 0, 80, 80, 45, 1)
  }
}
const basic = {
  bed: [195, 210, 100],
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
  if (f === 'bed') bed(p, c)
  else if (f === 'wardrobe') wardrobe(p, c)
  else if (f === 'desk') workstation(p, c, decor)
  else if (f === 'chair') titan(p, c, i.key === 'small')
  else if (f === 'cabinet') cabinet(p, c)
  else simple(p, f, c)
  if (i.y === 0) shade(g, 0, 0.45, 0, i.w, i.d, f === 'desk' ? 0.26 : 0.69)
  return g
}
