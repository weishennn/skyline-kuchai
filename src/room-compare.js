import { box, round } from './plan.js'
import { drawerCheck, drawerSign, isDrawerBed } from './drawer-bed.js'
import { deskCorner } from './desk-corner.js'
import { isAC } from './placement.js'
import { threeFootRoom } from './room-design.js'
import { planLayers } from './joinery-plan.js'
import { seating } from './seat-control.js'
import { packDesign, fittedRoom, headboardRoom, partOf, west, north, east, south } from './room-design.js'

const width = east - west,
  depth = south - north
const direction = { 上: '窗侧', 下: '过道侧', 左: '左墙侧', 右: '右墙侧' }
const valid = (i) =>
  i?.room === 'second' &&
  !i.hidden &&
  !i.parked &&
  [i.x, i.z, i.y, i.w, i.d, i.h].every((v) => Number.isFinite(v) && Math.abs(v) < 5000) &&
  [0, 90, 180, 270].includes(i.r) &&
  Math.min(i.w, i.h, i.d) > 0
const chairs = (i) => ['seat', 'chair', 'stool'].includes(i.form)
const opens = (drawer, travel) => !drawer.door && drawer.gap >= travel
function checkDrawers(bed, items, sign) {
  const check = drawerCheck(bed, items, sign)
  const free = check.trays.filter((t) => opens(t, check.depth))
  return { ...check, count: free.length }
}
// The gap between the bed and desk is not necessarily the walking width.
// Only measure parallel edges that face each other on the same strip.
function gap(first, second) {
  if (!first || !second) return null
  const [a, b, c, d] = box(first),
    [l, t, r, s] = box(second)
  if (Math.min(c, r) > Math.max(a, l)) return round(Math.max(0, t - d, b - s))
  if (Math.min(d, s) > Math.max(b, t)) return round(Math.max(0, l - c, a - r))
  return null
}
function analyse(source) {
  const items = source.filter(valid)
  const find = (names) => items.find((i) => names.includes(partOf(i)))
  const robe = find(['robe', 'lowRobe', 'entryRobe']) || items.find((i) => i.form === 'wardrobe')
  const desk = find(['desk', 'angled', 'entryDesk']) || items.find((i) => i.form === 'desk')
  const bed = items.find(isDrawerBed) || items.find((i) => i.form === 'bed')
  const chair = items.find(chairs)
  const canTest = isDrawerBed(bed)
  return {
    items,
    ac: items.find(isAC),
    robe,
    desk,
    bed,
    chair,
    head: find(['head']),
    chairGap: gap(bed, chair),
    deskGap: gap(bed, desk),
    current: canTest ? checkDrawers(bed, items, drawerSign(bed)) : null,
    flipped: canTest ? checkDrawers(bed, items, -drawerSign(bed)) : null,
  }
}

const rectangle = ([x, z, r, b], fill, stroke = '#877765', rx = 1) =>
  `<rect x="${x}" y="${z}" width="${r - x}" height="${b - z}" rx="${rx}" fill="${fill}" stroke="${stroke}"/>`
