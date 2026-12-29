import * as T from 'three'
import { buildInterior, balconySlider } from './interior.js'
import { group, block, plane, shade, mat, windowScene, floor, furniture, cyl } from './models.js'
import {
  rooms,
  roomIds,
  walls,
  bounds,
  rects,
  box,
  contained,
  doors,
  roomName,
  catalog,
  make,
  round,
} from './plan.js'
const rad = Math.PI / 180
const pos = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]
const wallWhite = '#f8f4eb'
function wall(root, w, room) {
  const { x, z, l, t, v, k, ids } = w
  const p = group(root, x + (v ? t : l) / 2, 0, z + (v ? l : t) / 2)
  if (v) p.rotation.y = Math.PI / 2
  const high = group(p),
    low = group(p)
  const main = room === 'all' ? ids[0] : room
  const [a, b, c, d] = bounds(main),
    mid = v ? (a + c) / 2 : (b + d) / 2
  const inward = (v ? x : z) < mid ? 1 : -1
  const part = (parent, y, h, depth = t, col = wallWhite) => block(parent, col, 0, y + h / 2, 0, l, h, depth)
  part(p, -16, 16, t, '#d3c9ba')
  if (k === 'edge') return
  if (k === 'rail') {
    part(p, 0, 14)
    part(p, 103, 5, 6, '#484644')
    for (let j = -l / 2; j < l / 2; j += 12) block(p, '#585653', j, 54, 0, 2, 102, 2)
    return
  }
  const sill = k === 'high' ? 156 : k === 'window' ? 62 : 0
  const open = k === 'entry' || k === 'door'
  if (k === 'wall' || sill) {
    part(high, 0, k === 'wall' ? 270 : sill)
    part(low, 0, 26, t, '#ede7dc')
    part(low, 26, 1.2, t, '#c9bfb0')
    block(p, '#e8e2d8', 0, 5.5, inward * (t / 2 + 0.8), l, 11, 1.6)
    if (ids.length > 1) block(p, '#e8e2d8', 0, 5.5, -inward * (t / 2 + 0.8), l, 11, 1.6)
    shade(p, 0, 0.21, inward * t * 0.5, l, 46, 0.26)
  } else {
    part(p, 0, 0.7, t, '#d2b792')
    for (const s of [-1, 1]) block(p, '#b89873', s * (l / 2 - 1.5), 14, 0, 3, 28, t + 1)
  }
  if (k !== 'wall') {
    const lintel = open ? 216 : 238
    part(high, lintel, 270 - lintel)
    if (open) {
      for (const s of [-1, 1]) block(high, '#b28e6b', s * (l / 2 - 1.5), 108, 0, 3, 216, t + 1.5)
      block(high, '#b28e6b', 0, 215, 0, l, 4, t + 1.5)
    } else {
      const g = group(high)
      if (inward < 0) g.rotation.y = Math.PI
      windowScene(g, l, lintel - sill, sill, t, k === 'slider')
      if (sill) part(low, 26, 1, Math.min(5, t), '#605951')
    }
  }
  p.userData.cut = { high, low, v, inward, ids, k }
  return p
}
function lights(scene) {
  const hemi = new T.HemisphereLight(0xfffaf6, 0xffebdc, 1.46)
  const sun = new T.DirectionalLight(0xffebcd, 2.45)
  const fill = new T.DirectionalLight(0xfffaf4, 1.05)
  fill.position.set(-300, 500, 350)
  scene.add(hemi, sun, sun.target, fill)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.58
  sun.shadow.bias = -0.0002
  sun.shadow.radius = 4
  return sun
}
const cache = new Map()
export function createView(stage, get) {
  let renderer
  const canvas = stage.querySelector('canvas'),
    svg = stage.querySelector('svg.plan')
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true })
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1.5))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
  } catch {
    get().mode = '2d'
  }
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-400, 400, 400, -400, 1, 10000),
    sun = lights(scene)
  const eye = new T.PerspectiveCamera(68, 1, 1.2, 3600)
  const daylight = new T.Color(0xeaf1f1)
  const ray = new T.Raycaster(),
    ground = new T.Plane(new T.Vector3(0, 1, 0), 0)
  let W = 1,
    H = 1,
    scale = 1,
    items = [],
    walls3 = [],
    shell,
    model,
    highlight,
    zoom = 1,
    panX = 0,
    panY = 0,
    az = 29,
    alt = 44,
    scheduled = false
  let centerX = 0,
    centerZ = 0
  function updateScene() {
    const walking = get().mode === 'walk'
    const room = walking ? 'all' : get().room
    scene.background = walking ? daylight : null
    if (renderer) {
      renderer.shadowMap.autoUpdate = !walking
      renderer.shadowMap.needsUpdate = true
      renderer.setPixelRatio(Math.min(walking ? 1.45 : 2, devicePixelRatio || 1.5))
    }
    if (shell) {
      for (const child of shell.children)
        if (child.isMesh && child.geometry.type === 'PlaneGeometry' && child.geometry.parameters.width !== 1)
          child.geometry.dispose()
      scene.remove(shell)
    }
    shell = group(scene)
    const ids = room === 'all' ? roomIds : [room],
      all = room === 'all'
    for (const id of ids)
      for (const [x, z, r, b] of rects(id)) {
        const [u, v] = [(x + r) / 2, (z + b) / 2]
        floor(shell, rooms[id][1], u, v, r - x, b - z)
        block(shell, '#e0d7c9', u, -8.2, v, r - x, 16, b - z)
        shade(shell, u + 5, -18, v + 10, r - x + 45, b - z + 38, 0.65)
      }
    walls3 = walls
      .filter((w) => all || w.ids.includes(room))
      .map((w) => {
        if (walking && w.k === 'slider') {
          balconySlider(shell, w)
          return null
        }
        return wall(shell, w, room)
      })
      .filter(Boolean)
    if (['living', 'dining', 'kitchen', 'hall', 'foyer', 'balcony'].includes(room)) {
      // Leave open areas unfenced. Only show the portions of shared walls along this space.
      for (const p of walls3) {
        const [x, z, r, b] = bounds(room)
        if (p.position.x < x - 24 || p.position.x > r + 24 || p.position.z < z - 24 || p.position.z > b + 24)
          p.visible = false
      }
    }
    if (walking) {
      buildInterior(shell)
      for (const p of walls3) {
        p.userData.cut.high.visible = true
        p.userData.cut.low.visible = false
      }
      sun.position.set(160, 830, -310)
      sun.target.position.set(460, 0, 480)
      Object.assign(sun.shadow.camera, { left: -820, right: 820, bottom: -820, top: 820, near: 5, far: 2550 })
      sun.shadow.camera.updateProjectionMatrix()
      if (highlight) scene.remove(highlight)
    }
    updateItems()
  }
  function updateItems() {
    if (model) scene.remove(model)
    model = group(scene)
    const s = get()
    items = s.items
      .filter((i) => !i.hidden && (s.mode === 'walk' || s.room === 'all' || s.room === i.room))
      .map((i) => furniture(model, { ...i, original: catalog[i.key].slice(2, 5) }, s.decor))
    draw()
  }
  function selection(i) {
    if (highlight) scene.remove(highlight)
    highlight = group(scene)
    if (!i || i.hidden) return
    const [x, z, r, b] = box(i),
      h = i.y + 1.5
    for (let a of [x, r]) block(highlight, '#de682f', a, h, i.z, 1.8, 0.9, b - z + 2)
    for (let a of [z, b]) block(highlight, '#de682f', i.x, h, a, r - x + 2, 0.9, 1.8)
    for (let a of [x, r]) for (let b1 of [z, b]) cyl(highlight, '#fb854b', a, h, b1, 3, 2)
  }
  function draw() {
    if (!scheduled) {
      scheduled = true
      requestAnimationFrame(render)
    }
  }
  function render() {
    scheduled = false
    const s = get(),
      { room, mode } = s,
      all = room === 'all',
      top = mode === '2d'
    const r = bounds(room),
      [x, z] = pos(r)
    const w = r[2] - r[0],
      d = r[3] - r[1]
    W = stage.clientWidth
    H = stage.clientHeight
    if (!W || !H) return
    canvas.hidden = top
    svg.style.display = top ? 'block' : 'none'
    if (mode === 'walk' && s.walk && renderer) {
      const { x, z, yaw, pitch, height } = s.walk
      const aspect = W / H
      eye.aspect = aspect
      eye.fov =
        aspect < 1
          ? Math.min(95, 68 + (1 - aspect) * 50)
          : Math.max(56, Math.min(73, (2 * Math.atan(1.08 / aspect)) / rad))
      eye.position.set(x, height, z)
      eye.rotation.set(pitch, -yaw, 0, 'YXZ')
      eye.updateProjectionMatrix()
      eye.updateMatrixWorld()
      const ratio = renderer.getPixelRatio()
      if (canvas.width !== Math.floor(W * ratio) || canvas.height !== Math.floor(H * ratio))
        renderer.setSize(W, H, false)
      renderer.render(scene, eye)
      return
    }
    const has3d = !!renderer
    const el = document.querySelector('#scale')
    if (el) el.textContent = Math.round(zoom * 100) + '%'
    if (top || !has3d) {
      scale = Math.max(0.02, Math.min((W - (W < 580 ? 86 : 110)) / (w + 55), (H - 153) / (d + 55)) * zoom)
      centerX = x - panX / scale
      centerZ = z - (panY + (W < 580 ? 8 : 0)) / scale
      drawPlan(svg, s, scale, W, H, centerX, centerZ)
    } else {
      const a = az * rad,
        e = alt * rad,
        ca = Math.cos(a),
        sa = Math.sin(a),
        ce = Math.cos(e),
        se = Math.sin(e)
      const dir = new T.Vector3(sa * ce, se, ca * ce)
      let tall = all ? 195 : 270
      const spanX = (w + 36) * Math.abs(ca) + (d + 36) * Math.abs(sa)
      const spanY = ((w + 36) * Math.abs(sa) + (d + 36) * Math.abs(ca)) * se + (tall + 16) * ce
      const margin = W < 580 ? 26 : 60
      scale = Math.min((W - margin) / spanX, (H - (H < 520 ? 72 : 106)) / spanY) * zoom
      scale = Math.max(0.02, scale)
      const hw = W / scale / 2,
        hh = H / scale / 2
      camera.left = -hw - panX / scale
      camera.right = hw - panX / scale
      camera.top = hh + panY / scale
      camera.bottom = -hh + panY / scale
      const target = new T.Vector3(x, all ? 94 : 119, z)
      camera.position.copy(target).addScaledVector(dir, 2600)
      camera.lookAt(target)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      const extent = Math.max(w, d)
      sun.position.set(x - 230, 850, z - 540)
      sun.target.position.set(x, 0, z)
      const dim = extent * 0.77 + 185
      Object.assign(sun.shadow.camera, { left: -dim, right: dim, bottom: -dim, top: dim, near: 5, far: 2600 })
      sun.shadow.camera.updateProjectionMatrix()
      for (const p of walls3) {
        const { high, low, v, inward, ids } = p.userData.cut
        const side = (v ? sa : ca) * inward
        const full =
          s.wall === 'high' ||
          (s.wall === 'auto' && side > 0.05 && alt < 79 && (!all || ids.length === 1 || ids[1] === 'ledge'))
        high.visible = full
        low.visible = !full
        if (all && s.wall === 'auto' && !full) low.scale.y = 2
        else low.scale.y = 1
      }
      selection(s.items.find((i) => i.id === s.selected))
      if (
        canvas.clientWidth !== W ||
        canvas.clientHeight !== H ||
        canvas.width !== Math.floor(W * renderer.getPixelRatio()) ||
        canvas.height !== Math.floor(H * renderer.getPixelRatio())
      )
        renderer.setSize(W, H, false)
      renderer.render(scene, camera)
    }
    s.annotationAngle = az
    s.annotationAltitude = alt
    if (s.onDraw) s.onDraw()
  }
  function point(x, y) {
    if (get().mode === '2d') return [centerX + (x - W / 2) / scale, centerZ + (y - H / 2) / scale]
    ray.setFromCamera({ x: (x / W) * 2 - 1, y: 1 - (y / H) * 2 }, camera)
    const a = ray.ray.intersectPlane(ground, new T.Vector3())
    return [a.x, a.z]
  }
  function screen(x, z, y = 0) {
    if (get().mode === '2d') return [W / 2 + (x - centerX) * scale, H / 2 + (z - centerZ) * scale]
    const v = new T.Vector3(x, y, z).project(camera)
    return [((v.x + 1) * W) / 2, ((1 - v.y) * H) / 2]
  }
  function pick(x, y) {
    if (get().mode === '2d') {
      const [u, v] = point(x, y)
      return [...items].reverse().find((g) => {
        const [a, b, c, d] = box(g.userData.item)
        return u >= a && v >= b && u <= c && v <= d
      })?.userData.item.id
    }
    ray.setFromCamera({ x: (x / W) * 2 - 1, y: 1 - (y / H) * 2 }, camera)
    for (const hit of ray.intersectObjects(items, true)) {
      if (hit.object.material.transparent) continue
      let p = hit.object
      while (p && !p.userData.item) p = p.parent
      if (p) return p.userData.item.id
    }
  }
  function thumb(key) {
    if (cache.has(key)) return cache.get(key)
    if (!renderer) return ''
    const world = new T.Scene(),
      i = make(key, 'master', 0, 0)
    const obj = furniture(world, i, false)
    const size = new T.Box3().setFromObject(obj),
      center = size.getCenter(new T.Vector3())
    const a = Math.max(i.w, i.d, i.h) * 0.8
    const cam = new T.OrthographicCamera(-a, a, a, -a, 1, 2000)
    cam.position.copy(center).add(new T.Vector3(315, 223, 485))
    cam.lookAt(center)
    cam.updateMatrixWorld()
    const l = lights(world)
    l.position.set(420, 600, 270)
    l.castShadow = false
    const rt = new T.WebGLRenderTarget(160, 160, { samples: 4, colorSpace: T.SRGBColorSpace })
    renderer.setRenderTarget(rt)
    renderer.render(world, cam)
    const pixels = new Uint8Array(160 * 160 * 4)
    renderer.readRenderTargetPixels(rt, 0, 0, 160, 160, pixels)
    renderer.setRenderTarget(null)
    rt.dispose()
    const c = document.createElement('canvas')
    c.width = c.height = 160
    const ctx = c.getContext('2d'),
      a1 = ctx.createImageData(160, 160)
    for (let j = 0; j < 160; j++) a1.data.set(pixels.subarray(j * 640, (j + 1) * 640), (159 - j) * 640)
    ctx.putImageData(a1, 0, 0)
    const src = c.toDataURL()
    cache.set(key, src)
    return src
  }
  new ResizeObserver(draw).observe(stage)
  function reset() {
    zoom = 1
    panX = panY = 0
    az = ['kitchen', 'third', 'foyer'].includes(get().room) ? 149 : 29
    alt = get().room === 'all' ? 62 : 42
    draw()
  }
  return {
    draw,
    render,
    updateScene,
    updateItems,
    point,
    walkTarget(x, y) {
      ray.setFromCamera({ x: (x / W) * 2 - 1, y: 1 - (y / H) * 2 }, eye)
      const hit = ray.intersectObjects([shell, model], true).find((h) => h.object.material.depthWrite)
      if (!hit || hit.point.y > 1 || hit.point.y < -0.05) return null
      return [hit.point.x, hit.point.z]
    },
    screen,
    pick,
    thumb,
    reset,
    has3d: !!renderer,
    pan(dx, dy) {
      panX += dx
      panY += dy
      draw()
    },
    rotate(dx, dy) {
      az -= dx * 0.38
      alt = Math.max(12, Math.min(89.8, alt + dy * 0.28))
      draw()
    },
    zoom(k) {
      zoom = Math.min(5, Math.max(0.35, zoom * k))
      draw()
    },
    move(i) {
      const g = items.find((g) => g.userData.item.id === i.id)
      if (g) {
        g.position.set(i.x, i.y, i.z)
        g.userData.item = { ...i }
      }
      draw()
    },
  }
}
function drawPlan(svg, s, k, w, h, x, z) {
  const all = s.room === 'all'
  svg.setAttribute('viewBox', [x - w / 2 / k, z - h / 2 / k, w / k, h / k].join(' '))
  const font = Math.min(all ? 21 : 14, 12 / k),
    pen = 1.2 / k
  const path = (d, stroke = '#938573', width = pen) =>
    '<path fill="none" stroke="' + stroke + '" stroke-width="' + width + '" d="' + d + '"/>'
  const rec = (x, y, w, h, fill, stroke = 'none', r = 0) =>
    '<rect x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    w +
    '" height="' +
    h +
    '" rx="' +
    r +
    '" fill="' +
    fill +
    '" stroke="' +
    stroke +
    '" stroke-width="' +
    pen +
    '"/>'
  const label = (a, b, str, fg = '#493e33', f = font) =>
    '<text text-anchor="middle" x="' +
    a +
    '" y="' +
    b +
    '" font-size="' +
    f +
    '" fill="' +
    fg +
    '" font-weight="600">' +
    str +
    '</text>'
  let markup = ''
  const ids = all ? roomIds : [s.room]
  for (const id of ids) {
    for (const [a, b, c, d] of rects(id))
      markup += rec(a, b, c - a, d - b, rooms[id][1] === 'oak' ? '#ebdbc5' : '#e6e2db')
  }
  for (const { x, z, l, t, v, k, ids } of walls) {
    if (!all && !ids.includes(s.room)) continue
    const w = v ? t : l,
      h = v ? l : t
    const gap = k === 'door' || k === 'entry'
    markup += rec(
      x,
      z,
      w,
      h,
      k === 'wall' ? '#494843' : gap ? '#f1eae0' : '#fdfbf6',
      gap ? 'none' : '#575753',
    )
    if (!gap && k !== 'wall')
      markup += path(v ? 'M' + (x + t / 2) + ' ' + z + 'v' + l : 'M' + x + ' ' + (z + t / 2) + 'h' + l)
  }
  for (const [a, b, c, d, id] of doors)
    if (all || id === s.room) {
      markup += path(
        'M' +
          (a + c) +
          ' ' +
          b +
          ' H' +
          a +
          ' V' +
          (b + d) +
          ' A' +
          Math.abs(c) +
          ' ' +
          Math.abs(d) +
          ' 0 0 ' +
          (c * d > 0 ? 0 : 1) +
          ' ' +
          (a + c) +
          ' ' +
          b,
      )
    }
  for (const i of s.items.filter((i) => !i.hidden && ids.includes(i.room))) {
    markup +=
      '<g opacity="' +
      (i.form === 'hood' ? 0.25 : 1) +
      '" transform="translate(' +
      i.x +
      ' ' +
      i.z +
      ') rotate(' +
      -i.r +
      ')">'
    const a = -i.w / 2,
      b = -i.d / 2
    const active = s.selected === i.id
    markup += rec(
      a,
      b,
      i.w,
      i.d,
      i.color,
      active ? '#de5827' : '#59514a',
      i.form === 'chair' ? i.w * 0.44 : 2,
    )
    if (i.form === 'bed') {
      markup +=
        rec(a + 5, b + 9, i.w - 10, i.d - 15, '#fffbf0', 'none', 5) +
        rec(a + 5, i.d * 0.15, i.w - 10, i.d * 0.25, '#88927a')
      for (const q of [-0.45, 0.04]) markup += rec(i.w * q, b + 14, i.w * 0.41, 34, '#e6decc', '#b6ab99', 6)
    }
    if (i.form === 'toilet')
      markup +=
        rec(-i.w * 0.4, -2, i.w * 0.8, i.d * 0.45, '#fffdf9', '#9e9d96', 16) +
        rec(a + 1, b + 1, i.w - 2, 16, '#f3efe6', '#a4a29c', 2)
    if (i.form === 'basin' || i.form === 'sink')
      markup +=
        rec(a + 5, b + 6, i.w - 10, i.d - 11, '#dddcd6', '#908d89', 6) +
        rec(-3, -4, 6, 6, '#6e6d6a', 'none', 3)
    if (i.form === 'desk')
      markup += rec(-32, b + 15, 64, 6, '#9a9a99') + rec(-24, 3, 48, 14, '#757575', 'none', 2)
    if (i.form === 'hob')
      for (const u of [-13, 13])
        for (const v of [-11, 11]) markup += rec(u - 8, v - 8, 16, 16, '#292928', '#777777', 8)
    if (i.form === 'chair') markup += rec(-i.w * 0.31, b + 3, i.w * 0.62, i.d * 0.2, '#555250', 'none', 6)
    if (['wardrobe', 'cabinet'].includes(i.form)) markup += rec(a, -b - 6, i.w, 5, '#382f26')
    if (!contained(i)) markup += rec(a, b, i.w, i.d, '#e0613233', '#cf502c', 2)
    if (active) markup += rec(a - 2, b - 2, i.w + 4, i.d + 4, 'none', '#e26931', 3)
    markup += '</g>'
  }
  if (all)
    for (const id of ids) {
      if (['ledge', 'foyer', 'hall'].includes(id)) continue
      const [a, b] = pos(rects(id)[0]),
        name = roomName(id),
        cw = font * (name.length * 0.55 + 1)
      markup +=
        '<g data-room="' +
        id +
        '" style="cursor:pointer">' +
        rec(a - cw / 2, b - font, cw, font * 1.65, '#fffdf7e8', 'none', 5) +
        label(a, b + font * 0.25, name) +
        '</g>'
    }
  const [a, b, c, d] = bounds(s.room),
    dy = b - 34,
    dx = c + 34
  const dim = (x, y, u, v, n) =>
    '<g transform="translate(' +
    x +
    ' ' +
    y +
    ') rotate(' +
    (v ? 90 : 0) +
    ')">' +
    path('M0 -6v12 M0 0h' + u + ' M' + u + ' -6v12') +
    rec(u / 2 - font * 2.4, -font, font * 4.8, font * 2, '#f6f5f1', 'none', 3) +
    label(u / 2, font * 0.36, n) +
    '</g>'
  markup += dim(all ? 0 : a, dy, all ? 930 : c - a, false, all ? '9.30 m' : ((c - a) / 100).toFixed(2) + ' m')
  markup += dim(
    dx,
    all ? 0 : b,
    all ? 1050 : d - b,
    true,
    all ? '10.50 m' : ((d - b) / 100).toFixed(2) + ' m',
  )
  if (s.room === 'master')
    markup += dim(a, d + 32, 200, false, '2.00 m') + dim(c + 34 + font * 3.7, b, 320, true, '3.20 m')
  svg.innerHTML = markup
}
