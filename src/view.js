import { buildDoors, updateDoors, doorPlan } from './doors.js'
import { phone, shortLandscape } from './mobile.js'
import { daylight as createDaylight } from './daylight.js'
import { styleRoom } from './styling.js'
import { partOf, drawerStudy, joineryRun, isHeadboardDesign } from './room-design.js'
import { trialFan, joineryLights, connectingPanels } from './joinery-3d.js'
import { entryClearances } from './entry-access.js'
import { joineryPlan, fanOverlay, planHit, planLayers } from './joinery-plan.js'
import { previewItems, isAC } from './placement.js'
import { drawerCheck, drawerSign, isDrawerBed } from './drawer-bed.js'
import * as T from 'three'
import { buildInterior, balconySlider } from './interior.js'
import { group, block, plane, shade, mat, furniture, cyl } from './models.js'
import { floor, windowScene } from './finishes.js'
import {
  rooms,
  studio,
  roomIds,
  walls,
  bounds,
  rects,
  box,
  contained,
  roomName,
  catalog,
  make,
  round,
} from './plan.js'
const mounted = (i) => i.y >= 90 && ['showcase', 'pegboard'].includes(i.form)
const standingShape = new T.CircleGeometry(1, 64),
  rim = new T.RingGeometry(21, 22, 64),
  foot = new T.SphereGeometry(1, 12, 8)
