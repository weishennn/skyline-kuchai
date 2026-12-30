import { deskChoices, make, modelKey, box, fitInside, size, round, rects } from './plan.js'
import { violation, supportedScreen, masterGap } from './placement.js'
import { products } from './catalogue-my.js'
import { preferredDrawers, divanSpec, drawerDetail, drawerNotice } from './drawer-bed.js'
import { wardrobePose, wardrobeSpace } from './wardrobe.js'

// Early saves of the specific 18 mm drawer desk dropped its numeric variant.
// Restore only that exact base listing at its original dimensions.
export function listingUrl(item) {
  const original = deskChoices.cfdrawer.url
  if (modelKey(item) === 'cfdrawer' && item.w === 160 && item.d === 60 && item.url === original.split('?')[0])
    return original
  try {
    const url = new URL(item.url)
    if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) return url.href
  } catch {}
  return ''
}

export function sample(p, room) {
  const [w, d, h] = p.size
  const support = p.deck ?? h
  const foam = p.drawers ? 13 : p.frame === 'austex' ? 25 : 20
  const detail = p.closet
    ? 'Sliding · ' + p.style
    : p.divan
      ? divanSpec(p.drawers ? 'Drawer R' : p.storage ? 'Storage' : 'Raised', support, foam)
      : p.hinged
        ? 'Hinged · ' + p.name
        : (p.kind === '烘干机' ? 'Dryer · ' : p.kind === '洗烘一体' ? 'Washer dryer · ' : '') +
          (p.model || p.kind)
  return make(p.key, room, 0, 0, 0, {
    name: p.name,
    w,
    d,
    h: p.divan ? support + foam + 25 : h,
    detail: p.seats === 2 ? 'Two-seat sofa' : detail,
    url: p.url,
    color: p.color,
  })
}
function sameCategory(i, p) {
  if (i.form === 'washer')
    return p.kind === '烘干机' ? i.detail.startsWith('Dryer') : !i.detail.startsWith('Dryer')
  return true
}
function anchored(source, next) {
  next.r = source.r
  const [w, d] = size(next),
    [oldW, oldD] = size(source)
  // Keep the edge against the wall. Adjust the other axis only towards
  // the nearest room boundary when a wider item would cross the wall.
  const [dx, dz] = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ][source.r / 90]
  const x = source.x + (dx * (w - oldW)) / 2,
    z = source.z + (dz * (d - oldD)) / 2
  const [u, v] = fitInside(next, x, z) || [x, z]
  Object.assign(next, { x: u, z: v, y: source.y })
}
export function previewProduct(p, room, items) {
  if (!p?.rooms.includes(room)) return null
  const piece = sample(p, room)
  const visible = items.filter((i) => !i.hidden && i.room === room && !i.gift)
  const target = visible
    .filter((i) => i.form === piece.form && sameCategory(i, p))
    .sort((a, b) => a.x - b.x)[0]
  const others = items.filter((i) => i !== target)
  const trial = { piece, target, room, product: p, note: '', reason: '' }
  const fail = (reason) => ({ ...trial, reason })
  const [l, t, r, b] = rects(room)[0]
  let screen, base
  if (target) anchored(target, piece)
  if (p.key === 'tv') {
    base =
      visible.find((i) => i.key === 'tvunit' && supportedScreen(i, items) === target) ||
      visible.find((i) => i.key === 'tvunit')
    if (!base) return fail('需要先放电视柜')
    Object.assign(piece, { r: base.r, x: base.x, z: base.z, y: base.y + base.h })
    screen = piece
  } else if (p.key === 'tvunit' && target) {
    const carried = supportedScreen(target, items)
    if (carried) {
      base = piece
      screen = { ...carried, x: piece.x, z: piece.z, r: piece.r, y: piece.y + piece.h }
      others[others.indexOf(carried)] = screen
    }
  } else if (p.key === 'fridge') {
    if (!target) Object.assign(piece, { x: l + 80, z: t + 5 + piece.d / 2 })
  } else if (p.key === 'washer' && !target) {
    const dryer = p.kind === '烘干机'
    Object.assign(piece, {
      x: (l + r) / 2,
      z: dryer ? t + 8 + piece.d / 2 : b - 8 - piece.d / 2,
      r: dryer ? 0 : 180,
    })
  } else if (!target) {
    if (room === 'master' && piece.form === 'bed')
      Object.assign(piece, { r: 270, x: r - piece.d / 2, z: b - piece.w / 2 })
    else if (room === 'second' && piece.form === 'bed')
      Object.assign(piece, { r: 180, x: r - piece.w / 2, z: b - piece.d / 2 })
    else if (room === 'third' && piece.form === 'bed')
      Object.assign(piece, { x: l + piece.w / 2, z: t + piece.d / 2 })
    else if (piece.form === 'wardrobe') {
      const third = room === 'third'
      Object.assign(piece, {
        x: third ? r - piece.d / 2 : l + piece.d / 2,
        z: room === 'master' ? 499 - piece.w / 2 : third ? 605 + piece.w / 2 : t + piece.w / 2,
        r: third ? 270 : 90,
      })
    } else if (piece.form === 'desk')
      Object.assign(piece, { x: room === 'master' ? l + piece.w / 2 : r - piece.w / 2, z: t + piece.d / 2 })
    else if (piece.form === 'vanity') Object.assign(piece, { x: r - piece.d / 2, z: b - piece.w / 2, r: 270 })
    else if (piece.form === 'chair') Object.assign(piece, { x: r - 78, z: t + 104, r: 180 })
    else if (piece.key === 'cabinet') Object.assign(piece, { x: l + piece.d / 2, z: t + 182.5, r: 90 })
    else if (piece.key === 'sofa') Object.assign(piece, { x: r - piece.d / 2, z: 246, r: 270 })
    else if (piece.key === 'tvunit') Object.assign(piece, { x: l + piece.d / 2, z: 246, r: 90 })
  }
  if (base && screen) {
    if (screen.w > base.w || screen.d > base.d) return fail('含底座尺寸超出电视柜')
    trial.note = '柜面深度余 ' + round(base.d - screen.d) + ' cm，另需核对承重'
    if (screen !== piece && violation(screen, others)) return fail('电视移动后有碰撞')
  }
  if (p.closet) trial.windowEnd = wardrobePose(piece, target, others)
  const problem = violation(piece, others)
  if (problem && room === 'second' && p.storage && piece.r === 180) {
    const chair = others.find(
      (i) => !i.hidden && i.room === room && i.form === 'chair' && problem === 'Overlaps ' + i.name,
    )
    if (chair)
      return fail('与椅子重叠 ' + round(box(chair)[3] - box(piece)[1]) + ' cm，可点「配床垫」查看组合')
  }
  if (problem)
    return fail(
      problem === 'Inside the door swing'
        ? '会挡房门'
        : problem === 'Crosses a fixed wall'
          ? '超出墙面'
          : problem.replace('Overlaps ', '会碰到 '),
    )
  if (p.drawers) {
    const check = preferredDrawers(piece, others)
    piece.detail = drawerDetail(piece, check.sign)
    if (check.door || !check.canOpen) trial.warning = drawerNotice(check)
    else trial.note = drawerNotice(check)
  }
  trial.items = [...others, piece]
  if (p.closet) {
    const fit = wardrobeSpace(piece, trial.items)
    trial.fit = fit
    trial.note = (trial.windowEnd ? '左墙靠窗 · ' : '') + fit.summary
    if (fit.issue) trial.warning = trial.note + ' · ' + fit.issue
  } else if (room === 'master' && ['wardrobe', 'bed'].includes(piece.form)) {
    const gap = masterGap(trial.items)
    if (gap !== null) {
      trial.note = '床尾净距 ' + gap + ' cm'
      if (gap < 44) trial.warning = '床尾仅 ' + gap + ' cm，模型中无法通行'
    }
  } else if (piece.form === 'wardrobe') {
    const bed = visible.find((i) => i.form === 'bed')
    if (bed && piece.r % 180) {
      const [x, z, right, end] = box(bed),
        [a, c, e, f] = box(piece)
      if (Math.min(end, f) > Math.max(z, c)) {
        const gap = round(Math.max(x - e, a - right))
        if (gap >= 0) trial.note = '床柜之间 ' + gap + ' cm' + (p.hinged ? '，开门需另留空间' : '')
        if (gap >= 0 && gap < 44) trial.warning = '通道只剩 ' + gap + ' cm'
      }
    }
  } else if (room === 'yard') {
    const other = others.find((i) => i.room === 'yard' && !i.hidden && i.form === 'washer')
    if (other) {
      const gap = round(Math.abs(piece.z - other.z) - (size(piece)[1] + size(other)[1]) / 2)
      if (gap > 0) trial.note = '两机相隔 ' + gap + ' cm，需核对机门'
    }
    if (p.kind === '烘干机' && piece.r === 0 && box(piece)[3] < 869) {
      trial.warning =
        '开着房门时，机前仅余约 ' + round(869 - box(piece)[3]) + ' cm。需关房门取衣，核对管线和门把。'
    }
  } else if (piece.key === 'fridge' && piece.r === 0) {
    const counter = items.find((i) => i.key === 'base' && !i.hidden && i.room === 'kitchen')
    if (counter) trial.note = '开门 90° 后至台面约 ' + round(box(counter)[1] - box(piece)[1] - p.open) + ' cm'
  }
  return trial
}
export function listingProduct(item) {
  const url = listingUrl(item)
  return products.find((p) => p.url === url)
}

