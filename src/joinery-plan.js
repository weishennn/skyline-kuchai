import { box } from './plan.js'
import { deskCorner } from './desk-corner.js'
import { isAC } from './placement.js'
import {
  partOf,
  fanStudy,
  isSlider,
  arcs,
  carpentryDefault,
  drawerStudy,
  west,
  north,
} from './room-design.js'

// Paint and hit-test in the same order regardless of how a save or a drag
// sorted the item array. An invalid placement still needs a visible ghost.
function planLayer(i, blocked) {
  if (blocked && i.id === blocked) return 4
  if (isAC(i)) return 3
  if (['bridge', 'loft'].includes(partOf(i))) return 2
  if (i.form === 'chair' || i.form === 'seat') return 0
  return 1
}
export function planLayers(items, blocked) {
  return items.slice().sort((a, b) => planLayer(a, blocked) - planLayer(b, blocked))
}

export function planHit(items, x, z, scale, selected) {
  return planLayers(items)
    .reverse()
    .find((i) => {
      if (i.hidden) return false
      const raised = i.y >= 90 && ['showcase', 'pegboard'].includes(i.form)
      if ((raised || ['bridge', 'loft'].includes(partOf(i))) && i.id !== selected) return false
      const [l, t, r, b] = box(i)
      const pad = i.key === 'glass' ? 6 / scale : 0
      if (x < l - pad || z < t - pad || x > r + pad || z > b + pad) return false
      const cut = deskCorner(i)
      return !cut || ((x - cut.x) * cut.sx) / cut.dx + ((z - cut.z) * cut.sz) / cut.dz >= 1
    })?.id
}