function entrySpot(state, items) {
  if (
    state.room !== 'second' ||
    state.renovated !== 'v3' ||
    !state.cabinet?.opened ||
    state.mode === 'walk' ||
    state.trial ||
    state.selected ||
    state.shopping
  )
    return null
  const info = entryClearances(items)
  if (!info?.accessible) return null
  const { x, z } = info.spots[state.cabinet.opened - 1]
  const [l, t] = bounds('second')
  return [l + x, t + z]
}
function showStandingSpot(model, [x, z]) {
  const marker = group(model, x, 0.54, z)
  const plate = new T.Mesh(standingShape, mat('#387a68', '', true, 0.48))
  plate.rotation.x = -Math.PI / 2
  plate.scale.set(22, 22, 1)
  marker.add(plate)
  const edge = new T.Mesh(rim, mat('#306251', '', true))
  edge.rotation.x = -Math.PI / 2
  edge.position.y = 0.09
  marker.add(edge)
  for (const sign of [-1, 1])
    for (const [a, b] of [
      [-4, 7.6],
      [6.2, 3.8],
    ]) {
      const sole = new T.Mesh(foot, mat('#f6ffe8', '', true))
      sole.scale.set(3.9, 0.12, b)
      sole.position.set(sign * (a < 0 ? 8 : 6.6), 0.38, a)
      sole.rotation.y = sign * -0.14
      marker.add(sole)
    }
}
const shortName = {
  master: 'Master',
  second: 'Bed 2',
  third: 'Bed 3',
  living: 'Living',
  dining: 'Dining',
  bath: 'Bath 1',
  bath2: 'Bath 2',
}
const rad = Math.PI / 180
const pos = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]
const wallWhite = '#f8f4eb'
const ghosts = new WeakMap()
function ghostMaterial(material) {
  if (Array.isArray(material)) return material.map(ghostMaterial)
  if (!ghosts.has(material)) {
    const ghost = material.clone()
    ghost.transparent = true
    ghost.opacity *= 0.37
    ghost.depthWrite = false
    ghost.color?.lerp(new T.Color('#dd7765'), 0.32)
    ghosts.set(material, ghost)
  }
  return ghosts.get(material)
}
const originals = new WeakMap()
function showBlocked(group, blocked) {
  if (!!group.userData.blocked === blocked) return
  group.userData.blocked = blocked
  group.traverse((obj) => {
    if (!obj.isMesh) return
    if (blocked) {
      originals.set(obj, { material: obj.material, castShadow: obj.castShadow, visible: obj.visible })
      if (obj.userData.shadow) obj.visible = false
      else obj.material = ghostMaterial(obj.material)
      obj.castShadow = false
    } else {
      Object.assign(obj, originals.get(obj))
      originals.delete(obj)
    }
  })
}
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
  if (k === 'slider') {
    for (const sign of [-1, 1]) {
      block(low, '#7a8485', (sign * 3 * l) / 8, 15, 0, l / 4, 29, t - 0.6)
      block(low, '#bad0d0', (sign * 3 * l) / 8, 30, 0, l / 4 - 6, 1.2, 3)
      block(low, '#525859', sign * (l / 4 + 1.5), 18, 4, 2.5, 24, 3.8)
    }
  }
  if (k === 'wall' || sill) {
    part(high, 0, k === 'wall' ? 270 : sill)
    part(low, 0, 26, t, '#ede7dc')
    part(low, 26, 1.2, t, '#c9bfb0')
    block(p, '#e8e2d8', 0, 5.5, inward * (t / 2 + 0.8), l, 11, 1.6)
    if (ids.length > 1) block(p, '#e8e2d8', 0, 5.5, -inward * (t / 2 + 0.8), l, 11, 1.6)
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
  p.userData.cut = { high, low, v, inward, ids, k, segment: w }
  return p
}
function lights(scene) {
  const hemi = new T.HemisphereLight(0xf7faff, 0xf0decc, 1.34)
  const sun = new T.DirectionalLight(0xfff2e0, 1.77)
  const fill = new T.DirectionalLight(0xfffbf6, 0.84)
  fill.position.set(-300, 500, 350)
  scene.add(hemi, sun, sun.target, fill)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.58
  sun.shadow.bias = -0.0002
  sun.shadow.radius = 6
  return sun
}
const cache = new Map()
export function createView(stage, get) {
  let renderer
  const canvas = stage.querySelector('canvas'),
    svg = stage.querySelector('svg.plan')
  try {
    // Geometry already uses multisampling in daylight's render target. The
    // canvas receives one full-screen pass and does not need a second MSAA buffer.
    renderer = new T.WebGLRenderer({ canvas, alpha: true, preserveDrawingBuffer: true })
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
  } catch {
    get().mode = '2d'
  }
  const renderLit = createDaylight(renderer, phone.matches)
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
    doors3 = [],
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
  let offsetX = 0,
    offsetY = 0,
    centerX = 0,
    centerZ = 0
  function resizeRenderer(walking) {
    const cap = phone.matches ? (walking ? 1.25 : 1.8) : walking ? 1.45 : 2
    const ratio = Math.min(cap, devicePixelRatio || 1.5)
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio)
    if (canvas.width !== Math.floor(W * ratio) || canvas.height !== Math.floor(H * ratio))
      renderer.setSize(W, H, false)
  }
  function updateScene() {
    const walking = get().mode === 'walk'
    const room = walking ? 'all' : get().room
    const styled = get().decor && get().layout !== 'shell'
    scene.children.find((o) => o.isHemisphereLight).intensity = walking ? 1.51 : 1.31
    scene.background = walking ? daylight : null
    if (renderer) {
      renderer.shadowMap.autoUpdate = !walking
      renderer.shadowMap.needsUpdate = true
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
          balconySlider(shell, w, styled)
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
    buildInterior(shell, { walking, styled, room })
    doors3 = buildDoors(shell, room, walking)
    if (!walking) {
      if (room === 'master') {
        for (const [x, z, w, d] of [
          [-10, 499, 20, 18],
          [210, 499, 16, 18],
          [328, 36, 10, 18],
        ]) {
          block(shell, wallWhite, x + w / 2, 5, z + d / 2, w, 42, d)
          block(shell, mat('#555451', '', true), x + w / 2, 26.6, z + d / 2, w, 1.2, d)
        }
      }
    }
    if (walking) {
      for (const p of walls3) {
        p.userData.cut.high.visible = true
        p.userData.cut.low.visible = false
      }
      sun.position.set(204, 650, -730)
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
    const room = s.mode === 'walk' ? 'all' : s.room
    const shown = previewItems(s.items, s.trial).filter(
      (i) => !i.hidden && (room === 'all' || room === i.room),
    )
    const design = s.renovated && !s.shopping && (room === 'second' || room === 'all') ? s.cabinet : null
    const inspect = design && s.mode !== 'walk' && !s.trial && !s.selected
    const drawer = inspect && design.tray && drawerStudy(shown)
    const doors = design && (!inspect || !design.opened) ? { ...design, opened: 0 } : design
    items = shown.map((i) =>
      furniture(
        model,
        {
          ...i,
          ...((drawer?.footOK || drawer?.headOK) && drawer.bed === i
            ? { showStorage: drawer.headOK ? (drawer.footOK ? true : 'head') : 'foot' }
            : {}),
          original: catalog[i.key].slice(2, 5),
        },
        s.decor,
        doors,
      ),
    )
    if (shown.some(partOf)) {
      const spot = entrySpot(s, shown)
      if (spot) showStandingSpot(model, spot)
      joineryLights(model, shown)
      // Keep the rest of the built-ins assembled during a drag. Only the
      // moving module is detached until its final placement is known.
      const joining = s.trial && partOf(s.trial.item) ? shown.filter((i) => i.id !== s.trial.item.id) : shown
      connectingPanels(model, joining, s.decor)
      if (design?.fan) trialFan(model, shown, design)
    }
    if (s.mode === 'walk' && s.decor) {
      for (const g of items.filter((g) => g.userData.item.key === 'showcase').slice(0, 2)) {
        const glow = new T.PointLight(0xffc584, 1150, 125, 2)
        glow.position.set(0, 26, 14)
        g.add(glow)
      }
    }
    if (s.decor && s.layout !== 'shell') styleRoom(model, shown, room, walls3)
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
    const width = stage.clientWidth,
      height = stage.clientHeight
    if (!width || !height) return
    const resized = W !== width || H !== height
    W = width
    H = height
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
      if (isHeadboardDesign(s.renovated) && s.walk.room === 'second') eye.fov = Math.max(eye.fov, 65)
      if (studio(s.layout) && s.walk.studioLens) {
        eye.fov =
          aspect < 1
            ? Math.min(92, (2 * Math.atan(0.77 / aspect)) / rad)
            : Math.max(54, Math.min(67, (2 * Math.atan(0.96 / aspect)) / rad))
      }
      eye.position.set(x, height, z)
      eye.rotation.set(pitch, -yaw, 0, 'YXZ')
      eye.updateProjectionMatrix()
      eye.updateMatrixWorld()
      resizeRenderer(true)
      renderLit(scene, eye)
      return
    }
    const has3d = !!renderer
    const el = document.querySelector('#scale')
    if (el) el.textContent = Math.round(zoom * 100) + '%'
    const mobile = phone.matches
    // Fit the projected extent in the unobstructed area of the stage. Both
    // axes use the same scale even as a drawer resizes the stage.
    function fit(spanX, spanY, desktopWidth, desktopHeight, shift) {
      let width = desktopWidth,
        height = desktopHeight
      offsetX = 0
      offsetY = shift
      if (mobile) {
        const plan = top || !has3d
        const dimensions = s.dimensions && (plan || s.overhead)
        const secondAxis = dimensions && room === 'master'
        const horizontal = shortLandscape.matches
        const upper = Math.min(H * 0.34, (horizontal ? 54 : 92) + (dimensions ? 16 : 0))
        const lower = Math.min(H * 0.26, (horizontal ? 54 : 64) + (secondAxis ? 16 : 0))
        const left = 22,
          right = 22 + (secondAxis ? 25 : dimensions ? 6 : 0)
        width = Math.max(60, W - left - right)
        height = Math.max(60, H - upper - lower)
        offsetX = (left - right) / 2
        offsetY = (upper - lower) / 2
      }
      const next = Math.max(0.02, Math.min(width / spanX, height / spanY) * zoom)
      if (mobile && resized) {
        panX *= next / scale
        panY *= next / scale
      }
      scale = next
    }
    if (top || !has3d) {
      const padding = mobile ? 40 : 55
      fit(w + padding, d + padding, W - (W < 580 ? 86 : 110), H - 153, W < 580 ? 8 : 0)
      centerX = x - (panX + offsetX) / scale
      centerZ = z - (panY + offsetY) / scale
      const draft = s.trial
        ? {
            ...s,
            selected: null,
            items: previewItems(s.items, s.trial),
          }
        : s
      drawPlan(svg, draft, scale, W, H, centerX, centerZ, mobile)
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
      const flat = s.overhead
      const margin = flat ? (all ? 28 : W < 580 ? 64 : 100) : W < 580 ? 26 : 60
      const vertical = flat ? (H < 460 ? 92 : W < 580 ? 164 : all ? 127 : 174) : H < 520 ? 72 : 106
      fit(spanX, spanY, W - margin, H - vertical, flat ? (W < 580 ? 21 : 9) : 0)
      const hw = W / scale / 2,
        hh = H / scale / 2
      camera.left = -hw - (panX + offsetX) / scale
      camera.right = hw - (panX + offsetX) / scale
      camera.top = hh + (panY + offsetY) / scale
      camera.bottom = -hh + (panY + offsetY) / scale
      const target = new T.Vector3(x, all ? 94 : 119, z)
      camera.position.copy(target).addScaledVector(dir, 2600)
      // A true orthographic top view shares both axes with the plan.
      camera.up.set(0, flat ? 0 : 1, flat ? -1 : 0)
      camera.lookAt(target)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      const extent = Math.max(w, d)
      sun.position.set(x - 180, 940, z - 390)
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
      for (const t of model.children) {
        if (t.userData.trimFace === undefined) continue
        t.visible =
          s.wall === 'high' ||
          (!all && s.wall === 'auto' && alt < 74 && Math.cos((az - t.userData.trimFace) * rad) > 0.04)
      }
      for (const g of items) {
        const i = g.userData.item
        if (['bridge', 'loft'].includes(partOf(i))) {
          const front = Math.cos((az - i.r) * rad)
          g.visible =
            i.id === s.selected ||
            i.id === s.trial?.item.id ||
            s.wall === 'high' ||
            (alt < 74 && front > 0.04 && s.wall === 'auto' && !all)
          continue
        }
        const unit = isAC(i)
        if ((!mounted(i) && !unit) || i.id === s.trial?.item.id) continue
        // Cut away wall-mounted furniture with its supporting wall.
        const face = i.r === 90 ? sa : i.r === 270 ? -sa : i.r === 0 ? ca : -ca
        g.visible =
          i.id === s.selected ||
          s.wall === 'high' ||
          (unit && alt >= 77) ||
          (s.wall === 'auto' && alt < 77 && face > 0.05 && !all)
      }
      updateDoors(doors3, s, alt)
      selection(!s.trial && s.items.find((i) => i.id === s.selected))
      resizeRenderer(false)
      renderLit(scene, camera)
    }
    s.annotationAngle = az
    s.annotationAltitude = alt
    if (s.onDraw) s.onDraw(s)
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
      return planHit(
        items.map((g) => g.userData.item),
        u,
        v,
        scale,
        get().selected,
      )
    }
    ray.setFromCamera({ x: (x / W) * 2 - 1, y: 1 - (y / H) * 2 }, camera)
    for (const hit of ray.intersectObjects(items, true)) {
      let p = hit.object
      while (p && !p.userData.item) p = p.parent
      if (hit.object.material.transparent && !hit.object.userData.pickGlass) continue
      if (p?.visible) return p.userData.item.id
    }
  }
  function thumb(key, sample) {
    const cacheKey = sample
      ? JSON.stringify([
          key,
          sample.w,
          sample.d,
          sample.h,
          sample.color,
          sample.detail,
          sample.mattress,
          sample.showMattress,
        ])
      : key
    if (cache.has(cacheKey)) return cache.get(cacheKey)
    if (!renderer) return ''
    const world = new T.Scene(),
      i = sample ? { ...sample, x: 0, z: 0, y: 0, r: 0 } : make(key, 'master', 0, 0)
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
    cache.set(cacheKey, src)
    return src
  }
  new ResizeObserver(draw).observe(stage)
  function gesture([x, y], [u, v], factor) {
    if (!Number.isFinite(factor) || factor <= 0) return
    const next = Math.min(5, Math.max(0.35, zoom * factor))
    const ratio = next / zoom
    // Track the world point under the two fingers even between animation
    // frames. Both the plan and the 3D editor are orthographic projections.
    const cx = W / 2 + offsetX,
      cy = H / 2 + offsetY
    panX = u - cx + (cx + panX - x) * ratio
    panY = v - cy + (cy + panY - y) * ratio
    zoom = next
    draw()
  }
  function reset() {
    zoom = 1
    panX = panY = 0
    const room = get().room
    az = { kitchen: 149, foyer: 149, third: 204, second: 20, all: 12, living: 33, dining: 30 }[room] ?? 29
    alt = { all: 66, living: 41, dining: 49, third: 56, second: 55, master: 49 }[room] ?? 42
    if (get().shopping && room === 'kitchen') az = 26
    if (room === 'second' && get().items.some((i) => i.room === room && isAC(i) && !i.hidden)) az = -26
    if (room === 'second' && get().renovated && !get().shopping) {
      az = -145
      alt = 28
      if (isHeadboardDesign(get().renovated)) {
        const entry = get().renovated === 'v3'
        az = get().cabinet.deskView ? 137 : entry ? (get().cabinet.opened ? 12 : 28) : 48
        alt = get().cabinet.deskView ? 32 : entry ? (get().cabinet.opened ? 36 : 32) : 34
      }
    }
    const lifted = get().shopping && get().items.find((i) => i.room === room && i.showStorage)
    const wardrobe =
      get().shopping &&
      get().items.find(
        (i) => i.room === room && !i.hidden && i.form === 'wardrobe' && i.slideOpen !== undefined,
      )
    if (wardrobe) {
      az = wardrobe.r - (lifted ? 68 : 44)
      alt = lifted ? 66 : 39
    }
    if (lifted && !wardrobe) {
      // Look past the wardrobe to see both drawer interiors and the chair.
      az = lifted.r + (isDrawerBed(lifted) ? drawerSign(lifted) * 151 : -41)
      alt = isDrawerBed(lifted) ? 61 : 36
    }
    if (get().shopping && room === 'yard') {
      az = 73
      alt = 50
    }
    if (get().overhead) {
      az = 0
      alt = 90
    }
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
    gesture,
    has3d: !!renderer,
    pan(dx, dy) {
      panX += dx
      panY += dy
      draw()
    },
    rotate(dx, dy) {
      get().overhead = false
      az -= dx * 0.38
      alt = Math.max(12, Math.min(89.8, alt + dy * 0.28))
      draw()
    },
    zoom(k) {
      if (phone.matches) {
        const anchor = [W / 2 + offsetX, H / 2 + offsetY]
        return gesture(anchor, anchor, k)
      }
      zoom = Math.min(5, Math.max(0.35, zoom * k))
      draw()
    },
    move(i, visible = true, blocked = false) {
      const g = items.find((g) => g.userData.item.id === i.id)
      if (g) {
        g.visible = visible
        showBlocked(g, blocked)
        g.rotation.y = i.r * rad
        g.position.set(i.x, i.y, i.z)
        g.userData.item = { ...i }
      }
      draw()
    },
  }
}
function drawPlan(svg, s, k, w, h, x, z, mobile) {
  const all = s.room === 'all'
  svg.setAttribute('viewBox', [x - w / 2 / k, z - h / 2 / k, w / k, h / k].join(' '))
  const font = mobile ? 11 / k : Math.min(all ? 21 : 14, 12 / k),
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
  let markup = `<defs>
    <pattern id="grain" width="30" height="12" patternUnits="userSpaceOnUse">
      <path d="M0 2Q10 3 16 2T30 2M0 7H30M8 10H27" stroke="#fff6d9" stroke-opacity=".19" stroke-width=".87" fill="none"/>
    </pattern>
    <pattern id="plank" patternTransform="rotate(90)" width="240" height="60" patternUnits="userSpaceOnUse">
      <rect width="240" height="60" fill="#e2c9ad"/>
      <path d="M0 0H240M0 15H240M0 30H240M0 45H240M27 0V15M142 0V15M83 15V30M198 15V30M10 30V45M113 30V45M66 45V60M172 45V60" fill="none" stroke="#815d37" stroke-opacity=".15" stroke-width=".6"/>
    </pattern>
    <pattern id="porcelain" width="60" height="60" patternUnits="userSpaceOnUse">
      <rect width="60" height="60" fill="#f0ebe2" stroke="#d3c9ba" stroke-width=".8"/>
    </pattern>
    <pattern id="wet-tile" width="30" height="30" patternUnits="userSpaceOnUse">
      <rect width="30" height="30" fill="#e0dacf" stroke="#c4bcac" stroke-width=".7"/>
    </pattern>
    <pattern id="deck" width="60" height="15" patternUnits="userSpaceOnUse">
      <rect width="60" height="15" fill="#d4b592"/>
      <path d="M0 0H60" stroke="#967453" stroke-width="1.4"/>
    </pattern>
  </defs>`
  const floors = { oak: 'plank', stone: 'porcelain', tile: 'wet-tile', deck: 'deck' }
  const ids = all ? roomIds : [s.room]
  for (const id of ids) {
    for (const [a, b, c, d] of rects(id))
      markup += rec(a, b, c - a, d - b, 'url(#' + floors[rooms[id][1]] + ')')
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
  const spot = entrySpot(s, s.items)
  markup += doorPlan(s.room, k, !!spot)
  if (spot)
    markup +=
      '<g transform="translate(' +
      spot.join(' ') +
      ')"><circle r="22" fill="#d4eadb" stroke="#216451"/><path d="M-3 -14L0 -19L3 -14Z" fill="#216451"/>' +
      label(0, 4, '站位', '#215341', 10) +
      '</g>'
  // Coordinates of each symbol are local centimetres at its native size. A single
  // scale converts the drawing to the edited footprint, including rotated items.
  const visible = s.items.filter(
    (i) =>
      !i.hidden && ids.includes(i.room) && (!mounted(i) || s.selected === i.id || s.trial?.item.id === i.id),
  )
  const ink = '#594e42',
    line = '#56453389',
    highlight = '#fff8e6a6'
  function symbol(i) {
    const c = i.color
    const rect = (a, b, u, v, fill, rad = 0, stroke = 'none') =>
      `<rect x="${a - u / 2}" y="${b - v / 2}" width="${u}" height="${v}" rx="${rad}" fill="${fill}" stroke="${stroke}"/>`
    const oval = (a, b, u, v, fill, stroke = 'none') =>
      `<ellipse cx="${a}" cy="${b}" rx="${u}" ry="${v}" fill="${fill}" stroke="${stroke}"/>`
    const shape = (d, fill, stroke = 'none') => `<path d="${d}" fill="${fill}" stroke="${stroke}"/>`
    const turn = (a, b, deg, body) => `<g transform="translate(${a} ${b}) rotate(${deg})">${body}</g>`
    const draw = (u, v, body) =>
      `<g transform="scale(${i.w / u} ${i.d / v})" stroke-width="${Math.min(pen * 0.84, 1.9)}" stroke-linejoin="round" stroke-linecap="round">${body}</g>`
    const wood = (u, v, rad = 2) => rect(0, 0, u, v, c, rad, ink) + rect(0, 0, u, v, 'url(#grain)', rad)
    const foliage = (a, b, r) => {
      let out = oval(0, 0, 12, 12, '#e9dfce', line) + oval(0, 0, 10, 10, '#654b36')
      for (let j = 0; j < 9; j++)
        out += turn(
          0,
          0,
          j * 137,
          shape(
            j < 5 ? 'M0 0Q-18 -10 0 -22Q16 -8 0 0' : 'M0 0Q-12 -7 0 -15Q11 -4 0 0',
            ['#506853', '#6f8056', '#889969'][j % 3],
          ),
        )
      return `<g transform="translate(${a} ${b}) scale(${r / 22})">${out}</g>`
    }
    if (partOf(i)) return joineryPlan(i, s.cabinet, { draw, rect, wood, oval, ink, line, shape })
    if (isAC(i))
      return draw(
        85,
        23,
        rect(0, 0, 85, 23, '#f7f6f0', 4, ink) +
          rect(0, -3, 74, 9, '#727a7c', 1.5) +
          shape('M-36 -4.5H36M-36 -1.5H36M-19 -7V1M0 -7V1M19 -7V1', 'none', '#dfe4e3') +
          rect(0, 8, 75, 3, '#454f52', 1.5) +
          rect(29, 4, 5, 1.7, '#429d9d', 0.8),
      )
    switch (i.form) {
      case 'glass':
        return draw(
          80,
          3,
          rect(0, 0, 80, 3, c, 0.5, '#367375') +
            rect(-39, 0, 2, 3, '#4d6269') +
            rect(38, 0, 3, 3, '#799399') +
            shape('M-34 0H34', 'none', '#ecffff'),
        )
      case 'sofa': {
        let out = rect(0, 0, 215, 90, c, 7, ink)
        const seats = i.detail === 'Two-seat sofa' ? [-45, 45] : [-60, 0, 60]
        const width = 180 / seats.length - 1
        for (const a of seats)
          out += rect(a, 12, width, 62, '#ffffff2b', 6, line) + rect(a, -25, width, 25, '#fff8eb61', 6, line)
        for (const a of [-98, 98]) out += rect(a, 0, 17, 88, '#ffffff33', 5, line)
        if (s.decor) {
          out +=
            shape('M33 -7Q53 -13 73 -5L76 43H35Z', '#807165') + shape('M36 33H75M36 38H75', 'none', highlight)
          for (const [a, b, angle, col] of [
            [-68, -4, 12, '#504b47'],
            [-48, 9, -8, '#8b644a'],
            [68, -4, -12, '#efe1c8'],
            [48, 9, 8, '#454443'],
          ])
            out += turn(a, b, angle, rect(0, 0, 36, 23, col, 6, line))
        }
        return draw(215, 90, out)
      }
      case 'table': {
        let out = wood(160, 85, 3)
        if (s.decor) {
          const setting =
            oval(0, 0, 17.6, 17.6, '#d1b994') +
            oval(0, 0, 11.7, 11.7, '#fffaf0', line) +
            oval(0, 0, 6.5, 6.5, '#dfdcc5') +
            rect(-15, 0, 5, 19, '#73816a', 1) +
            rect(14, 0, 1.6, 18, '#efeadf') +
            oval(15, -15, 3.2, 3.2, '#b6c8c0', line)
          for (const a of [-40, 40]) for (const b of [-23, 23]) out += turn(a, b, b < 0 ? 180 : 0, setting)
          out += foliage(0, 0, 12)
        }
        return draw(160, 85, out)
      }
      case 'seat':
        return draw(
          48,
          51,
          rect(0, 1.5, 48, 48, c, 8, ink) +
            rect(0, 3, 41, 37, '#fff8eb35', 8, line) +
            shape('M-24 -10V-16Q0 -34 24 -16V-10Q0 -26 -24 -10', c, ink),
        )
      case 'tvunit':
        return draw(
          180,
          38,
          wood(180, 38) +
            rect(0, 16, 178, 4, '#4c312859') +
            rect(0, 16, 60, 4, '#42382e') +
            (s.decor
              ? foliage(-75, -3, 10) + oval(76, 1, 7, 7, '#ba8361', line) + oval(76, 1, 3, 3, '#6f5444')
              : ''),
        )
      case 'tv':
        return draw(
          123,
          26,
          rect(-43, 0, 3.2, 26, c, 1) +
            rect(43, 0, 3.2, 26, c, 1) +
            rect(0, -4.4, 91, 3.7, '#30302d', 1) +
            rect(0, -1.75, 123, 4, c, 1, '#12161b') +
            rect(0, 0, 121, 1.2, '#a1b9b2'),
        )
      case 'plant':
        return draw(45, 45, foliage(0, 0, 22.5))
      case 'vanity':
        return draw(
          80,
          40,
          wood(80, 40) + rect(0, 17, 69, 4, '#5839205c', 1) + oval(0, 18, 2, 1.7, '#e2c999'),
        )
      case 'stool': {
        // A dashed rim shows the outline of a seat under a writing table.
        const stool = box(i)
        const under = visible.some(
          (j) =>
            j.form === 'vanity' &&
            j.y + j.h > i.y + i.h &&
            box(j).every((n, t) => (t < 2 ? n <= stool[t] : n >= stool[t])),
        )
        const seat = oval(0, 0, 16, 16, c, ink) + oval(0, 0, 13, 13, '#ffffff22', highlight)
        return draw(32, 32, under ? '<g opacity=".8" stroke-dasharray="4 2">' + seat + '</g>' : seat)
      }
      case 'wardrobe':
        if (i.key === 'slim' && i.detail?.startsWith('Sliding · ')) {
          let panels = wood(120, 55)
          for (const side of [-1, 1]) {
            const x = (i.slideOpen || side) * 28.5
            const z = side === 1 ? 25 : 21
            panels += rect(x, z, 60, 2.7, '#fff8e9', 0.6, ink)
          }
          if (i.slideOpen) panels += rect(-i.slideOpen * 29, 20, 50, 5, '#8ea590', 0.8)
          return draw(120, 55, panels)
        }
        if (i.detail?.startsWith('Hinged')) {
          const seam = i.w === 75 ? -40 / 3 : 0
          return draw(
            80,
            40,
            wood(80, 40) +
              rect(0, 17, 79, 5, '#ded6c8', 0.5, line) +
              rect(seam, 17, 0.5, 5, ink) +
              rect(seam - 3, 19, 2, 2, '#765843', 1) +
              rect(seam + 3, 19, 2, 2, '#765843', 1),
          )
        }
        return i.w <= 120
          ? draw(
              80,
              40,
              wood(80, 40) + rect(0, 16, 77, 6, '#ddd2bc', 1, line) + rect(-30, 17, 4, 3, '#836a50', 1),
            )
          : draw(
              200,
              66,
              wood(200, 66) +
                rect(-49, 27, 99, 5, '#382f26') +
                rect(49, 30, 99, 5, '#382f26') +
                rect(0, -3, 2, 54, line),
            )
      case 'showcase':
      case 'pegboard':
        return draw(
          i.w,
          i.d,
          rect(0, 0, i.w, i.d, c, 2, ink) + rect(0, 0, i.w - 4, i.d - 5, '#8c8175', 1, ink),
        )
      case 'cabinet': {
        let out = wood(121, 37)
        for (const a of [-39, 0, 39])
          out += rect(a, 14, 36, 6, '#b3c4bc', 1, ink) + oval(a + 12, 16, 1.5, 1.5, '#dbba86')
        return draw(121, 37, out)
      }
      case 'bed': {
        const accent = { second: '#897969', third: '#726e6a' }[i.room] || '#44413f'
        let drawers = ''
        const drawersCheck =
          s.renovated &&
          s.cabinet?.tray &&
          !s.trial &&
          !s.selected &&
          !s.shopping &&
          i.room === 'second' &&
          isDrawerBed(i) &&
          drawerStudy(s.items)
        if ((i.showStorage || drawersCheck) && isDrawerBed(i)) {
          const { sign, depth, trays } = drawerCheck(i, s.items)
          for (const { door, box, along } of trays) {
            if (drawersCheck && !(along < 0 ? drawersCheck.headOK : drawersCheck.footOK)) continue
            const x = (sign * (i.w + depth)) / 2
            const edge = door ? '#b45518' : ink
            drawers += rect(x, along, depth, box.d, door ? '#ffdcac' : '#f5f4f1', 1.6, edge)
            drawers += rect(x, along, depth - 5, box.d - 5, 'none', 1.2, edge)
            drawers += rect(x + sign * (depth / 2 - 4), along, 1.5, 14, edge, 0.5)
          }
        }
        let out =
          wood(195, 210, 3) +
          rect(0, 2, 187, 198, '#fffbf0', 5, line) +
          rect(0, -35, 187, 24, '#f3ebdd', 3, line)
        for (const side of [-1, 1])
          out += turn(
            45 * side,
            -73,
            side * 2,
            rect(0, 0, 83, 42, '#fffdf6', 8, line) + rect(0, 14, 71, 29, '#d8cbbb', 7, line),
          )
        return (
          drawers +
          draw(
            195,
            210,
            out +
              rect(0, -43, 67, 22, accent, 7, line) +
              rect(0, 61, 190, 60, accent, 2) +
              shape('M-94 78H94M-94 83H94', 'none', highlight),
          )
        )
      }
      case 'desk': {
        if (['cfdrawer', 'arise140', 'arise160', 'anker160'].includes(i.key)) {
          const carbon = i.key === 'cfdrawer',
            fixed = i.key === 'anker160'
          let out = carbon
            ? shape(
                'M-77 -30H77Q80 -30 80 -27V27Q80 30 77 30H41C37 30 36 26 32 26H-32C-36 26 -37 30 -41 30H-77Q-80 30 -80 27V-27Q-80 -30 -77 -30Z',
                c,
                ink,
              )
            : wood(160, 60, 2)
          if (fixed) out += rect(59, 29, 39, 2, '#292321', 1)
          else {
            const w = i.key === 'arise140' ? 71 : 62
            if (i.drawerOpen)
              out += rect(0, 37, w, 17, '#22262b', 1, ink) + rect(0, 36, w - 3, 13, '#44474c', 1)
            out +=
              rect(0, i.drawerOpen ? 45 : carbon ? 25 : 29, w, 1.4, '#18191c', 0.5, highlight) +
              rect(60, 28, 15, 3, '#151619', 1)
          }
          if (s.decor) {
            const offset = i.key === 'arise140' ? -2 : -12
            out += turn(
              offset,
              0,
              0,
              rect(-6, 12, 44, 14, '#16171a', 1, highlight) +
                rect(28, 12, 26, 22, '#212329', 1) +
                oval(28, 11, 3.4, 5, '#41464c'),
            )
            for (const side of [-1, 1])
              out +=
                turn(offset + side * 26, -15, side * 9, rect(0, 0, 51, 4, '#101319', 1, highlight)) +
                rect(offset + side * 61, -6, 9, 12, '#1f2126', 1, line)
          }
          return draw(160, 60, out)
        }
        if (i.key === 'magnus') {
          let out = rect(0, 0, 150, 70, c, 1, ink) + rect(0, -29, 149, 10, '#373535')
          if (s.decor) {
            out +=
              rect(0, 13, 82, 31, '#17181a', 1) +
              rect(-6, 14, 42, 14, '#454446', 1) +
              oval(26, 14, 4, 6, '#383839')
            for (const side of [-1, 1])
              out +=
                turn(side * 25, -16, side * 10, rect(0, 0, 50, 4, '#09090b', 0.7, highlight)) +
                rect(side * 62, -12, 10, 13, '#161617', 1, line)
          }
          return draw(150, 70, out)
        }
        let out = rect(0, 0, 160, 80, c, 3, ink)
        if (s.decor) {
          const offset = i.room === 'second' ? -20 : 0
          out += turn(
            offset,
            0,
            0,
            rect(0, -20, 26, 16, '#54504d', 2) +
              rect(0, -20, 70, 5, '#a7aca4', 2) +
              rect(3, 13, 81, 32, '#48484e', 2) +
              rect(-5, 14, 43, 15, '#777774', 2) +
              oval(25, 14, 4, 6, '#18191c') +
              rect(-46, -20, 10, 10, '#424243', 2) +
              rect(46, -20, 10, 10, '#424243', 2),
          )
          out += foliage(offset ? 60 : -66, -23, 8)
        }
        return draw(160, 80, out)
      }
      case 'chair':
        if (i.key === 'duov3')
          return draw(
            65.5,
            65.5,
            oval(0, 0, 32.75, 32.75, '#21232820', line) +
              rect(0, 0, 50, 49, c, 8, ink) +
              rect(0, 3, 30, 40, '#15171c', 6, line) +
              rect(0, -22, 53, 11, '#303138', 5, ink) +
              rect(0, -26, 24, 12, c, 5, ink) +
              rect(-28, 0, 7, 41, '#414247', 3, ink) +
              rect(28, 0, 7, 41, '#414247', 3, ink) +
              shape('M-5 -26H-2L-4 -23', 'none', '#c04146') +
              shape('M-1 -26H5', 'none', highlight),
          )
        return draw(
          70,
          70,
          oval(0, 0, 35, 35, '#37352e26', line) +
            rect(0, 1, 54, 49, c, 10, ink) +
            rect(0, -22, 47, 18, '#524f4d', 5, ink) +
            rect(-29, 3, 9, 26, '#545452', 3, ink) +
            rect(29, 3, 9, 26, '#545452', 3, ink) +
            shape('M-6 -26L0 -20L6 -26', 'none', '#c88461'),
        )
      case 'base':
        return draw(
          282,
          60,
          rect(0, 0, 282, 60, c, 2, ink) +
            rect(0, 0, 280, 56, '#fffdf7cb', 1) +
            rect(0, 28, 281, 2, '#b9ad99'),
        )
      case 'toilet':
        return draw(
          40,
          68,
          oval(0, 8, 19, 26, c, ink) +
            oval(0, 9, 13, 18, '#e7e8e2', line) +
            rect(0, -24, 40, 20, c, 4, ink) +
            oval(0, -22, 2, 2, '#979c99'),
        )
      case 'basin':
      case 'sink':
        return draw(
          55,
          45,
          rect(0, 0, 55, 45, c, 5, ink) +
            rect(0, 3, 46, 30, '#d1d8d6', 7, line) +
            oval(0, 6, 2.3, 2.3, '#797d77') +
            rect(0, -11, 4, 17, '#818785', 2),
        )
      case 'hob': {
        let out = rect(0, 0, 60, 51, c, 2, ink)
        for (const a of [-14, 14]) for (const b of [-12, 12]) out += oval(a, b, 9, 9, 'none', '#bfc0bf')
        return draw(60, 51, out)
      }
      case 'hood':
        return draw(60, 41, rect(0, 0, 60, 41, c, 2, ink) + rect(0, 19, 58, 2, '#373739'))
      case 'fridge':
        if (i.w < 80)
          return draw(60, 65, rect(0, 0, 60, 65, c, 3, ink) + rect(0, 28, 56, 6, '#dcdedc', 2, line))
        return draw(
          90,
          72,
          rect(0, 0, 90, 72, c, 3, ink) +
            rect(-22, 32, 43, 6, '#dcdedc', 2, line) +
            rect(22, 32, 43, 6, '#dcdedc', 2, line),
        )
      case 'washer':
        return draw(
          60,
          62,
          rect(0, 0, 60, 62, c, 2, ink) + rect(0, 26, 56, 8, '#acb4b2', 1) + oval(13, 26, 3, 3, ink),
        )
      default:
        return draw(80, 45, rect(0, 0, 80, 45, c, 3, ink))
    }
  }

  const run = joineryRun(visible)
  if (run.seam)
    markup += rec(
      box(run.head)[0],
      box(run.head)[3] - 0.3,
      run.head.d,
      box(run.robe)[1] - box(run.head)[3] + 0.6,
      '#bb9470',
    )
  for (const i of planLayers(visible, s.trial?.reason && s.trial.item.id)) {
    const ghosted = s.trial?.reason && (s.trial.item.id === i.id || s.trial.screen?.id === i.id)
    markup += `<g opacity="${ghosted ? 0.48 : i.form === 'hood' ? 0.25 : 1}" transform="translate(${i.x} ${i.z}) rotate(${-i.r})">${symbol(i)}`
    if (!contained(i)) markup += rec(-i.w / 2, -i.d / 2, i.w, i.d, '#e0613233', '#cf502c', 2)
    markup += '</g>'
  }
  if (s.renovated && !s.shopping && s.cabinet?.fan && (s.room === 'second' || s.room === 'all'))
    markup += fanOverlay(visible, s.cabinet)
  const selected = visible.find((i) => i.id === s.selected)
  if (selected) {
    const [l, t, r, b] = box(selected)
    markup += rec(l - 2, t - 2, r - l + 4, b - t + 4, 'none', '#e26931', 3)
  }
  if (all && !s.trial && !s.dimensions)
    for (const id of ids) {
      if (['ledge', 'foyer', 'hall'].includes(id)) continue
      const room = rects(id)[0],
        [a, mid] = pos(room),
        b =
          id === 'dining' && visible.some((i) => i.room === 'dining')
            ? room[1] + (mid - room[1]) * 0.34
            : mid,
        title = roomName(id),
        name =
          mobile && (title.length * 0.55 + 1) * font > room[2] - room[0] ? shortName[id] || title : title,
        cw = font * (name.length * 0.55 + 1)
      if (mobile && (cw > room[2] - room[0] || font * 2 > room[3] - room[1])) continue
      markup +=
        '<g data-room="' +
        id +
        '" style="cursor:pointer">' +
        rec(a - cw / 2, b - font, cw, font * 1.65, '#fffdf7e8', 'none', 5) +
        label(a, b + font * 0.25, name) +
        '</g>'
    }
  svg.innerHTML = markup
}