function pieceMarkup(i) {
  const bounds = box(i),
    part = partOf(i),
    cut = deskCorner(i)
  const [x, z, r, b] = bounds
  if (cut) {
    const { x: u, z: v, sx, sz, dx, dz } = cut
    return `<path d="M${u + sx * dx} ${v} H${u + sx * (r - x)} V${v + sz * (b - z)} H${u} V${v + sz * dz}Z" fill="#be946c" stroke="#7e5836"/>`
  }
  if (i.form === 'bed') {
    const base = rectangle(bounds, '#e2dcd0', '#a89476', 4)
    const half = i.w / 2,
      end = -i.d / 2
    const pillows = [-1, 1]
      .map((s) =>
        rectangle(
          [s * half * 0.45 - half * 0.38, end + i.d * 0.05, s * half * 0.45 + half * 0.38, end + i.d * 0.22],
          '#fffdf8',
          '#b9ae9c',
          4,
        ),
      )
      .join('')
    return (
      base +
      `<g transform="translate(${i.x} ${i.z}) rotate(${-i.r})">${pillows}<rect x="${-half * 0.96}" y="${i.d * 0.2}" width="${i.w * 0.96}" height="${i.d * 0.18}" fill="#aea28c"/></g>`
    )
  }
  if (part === 'loft' || part === 'bridge')
    return `<g stroke-dasharray="5 3">${rectangle(bounds, '#ffffff35', '#846445')}</g>`
  if (part === 'robe' || part === 'lowRobe' || part === 'entryRobe' || i.form === 'wardrobe') {
    return (
      rectangle(bounds, '#8e6443', '#714c35') +
      `<g transform="translate(${i.x} ${i.z}) rotate(${-i.r})"><path d="M${-i.w * 0.44} ${i.d * 0.4}h${i.w * 0.44}m0 -4h${i.w * 0.44}" stroke="#f6ecdb" stroke-width="2"/></g>`
    )
  }
  if (isAC(i)) return rectangle(bounds, '#47788f', '#25536b', 4)
  if (chairs(i)) return rectangle(bounds, '#d4bda1', '#896b52', 9)
  return rectangle(
    bounds,
    part === 'desk' || i.form === 'desk' ? '#be946c' : part === 'head' ? '#cdab84' : '#e1d9c9',
  )
}
function diagram(plan, version) {
  const { items, current, head } = plan
  const pieces = planLayers(items).map(pieceMarkup).join('')
  let overlays = ''
  if (current)
    for (const tray of current.trays) {
      const [a, b, c, d] = box(tray.box)
      if (opens(tray, current.depth)) overlays += rectangle([a, b, c, d], '#c4e4d6', '#347b64', 3)
      else {
        // The opening edge is inside the room even when a tray would extend past the wall.
        const edge = { 上: [a, d, c, d], 下: [a, b, c, b], 左: [c, b, c, d], 右: [a, b, a, d] }[current.side]
        overlays += `<path d="M${edge[0]} ${edge[1]}L${edge[2]} ${edge[3]}" stroke="#bf472f" stroke-width="5" stroke-dasharray="10 4"/>`
      }
    }
  const join =
    head &&
    plan.robe &&
    box(head)[3] <= box(plan.robe)[1] &&
    box(plan.robe)[1] - box(head)[3] <= 3 &&
    Math.abs(box(head)[0] - box(plan.robe)[0]) < 0.1
      ? rectangle(
          [box(head)[0], box(head)[3], Math.min(box(head)[2], box(plan.robe)[2]), box(plan.robe)[1]],
          '#c29d73',
          'none',
        )
      : ''
  return `<figure><figcaption><b>装修 ${version}</b><span>${current ? '可拉开 ' + current.count + ' / 2' : '未选抽屉床'}</span></figcaption>
  <svg viewBox="-7 -9 ${width + 14} ${depth + 18}" role="img" aria-label="装修 ${version} 中房平面，窗在上方，房门在左下">
  <rect x="-3" y="-3" width="${width + 6}" height="${depth + 6}" fill="#f5eee3" stroke="#514a42" stroke-width="6"/>
  <path d="M108 -3H260M8 323H94" stroke="#f6f5f1" stroke-width="7"/>
  <path d="M108 -3H260M184 -6v6" stroke="#7195a0" stroke-width="2"/>
  <path d="M8 320V234A86 86 0 0 1 94 320Z" fill="#efe1cc" stroke="#b19070" stroke-dasharray="5 3"/>
  <path d="M8 320V234" stroke-width="3" stroke="#815338"/>
  <svg x="0" y="0" width="${width}" height="${depth}" viewBox="${west} ${north} ${width} ${depth}" overflow="hidden">${join}${pieces}${overlays}</svg>
  </svg></figure>`
}
const dims = (i) => (i ? [i.w, i.d, i.h].map((n) => Math.round(n * 100) / 100).join(' × ') : '—')
const count = (c) => (c ? direction[c.side] + ' · ' + c.count + '/2' : '—')
const cm = (n) => (n === null ? '—' : n + ' cm')
export function compareBedrooms(state, pair = state.renovated === 'v3' ? '23' : '12') {
  const { items, builtins, builtins2, builtins3 } = packDesign(state)
  const choices = [
    () => builtins ?? fittedRoom(items),
    () => builtins2 ?? headboardRoom(items),
    () => builtins3 ?? threeFootRoom(items),
  ]
  const versions = ['12', '23', '13'].includes(pair) ? [...pair] : ['1', '2']
  const plans = versions.map((n) => analyse(choices[n - 1]()))
  const row = (label, get) =>
    `<tr><th scope="row">${label}</th>${plans.map((p) => `<td>${get(p)}</td>`).join('')}</tr>`
  return `<div class="rc-body"><div class="rc-plans">${plans.map((p, i) => diagram(p, versions[i] + '.0')).join('')}</div>
  <div class="rc-key"><span>衣柜</span><span>冷气</span><span>抽屉拉开</span><span>抽屉受阻</span></div>
  <table><thead><tr><th scope="col">宽 × 深 × 高（cm）</th>${versions.map((n) => '<th scope="col">装修 ' + n + '.0</th>').join('')}</tr></thead>
  <tbody>${row('衣柜', (p) => dims(p.robe))}${row('床头收纳柜', (p) => dims(p.head))}${row('书桌', (p) => dims(p.desk))}
  ${row('现有抽屉', (p) => count(p.current))}${row('抽屉换边后', (p) => count(p.flipped))}
  ${row('床边到桌边', (p) => cm(p.deskGap))}${row('床边到椅子', (p) => cm(p.chairGap))}
  ${row('椅子收进桌下', (p) => {
    const seat = seating(p.items)
    return seat ? cm(round(seat.depth)) : '—'
  })}
  ${row('冷气中心距窗墙', (p) => (p.ac ? cm(round(p.ac.z - north)) : '—'))}</tbody></table>
  <p>两图同一比例。冷气位置暂估。抽屉按现有椅位和开门范围试算，换边需床架支持。座椅后移会减少通行空间。</p></div>`
}
