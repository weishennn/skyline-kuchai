import { roomIds, rects, roomName, bounds, box, round, size } from './plan.js'
import { feet, lengthLabel, sizeLabel } from './units.js'
import {
  carry,
  relocate,
  trialPose,
  returnPose,
  stash,
  clearances,
  suggestPlacement,
  noRoom,
  violation,
  replaceBed,
} from './placement.js'

export function createMover(state, view, { commit, changeTool, toast, ui }, root = document) {
  const $ = (s) => root.querySelector(s)
  const pad = $('#placeBar'),
    zone = $('#storeDrop'),
    outline = $('#footprint'),
    stage = $('#stage')
  let current = null,
    pending = false,
    fresh = false,
    replacing = null,
    anchor = null,
    drop = false
  const active = () => !!current
  function close() {
    current = null
    state.trial = null
    pad.hidden = true
    root.body.classList.remove('placing', 'tap-place')
    outline.innerHTML = ''
    drop = false
    pending = false
    fresh = false
    replacing = null
    anchor = null
  }
  function cancel() {
    if (!current) return
    close()
    view.updateItems()
    ui()
  }
  function begin(i, { drag = false, rotate = false, proposal, added = false, replacement } = {}) {
    if (current) cancel()
    changeTool('select')
    const room = state.room === 'all' ? (proposal || i).room : state.room
    current = i
    fresh = added
    replacing = replacement
    const original = { ...(proposal || i), room, hidden: false, parked: false }
    if (rotate) original.r = (i.r + 90) % 360
    const [a, t, b, u] = bounds(room)
    const start =
      (drag || rotate || proposal) && !fresh
        ? original
        : (!fresh && returnPose(i, room, state.items)) || { ...original, x: (a + b) / 2, z: (t + u) / 2 }
    pending = drag
    pad.hidden = false
    root.body.classList.add('placing')
    root.body.classList.toggle('tap-place', !drag)
    $('#toast').textContent = ''
    state.trial = trialPose(start, start.x, start.z, room, state.items, false)
    anchor = { x: start.x, z: start.z }
    view.updateItems()
    show()
    stage.focus({ preventScroll: true })
  }
  function show() {
    const { item, reason } = state.trial
    state.trial.storing = drop
    const details = $('.live-preview')
    if (details) {
      details.textContent =
        item.name +
        ' · ' +
        item.r +
        '° · ' +
        (state.dimensions ? sizeLabel(size(item)) + ' in plan. ' : '') +
        (reason
          ? reason + '. Try another angle or drag to an open spot.'
          : 'Release to save. Use Undo to go back.')
    }
    for (const angle of [0, 90, 180, 270]) {
      const button = $('[data-a="turn:' + angle + '"]')
      button?.setAttribute('aria-pressed', String(item.r === angle))
    }
    const screen = carry(current, item, state.items)
    state.trial.screen = screen
    if (screen) view.move(screen, !drop, !!reason)
    zone.classList.toggle('on', drop)
    $('#placeStatus').textContent = drop
      ? 'Release to keep in Storage'
      : reason
        ? item.r + '° · ' + reason + ' · Drag or rotate'
        : item.name +
          (screen ? ' + TV' : '') +
          ' · ' +
          item.r +
          '° · ' +
          (pending ? 'Release to save' : 'Tap or drag to save')
    pad.classList.toggle('bad', !!reason && !drop)
    $('#placeDone').disabled = drop || pending
    $('#placeDone').textContent = reason ? 'Find fit' : pending ? 'Release' : 'Done'
    view.move(item, !drop, !!reason)
  }
  function aim(x, z, evt = null, snap = state.snap) {
    const p = state.trial.item
    if (evt) pending = true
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
    anchor = { x: state.trial.item.x, z: state.trial.item.z }
    show()
  }
  function rotate(angle) {
    const j = state.trial.item
    // Clamp each turn from the same centre. Four turns must not cause
    // drift just because a long edge temporarily touched a wall.
    state.trial = trialPose(
      { ...j, r: angle ?? (j.r + 90) % 360 },
      anchor.x,
      anchor.z,
      j.room,
      state.items,
      false,
    )
    drop = false
    show()
  }
  function findFit() {
    const j = state.trial.item
    const fit = suggestPlacement(j, state.items, { near: j })
    if (!fit) {
      $('#placeStatus').textContent = j.r + '° · ' + noRoom(j, state.items)
      return
    }
    anchor = { x: fit.x, z: fit.z }
    state.trial = { item: fit, reason: '' }
    show()
  }
  function nudge(dx, dz) {
    const j = state.trial.item
    aim(j.x + dx, j.z + dz, null, false)
  }
  function interrupt(start) {
    if (!current) return
    pending = drop = false
    state.trial = start
    anchor = { x: start.item.x, z: start.item.z }
    show()
  }
  function save(store = false) {
    if (!current) return
    if (!store) state.trial.reason = violation(state.trial.item, state.items)
    if (!store && state.trial.reason) {
      root.body.classList.add('tap-place')
      pending = false
      show()
      return
    }
    const base = current,
      candidate = state.trial.item,
      adding = fresh,
      swap = replacing,
      paired = !!state.trial.screen
    const fromStore = base.parked,
      previousRoom = base.room
    close()
    commit(() => {
      if (store) {
        const target = swap || base
        // Keep the last room position as a useful return point, even when
        // dropping well beyond the floor. Keep edited sizes and rotation.
        const origin = adding ? {} : { x: target.x, z: target.z, room: target.room }
        stash(target, state.items)
        Object.assign(target, candidate, origin, { id: target.id, hidden: true, parked: true })
        if (!state.items.includes(target)) state.items.push(target)
      } else if (swap) replaceBed(base, swap, candidate, state.items)
      else if (adding) state.items.push(Object.assign(base, candidate))
      else relocate(base, candidate, state.items)
      state.selected = null
      state.tab = store ? 'storage' : base.gift ? 'gift' : 'mine'
    })
    if (store) toast((swap || base).name + (paired ? ' and TV' : '') + ' moved to Storage')
    else if (swap) toast(base.name + ' moved to Storage')
    else if (fromStore || base.room !== previousRoom) toast('Placed in ' + roomName(base.room))
  }
  function finish() {
    // A drop or a tap ends every valid drag, including a second attempt
    // after an overlap and a placement started in Storage.
    save(drop)
  }
  function measure(i, items, occupied) {
    if (!i || i.hidden || !state.dimensions || state.tool !== 'select' || state.mode === 'walk') return ''
    // These are horizontal distances, even when the view is tilted. Project
    // both ends at the same elevation and keep the text upright on screen.
    const [cx, cy] = view.screen(i.x, i.z, i.y)
    const keepClear = [cx - 42, cy - 16, cx + 42, cy + 16]
    let lines = '',
      labels = ''
    for (const { gap, start, end } of clearances(i, items)) {
      const [x, y] = view.screen(...start, i.y)
      const [u, v] = view.screen(...end, i.y)
      const dist = Math.hypot(u - x, v - y)
      if (!Number.isFinite(dist) || dist < 6) continue
      const mx = (x + u) / 2,
        my = (y + v) / 2
      const text = lengthLabel(gap)
      const compact = Math.abs(u - x) < text.length * 6.2 + 21
      const width = compact ? Math.max(51, (String(gap).length + 3) * 6.1 + 10) : text.length * 6.2 + 11
      const height = compact ? 31 : 20
      const nx = (y - v) / dist,
        ny = (u - x) / dist
      // For tight spaces a callout beside the line leaves both endpoints visible.
      const offset = (Math.abs(nx) * width + Math.abs(ny) * height) / 2 + 9
      const inline = Math.abs(u - x) > width + 6 || Math.abs(v - y) > height + 6
      const positions = inline ? [0, offset, -offset] : [offset, -offset, offset + 14, -offset - 14, 0]
      for (const shift of positions) {
        const px = mx + shift * nx,
          py = my + shift * ny
        const l = px - width / 2,
          t = py - height / 2,
          r = l + width,
          b = t + height
        if (l < 3 || t < 3 || r > stage.clientWidth - 3 || b > stage.clientHeight - 3) continue
        if ([keepClear, ...occupied].some(([a, z, c, d]) => l < c + 3 && r > a - 3 && t < d + 3 && b > z - 3))
          continue
        occupied.push([l, t, r, b])
        const ticks = (a, b) => `M${a - 3 * nx} ${b - 3 * ny}l${6 * nx} ${6 * ny}`
        const leader = shift ? `M${mx} ${my}L${px} ${py}` : ''
        lines += `<path d="M${x} ${y}L${u} ${v}${ticks(x, y)}${ticks(u, v)}${leader}" fill="none" stroke="#295849" stroke-width="1.2"/>`
        const value = compact
          ? `<tspan x="0" y="-2">${gap} cm</tspan><tspan x="0" y="10" fill="#47685c" font-size="10">${feet(gap)} ft</tspan>`
          : text
        labels += `<g transform="translate(${px} ${py})"><rect x="${-width / 2}" y="${-height / 2}" width="${width}" height="${height}" fill="#fffdf7" rx="6" stroke="#427462" stroke-width="0.7"/><text fill="#244b40" text-anchor="middle" font-size="11" font-weight="600" y="4">${value}</text></g>`
        break
      }
    }
    return lines + labels
  }
  function draw(items = state.items) {
    const occupied = []
    if (!current) {
      const selected = state.selected && items.find((i) => i.id === state.selected)
      outline.innerHTML = measure(selected, items, occupied)
      return occupied
    }
    if (drop) {
      outline.innerHTML = ''
      return occupied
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
    const angle = (item.r * Math.PI) / 180
    const [cx, cy] = view.screen(item.x, item.z, item.y + 2)
    const [fx, fy] = view.screen(item.x + Math.sin(angle) * 20, item.z + Math.cos(angle) * 20, item.y + 2)
    const heading = (Math.atan2(fy - cy, fx - cx) * 180) / Math.PI
    trace +=
      '<g transform="translate(' +
      cx +
      ' ' +
      cy +
      ') rotate(' +
      heading +
      ')"><circle r="11" fill="' +
      color +
      '" stroke="white" stroke-width="1.5"/><path d="M-5 -5L6 0L-5 5L-2 0Z" fill="white"/></g>'
    outline.innerHTML = trace + (reason ? '' : measure(item, items, occupied))
    return occupied
  }
  return { active, begin, cancel, aim, rotate, findFit, save, finish, nudge, draw, interrupt }
}
