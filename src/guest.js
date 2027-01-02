import { roomLabels } from './room-labels.js'
import {
  createElement,
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleHelp,
  DoorOpen,
  Eye,
  Footprints,
  Hand,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Minus,
  Plus,
  Scan,
  X,
} from 'lucide'
import { readTour } from './guest-data.js'
import { createView } from './view.js'
import { createTour } from './tour.js'
import { pinchPair, shortLandscape } from './mobile.js'
import { dimensionOverlay } from './dimensions.js'
import { roomIds, roomName } from './plan.js'
import { roomSwitch } from './room-switch.js'
import { displayItems } from './seat-control.js'
import { restoreDesign, changeDesign, carpentryDefault, requestedDesign, fromSwitch } from './room-design.js'

const $ = (q) => document.querySelector(q)
const icons = {
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleHelp,
  DoorOpen,
  Eye,
  Footprints,
  Hand,
  LocateFixed,
  Map: MapIcon,
  MapPin,
  Minus,
  Plus,
  Scan,
  X,
}
for (const el of document.querySelectorAll('[data-i]')) {
  const icon = el.dataset.i
  el.replaceWith(
    createElement(icons[icon], {
      class: 'lucide lucide-' + icon.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase(),
      'aria-hidden': 'true',
    }),
  )
}

const stage = $('#stage')
const dialog = $('dialog')
const options = new URLSearchParams(location.search)
const start = options.get('walk') || options.get('room')
const state = {
  renovated: requestedDesign(options.get('layout')),
  cabinet: carpentryDefault(),
  mode: '3d',
  room: roomIds.includes(start) ? start : requestedDesign(options.get('layout')) && !start ? 'second' : 'all',
  layout: 'shell',
  items: [],
  overhead: !requestedDesign(options.get('layout')),
  dimensions: false,
  wall: 'auto',
  decor: true,
  tool: 'select',
  selected: null,
}
const rendered = new Proxy(state, {
  get(target, key) {
    return key === 'items' ? displayItems(target) : target[key]
  },
})
const view = createView(stage, () => rendered)
const tour = createTour(rendered, view, { leave: () => setMode('3d'), toast, closePop: () => {} })
const touches = new Map()
const walking = () => state.mode === 'walk'
const designs = roomSwitch(rendered, view, {
  select(active) {
    if (active !== state.renovated) state.overhead = !active
    changeDesign(state, active)
    choose('second')
  },
  refresh: controls,
  blocked: () => revision === null,
  toast,
})
let notice
function toast(message) {
  clearTimeout(notice)
  $('#toast').textContent = message
  notice = setTimeout(() => ($('#toast').textContent = ''), 2800)
}
function controls() {
  designs.update()
  for (const button of document.querySelectorAll('[data-mode]')) {
    const mode = button.dataset.mode
    button.disabled = revision === null || (!view.has3d && mode !== '2d')
    button.classList.toggle('active', state.mode === mode)
    button.setAttribute('aria-pressed', String(state.mode === mode))
  }
  $('#room-name').textContent = roomName(state.room)
  $('#angle').hidden = state.mode !== '3d'
  $('#angle span').textContent = state.overhead ? 'Angle' : 'Top view'
  $('#angle').setAttribute('aria-label', $('#angle span').textContent)
  $('[data-cmd=pan]').hidden = state.mode !== '3d'
  $('[data-cmd=pan]').setAttribute('aria-pressed', String(state.tool === 'pan'))
  $('[data-cmd=dimensions]').setAttribute('aria-pressed', String(state.dimensions))
  $('#hint').textContent =
    (state.mode === '2d' || state.tool === 'pan' ? 'Drag to pan' : 'Drag to rotate') + '   ·   Scroll to zoom'
}
function setMode(mode) {
  if (state.mode === mode || (!view.has3d && mode !== '2d')) return
  touches.clear()
  const leaving = walking()
  if (leaving) tour.exit()
  if (mode === 'walk' && !tour.enter(state.room)) return
  state.mode = mode
  state.tool = 'select'
  controls()
  view.reset()
  view.updateScene()
  if (leaving) refresh()
}
function choose(id) {
  if (!roomIds.includes(id) && id !== 'all') return
  dialog.close()
  if (walking()) {
    if (tour.jump(id)) state.room = id
    return
  }
  state.room = id
  view.reset()
  view.updateScene()
  controls()
}
function modal(rooms) {
  tour.stop()
  const current = state.walk?.room || state.room
  $('#modalTitle').textContent = rooms ? 'Choose a room' : 'Explore the home'
  $('.content').innerHTML = rooms
    ? '<div class="room-pick">' +
      ['all', ...roomIds]
        .filter((id) => !walking() || id !== 'ledge')
        .map((id) =>
          id === 'second' && !walking()
            ? `<button aria-current="${current === id && !state.renovated}" data-layout="base">Bedroom 2 · 原布局</button><button aria-current="${current === id && state.renovated === true}" data-layout="fitted">Bedroom 2 · 装修版 1.0</button><button aria-current="${current === id && state.renovated === 'v2'}" data-layout="v2">Bedroom 2 · 装修版 2.0</button><button aria-current="${current === id && state.renovated === 'v3'}" data-layout="v3">Bedroom 2 · 3.0 衣柜朝门</button>`
            : `<button aria-current="${current === id}" data-room="${id}">${roomName(id)}</button>`,
        )
        .join('') +
      '</div>'
    : '<p>This tour shows the latest saved layout. Your camera and measurements stay on this device. Changes appear automatically outside Walk.</p>' +
      '<h3>3D &amp; Plan</h3><p>Choose a room or tap a room name. Drag to rotate in 3D. Use the hand to pan. Pinch or scroll to zoom and tap the percentage to reset. Select cm / ft to see dimensions.</p>' +
      '<h3>Walk</h3><p>Drag to look around. Use the joystick, WASD or tap a clear spot on the floor to walk. Choose another room to jump there. Return to 3D or Plan to exit.</p>'
  dialog.showModal()
}
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close()
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) return
  const { cmd, mode, room } = b.dataset
  if (cmd === 'retry') return refresh()
  if (revision === null) return
  if (mode) return setMode(mode)
  if (b.dataset.layout) return designs.choose(fromSwitch(b.dataset.layout))
  if (room) return choose(room)
  switch (cmd) {
    case 'rooms':
      return modal(true)
    case 'help':
      return modal(false)
    case 'close':
      return dialog.close()
    case 'map':
      return $('#mini').classList.toggle('collapsed')
    case 'recenter':
      return tour.jump(state.walk.room || state.room)
    case 'pace':
      return tour.cyclePace()
    case 'pan':
      state.tool = state.tool === 'pan' ? 'select' : 'pan'
      break
    case 'dimensions':
      state.dimensions = !state.dimensions
      break
    case 'angle':
      state.overhead = !state.overhead
      view.reset()
      break
    case 'reset':
      return view.reset()
    case 'minus':
      return view.zoom(1 / 1.2)
    case 'plus':
      return view.zoom(1.2)
    default:
      return
  }
  controls()
  view.draw()
})

