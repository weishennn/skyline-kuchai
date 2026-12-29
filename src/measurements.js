import { rects, roomIds, roomName, walls } from './plan.js'
import { metric, imperial, lengthLabel } from './units.js'

const escapeText = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

const zones = {
  master: ['Main area', 'Entry'],
  kitchen: ['Kitchen', 'Entry side'],
  ledge: ['North ledge', 'Yard ledge'],
}
const kinds = {
  wall: 'Wall',
  door: 'Door opening',
  window: 'Window',
  high: 'High window',
  entry: 'Front door',
  slider: 'Sliding doors',
  rail: 'Railing',
}

// Measure the wall face visible to this room. One model wall can run past
// a corner or span several rooms. Split it at the room boundary, then join
// adjacent matching runs (e.g. the full left wall of the master bedroom).
function wallFaces(id) {
  const pieces = []
  for (const [part, box] of rects(id).entries()) {
    for (const { x, z, v, l, t, k } of walls) {
      if (k === 'edge') continue
      const [near, low, far, high] = v ? box : [box[1], box[0], box[3], box[2]]
      const [edge, start] = v ? [x, z] : [z, x]
      const a = Math.max(start, low)
      const b = Math.min(start + l, high)
      if (a >= b) continue
      let side
      if (near >= edge && near <= edge + t) side = v ? 'Left' : 'Top'
      else if (far >= edge && far <= edge + t) side = v ? 'Right' : 'Bottom'
      else continue
      pieces.push({ part, side, edge, a, b, t, k, l })
    }
  }
  const order = ['Top', 'Right', 'Bottom', 'Left']
  pieces.sort((p, q) => order.indexOf(p.side) - order.indexOf(q.side) || p.edge - q.edge || p.a - q.a)
  const runs = []
  for (const p of pieces) {
    const last = runs.at(-1)
    if (
      p.k === 'wall' &&
      last?.k === p.k &&
      last.side === p.side &&
      last.edge === p.edge &&
      last.t === p.t &&
      last.b === p.a
    ) {
      last.b = p.b
      if (last.part !== p.part) last.part = -1
    } else runs.push(p)
  }
  return runs
}

function row(name, sizes, note = '') {
  return `<div class="measure-row">
    <dt><bdi>${escapeText(name)}</bdi>${note ? '<small>' + escapeText(note) + '</small>' : ''}</dt>
    <dd>${metric(sizes)}<small>${imperial(sizes)}</small></dd>
  </div>`
}

function roomSection(id, items, current) {
  const faces = wallFaces(id)
  const room = rects(id).map(([x, z, right, bottom], n) =>
    row(zones[id]?.[n] || 'Floor', [right - x, bottom - z]),
  )
  const pieces = items.filter((i) => i.room === id && !i.hidden && !i.parked)
  const furniture = pieces.map((i) =>
    row(i.name, [i.w, i.d, i.h], i.gift ? (i.key === 'glass' ? 'Unconfirmed inclusion' : 'Developer') : ''),
  )
  const spans = faces.map(({ part, side, a, b, t, k, l }) => {
    const zone = zones[id]?.[part]
    const note = [zone, side]
    if (k !== 'wall' && b - a < l) note.push('Full span ' + lengthLabel(l))
    return row(kinds[k], [b - a, t], note.filter(Boolean).join(' · '))
  })
  return `<details class="measure-room"${current ? ' open' : ''}>
    <summary>${escapeText(roomName(id))}</summary>
    <div class="measure-body">
      <h4>Floor · Width × depth</h4><dl>${room.join('')}</dl>
      ${furniture.length ? '<h4>Items · Width × depth × height</h4><dl>' + furniture.join('') + '</dl>' : ''}
      <details class="measure-walls">
        <summary>Walls &amp; openings <span>${faces.length}</span></summary>
        <h4>Room face · Length × thickness</h4>
        <dl>${spans.join('')}</dl>
        <p>Sides follow the floor plan. Shared walls appear in both rooms. Opening spans include their frames.</p>
      </details>
    </div>
  </details>`
}

export function measurementList(room, items) {
  const ids = roomIds.includes(room) ? [room, ...roomIds.filter((id) => id !== room)] : roomIds
  return `<section class="measure-list">
    <dl class="measure-reference">${row('Apartment', [930, 1050], 'Plan reference')}</dl>
    <p>Model estimates in centimetres and decimal feet. Check finished walls and furniture before ordering.</p>
    <input type="search" placeholder="Find a room or item" aria-label="Filter dimensions by room or item" hidden>
    ${ids.map((id) => roomSection(id, items, id === room)).join('')}
    <p role="status" hidden>No matching room or item.</p>
  </section>`
}

export function bindMeasurementSearch(dialog) {
  const root = dialog.querySelector('.measure-list')
  const input = root.querySelector('input')
  const groups = Array.from(root.querySelectorAll('details'), (el) => [el, el.open])
  input.hidden = false
  input.oninput = () => {
    const query = input.value.trim().toLowerCase()
    if (!query) for (const [el, open] of groups) el.open = open
    let count = 0
    for (const section of root.querySelectorAll('.measure-room')) {
      const roomMatch = section.querySelector('summary').textContent.toLowerCase().includes(query)
      section.hidden = !section.textContent.toLowerCase().includes(query)
      if (section.hidden) continue
      count++
      if (query) {
        section.open = true
        const details = section.querySelector('.measure-walls')
        details.open = !roomMatch && details.textContent.toLowerCase().includes(query)
      }
    }
    root.querySelector('[role="status"]').hidden = count > 0
  }
}
