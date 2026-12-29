import { rects, roomName } from './plan.js'
const labels = {
  master: 'Master',
  second: 'Bed 2',
  third: 'Bed 3',
  living: 'Living',
  dining: 'Dining',
  kitchen: 'Kitchen',
  bath: 'Bath 1',
  bath2: 'Bath 2',
}
export function roomLabels(marks, s, screen, w, h, action = false) {
  marks.replaceChildren()
  if (s.room !== 'all' || s.mode !== '3d' || s.dimensions || !s.overhead) return
  const boxes = []
  for (const [id, short] of Object.entries(labels)) {
    const [a, b, c, d] = rects(id)[0]
    const [x, y] = screen((a + c) / 2, (b + d) / 2, 42)
    const label = w < 610 || h < 660 ? short : roomName(id)
    const half = label.length * 3.3 + 9
    if (
      x < half ||
      x > w - half ||
      y < 55 ||
      y > h - 64 ||
      boxes.some(([u, v, r]) => Math.abs(v - y) < 27 && Math.abs(x - u) < r + half)
    )
      continue
    boxes.push([x, y, half])
    const el = document.createElement('button')
    el.className = 'room-label'
    el.dataset.room = id
    if (action) el.dataset.a = 'room:' + id
    el.setAttribute('aria-label', roomName(id))
    el.textContent = label
    el.style.left = x + 'px'
    el.style.top = y + 'px'
    marks.append(el)
  }
}