// Camera gestures never pick up a piece, even if the gesture starts on furniture.
const local = (e) => {
  const r = stage.getBoundingClientRect()
  return [e.clientX - r.left, e.clientY - r.top]
}
let tap, pan
stage.oncontextmenu = (e) => e.preventDefault()
stage.onpointerdown = (e) => {
  if (revision === null) return
  if (walking()) return tour.down(e)
  const point = local(e)
  stage.setPointerCapture(e.pointerId)
  touches.set(e.pointerId, point)
  tap = touches.size === 1 ? { point, room: e.target.closest('[data-room]')?.dataset.room } : null
  pan = state.mode === '2d' || state.tool === 'pan' || e.shiftKey || e.button !== 0
}
stage.onpointermove = (e) => {
  if (walking()) return tour.move(e)
  const old = touches.get(e.pointerId)
  if (!old) return
  const [x, y] = local(e)
  if (tap && Math.hypot(tap.point[0] - x, tap.point[1] - y) < 5) return
  tap = null
  const before = pinchPair(touches)
  touches.set(e.pointerId, [x, y])
  const after = pinchPair(touches)
  if (before && after) return view.gesture(before.mid, after.mid, after.span / before.span)
  if (touches.size !== 1) return
  if (pan) return view.pan(x - old[0], y - old[1])
  const overhead = state.overhead
  view.rotate(x - old[0], y - old[1])
  if (overhead) controls()
}
stage.onlostpointercapture =
  stage.onpointercancel =
  stage.onpointerup =
    (e) => {
      if (walking()) return tour.up(e)
      if (!touches.delete(e.pointerId)) return
      if (e.type === 'pointerup' && tap?.room) choose(tap.room)
      tap = null
    }
stage.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    if (!walking() && revision !== null)
      view.zoom(Math.exp(-Math.max(-200, Math.min(200, e.deltaY)) * 0.0016))
  },
  { passive: false },
)

state.onDraw = (s) => {
  if (revision === null) return
  const w = stage.clientWidth,
    h = stage.clientHeight
  $('#guide').innerHTML = dimensionOverlay(s, view.screen, w, h, [], shortLandscape.matches)
  roomLabels($('#marks'), s, view.screen, w, h)
}

let revision = null,
  busy = false
async function refresh() {
  if (busy || document.hidden || walking() || touches.size || designs.open) return
  busy = true
  try {
    const data = await readTour(revision)
    $('#retry').hidden = true
    // Avoid a changing collision map under a visitor or interrupting a drag.
    if (!data || walking() || touches.size || designs.open) return
    const first = revision === null
    state.layout = data.layout
    restoreDesign(state, data.items, data.builtins, data.builtins2, data.builtins3)
    view.updateScene()
    revision = data.revision
    if (first) {
      view.reset()
      controls()
      $('#waiting').hidden = true
      if (!view.has3d) toast('3D unavailable on this device. Showing the floor plan.')
      else if (state.room === 'second' && options.get('inspect') === 'compare') designs.compare()
      else if (state.room === 'second' && state.renovated === 'v3' && options.get('inspect') === 'access')
        designs.tryEntry()
      else if (state.renovated && options.get('inspect') === 'fan') designs.review()
      else if (options.has('walk')) setMode('walk')
    } else toast('Layout updated')
  } catch {
    if (revision === null) {
      $('#waiting strong').textContent = 'Couldn’t load the home. Check your connection.'
      $('#waiting button').hidden = false
    } else $('#retry').hidden = false
  } finally {
    busy = false
  }
}
controls()
refresh()
setInterval(refresh, 6000)
document.addEventListener('visibilitychange', refresh)
addEventListener('online', refresh)
addEventListener('pageshow', refresh)
