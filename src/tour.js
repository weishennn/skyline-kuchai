import { masterGap } from './placement.js'
import { studio, furnished, walls, rects, box, roomName } from './plan.js'
import { moveWalker, roomAt, walkStart } from './walk.js'
import { lengthLabel } from './units.js'
import { walkDoorRects } from './doors.js'
import { isHeadboardDesign } from './room-design.js'

const paceKey = 'skyline-walk-speed'
const speeds = [1, 1.5, 2]
export function walkMotion(yaw, strafe, ahead, seconds, pace, goalVector) {
  // The same rate applies to keyboard, touch and floor destinations.
  // Keep partial stick input proportional, and cap diagonals at full speed.
  const step = 115 * pace * Math.max(0, Math.min(seconds, 0.1))
  if (goalVector) {
    const remaining = Math.hypot(...goalVector)
    if (remaining <= step) return [...goalVector, true]
    return [(goalVector[0] * step) / remaining, (goalVector[1] * step) / remaining, false]
  }
  const scale = step / Math.max(1, Math.hypot(strafe, ahead))
  return [
    (strafe * Math.cos(yaw) + ahead * Math.sin(yaw)) * scale,
    (strafe * Math.sin(yaw) - ahead * Math.cos(yaw)) * scale,
    false,
  ]
}