// Build the comparison against the current room, with no writes to the editor.
export const homeSet = [
  ['living', products.find((p) => p.name.startsWith('Sharp AQUOS'))],
  ['living', products.find((p) => p.name.startsWith('IKEA KLIPPAN'))],
  ['kitchen', products.find((p) => p.model === 'ETM3400L-B')],
  ['yard', products.find((p) => p.model === 'EWF8024D3EC')],
  ['yard', products.find((p) => p.model === 'EDH803J5WC')],
]
export function compareProducts(items, choices) {
  let draft = items
  const trials = []
  for (const [room, p] of choices) {
    const trial = previewProduct(p, room, draft)
    if (!trial || trial.reason) return { reason: p.name + ' · ' + (trial?.reason || '无法放入') }
    const { target, piece } = trial
    if (
      target &&
      listingUrl(target) === p.url &&
      ['key', 'w', 'd', 'h', 'x', 'y', 'z', 'r'].every((key) => target[key] === piece[key])
    ) {
      trial.items = draft
      trial.unchanged = true
    }
    trials.push(trial)
    draft = trial.items
  }
  const parked = trials
    .filter((t) => t.target && !t.unchanged)
    .map((t) => ({ ...t.target, hidden: true, parked: true }))
  return { items: draft, parked, trials, room: choices.length > 1 ? 'all' : choices[0][0] }
}
