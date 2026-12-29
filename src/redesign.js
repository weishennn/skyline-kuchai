import { roomIds, rects, roomName, bounds, box, round } from './plan.js'
import { carry, relocate, trialPose, returnPose, stash, clearances } from './placement.js'

export function createMover(state, view, { commit, changeTool, toast, ui }) {
  const $ = (s) => document.querySelector(s)
  const pad = $('#placeBar'),
    zone = $('#storeDrop'),
    outline = $('#footprint'),
    stage = $('#stage')
  let current = null,
    pending = false,
    drop = false
  const active = () => !!current
  function close() {
    current = null
    state.trial = null
    pad.hidden = true
    document.body.classList.remove('placing', 'tap-place')
    outline.innerHTML = ''
    drop = false
    pending = false
  }
  function cancel() {
    if (!current) return
    close()
    view.updateItems()
    ui()
  }
  function begin(i, { drag = false, rotate = false } = {}) {
    if (current) cancel()
    changeTool('select')
    const room = state.room === 'all' ? i.room : state.room
    current = i
    const original = { ...i, room, hidden: false, parked: false }
    if (rotate) original.r = (i.r + 90) % 360
    const [a, t, b, u] = bounds(room)
    const start =
      drag || rotate
        ? original
        : returnPose(i, room, state.items) || { ...original, x: (a + b) / 2, z: (t + u) / 2 }
    pending = drag
    pad.hidden = false
    document.body.classList.add('placing')
    document.body.classList.toggle('tap-place', !drag)
    $('#toast').textContent = ''
    state.trial = trialPose(start, start.x, start.z, room, state.items, false)
    view.updateItems()
    show()
    stage.focus({ preventScroll: true })
  }
  function show() {
    const { item, reason } = state.trial
    state.trial.storing = drop
    const screen = carry(current, item, state.items)
    state.trial.screen = screen
    if (screen) view.move(screen, !reason && !drop)
    zone.classList.toggle('on', drop)
    $('#placeStatus').textContent = drop
      ? 'Release to keep in Storage'
      : reason
        ? reason + ' · Try another spot'
        : item.name + (screen ? ' + TV' : '') + '  ·  ' + roomName(item.room) + '  ·  ' + item.r + '°'
    pad.classList.toggle('bad', !!reason && !drop)
    $('#placeDone').disabled = !!reason || drop
    $('#placeDone').textContent = pending ? 'Release' : 'Place'
    view.move(item, !reason && !drop)
  }
  function aim(x, z, evt = null, snap = state.snap) {
    const p = state.trial.item
    const room =
      state.room === 'all'
        ? roomIds.find((id) => rects(id).some(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d)) ||
          p.room
        : state.room
    const r = stage.getBoundingClientRect(),
      q = zone.getBoundingClientRect()
    const [l, t, h, b] = bounds(state.room)
    const outside = (pending || evt?.buttons) && (x < l - 35 || z < t - 35 || x > h + 35 || z > b + 35)
    drop =
      !!evt &&
      (outside ||
        evt.clientX > r.right ||
        evt.clientY > r.bottom ||
        (evt.clientX >= q.left - 7 &&
          evt.clientX <= q.right + 7 &&
          evt.clientY >= q.top - 7 &&
          evt.clientY <= q.bottom + 7))
    state.trial = trialPose(p, x, z, room, state.items, snap && !evt?.altKey)
    show()
  }
  function rotate() {
    const j = state.trial.item
    j.r = (j.r + 90) % 360
    aim(j.x, j.z, null, false)
  }
  function nudge(dx, dz) {
    const j = state.trial.item
    aim(j.x + dx, j.z + dz, null, false)
  }
  function save(store = false) {
    if (!current) return
    if (state.trial.reason && !store) {
      document.body.classList.add('tap-place')
      pending = false
      show()
      return
    }
    const base = current,
      candidate = state.trial.item,
      paired = !!state.trial.screen
    const fromStore = base.parked,
      previousRoom = base.room
    close()
    commit(() => {
      if (store) stash(base, state.items)
      else relocate(base, candidate, state.items)
      state.selected = null
      state.tab = store ? 'storage' : base.gift ? 'gift' : 'mine'
    })
    if (store) toast(base.name + (paired ? ' and TV' : '') + ' moved to Storage')
    else if (fromStore || base.room !== previousRoom) toast('Placed in ' + roomName(base.room))
  }
  function finish() {
    if (pending || drop) save(drop)
    else show()
  }
  function measure(i) {
    if (
      !i ||
      i.hidden ||
      state.mode !== '2d' ||
      !state.dimensions ||
      state.tool !== 'select' ||
      state.room === 'all'
    )
      return ''
    let labels = ''
    for (const { gap, start, end } of clearances(i, state.items)) {
      const [x, y] = view.screen(...start),
        [u, v] = view.screen(...end)
      const dist = Math.hypot(u - x, v - y)
      if (dist < 23) continue
      const midX = (x + u) / 2,
        midY = (y + v) / 2,
        vertical = x === u
      const text = gap + ' cm',
        width = 8 + text.length * 6.5
      const rotate = vertical && dist > width + 10 ? 'rotate(-90)' : ''
      if (!vertical && dist < width * 0.68) continue
      labels +=
        '<g transform="translate(' +
        midX +
        ' ' +
        midY +
        ')" stroke="#295849" fill="none" stroke-width="1.2"><path d="M' +
        (x - midX) +
        ' ' +
        (y - midY) +
        'L' +
        (u - midX) +
        ' ' +
        (v - midY) +
        '"/><g transform="' +
        rotate +
        '"><rect x="' +
        -width / 2 +
        '" y="-9" width="' +
        width +
        '" height="18" fill="#fffdf7" rx="6" stroke-width="0.7"/><text fill="#244b40" stroke="none" text-anchor="middle" font-size="11" font-weight="600" y="3.8">' +
        text +
        '</text></g></g>'
    }
    return labels
  }
  function draw() {
    if (!current) {
      outline.innerHTML = state.selected ? measure(state.items.find((i) => i.id === state.selected)) : ''
      return
    }
    if (drop) {
      outline.innerHTML = ''
      return
    }
    const { item, reason } = state.trial
    const [l, t, r, b] = box(item)
    const corners = [
      [l, t],
      [r, t],
      [r, b],
      [l, b],
    ]
    const color = drop ? '#bd643a' : reason ? '#cb412b' : '#18836a'
    const poly = (height) => corners.map(([x, z]) => view.screen(x, z, height).map(round).join(',')).join(' ')
    const bottom = poly(item.y + 1)
    let trace =
      '<polygon points="' +
      bottom +
      '" fill="' +
      color +
      '" fill-opacity="' +
      (reason ? 0.24 : 0.075) +
      '" stroke="' +
      color +
      '" stroke-width="2.5" stroke-linejoin="round"/>'
    if (reason && state.mode === '3d') {
      const top = poly(item.y + item.h)
      trace +=
        '<g stroke="' +
        color +
        '" stroke-width="1.5" stroke-dasharray="5 4" fill="none"><polygon points="' +
        top +
        '"/>'
      for (const [k, v] of bottom.split(' ').entries())
        trace += '<path d="M' + v + 'L' + top.split(' ')[k] + '"/>'
      trace += '</g>'
    }
    outline.innerHTML = trace + (reason ? '' : measure(item))
  }
  return { active, begin, cancel, aim, rotate, save, finish, nudge, draw }
}
