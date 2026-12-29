import { products, priceOf } from './catalogue-my.js'
import { mattresses, padProduct } from './mattress-products.js'
import { sample, compareProducts, listingProduct } from './shopping.js'
import { violation, clearances } from './placement.js'
import { round, box } from './plan.js'
import { isDrawerBed, drawerSign, divanSpec } from './drawer-bed.js'

export const bedrooms = { master: '大房', second: '中房', third: '小房' }
export const frames = products.filter((p) => p.kind === '床架')
export const budgetLimit = 1000
export function deliveredPair(frame, pad) {
  if (!Number.isFinite(frame?.deliveryRate) || !Number.isFinite(pad.delivery)) return null
  const framePrice = Math.round(priceOf(frame) * 100)
  const items = framePrice + Math.round(pad.price * 100)
  const shipping = Math.round(framePrice * frame.deliveryRate) + Math.round(pad.delivery * 100)
  const due = items + shipping
  return {
    items: items / 100,
    delivery: shipping / 100,
    total: due / 100,
    left: (budgetLimit * 100 - due) / 100,
  }
}
export function currentBed(items, room) {
  return items.find((i) => i.room === room && i.form === 'bed' && !i.hidden)
}
export function bedInfo(i) {
  if (!i || i.form !== 'bed') return null
  const frame = listingProduct(i)
  const listed = frames.includes(frame) && frame.size[0] === i.w && frame.size[1] === i.d ? frame : null
  const drawers = isDrawerBed(i)
  const storage = drawers || (i.key === 'queen' && i.detail?.startsWith('Storage divan'))
  const divan = storage || (i.key === 'queen' && i.detail?.startsWith('Raised divan'))
  const base = divan ? Number(i.detail.match(/([\d.]+) cm base/)?.[1]) || 25 : i.h * 0.3725
  const local = divan || i.detail?.includes('152 × 190') || (i.d < 200 && i.w >= 152)
  const king = i.key.startsWith('malm') && i.w >= 190 && i.d >= 210
  // Interior dimensions cannot be obtained just from an outside measurement.
  // Do not trust a stale 200 cm label on a shortened frame.
  const size = listed
    ? listed.divan
      ? [152, 190]
      : [150, 200]
    : local
      ? [152, 190]
      : king
        ? [180, 200]
        : [150, 200]
  const options =
    i.w < size[0] || i.d < size[1]
      ? []
      : mattresses.filter(
          (p) =>
            p.size[0] === size[0] &&
            p.size[1] === size[1] &&
            (listed?.frame !== 'austex' || (!p.estimated && p.size[2] >= 20.32 && p.size[2] <= 33.02)),
        )
  return { size, options, divan, storage, drawers, base, listed }
}
export function fitPad(i, p) {
  const info = bedInfo(i)
  if (!p || !info?.options.includes(p)) return null
  const thickness = p.size[2]
  const next = { ...i, mattress: p.code }
  if (info.divan) {
    next.h = info.base + thickness + 25
    const style = info.drawers
      ? drawerSign(i) > 0
        ? 'Drawer R'
        : 'Drawer L'
      : info.storage
        ? 'Storage'
        : 'Raised'
    next.detail = divanSpec(style, info.base, thickness)
  }
  return next
}
export function surfaceHeight(i, p) {
  return round(bedInfo(i).base + p.size[2] + i.y)
}
// Offer an explicit alternative for the desk facing the foot of the bed.
// Never move the chair as a side effect of an ordinary bed or mattress swap.
function tuckChair(items, room, frame, current) {
  if (!current || room !== 'second' || current.r !== 180 || !frame?.storage) return null
  const chair = items.find((i) => !i.hidden && i.room === room && i.form === 'chair' && i.r === 180)
  if (!chair) return null
  const overlap = round(box(chair)[3] - (box(current)[3] - frame.size[1]))
  if (overlap <= 0 || overlap > 10) return null
  const distance = round(overlap + 2)
  const shifted = { ...chair, z: chair.z - distance }
  if (violation(shifted, items)) return null
  const trial = compareProducts(
    items.map((i) => (i === chair ? shifted : i)),
    [[room, frame]],
  )
  return trial.reason ? null : { ...trial, tuck: distance, overlap }
}
export function storageGap(bed, items) {
  const gap = clearances(bed, items)[[3, 2, 1, 0][bed.r / 90]].gap
  return (
    '床尾最近净距 ' +
    gap +
    ' cm' +
    (gap < 44 ? (isDrawerBed(bed) ? '，请从侧面取物。' : '，取物前需腾出站位。') : '。')
  )
}
export function pairing(items, room, source = 'current') {
  if (!Object.hasOwn(bedrooms, room)) return null
  const current = currentBed(items, room)
  const frame = frames.find((p) => p.frame === source)
  if (!frame && source !== 'current') return null
  // Comparing a second mattress on the same frame must not put that frame in storage.
  const replace = frame && bedInfo(current)?.listed !== frame
  let trial = replace ? compareProducts(items, [[room, frame]]) : { items, parked: [], room }
  if (trial.reason) trial = tuckChair(items, room, frame, current) || trial
  const bed = replace ? trial.trials?.[0].piece || sample(frame, room) : current
  if (!bed) return null
  return { bed, trial, replace, info: bedInfo(bed) }
}
export function tryPad(items, id, reveal = false) {
  const [, room, source, code, consent] = id.split('.')
  const pair = pairing(items, room, source)
  const p = mattresses.find((p) => p.code === code)
  const piece = fitPad(pair?.bed, p)
  if (!piece) return { reason: '床垫尺寸不匹配' }
  const { trial, bed, info } = pair
  if (trial.reason) return trial
  if ((trial.tuck || 0) !== (consent ? Number(consent) / 10 : 0))
    return { reason: '椅子的位置已变化，请重新试摆组合' }
  const problem = violation(piece, trial.items)
  if (problem) return { reason: problem }
  if (reveal) piece.showMattress = true
  const total = info.listed ? Math.round((priceOf(info.listed) + p.price) * 100) / 100 : null
  const next = trial.items.map((i) => (i === bed ? piece : i))
  return {
    ...trial,
    items: next,
    mattress: p,
    bed: piece,
    total,
    from: info.listed?.from,
    room,
    trials: [{ piece, room, product: p, note: '睡面约 ' + surfaceHeight(piece, p) + ' cm' }],
  }
}
export function mattressCount(items) {
  return items.filter((i) => padProduct(i)).length
}
