import { catalog, modelKey, problems, roomName } from './plan.js'
import { fittedRoom, headboardRoom, threeFootRoom } from './room-design.js'

const variants = [
  { key: 'builtins', offset: 400, seed: fittedRoom, label: '装修版' },
  { key: 'builtins2', offset: 800, seed: headboardRoom, label: '装修版 2.0' },
  { key: 'builtins3', offset: 1200, seed: threeFootRoom, label: '装修版 3.0' },
]

export const validId = (value) =>
  typeof value === 'string' &&
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value)

// Older clients omitted identifiers. Two devices reading the very same
// revision must assign identical IDs even to two indistinguishable chairs.
// Never match by index across different legacy revisions.
export function identify(plan, revision = 0, start = 0) {
  if (!Array.isArray(plan?.items)) return plan
  const seen = new Set()
  const items = plan.items.map((item, n) => {
    let uid = item.uid ?? item.id
    if (!validId(uid) || seen.has(uid)) {
      const rev = revision.toString(16).padStart(16, '0')
      let suffix = n + start
      do {
        uid =
          rev.slice(0, 8) +
          '-' +
          rev.slice(8, 12) +
          '-4000-8000-' +
          rev.slice(12) +
          suffix.toString(16).padStart(8, '0')
        suffix++
      } while (seen.has(uid))
    }
    seen.add(uid)
    return { ...item, uid }
  })
  const out = { ...plan, items }
  for (const { key, offset } of variants) {
    if (Array.isArray(plan[key])) out[key] = identify({ items: plan[key] }, revision, offset).items
  }
  return out
}

// A position cannot be stitched together from two independent drags.
// An unrelated change, such as a finish or a product link, can be kept.
const pose = ['room', 'x', 'z', 'y', 'r', 'hidden', 'parked']
const groups = [
  [pose, 'placement'],
  [['w'], 'width'],
  [['d'], 'depth'],
  [['h'], 'height'],
  [['color'], 'finish'],
  [['name'], 'name'],
  [['detail'], 'description'],
  [['gift'], 'gift status'],
  [['url'], 'link'],
  [['mattress'], 'mattress'],
]
const value = (i, k) => (['hidden', 'parked', 'gift'].includes(k) ? !!i[k] : (i[k] ?? ''))
const equalFields = (a, b, keys) => keys.every((k) => value(a, k) === value(b, k))
const sameProduct = (a, b) => a.key === b.key && modelKey(a) === modelKey(b)
function samePiece(a, b) {
  return a === b || !!(a && b && sameProduct(a, b) && groups.every(([keys]) => equalFields(a, b, keys)))
}
const byUid = (plan) => new Map(plan.items.map((i) => [i.uid, i]))
export function sameLayout(a, b) {
  if (a === b) return true
  for (const { key } of variants) {
    if ((a?.[key] || b?.[key]) && !sameLayout({ items: a?.[key] }, { items: b?.[key] })) return false
  }
  if (
    !a?.items ||
    !b?.items ||
    a.layout !== b.layout ||
    a.epoch !== b.epoch ||
    a.items.length !== b.items.length
  )
    return false
  const incoming = byUid(b)
  return a.items.every((i) => samePiece(i, incoming.get(i.uid)))
}

function copyFields(dest, source, keys) {
  for (const k of keys) {
    if (Object.hasOwn(source, k)) dest[k] = source[k]
    else delete dest[k]
  }
}

function fit(items) {
  // Wire snapshots omit rendering information and encode specialised desks
  // as generic desks. Restore the shapes for the normal editor fit checks.
  const shapes = items.map((i) => {
    const key = modelKey(i)
    return { ...i, key, id: i.uid, form: catalog[key][5] }
  })
  return problems(shapes)
}

function describe(i) {
  return roomName(i.room) + ' · ' + i.name
}

function describeChange(item, keys) {
  if (keys === pose) {
    if (item.parked) return 'Storage'
    if (item.hidden) return 'Hidden'
    return (
      roomName(item.room) +
      ' · ' +
      item.x +
      ', ' +
      item.z +
      ' cm · ' +
      item.r +
      '° · elevation ' +
      item.y +
      ' cm'
    )
  }
  const [key] = keys
  if (key === 'gift') return item.gift ? 'Gift' : 'Personal'
  if (['w', 'd', 'h'].includes(key)) return item[key] + ' cm'
  return String(item[key] || 'None').slice(0, 90)
}

