import { kneeSpace, problems } from './plan.js'

export { isTucked } from './plan.js'

const clamp = (n, a, b) => Math.max(a, Math.min(n, b))
const fail = (reason) => ({ piece: null, depth: 0, reason })

function underDesk(chair, desk, bay, depth) {
  const { nx, nz } = bay
  const side = clamp(bay.across, bay.min, bay.max)
  const front = (chair.d + desk.d) / 2 - depth
  return {
    ...chair,
    x: desk.x + side * nz + front * nx,
    z: desk.z - side * nx + front * nz,
  }
}

// One-click action. Keep the chair aligned with its current seat where
// possible. Rotate only on the explicit action, never during a manual drag.
export function tuckPose(chair, desk, items = []) {
  if (!chair || !desk) return fail('需要同一房间的书桌和椅子')
  const facing = { ...chair, r: (desk.r + 180) % 360 }
  const bay = kneeSpace(facing, desk)
  if (!bay) return fail('请选择配套书桌和可以收纳的椅子')
  if (bay.vertical < 1) return fail('桌下高度不足，请核对座面和扶手高度')
  if (bay.min > bay.max || bay.limit <= 0) return fail('桌下净宽或深度不足')
  const piece = underDesk(facing, desk, bay, bay.limit)
  const others = items.filter((i) => i !== chair && (!chair.id || chair.id !== i.id) && i.room === piece.room)
  const issue = problems([piece, ...others]).find((p) => p.i === piece)
  if (issue) return fail(issue.text)
  return { piece, depth: bay.limit, reason: '' }
}

// The default edge magnet pushes the chair back to the front of the desk
// even after the user deliberately nudges it in. Respect partial insertion
// and stop at the backrest when the pointer is dragged deeper.
export function snapTuck(chair, desk) {
  const bay = kneeSpace(chair, desk)
  if (
    !bay ||
    bay.vertical < 1 ||
    bay.depth <= 0 ||
    bay.depth > desk.d + chair.d / 2 ||
    bay.limit <= 0 ||
    bay.min > bay.max ||
    bay.across < bay.min - 5 ||
    bay.across > bay.max + 5
  )
    return null
  return underDesk(chair, desk, bay, Math.min(bay.depth, bay.limit))
}