const $ = (q) => document.querySelector(q)
const radians = Math.PI / 180
function mapMarkup(items) {
  const rect = ([x, y, r, b], color) =>
    '<rect x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    (r - x) +
    '" height="' +
    (b - y) +
    '" fill="' +
    color +
    '"/>'
  return (
    rects('all')
      .map((r) => rect(r, '#f9f7f2'))
      .join('') +
    items
      .filter((i) => !i.hidden && i.y < 180)
      .map((i) => rect(box(i), '#c3b4a0'))
      .join('') +
    walls
      .filter((w) => !['door', 'entry', 'slider'].includes(w.k))
      .map(({ x, z, v, l, t, k }) =>
        rect(
          [x, z, x + (v ? t : l), z + (v ? l : t)],
          ['window', 'high'].includes(k) ? '#94a7a9' : '#3f443e',
        ),
      )
      .join('') +
    walkDoorRects.map((door) => rect(door, '#785439')).join('') +
    '<g id="walker"><path d="M0 0L-103 -162Q0 -214 103 -162Z" fill="#dd602c" opacity=".28"/><circle r="42" fill="white"/><circle r="34" fill="#c75324"/><path d="M0 -24L18 14L0 6L-18 14Z" fill="white"/></g>'
  )
}
export function createTour(state, view, { leave, toast, closePop }) {
  const stage = $('#stage'),
    pad = $('#joystick'),
    thumb = $('#stick'),
    hud = $('#tourHud')
  const keys = new Set()
  let pace = 1.5
  try {
    const saved = Number(localStorage.getItem(paceKey))
    if (speeds.includes(saved)) pace = saved
  } catch {}
  function speedLabel() {
    const button = $('#pace')
    button.textContent = pace + '×'
    button.setAttribute('aria-label', 'Walking speed ' + pace + '×. Tap to change')
  }
  function cyclePace() {
    pace = speeds[(speeds.indexOf(pace) + 1) % speeds.length]
    try {
      localStorage.setItem(paceKey, String(pace))
    } catch {}
    speedLabel()
    toast('Walking speed · ' + pace + '×')
  }
  speedLabel()
  let v = [0, 0],
    goal = null,
    handle = null,
    last = 0,
    drag = null,
    padId = null,
    mapReady = false,
    lastNotice = -Infinity
  const running = () => state.mode === 'walk'
  function update() {
    const p = state.walk
    const room = roomAt(p.x, p.z)
    if (room && p.room !== room) {
      p.room = room
      $('#where').textContent = roomName(room)
    }
    $('#walker').setAttribute(
      'transform',
      'translate(' + p.x + ' ' + p.z + ') rotate(' + p.yaw / radians + ')',
    )
    view.draw()
  }
  function jump(id) {
    const point = walkStart(id, state.items, state.layout, state.renovated)
    if (!point) {
      toast('No clear walking space here. Choose another room.')
      return false
    }
    stop()
    lastNotice = -Infinity
    $('#toast').textContent = ''
    const [x, z] = point
    const home = furnished(state.layout)
    const angles = {
      master: studio(state.layout) ? 3.35 : home || state.layout === 'aisle' ? 0 : 7,
      second: isHeadboardDesign(state.renovated)
        ? -68
        : state.renovated
          ? 145
          : home
            ? state.layout === 'entry'
              ? 35
              : 17
            : 0,
      third: home ? 210 : 197,
      living: home ? 4 : 0,
      dining: home ? -20 : 0,
      kitchen: 170,
      bath: 210,
      bath2: 210,
      balcony: 180,
      hall: -90,
      // The open utility door sits just north of the entrance.
      yard: 180,
    }
    const yaw = angles[id] ?? 0
    state.walk = {
      x,
      z,
      studioLens: id === 'master',
      height: 160,
      yaw: yaw * radians,
      pitch:
        ({
          master: studio(state.layout) ? -8.5 : -19,
          second: isHeadboardDesign(state.renovated) ? -5 : state.renovated ? -7 : -25,
          third: -28,
          living: -17,
          dining: -22,
          bath: -25,
          bath2: -25,
          kitchen: -17,
          yard: -54,
        }[id] ?? -12) * radians,
      room: null,
    }
    $('#where').textContent = roomName(id)
    update()
    return true
  }
  function enter(id) {
    $('#mini svg').innerHTML = mapMarkup(state.items)
    if (id === 'ledge') id = 'all'
    if (!jump(id) && !jump('all')) return false
    hud.hidden = false
    if (!mapReady) {
      // Keep the centre of smaller screens free until the map is requested.
      $('#mini').classList.toggle(
        'collapsed',
        getComputedStyle(hud).getPropertyValue('--small-walk').trim() === '1',
      )
      mapReady = true
    }
    $('#guide').innerHTML = ''
    $('#marks').innerHTML = ''
    $('#toast').textContent = ''
    document.body.classList.add('walking')
    return true
  }
  function exit() {
    stop()
    $('#toast').textContent = ''
    state.walk = null
    hud.hidden = true
    document.body.classList.remove('walking')
  }
  function stop() {
    keys.clear()
    v = [0, 0]
    if (drag && stage.hasPointerCapture(drag.id)) stage.releasePointerCapture(drag.id)
    if (padId !== null && pad.hasPointerCapture(padId)) pad.releasePointerCapture(padId)
    drag = null
    padId = null
    goal = null
    thumb.style.transform = ''
    if (handle !== null) cancelAnimationFrame(handle)
    handle = null
  }
  function schedule() {
    if (handle !== null) return
    last = performance.now() - 12
    handle = requestAnimationFrame(step)
  }
  function step(now) {
    if (!running() || $('dialog').open || document.hidden) {
      stop()
      return
    }
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000))
    last = now
    const p = state.walk,
      k = (key) => Number(keys.has(key))
    p.yaw += dt * 1.7 * (k('arrowright') - k('arrowleft') + k('e') - k('q'))
    const strafe = v[0] + k('d') - k('a')
    const ahead = -v[1] + k('w') - k('s') + k('arrowup') - k('arrowdown')
    const [dx, dz, arrived] = walkMotion(
      p.yaw,
      strafe,
      ahead,
      dt,
      keys.has('shift') ? 2 : pace,
      goal && [goal[0] - p.x, goal[1] - p.z],
    )
    if (arrived) goal = null
    if (dx || dz) {
      const [x, z] = moveWalker([p.x, p.z], dx, dz, state.items)
      if (Math.hypot(x - p.x, z - p.z) < 0.04 && Math.hypot(dx, dz) > 0.04) {
        goal = null
        if (now - lastNotice > 2600) {
          lastNotice = now
          const gap = p.room === 'master' ? masterGap(state.items, p) : null
          toast(
            gap !== null && gap < 44
              ? lengthLabel(gap) + ' gap · Needs ' + lengthLabel(44)
              : 'Path blocked · Try another direction',
          )
        }
      }
      p.x = x
      p.z = z
    }
    update()
    handle = keys.size || v[0] || v[1] || goal ? requestAnimationFrame(step) : null
  }
  function key(e) {
    if (!running() || $('dialog').open || e.ctrlKey || e.metaKey || e.altKey) return
    const k = e.key.toLowerCase()
    if (k === 'escape') {
      e.preventDefault()
      closePop()
      leave()
      return
    }
    if (
      !['w', 'a', 's', 'd', 'arrowleft', 'arrowright', 'arrowdown', 'arrowup', 'q', 'e', 'shift'].includes(k)
    )
      return
    e.preventDefault()
    closePop()
    if (k !== 'shift') goal = null
    keys.add(k)
    schedule()
  }
  addEventListener('keydown', key)
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))
  addEventListener('blur', stop)
  addEventListener('resize', stop)
  addEventListener('pagehide', stop)
  document.addEventListener('visibilitychange', stop)
  function steer(e) {
    const r = pad.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2
    // A small dead zone lets a thumb rest on the stick while looking around.
    const d = Math.hypot(x, y)
    const strength = Math.max(0, Math.min(1, (d / r.width - 0.05) / 0.26))
    v = d ? [(x / d) * strength, (y / d) * strength] : [0, 0]
    thumb.style.transform = 'translate(' + v[0] * r.width * 0.29 + 'px,' + v[1] * r.width * 0.29 + 'px)'
    schedule()
  }
  pad.onpointerdown = (e) => {
    if (!running() || padId !== null) return
    closePop()
    e.preventDefault()
    goal = null
    if (drag) drag.steering = true
    padId = e.pointerId
    pad.setPointerCapture(padId)
    steer(e)
  }
  pad.onpointermove = (e) => {
    if (e.pointerId === padId) steer(e)
  }
  pad.onpointerup =
    pad.onpointercancel =
    pad.onlostpointercapture =
      (e) => {
        if (e.pointerId === padId) {
          v = [0, 0]
          padId = null
          thumb.style.transform = ''
        }
      }
  function down(e) {
    if (drag) return
    closePop()
    goal = null
    stage.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId, turn: false, steering: padId !== null }
  }
  function move(e) {
    if (drag?.id !== e.pointerId) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (!drag.turn && Math.hypot(dx, dy) < (e.pointerType === 'touch' ? 6 : 4)) return
    drag.x = e.clientX
    drag.y = e.clientY
    drag.turn = true
    const p = state.walk
    const sensitivity = 2.6 / Math.max(415, stage.clientWidth, stage.clientHeight * 0.7)
    p.yaw -= dx * sensitivity
    p.pitch = Math.min(1.24, Math.max(-1.37, p.pitch + dy * sensitivity))
    update()
  }
  function up(e) {
    if (drag?.id !== e.pointerId) return
    // Lifting the look thumb must never issue a tap-to-walk goal.
    if (!drag.turn && !drag.steering && e.type === 'pointerup') {
      const r = stage.getBoundingClientRect()
      goal = view.walkTarget(e.clientX - r.left, e.clientY - r.top)
      if (goal) schedule()
      else toast('Tap clear floor to walk, or drag to look around')
    }
    drag = null
  }
  stage.addEventListener('lostpointercapture', up)
  return { enter, exit, jump, stop, down, move, up, cyclePace }
}
