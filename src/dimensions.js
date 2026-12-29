import { rects, roomIds, roomName, walls } from './plan.js'
import { lengthLabel, metric, imperial } from './units.js'

// Label rectangles are in screen pixels. Only the anchors move with the
// model, so a zoom, orbit or phone rotation never stretches the lettering.
function intersects([a, b, c, d], [x, y, r, s]) {
  return a < r + 3 && c + 3 > x && b < s + 3 && d + 3 > y
}
const shortRoom = {
  master: 'Master',
  second: 'Bed 2',
  third: 'Bed 3',
  bath: 'Bath 1',
  bath2: 'Bath 2',
  living: 'Living',
  dining: 'Dining',
  ledge: 'A/C',
}
const line = (x, y, u, v, stroke) =>
  `<path d="M${x} ${y} L${u} ${v}" fill="none" stroke="${stroke}" stroke-width="1.1"/>`
const inside = (x, y, w, h) => x >= 0 && y >= 0 && x <= w && y <= h

export function dimensionOverlay(s, screen, width, height, occupied = [], compact = false) {
  if (!s.dimensions || s.trial || s.tool === 'measure' || s.mode === 'walk') return ''
  const all = s.room === 'all',
    flat = s.mode === '2d' || s.overhead
  const small = width < 550,
    font = small ? 10 : 11
  const minTop = compact ? 48 : small ? 55 : 63
  const maxBottom = height - (small || compact ? 54 : 69)
  const used = [...occupied]
  let ticks = '',
    leaders = '',
    cards = ''
  const free = (rect) =>
    rect[0] > 2 &&
    rect[1] >= minTop &&
    rect[2] < width - 2 &&
    rect[3] < maxBottom &&
    !used.some((other) => intersects(rect, other))
  // Draw outside the wall face. The length always comes from model space,
  // even on a foreshortened edge or a stepped room.
  function axis(from, to, dist, side, offset) {
    let [x, y] = from,
      [u, v] = to
    const len = Math.hypot(u - x, v - y)
    const theta = Math.atan2(v - y, u - x)
    const angle = (theta * 180) / Math.PI
    const px = -Math.sin(theta) * side * offset,
      py = Math.cos(theta) * side * offset
    x += px
    u += px
    y += py
    v += py
    const m = (x + u) / 2,
      n = (y + v) / 2
    const str = lengthLabel(dist),
      fs = small ? 10.5 : 11.5
    const half = Math.ceil(str.length * fs * 0.265) + 7
    if (len < half * 1.25 || !inside(m, n, width, height)) return
    const w = Math.abs(Math.cos(theta)) * half + 8,
      h = Math.abs(Math.sin(theta)) * half + 8
    const rect = [m - w, n - h, m + w, n + h]
    if (!free(rect)) return
    used.push(rect)
    const a = len / 2
    const path = a > half + 3 ? `M${-a} -4v8m0 -4H${-half} M${half} 0H${a}m0 -4v8` : ''
    ticks += `<g transform="translate(${m} ${n}) rotate(${Math.abs(angle) > 90 ? angle + 180 : angle})"><path d="${path}" fill="none" stroke="#89847b"/><text fill="#534f48" stroke="#f5f4ef" paint-order="stroke" stroke-width="3" font-size="${fs}" font-weight="600" y="3.8">${str}</text></g>`
  }
  if (s.room !== 'ledge') {
    const [x, z, r, b] = all ? [0, 0, 930, 1050] : rects(s.room)[0]
    if (flat) {
      const top = all ? -41 : z - 18,
        right = all ? 940 : s.room === 'kitchen' ? 940 : r + 18
      const offset = small ? 13 : 16
      axis(screen(x, top), screen(r, top), r - x, -1, offset)
      axis(screen(right, z), screen(right, b), b - z, -1, offset)
      if (s.room === 'master') {
        const [a, t, c, d] = rects('master')[1]
        axis(screen(a - 20, t), screen(a - 20, d), d - t, +1, offset)
        axis(screen(a, d + 18), screen(c, d + 18), c - a, +1, offset)
      }
    } else {
      const high = s.wall === 'low' ? 28 : 270
      axis(screen(x, z - 18, high), screen(r, z - 18, high), r - x, -1, 16)
      axis(screen(r + 18, z), screen(r + 18, b), b - z, -1, 16)
    }
  }
  function card(
    x,
    y,
    values,
    { active = false, name = '', room = '', marker = false, allowMove = true, tiny = false } = {},
  ) {
    if (!inside(x, y, width, height)) return
    const f = tiny ? 9.5 : font
    const rows = [...(name ? [name] : []), metric(values), imperial(values)].map((t) =>
      tiny ? t.replace(' × ', '×') : t,
    )
    const w = Math.ceil(Math.max(...rows.map((t) => t.length)) * f * 0.55) + 11
    const h = rows.length * (f + 2) + 7
    const a = w / 2,
      b = h / 2
    const shifts = marker ? [] : [[0, 0]]
    if (allowMove)
      shifts.push(
        [0, -b - 17],
        [0, b + 17],
        [a + 17, 0],
        [-a - 17, 0],
        [a + 6, -b - 10],
        [-a - 6, -b - 10],
        [a + 6, b + 10],
        [-a - 6, b + 10],
        [0, -h - 5],
        [0, h + 5],
      )
    for (const [dx, dy] of shifts) {
      const u = Math.round(x + dx),
        v = Math.round(y + dy)
      const area = [u - a, v - b, u + a, v + b]
      if (!free(area)) continue
      used.push(area)
      const ink = active ? '#a64622' : room ? '#fffefa' : '#272a28'
      const fg = room ? '#353631' : '#ffffff'
      if (dx || dy) leaders += line(x, y, u, v, '#fffefa') + line(x + 1, y, u + 1, v, '#403d37')
      cards += `<g transform="translate(${u} ${v})" ${room && s.tool === 'select' && s.mode === '2d' ? 'data-room="' + room + '" style="pointer-events:all;cursor:pointer"' : ''}><rect x="${-a}" y="${-b}" width="${w}" height="${h}" rx="6" fill="${ink}" fill-opacity="${active || room ? 0.95 : 0.83}" stroke="#ffffff" stroke-opacity="0.4" stroke-width="0.8"/>`
      rows.forEach((text, index) => {
        const base = (index - (rows.length - 1) / 2) * (f + 2) + f * 0.35
        cards += `<text y="${base}" fill="${fg}" font-size="${f}" font-weight="${index ? 500 : 650}" opacity="${index === rows.length - 1 ? 0.86 : 1}">${text}</text>`
      })
      cards += '</g>'
      return
    }
  }
  const selected = s.items.find((i) => i.id === s.selected && !i.hidden)
  if ((all && !selected) || s.room === 'ledge') {
    for (const id of all ? [...roomIds.filter((r) => r !== 'ledge'), 'ledge'] : ['ledge']) {
      for (const [index, [x, z, r, b]] of rects(id).entries()) {
        if (all && id !== 'ledge' && index > 0) continue
        const [cx, cy] = screen((x + r) / 2, (z + b) / 2, flat ? 0 : 36)
        const name = s.mode === '2d' || s.labels || !all ? shortRoom[id] || roomName(id) : ''
        const stagger = flat && all && Math.abs(screen(245, 645)[0] - screen(85, 645)[0]) < 91
        const dy = stagger ? (id === 'bath' ? -24 : id === 'bath2' ? 24 : 0) : 0
        // Keep the second bath label clear of the adjacent bedroom on phones.
        const column = stagger && id === 'bath2' ? Math.min(cx, screen(468, 645)[0] - (small ? 78 : 101)) : cx
        card(column, cy + dy, [r - x, b - z], { name, room: id, tiny: small || width < 860, allowMove: flat })
      }
    }
  } else {
    const items = selected
      ? [selected]
      : s.items.filter(
          (i) => !i.hidden && i.room === s.room && !(i.y >= 90 && ['showcase', 'pegboard'].includes(i.form)),
        )
    const pins = s.pins && s.tool === 'select' && (!all || s.tab === 'gift')
    if (pins)
      for (const i of items.filter((i) => i.gift)) {
        const [x, y] = screen(i.x, i.z, i.y + i.h + 4)
        used.push([x - 12, y - 12, x + 12, y + 12])
      }
    // Show width and depth in the same order as the product, including
    // after rotation. The details panel adds the vertical measurement.
    for (const i of items.sort((a, b) => b.w * b.d - a.w * a.d)) {
      const [x, y] = screen(i.x, i.z, i.y + (flat ? 0 : i.h * 0.74))
      card(x, y, [i.w, i.d], { active: !!selected, marker: pins && i.gift })
    }
    if (!selected && flat && !all) {
      for (const w of walls.filter(
        (w) => w.ids.includes(s.room) && ['entry', 'door', 'slider'].includes(w.k),
      )) {
        const [x, y] = screen(w.x + (w.v ? w.t : w.l) / 2, w.z + (w.v ? w.l : w.t) / 2)
        card(x, y, [w.l], { room: '', tiny: true, allowMove: false })
      }
    }
  }
  return `<g font-family="Inter,Arial,sans-serif" text-anchor="middle" style="font-variant-numeric:tabular-nums">${ticks}${leaders}${cards}</g>`
}
