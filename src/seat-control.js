import { kneeSpace, round, problems, box } from './plan.js'
import { tuckPose, isTucked } from './tuck.js'
import { designItem } from './room-design.js'

// View and Walk see the same temporary furniture. Serialisation always
// uses the real state; only an explicit Edit action calls commit().
export function displayItems(state) {
  return state.chairTrial?.items ?? state.items
}
export function seating(items) {
  const desk = designItem(items, 'entryDesk') || designItem(items, 'angled') || designItem(items, 'desk')
  if (!desk) return null
  const candidates = items.filter(
    (i) => i.room === desk.room && !i.hidden && ['chair', 'seat'].includes(i.form),
  )
  const distance = (i) => Math.hypot(i.x - desk.x, i.z - desk.z)
  const chair = candidates.sort((a, b) => distance(a) - distance(b))[0]
  if (!chair) return null
  const bay = kneeSpace(chair, desk)
  const depth = isTucked(chair, desk) ? bay.depth : 0
  const tucked = depth > 0 && depth >= bay.limit - 0.05
  return { chair, desk, bay, tucked, depth }
}
export function nextChairPose(items) {
  const pair = seating(items)
  if (!pair) return { reason: '找不到书桌或椅子' }
  const { chair, desk, tucked, bay } = pair
  let result
  if (tucked) {
    const piece = { ...chair, x: chair.x + bay.nx * bay.depth, z: chair.z + bay.nz * bay.depth }
    const blocked = problems([piece, ...items.filter((i) => i !== chair && i.room === piece.room)]).find(
      (p) => p.i === piece,
    )
    result = { piece, depth: 0, reason: blocked ? '椅子前方没有足够空间' : '' }
  } else result = tuckPose(chair, desk, items)
  if (result.reason) return { reason: result.reason }
  return { ...result, chair, items: items.map((i) => (i === chair ? result.piece : i)) }
}
export function seatDescription(items) {
  const pair = seating(items)
  if (!pair) return ''
  const { desk, chair, bay, depth } = pair
  const bed = items.find((i) => i.room === desk.room && i.form === 'bed' && !i.hidden)
  const gap =
    bed && desk.r === 180 && box(chair)[1] >= box(bed)[3] ? round(box(chair)[1] - box(bed)[3]) : null
  const limit = bay && bay.vertical >= 1 && bay.limit > 0 && bay.min <= bay.max ? round(bay.limit) : null
  return (
    '<p>椅子已收进 ' +
    round(depth) +
    ' cm' +
    (gap !== null ? '，椅背到床边 ' + gap + ' cm' : '') +
    '。' +
    (limit !== null
      ? '按模型高度最多收进 ' + limit + ' cm，椅背留在桌外。'
      : '请核对朝向、扶手高度和桌下净空。') +
    '</p>'
  )
}