// Plans here are server snapshots. No object passed in is mutated. Resolve
// just the disputed values, including when other changes are in the same save.
export function mergePlans(base, mine, family) {
  // The alternatives share physical coordinates. Check collisions only within
  // each room, then carry compatible edits into both conflict resolutions.
  const sources = [base, mine, family]
  const main = mergeFurniture(base, mine, family)
  if (!main.plan && !main.ours) return main
  const ours = { ...(main.plan || main.ours) }
  const theirs = { ...(main.plan || main.theirs) }
  const issues = main.issue ? [main.issue] : []
  for (const { key, seed, label } of variants) {
    if (!sources.some((p) => Array.isArray(p[key]))) continue
    // If two tabs edited the same design independently before its first
    // save, compare each against its deterministic starting furniture.
    const baseline =
      base[key] ??
      (mine[key] && family[key]
        ? seed(base.items).map(({ id, form, ...item }) => ({ ...item, uid: id }))
        : [])
    const room = mergeFurniture(...sources.map((p) => ({ ...p, items: p[key] ?? baseline })))
    if (room.issue) issues.push('Bedroom 2 · ' + label + ' · ' + room.issue)
    if (!room.plan && !room.ours) return { issue: issues.join('\n') }
    ours[key] = (room.plan || room.ours).items
    theirs[key] = (room.plan || room.theirs).items
  }
  return issues.length ? { issue: issues.join('\n'), ours, theirs } : { plan: theirs }
}

function mergeFurniture(base, mine, family) {
  const whole = { issue: 'A layout was replaced or the older version has no matching furniture IDs.' }
  if (
    ![base, mine, family].every(
      (p) => p?.version === 4 && p.layout === base.layout && p.epoch === base.epoch && Array.isArray(p.items),
    )
  )
    return whole
  const [original, local, remote] = [base, mine, family].map(byUid)
  for (const [plan, map] of [
    [base, original],
    [mine, local],
    [family, remote],
  ]) {
    if (map.size !== plan.items.length || plan.items.some((i) => !validId(i.uid))) return whole
    if (original.size && map.size && !plan.items.some((i) => original.has(i.uid))) return whole
  }
  const ids = new Set([...remote.keys(), ...local.keys()])
  const reasons = new Set()
  function piece(id, preferMine) {
    const a = original.get(id),
      l = local.get(id),
      r = remote.get(id)
    if (samePiece(l, a) || samePiece(l, r)) return r
    if (samePiece(r, a)) return l
    if (!a || !l || !r || !sameProduct(a, l) || !sameProduct(a, r)) {
      reasons.add(describe(a || l || r) + ' · ' + (!l || !r ? 'removed and edited' : 'different products'))
      return preferMine ? l : r
    }
    const result = { ...r }
    for (const [keys, label] of groups) {
      if (equalFields(a, l, keys) || equalFields(l, r, keys)) continue
      if (!equalFields(a, r, keys)) {
        reasons.add(
          describe(a) +
            ' · ' +
            label +
            '\nYours · ' +
            describeChange(l, keys) +
            '\nFamily · ' +
            describeChange(r, keys),
        )
        if (!preferMine) continue
      }
      copyFields(result, l, keys)
    }
    return result
  }
  function candidate(preferMine) {
    let items = [...ids].map((id) => piece(id, preferMine)).filter(Boolean)
    if (items.length > 302) return null
    // Reject collisions before restore() can park anything. If a choice is
    // needed, keep the compatible pieces when preferring either arrangement.
    const chosen = preferMine ? local : remote
    const affected = new Set()
    for (;;) {
      const issues = fit(items)
      if (!issues.length) break
      const count = affected.size
      for (const { i, j, text } of issues) {
        reasons.add(describe(i) + ' · ' + (j ? 'overlaps ' + j.name : text))
        affected.add(i.uid)
        if (j) affected.add(j.uid)
      }
      if (affected.size === count) return null
      items = items.flatMap((item) => {
        if (!affected.has(item.uid)) return [item]
        const wanted = chosen.get(item.uid)
        if (!wanted) return []
        if (!sameProduct(item, wanted)) return [wanted]
        const adjusted = { ...item }
        copyFields(adjusted, wanted, [...pose, 'w', 'd', 'h'])
        return [adjusted]
      })
    }
    return { ...family, dirty: mine.dirty || family.dirty, items }
  }
  const theirs = candidate(false)
  if (!theirs) return { ...whole, issue: 'These changes cannot be combined into a valid layout.' }
  if (!reasons.size) return { plan: theirs }
  const ours = candidate(true)
  return { issue: [...reasons].join('\n'), ...(ours ? { ours, theirs } : {}) }
}
