import { catalog, roomIds, deskChoices } from './plan.js'
import { guestPad } from './pad-sizes.js'
import { partOf } from './room-design.js'

// The visitor never imports the editor or accepts an endpoint, key or plan
// from the address bar. Keep arbitrary family fields out of the renderer.
function piece(raw, index) {
  const { key, room, x, y, z, r, w, d, h, color, model, detail } = raw
  if (
    !Object.hasOwn(catalog, key) ||
    !roomIds.includes(room) ||
    ![x, y, z, w, d, h].every((n) => Number.isFinite(n) && Math.abs(n) < 5000) ||
    ![0, 90, 180, 270].includes(r) ||
    Math.min(w, d, h) < 1 ||
    typeof color !== 'string' ||
    !/^#[a-f0-9]{6}$/i.test(color) ||
    raw.hidden ||
    raw.parked
  )
    throw Error('Invalid furniture')
  const [name, description, , , , form] = catalog[key]
  const item = { id: 'view-' + index, key, room, name, form, x, y, z, r, w, d, h, color, detail: description }
  if (key === 'desk' && Object.hasOwn(deskChoices, model)) item.model = model
  if (form === 'bed' && typeof detail === 'string' && detail.startsWith('Mattress · ')) {
    const size = guestPad(detail.slice('Mattress · '.length))
    if (size && w >= size[0] && d >= size[1]) item.padSpec = size
  }
  if (
    (key === 'queen' &&
      typeof detail === 'string' &&
      /^(Raised|Storage|Drawer [RL]) divan · (?:(20|25|26\.5|29|32|33|42\.5) cm base \+ )?(13|15\.24|20|20\.32|24\.13|25) cm mattress$/.test(
        detail,
      )) ||
    (key === 'washer' && (detail === 'Dryer' || detail === 'Washer dryer')) ||
    (key === 'custom' && (detail === 'Split AC · indoor unit' || partOf(raw))) ||
    (key === 'sofa' && detail === 'Two-seat sofa') ||
    (key === 'slim' &&
      (detail === 'Hinged' ||
        /^Sliding · (?:Handle|Plain|Line|Half mirror|Full mirror|Double rail|Twin mirror|Black frame)$/.test(
          detail,
        )))
  )
    item.detail = detail
  return item
}

export async function readTour(previous = null, send = fetch) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 12000)
  try {
    const query = Number.isSafeInteger(previous) ? '?since=' + previous : ''
    const res = await send('/api/view' + query, {
      method: 'GET',
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal: controller.signal,
    })
    if (!res.ok) throw Error('Home unavailable')
    const { revision, plan, unchanged } = await res.json()
    if (unchanged && previous !== null) return null
    if (
      !Number.isSafeInteger(revision) ||
      revision < 0 ||
      !/^[a-z0-9]{1,20}$/.test(plan?.layout ?? '') ||
      !Array.isArray(plan.items) ||
      plan.items.length > 302
    )
      throw Error('Invalid plan')
    if (previous !== null && revision <= previous) return null
    const out = { revision, layout: plan.layout, items: plan.items.map(piece) }
    for (const [key, offset] of [
      ['builtins', 400],
      ['builtins2', 800],
      ['builtins3', 1200],
    ]) {
      const variant = plan[key]
      if (variant === undefined) continue
      if (!Array.isArray(variant) || variant.length > 302 || variant.some((i) => i?.room !== 'second'))
        throw Error('Invalid room')
      out[key] = variant.map((i, n) => piece(i, n + offset))
    }
    return out
  } finally {
    clearTimeout(timer)
  }
}