export function joineryPlan(i, opts, { draw, rect, wood, oval, ink, line, shape }) {
  const conf = opts || carpentryDefault(),
    part = partOf(i)
  if (part === 'head')
    return draw(
      157,
      67,
      wood(157, 67) +
        rect(0, -10, 152, 40, '#b69775', 2, ink) +
        rect(0, -10, 1, 40, ink) +
        rect(0, 16.5, 149, 12, '#6a4937', 1) +
        rect(0, 26, 150, 12, '#cebaa0', 3, ink) +
        oval(-48, 16, 5, 5, '#fff1c9', ink) +
        oval(48, 17, 4, 4, '#ebd7a9', ink),
    )
  if (part === 'loft')
    return draw(98, 35, rect(0, 0, 98, 35, '#fff7df38', 1, line) + rect(0, 15, 96, 2, '#947a60'))
  if (part === 'angled')
    return draw(
      160,
      60,
      shape('M-80 -30H80V0L50 30H-80Z', i.color, ink) +
        rect(-12, 10, 76, 30, '#615342', 2) +
        rect(-10, -12, 63, 4, '#373534', 1) +
        rect(-9, 11, 39, 12, '#262524', 1) +
        oval(-36, 12, 3.4, 5, '#cad1ca') +
        oval(-61, -5, 9, 9, '#708156') +
        rect(50, -1, 24, 17, '#eee8db', 1, ink),
    )
  if (part === 'desk')
    return draw(
      160,
      60,
      wood(160, 60) +
        rect(26, 10, 71, 30, '#615342', 2) +
        rect(28, -12, 65, 4, '#373534', 1) +
        rect(30, 11, 39, 12, '#262524', 1) +
        oval(0, 12, 3.4, 5, '#cad1ca') +
        oval(-60, -4, 10, 10, '#6d825b'),
    )
  if (part === 'bridge') {
    let face = rect(0, 0, i.w, i.d, '#fff9e742', 0.4, ink)
    const n = conf.doors === 'slide' ? 4 : 5
    for (let j = 1; j < n; j++) face += rect(i.w * (j / n - 0.5), 0, 0.7, i.d, '#6c533d92')
    return '<g stroke-dasharray="5 3">' + draw(i.w, i.d, face) + '</g>'
  }
  const inset = part === 'lowRobe' && conf.threeFoot ? (i.d * 6.04) / 67 : 0
  const padWidth = (i.w * 21.44) / 91.44
  let face = wood(i.w, i.d)
  if (inset) {
    // The carcass is still full depth. Only the tracks run behind the
    // upholstered headboard extension on the window end of the cabinet.
    face += rect(0, (i.d - inset) / 2, (i.w * 87.44) / 91.44, inset, '#84654a', 0)
    face += rect((i.w - padWidth) / 2, (i.d - inset) / 2, padWidth, inset, '#cebaa0', 1.25, ink)
  }
  for (const [n, k] of [-1, 1].entries()) {
    const pos = ((conf.opened === 1 ? 1 : conf.opened === 2 ? -1 : k) * i.w) / 4
    face += rect(pos, i.d / 2 - inset - (n ? 1.5 : 5), i.w / 2 - 1, 2.5, n ? '#fff9ed' : '#936c51', 0.5, ink)
  }
  return draw(i.w, i.d, face)
}
function sweep({ hinge, closed, open, leaf, sign }, fill, stroke) {
  return `<path d="M${hinge}L${closed}A${leaf} ${leaf} 0 0 ${sign < 0 ? 1 : 0} ${open}Z" stroke="${stroke}" fill="${fill}" stroke-width="1" stroke-dasharray="3 2"/>`
}
export function fanOverlay(items, config) {
  const {
    center: [x, z],
    radius,
    parts,
    acGap,
    wall,
  } = fanStudy(items, config)
  const danger = wall <= 0 || (acGap !== null && acGap <= 0) || Object.values(parts).some((p) => p.clear <= 0)
  const color = danger ? '#b4462a' : '#17695c'
  let markup = `<g pointer-events="none"><circle cx="${x}" cy="${z}" r="${radius}" fill="${color}19" stroke="${color}" stroke-width="1.5" stroke-dasharray="5 3"/>`
  for (const info of Object.values(parts)) {
    const hit = info.clear < 0
    for (const a of info.arcs)
      markup += sweep(a, hit ? '#dc663638' : '#347a6a20', hit ? '#ae3925' : '#2e7162')
  }
  for (const a of [0, 120, 240])
    markup += `<rect x="${x - 3}" y="${z - radius + 1}" width="7.5" height="${radius - 1}" rx="3" transform="rotate(${a + 13} ${x} ${z})" fill="${color}" opacity=".78"/>`
  return (
    markup +
    `<circle cx="${x}" cy="${z}" r="8" fill="${color}"/><circle cx="${x}" cy="${z}" r="2" fill="#fff"/></g>`
  )
}
export function roomDiagram(items, config) {
  const rect = ([l, t, r, b], fill, stroke, more = '') =>
    `<rect x="${l}" y="${t}" width="${r - l}" height="${b - t}" rx="2" fill="${fill}" stroke="${stroke}" ${more}/>`
  const list = items.filter((i) => i.room === 'second' && !i.hidden)
  let floor = '',
    high = '',
    cooling = ''
  for (const piece of planLayers(list)) {
    const part = partOf(piece),
      shape = box(piece)
    if (isAC(piece)) {
      cooling += rect(shape, '#508491', '#235f6e')
      cooling +=
        '<text x="' +
        piece.x +
        '" y="' +
        (piece.z + 4) +
        '" font-size="10" text-anchor="middle" fill="white">AC</text>'
    } else if (part === 'angled') {
      const corner = deskCorner(piece)
      const { x, z, sx, sz, dx, dz } = corner
      const w = (shape[2] - shape[0]) * sx,
        h = (shape[3] - shape[1]) * sz
      floor +=
        '<path d="M' +
        (x + dx * sx) +
        ' ' +
        z +
        'H' +
        (x + w) +
        'V' +
        (z + h) +
        'H' +
        x +
        'V' +
        (z + dz * sz) +
        'Z" fill="#efdfca" stroke="#916e4d"/>'
    } else if (part === 'robe' || part === 'bridge' || part === 'loft' || part === 'lowRobe') {
      high += rect(shape, '#d7bda1', '#79563a')
      if (isSlider(part, config.doors)) {
        const a = arcs(piece, 'hinge')
        for (const [k, leaf] of a.entries())
          high += `<path d="M${leaf.hinge}L${leaf.closed}" stroke="#593d2c" stroke-width="2.2" stroke-dasharray="12 2"/>`
      }
    } else {
      floor += rect(
        shape,
        part === 'desk' ? '#efdfca' : piece.form === 'bed' ? '#ddd8cf' : '#ebe8e0',
        '#a99f8d',
      )
      if (piece.form === 'bed') {
        const [a, t, r, b] = shape
        floor += `<g transform="translate(${piece.x} ${piece.z})rotate(${-piece.r})"><rect x="${-piece.w * 0.44}" y="${-piece.d / 2 + 5}" width="${piece.w * 0.42}" height="32" rx="4" fill="#faf8f2"/><rect x="${piece.w * 0.02}" y="${-piece.d / 2 + 5}" width="${piece.w * 0.42}" height="32" rx="4" fill="#faf8f2"/><path d="M${-piece.w / 2} ${-piece.d / 2 + 47}h${piece.w}" stroke="#b6a993"/></g>`
      }
    }
  }
  const check = drawerStudy(items)
  let pull = ''
  if (check) {
    for (const [tray, ok] of [
      [check.head, check.headOK],
      [check.foot, check.footOK],
    ]) {
      if (!ok || config.tray)
        pull += rect(
          box(tray.box),
          ok ? '#45887822' : '#cc522936',
          ok ? '#458878' : '#bc4528',
          'stroke-dasharray="3 2"',
        )
    }
  }
  return `<svg viewBox="-18 -22 296 362" role="img" aria-label="中房平面，虚线圆为扇叶范围，扇形为顶柜门，红色虚线框为受阻的床抽屉">
    <rect x="-3" y="-3" width="266" height="326" fill="#fcfaf4" stroke="#675f53" stroke-width="6"/>
    <path d="M108 -3H260M8 323H94" stroke="#fcfaf4" stroke-width="6.5"/>
    <path d="M108 -3H260M183 -6v6" stroke="#709b9f" stroke-width="2"/>
    <path d="M8 320v-86" stroke="#764f30" stroke-width="3"/><path d="M8 234A86 86 0 0 1 94 320" fill="none" stroke="#9d7754" stroke-dasharray="5 3"/>
    <g transform="translate(${-west} ${-north})">${floor}${high}${cooling}${pull}${fanOverlay(items, config)}</g>
    <g font-size="10.5" fill="#574838" text-anchor="middle" font-weight="600">
    <text x="172" y="-10">窗侧墙 · 房宽 260 cm</text><text x="47" y="336">房门</text>
    <text transform="translate(-9 160)rotate(-90)">320 cm</text></g></svg>`
}
