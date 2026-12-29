import { box, make, deskChoices, round, catalog } from './plan.js'
import { violation } from './placement.js'

const axes = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
]

// Keep the desk's back left corner in place when changing the product.
// A shallower desk therefore frees the full depth difference in front.
export function deskAt(source, key) {
  const next = make(key, source.room, source.x, source.z, source.r, { id: source.id, y: source.y })
  const [x, z] = axes[source.r / 90]
  next.x += ((next.w - source.w) * z + (next.d - source.d) * x) / 2
  next.z += ((next.d - source.d) * z - (next.w - source.w) * x) / 2
  return next
}

export function deskBedGap(desk, items) {
  const [x, z] = axes[desk.r / 90]
  const a = box(desk)
  let gap = Infinity
  for (const item of items) {
    if (item.hidden || item.room !== desk.room || item.form !== 'bed') continue
    const b = box(item),
      k = x ? 1 : 0
    if (Math.min(a[k + 2], b[k + 2]) <= Math.max(a[k], b[k])) continue
    const distance = x > 0 ? b[0] - a[2] : x < 0 ? a[0] - b[2] : z > 0 ? b[1] - a[3] : a[1] - b[3]
    if (distance >= 0) gap = Math.min(gap, distance)
  }
  return Number.isFinite(gap) ? round(gap) : null
}

export function drawerIssue(desk, items) {
  if (!deskChoices[desk.key]?.range) return 'Fixed side drawers'
  const [dx, dz] = axes[desk.r / 90]
  const scale = desk.d / 60
  const tray = make('custom', desk.room, desk.x + dx * 37.75 * scale, desk.z + dz * 37.75 * scale, desk.r, {
    w: (62 * desk.w) / (desk.key === 'arise140' ? 140 : 160),
    d: 15.5 * scale,
    h: 4.5,
    y: desk.y + desk.h - 6.6,
  })
  // The Duo model is at its lowest arm position. Only its front half
  // clears the tray. Keep the full back and other furniture as obstacles.
  const others = items.filter((i) => {
    if (i.id === desk.id) return false
    if (i.key !== 'duov3' || i.r !== (desk.r + 180) % 360 || i.y + (62 * i.h) / 112 > tray.y) return true
    return (i.x - desk.x) * dx + (i.z - desk.z) * dz < 45.5 * scale
  })
  return violation(tray, others)
}

export function comparePanel(desk, original, items, { btn, esc, icon }) {
  const option = deskChoices[desk.key],
    bedGap = deskBedGap(desk, items)
  const issue = violation(desk, items)
  const changed = desk.key !== original.key || desk.h !== original.h
  const sizes = desk.w + ' × ' + desk.d + ' cm'
  const drawer = option.range ? drawerIssue(desk, items) : ''
  const choices = Object.entries(deskChoices)
    .map(
      ([key, { label, price }]) =>
        '<button data-a="tryDesk:' +
        key +
        '" aria-pressed="' +
        (desk.key === key) +
        '"><i class="' +
        key +
        '"></i><span>' +
        label +
        '<small>' +
        price +
        '</small></span></button>',
    )
    .join('')
  return (
    '<div class="bar">' +
    btn('back', 'ArrowLeft', 'Back to room') +
    '<h2>Desk preview</h2></div>' +
    '<div class="detail desk-choice"><div class="desk-options">' +
    choices +
    '</div>' +
    '<div class="desk-caption"><b>' +
    sizes +
    '</b><span>' +
    (bedGap !== null ? bedGap + ' cm to bed' : '') +
    '</span></div>' +
    (option.range
      ? '<div class="desk-lift"><label for="deskHeight">Height <b>' +
        desk.h +
        ' cm</b></label><input type="range" id="deskHeight" min="' +
        option.range[0] +
        '" max="' +
        option.range[1] +
        '" step="0.5" value="' +
        desk.h +
        '"></div>' +
        '<button class="test-tray" data-a="tryTray" ' +
        (drawer ? 'disabled' : '') +
        '>' +
        icon('Archive') +
        (desk.drawerOpen ? 'Close drawer' : 'Open drawer') +
        '</button>'
      : '<p>Fixed height · 74.5 cm · Three side drawers</p>') +
    '<div class="desk-links"><a href="' +
    esc(option.url) +
    '" target="_blank" rel="noreferrer">' +
    (desk.key === 'cfdrawer' ? 'Shopee' : desk.key === 'anker160' ? 'AmazingHome' : 'Lazada') +
    ' · ' +
    esc(catalog[desk.key][0]) +
    ' ↗</a>' +
    '<button data-a="fit">Check layout</button></div>' +
    '<p>' +
    (option.plate
      ? option.plate +
        ' mm top · ' +
        option.range.join('–') +
        ' cm electric lift. Drawer travel and arm clearance are estimates.'
      : 'Dark oak with a steel frame. Drawer width is estimated.') +
    '</p>' +
    (issue || drawer ? '<p class="desk-warn">' + esc(issue || 'Drawer · ' + drawer) + '</p>' : '') +
    '<p>Prices before delivery. Carbon price is approximate. Preview stays on this device.</p></div>' +
    '<div class="aside-foot"><button class="secondary" data-a="endDesk">Details</button><button class="primary" data-a="useDesk" ' +
    (issue || !changed ? 'disabled' : '') +
    '>' +
    (changed ? 'Use this desk' : 'In room') +
    '</button></div>'
  )
}
