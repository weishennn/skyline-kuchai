import {
  createElement,
  Box,
  Scan,
  Undo2,
  Redo2,
  Save,
  ChevronDown,
  ChevronRight,
  DoorOpen,
  Layers,
  SlidersHorizontal,
  Maximize,
  Minimize,
  MousePointer2,
  Hand,
  Ruler,
  Minus,
  Plus,
  Eye,
  EyeOff,
  Gift,
  Armchair,
  TriangleAlert,
  Check,
  CheckCircle2,
  X,
  ArrowLeft,
  RotateCw,
  Copy,
  Trash2,
  Download,
  Upload,
  Image,
  Building2,
  House,
  Settings2,
  Link2,
  Move,
  Mouse,
  Info,
  ExternalLink,
  RefreshCcw,
  PackageOpen,
  ArrowRight,
  SquarePen,
  Camera,
  Move3d,
  RotateCcw,
  PanelTop,
  Grid2x2,
  ClipboardList,
  Keyboard,
} from 'lucide'
import {
  rooms,
  roomIds,
  rects,
  roomName,
  bounds,
  catalog,
  types,
  make,
  preset,
  round,
  size,
  box,
  problems,
  parseSizes,
  contained,
} from './plan.js'
import { createView } from './view.js'
const iconset = {
  Box,
  Scan,
  Undo2,
  Redo2,
  Save,
  ChevronDown,
  ChevronRight,
  DoorOpen,
  Layers,
  SlidersHorizontal,
  Maximize,
  Minimize,
  MousePointer2,
  Hand,
  Ruler,
  Minus,
  Plus,
  Eye,
  EyeOff,
  Gift,
  Armchair,
  TriangleAlert,
  Check,
  CheckCircle2,
  X,
  ArrowLeft,
  RotateCw,
  Copy,
  Trash2,
  Download,
  Upload,
  Image,
  Building2,
  House,
  Settings2,
  Link2,
  Move,
  Mouse,
  Info,
  ExternalLink,
  RefreshCcw,
  PackageOpen,
  ArrowRight,
  SquarePen,
  Camera,
  Move3d,
  RotateCcw,
  PanelTop,
  Grid2x2,
  ClipboardList,
  Keyboard,
}
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)]
function icon(i) {
  return createElement(iconset[i], {
    class: 'lucide lucide-' + i.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase(),
    'aria-hidden': 'true',
  }).outerHTML
}
$$('i[data-i]').forEach((el) => (el.outerHTML = icon(el.dataset.i)))
const esc = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const url = (s) => {
  try {
    const t = new URL(s)
    return ['https:', 'http:'].includes(t.protocol) ? t.href : ''
  } catch {
    return ''
  }
}
const menu = (a, i, label, active = false) =>
  '<button data-a="' +
  a +
  '" class="menu ' +
  (active ? 'active' : '') +
  '">' +
  icon(i) +
  esc(label) +
  (active ? icon('Check') : '') +
  '</button>'
const btn = (a, i, title) =>
  '<button class="icon" data-a="' +
  a +
  '" title="' +
  esc(title) +
  '" aria-label="' +
  esc(title) +
  '">' +
  icon(i) +
  '</button>'
const primary = (a, i, label, secondary = false) =>
  '<button class="' +
  (secondary ? 'secondary' : 'primary') +
  '" data-a="' +
  a +
  '">' +
  icon(i) +
  label +
  '</button>'
const bar = (title) => '<div class="bar"><h2>' + esc(title) + '</h2>' + btn('close', 'X', 'Close') + '</div>'
const stage = $('#stage'),
  side = $('aside'),
  dialog = $('dialog'),
  pop = $('#popover')
const layouts = {
  plan: 'Plan layout',
  compact: 'Compact desks',
  split: 'Split setup',
  shell: 'Developer shell',
}
const state = {
  room: 'master',
  layout: 'plan',
  items: preset('plan'),
  mode: '3d',
  tool: 'select',
  wall: 'auto',
  decor: true,
  selected: null,
  tab: 'mine',
  pins: true,
  dimensions: true,
  snap: true,
  dirty: false,
}
const storeKey = 'skyline-kuchai-v1'
let local = true,
  undo = [],
  redo = [],
  timer,
  points = [],
  cursor,
  openMenu = null
const all = () => state.room === 'all'
const here = () => state.items.filter((i) => all() || i.room === state.room)
const selected = () => state.items.find((i) => i.id === state.selected)
const snapshot = () =>
  JSON.stringify({ version: 1, layout: state.layout, items: state.items, dirty: state.dirty })
function restore(data) {
  const parsed = JSON.parse(data),
    { items, layout, version } = parsed
  if (version !== 1 || !Array.isArray(items) || items.length > 300 || !Object.keys(layouts).includes(layout))
    throw Error('Invalid file')
  const valid = items.map((i) => {
    if (
      !types.includes(i.key) ||
      !roomIds.includes(i.room) ||
      ![0, 90, 180, 270].includes(i.r) ||
      ![i.x, i.z, i.w, i.h, i.d, i.y].every((n) => Number.isFinite(n) && Math.abs(n) < 5000) ||
      Math.min(i.w, i.d, i.h) < 1 ||
      typeof i.name !== 'string' ||
      !/^#[0-9a-f]{6}$/i.test(i.color)
    )
      throw Error('Invalid item')
    return make(i.key, i.room, i.x, i.z, i.r, {
      name: i.name.slice(0, 80),
      color: i.color,
      detail: String(i.detail || '').slice(0, 110),
      url: url(i.url),
      w: i.w,
      d: i.d,
      h: i.h,
      y: i.y,
      hidden: !!i.hidden,
      gift: !!i.gift,
    })
  })
  state.items = valid
  state.dirty = !!parsed.dirty
  state.layout = layout
  state.selected = null
}
try {
  const s = localStorage.getItem(storeKey)
  if (s) restore(s)
} catch {
  local = false
}
const view = createView(stage, () => state)
function toast(str) {
  clearTimeout(timer)
  $('#toast').textContent = str
  timer = setTimeout(() => ($('#toast').textContent = ''), 3300)
}
function remember(s = snapshot()) {
  undo.push(s)
  if (undo.length > 70) undo.shift()
  redo = []
}
function persist() {
  try {
    localStorage.setItem(storeKey, snapshot())
    local = true
  } catch {
    local = false
  }
}
function commit(edit, dirty = true) {
  remember()
  edit()
  state.dirty = dirty
  saveChange()
}
function saveChange() {
  persist()
  view.updateItems()
  ui()
}
function history(back) {
  const source = back ? undo : redo,
    target = back ? redo : undo
  if (!source.length) return
  target.push(snapshot())
  restore(source.pop())
  saveChange()
}
function changeRoom(room) {
  state.room = room
  state.selected = null
  state.tab = ['bath', 'bath2', 'kitchen'].includes(room) ? 'gift' : 'mine'
  changeTool('select')
  view.reset()
  view.updateScene()
  ui()
}
function changeTool(id) {
  stage.style.cursor = id === 'measure' ? 'crosshair' : 'grab'
  points = []
  cursor = null
  state.tool = id
  uiMode()
  view.draw()
}
function uiMode() {
  for (const n of ['2d', '3d', 'measure', 'pan', 'select']) {
    const el = $('[data-a="' + n + '"]')
    el.classList.toggle('active', n === state.tool || n === state.mode)
    el.setAttribute('aria-pressed', el.classList.contains('active'))
  }
  $('[data-a="3d"]').disabled = !view.has3d
  $('[data-a="wall"]').disabled = state.mode === '2d'
  $('#hint').innerHTML =
    state.tool === 'measure'
      ? icon('Ruler') + (points.length === 1 ? 'Choose the second point' : 'Pick two floor points')
      : icon('Mouse') +
        (state.mode === '3d' && state.tool === 'select' ? 'Drag to orbit' : 'Drag to pan') +
        ' <b>·</b> Scroll to zoom'
  stage.className = state.tool
}
function imageFor(i) {
  const src = view.thumb(i.key)
  return src ? '<img src="' + src + '" alt="">' : icon('Box')
}
function title(i) {
  return (
    esc(i.name) +
    (i.form === 'chair' && ['regular', 'small'].includes(i.key)
      ? '<span> · ' + (i.key === 'regular' ? 'Regular' : 'Small') + '</span>'
      : '')
  )
}
const dims = (i) => [i.w, i.d, i.h].map(round).join(' × ') + ' cm'
const brief = (i) =>
  i.form === 'desk'
    ? i.w + ' × ' + i.d + ' cm'
    : i.form === 'bed' && i.key === 'malm' && i.w === 195 && i.d === 210
      ? '180 × 200 cm mattress'
      : i.form === 'chair'
        ? 'Secretlab · Stealth'
        : dims(i)
function itemRow(i) {
  return (
    '<div class="row ' +
    (i.hidden ? 'dim' : '') +
    '"><button class="item" data-a="item:' +
    i.id +
    '">' +
    imageFor(i) +
    '<span class="copy"><strong>' +
    title(i) +
    '</strong><small>' +
    esc(all() ? roomName(i.room) : brief(i)) +
    '</small></span></button>' +
    btn('hide:' + i.id, i.hidden ? 'EyeOff' : 'Eye', (i.hidden ? 'Show ' : 'Hide ') + i.name) +
    '</div>'
  )
}
function ui() {
  uiMode()
  $('#roomName').textContent = roomName(state.room)
  $('#layoutName').textContent = layouts[state.layout] + (state.dirty ? ' •' : '')
  $('[data-a="undo"]').disabled = !undo.length
  $('[data-a="redo"]').disabled = !redo.length
  const i = selected()
  document.body.classList.toggle('editing', !!i)
  if (i) {
    detail(i)
    view.draw()
    return
  }
  const isgift = state.tab === 'gift',
    list = here().filter((i) => !!i.gift === isgift)
  const issues = problems(here())
  const n = issues.length
  const review = n ? n + ' fit ' + (n === 1 ? 'issue' : 'issues') : 'Check layout'
  const scroll = side.querySelector('.list')?.scrollTop || 0
  side.innerHTML =
    '<div class="aside-head"><div class="between"><div class="flex"><h2>Room items</h2><span class="count">' +
    list.length +
    '</span></div>' +
    btn('info', 'Info', 'Dimensions and sources') +
    '</div>' +
    '<div class="tabs"><button data-a="mine" class="' +
    (!isgift ? 'active' : '') +
    '">' +
    icon('Armchair') +
    'Furniture</button><button data-a="gift" class="' +
    (isgift ? 'active' : '') +
    '">' +
    icon('Gift') +
    'Developer gifts</button></div></div>' +
    '<div class="list">' +
    (list.length
      ? list.map(itemRow).join('')
      : '<div class="blank">' +
        icon(isgift ? 'Gift' : 'PackageOpen') +
        '<b>' +
        (isgift ? 'No gifts marked here' : 'An empty room') +
        '</b>' +
        (isgift
          ? 'See the sticker-marked kitchen and bathroom fittings.'
          : 'Choose a piece from the library or enter your own dimensions.') +
        (isgift ? primary('allgifts', 'House', 'See all gifts', true) : '') +
        '</div>') +
    (isgift && list.length
      ? '<div class="note">Red markers follow the show-unit stickers. Fixture sizes and accessory groupings are estimates.</div>'
      : '') +
    '</div>' +
    '<div class="aside-foot"><button class="fit ' +
    (!n ? 'good' : '') +
    '" data-a="fit">' +
    icon(n ? 'TriangleAlert' : 'CheckCircle2') +
    review +
    icon('ChevronRight') +
    '</button>' +
    primary('add', 'Plus', 'Add furniture') +
    '</div>'
  side.querySelector('.list').scrollTop = scroll
  view.draw()
}
function field(k, label, n, min = 1, max = 1200) {
  return (
    '<label>' +
    label +
    '<input id="f-' +
    k +
    '" name="' +
    k +
    '" type="number" inputmode="decimal" step="0.1" min="' +
    min +
    '" max="' +
    max +
    '" value="' +
    round(n) +
    '" required></label>'
  )
}
const dimFields = (i) =>
  '<div class="fields">' +
  field('w', 'Width', i.w) +
  field('d', 'Depth', i.d) +
  field('h', 'Height', i.h) +
  '</div>'
function roomOptions(r) {
  return (
    '<label>Room<select name="room" id="f-room">' +
    roomIds
      .map(
        (id) =>
          '<option value="' + id + '" ' + (id === r ? 'selected' : '') + '>' + roomName(id) + '</option>',
      )
      .join('') +
    '</select></label>'
  )
}
function detail(i) {
  const issue = problems(here()).find((p) => p.i.id === i.id || p.j?.id === i.id)
  const [left, top] = bounds(i.room)
  side.innerHTML =
    '<div class="bar">' +
    btn('back', 'ArrowLeft', 'Back to room') +
    '<h2>Item details</h2>' +
    btn('hide:' + i.id, i.hidden ? 'EyeOff' : 'Eye', 'Toggle visibility') +
    '</div><div class="detail">' +
    '<div class="flex">' +
    imageFor(i) +
    '<div><h3>' +
    title(i) +
    '</h3><small>' +
    esc(i.detail) +
    '</small></div></div>' +
    '<div class="flex">' +
    primary('rotate', 'RotateCw', 'Rotate', true) +
    primary('duplicate', 'Copy', 'Duplicate', true) +
    '</div>' +
    '<form id="edit"><label>Name<input name="name" maxlength="80" value="' +
    esc(i.name) +
    '" required></label>' +
    roomOptions(i.room) +
    '<div class="sub" style="padding:20px 0 0">Dimensions in cm</div>' +
    dimFields(i) +
    '<div class="fields">' +
    field('x', 'Centre X', i.x - left, -1200) +
    field('z', 'Centre Z', i.z - top, -1200) +
    field('y', 'Lift', i.y, 0, 300) +
    '</div>' +
    '<div class="fields two"><label>Finish<input type="color" name="color" value="' +
    i.color +
    '"></label><label>Rotation<select name="r">' +
    [0, 90, 180, 270]
      .map((r) => '<option value="' + r + '" ' + (r === i.r ? 'selected' : '') + '>' + r + '°</option>')
      .join('') +
    '</select></label></div>' +
    '<label>Product link<input type="url" name="url" placeholder="https://…" value="' +
    esc(i.url) +
    '"></label>' +
    (i.url
      ? '<p style="margin-top:9px"><a target="_blank" rel="noopener noreferrer" href="' +
        esc(i.url) +
        '">Open listing ↗</a></p>'
      : '') +
    '<label class="flex" style="margin-top:15px"><input name="gift" type="checkbox" style="width:auto;margin:0;accent-color:var(--accent)" ' +
    (i.gift ? 'checked' : '') +
    '>Included by developer</label>' +
    '<button type="submit" class="primary">Apply changes</button></form>' +
    (issue
      ? '<button class="fit" data-a="fit">' +
        icon('TriangleAlert') +
        (issue.i === i ? esc(issue.text) : 'Overlaps ' + esc(issue.i.name)) +
        icon('ChevronRight') +
        '</button>'
      : '') +
    '<div class="note">X and Z are measured from the room’s top-left corner in plan view. Drag the piece to move it, or use the arrow keys for 1 cm steps.</div>' +
    '<button class="menu remove" data-a="delete">' +
    icon('Trash2') +
    'Remove item</button></div>'
  $('#edit').onsubmit = (e) => {
    e.preventDefault()
    const f = new FormData(e.target),
      dest = f.get('room')
    commit(() => {
      Object.assign(i, {
        name: f.get('name').trim() || i.name,
        w: +f.get('w'),
        d: +f.get('d'),
        h: +f.get('h'),
        color: f.get('color'),
        url: url(f.get('url')),
        r: +f.get('r'),
        gift: f.has('gift'),
        x: left + Number(f.get('x')),
        z: top + Number(f.get('z')),
        y: Number(f.get('y')),
      })
      if (i.room !== dest) {
        i.room = dest
        place(i)
        if (!all()) changeRoom(dest)
      }
      state.selected = i.id
      state.tab = i.gift ? 'gift' : 'mine'
    })
    toast('Changes applied')
  }
}
function showDialog(title, body) {
  pop.hidden = true
  openMenu = null
  dialog.innerHTML = bar(title) + '<div class="content">' + body + '</div>'
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
function sourceInfo() {
  showDialog(
    'Measurements & sources',
    '<h3>Skyline Kuchai · Type C</h3><p>920 sq ft is the stated unit area. The planning model follows the 9.30 × 10.50 m dimension lines on the supplied drawing, with a stepped footprint and a projecting A/C ledge. Internal walls were traced proportionally. The model assumes a 2.70 m ceiling.</p>' +
      '<div class="info"><h3>Master bedroom</h3><p>Estimated bare walls measure 3.10 × 3.20 m with a 2.00 × 1.25 m entry leg. The furnished <a target="_blank" rel="noopener noreferrer" href="https://my.matterport.com/show/?m=Lh7N631SwyH">Matterport scan</a> measured about 2.87 m across the lined sleeping area, 3.06 m from curtain to wall return, 4.29 m through the entry and 1.99 m across the entry. Curtains and joinery obscure the bare walls.</p></div>' +
      '<p>Other scan readings were 2.60 m across Bedroom 2, 2.56 m across Bedroom 3, 2.93 m across the living area and 2.54 m along the common bath. The scaled shell uses 2.60 m, 2.60 m, 3.04 m and 2.56 m respectively. Verify finished dimensions, sockets, swing and delivery clearance on site before ordering.</p>' +
      '<h3>Furniture dimensions</h3><p>The <a href="https://www.ikea.com/ph/en/p/malm-storage-bed-black-brown-60404809/" target="_blank" rel="noreferrer">MALM</a> frame is 195 × 210 cm including the headboard. <a target="_blank" rel="noreferrer" href="https://assets.secretlab.co/assets/secretlab-titan-evo-technical-specification.pdf">Secretlab</a> lists a 70 cm wheelbase for both chair sizes. Chair heights and arm settings are approximate. The <a href="https://www.ikea.com/my/en/p/utmaning-gaming-desk-sit-stand-electric-black-s29571693/" target="_blank" rel="noreferrer">UTMANING</a> desks are set to 74 cm high. PAX is modelled at 236.4 cm and needs installation clearance. Finishes and shapes are visual approximations.</p>' +
      '<h3>Developer gifts</h3><p>The model follows red stickers seen on the base cabinetry, electric hob, hood, tap, basins, toilets, heaters and bathroom accessories. The sink follows the plan. Small fittings are grouped or mirrored between baths. Verify individual accessories and supply terms with the developer. Screens and accessories on desks are styling only.</p>' +
      primary('tour', 'ExternalLink', 'View developer tour', true),
  )
}
function review() {
  const issues = problems(here()),
    master = all() || state.room === 'master'
  const plan = state.layout === 'plan'
  const text = issues
    .map(
      ({ i, j, text }) =>
        '<button data-a="item:' +
        i.id +
        '" class="menu" style="white-space:normal;height:auto;padding-block:10px">' +
        icon('TriangleAlert') +
        '<span>' +
        esc(i.name) +
        '<br><small>' +
        esc(text) +
        '</small></span>' +
        icon('ChevronRight') +
        '</button>',
    )
    .join('')
  showDialog(
    'Layout check',
    (issues.length ? text : '<h3>No footprint conflicts detected</h3>') +
      (master
        ? '<div class="info"><h3>Master bedroom · Reference fit</h3><p>Two 160 cm desks need 320 cm. The estimated clear width is 310 cm. The furnished scan is tighter at about 287 cm.</p><p>With the 195 × 210 cm MALM against the right wall, the 80 cm desks leave at most 45 cm for a 70 cm chair base. Tucking a chair under the desk still leaves little room to pull out.</p><p>The 66 cm deep PAX leaves only 34 cm at the foot of the bed. The remaining left wall above it is too short for the two LANESUND cabinets with the desks in place.</p></div>' +
          '<h3>Compact desks</h3><p>Keep both stations in the master with two 140 × 60 cm desks. This leaves about 65 cm for the chairs, and the path by PAX is still narrow. These are smaller substitutes.</p>' +
          (state.layout !== 'compact' ? primary('preset:compact', 'Layers', 'Try compact desks', true) : '') +
          '<h3>Split setup</h3><p>Place one desk and chair in each spare bedroom. Both 121 cm cabinets then fit along the master’s left wall beside PAX. The aisle by the bed is about 62 cm. Check that the doors can open comfortably.</p>' +
          (state.layout !== 'split' ? primary('preset:split', 'Layers', 'Try split setup') : '') +
          (plan ? '' : primary('preset:plan', 'Layers', 'View plan layout', true))
        : '') +
      '<p>Checks cover visible footprints, door swings, overlaps and the assumed ceiling. Chair tuck under desks is allowed. Walking room, working space and cabinet opening clearance need a manual check.</p>' +
      primary('info', 'Ruler', 'See measurements', true),
  )
}
const shop = types.slice(0, types.indexOf('custom'))
function library() {
  showDialog(
    'Add furniture',
    primary('custom', 'Link2', 'Product link or custom size', true) +
      '<div class="between" style="margin-top:18px"><h3>Furniture library</h3><small>Width × depth · cm</small></div>' +
      '<div class="grid">' +
      shop
        .map((k) => {
          const i = make(k, 'master', 0, 0)
          return (
            '<button class="product" data-a="choose:' +
            k +
            '">' +
            imageFor(i) +
            title(i) +
            '<small>' +
            i.w +
            ' × ' +
            i.d +
            '</small></button>'
          )
        })
        .join('') +
      '</div>',
  )
}
function custom(key) {
  const i = make(key, all() ? 'master' : state.room, 0, 0)
  const fromLink = key === 'custom'
  showDialog(
    fromLink ? 'Custom furniture' : 'Add ' + i.name,
    '<form id="new">' +
      (fromLink
        ? '<label>Product link · Shopee, IKEA or another shop<input name="url" type="url" placeholder="https://shopee.com.my/…"></label><label>Listing dimensions · width × depth × height<textarea name="spec" rows="2" maxlength="2000" placeholder="Paste the selected variant, e.g. 120 × 60 × 75 cm"></textarea></label><p id="parsed" class="muted">Reads dimensions from pasted text or a link containing sizes. This site cannot fetch a shop page. Check the order and units.</p>'
        : '') +
      '<label>Name<input name="name" maxlength="80" value="' +
      esc(i.name) +
      '" required></label>' +
      (fromLink
        ? '<label>Model shape<select name="key">' +
          ['custom', ...shop]
            .map(
              (k) =>
                '<option value="' +
                k +
                '">' +
                (k === 'custom' ? 'Simple block' : catalog[k][0] + ' · ' + catalog[k][1]) +
                '</option>',
            )
            .join('') +
          '</select></label>'
        : '<p>' + esc(i.detail) + '</p>') +
      roomOptions(i.room) +
      '<div class="sub" style="padding:16px 0 0">Outer size in cm</div>' +
      dimFields(i) +
      '<label>Finish<input name="color" type="color" value="' +
      i.color +
      '"></label><button class="primary" type="submit">' +
      icon('Plus') +
      'Add to room</button></form>',
  )
  const form = $('#new')
  if (fromLink) {
    form.elements.url.oninput = form.elements.spec.oninput = () => {
      const triplet = parseSizes(form.elements.spec.value) || parseSizes(form.elements.url.value)
      if (triplet && triplet.every((n) => n >= 1 && n <= 1200)) {
        ;['w', 'd', 'h'].forEach((n, j) => (form.elements[n].value = triplet[j]))
        $('#parsed').textContent = 'Found ' + triplet.join(' × ') + ' cm. Confirm the dimension order below.'
      } else $('#parsed').textContent = 'No full size found. Enter width, depth and height in cm below.'
    }
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    const f = new FormData(form),
      room = f.get('room')
    const j = make(f.get('key') || key, room, 0, 0, 0, {
      w: +f.get('w'),
      d: +f.get('d'),
      h: +f.get('h'),
      name: f.get('name').trim() || i.name,
      color: f.get('color'),
      url: url(f.get('url')),
      detail: i.detail,
    })
    dialog.close()
    place(j)
    if (!all() && room !== state.room) changeRoom(room)
    commit(() => {
      state.items.push(j)
      state.tab = 'mine'
      state.selected = j.id
    })
    toast(
      problems(here()).some((p) => p.i === j || p.j === j)
        ? 'Added · Check the fit before ordering'
        : 'Added to ' + roomName(room),
    )
  }
}
function place(i) {
  const [a, b, c, d] = bounds(i.room),
    [w, l] = size(i)
  const pieces = state.items.filter((j) => j !== i && j.room === i.room && !j.hidden)
  let best = Infinity,
    x = (a + c) / 2,
    z = (b + d) / 2
  for (let u = a + w / 2; u <= c - w / 2; u += 5)
    for (let v = b + l / 2; v <= d - l / 2; v += 5) {
      const distance = (u - (a + c) / 2) ** 2 + (v - (b + d) / 2) ** 2
      if (distance >= best) continue
      i.x = u
      i.z = v
      if (contained(i) && !problems([i, ...pieces]).some((p) => p.i === i)) {
        best = distance
        x = u
        z = v
      }
    }
  i.x = x
  i.z = z
}
function chooseLayout(id) {
  if (state.dirty && dialog.dataset.confirm !== id) {
    showDialog(
      'Replace this layout?',
      '<p>Loading ' +
        layouts[id] +
        ' replaces your edits. You can undo the switch or save a copy first.</p>' +
        primary('confirm:' + id, 'Layers', 'Load ' + layouts[id]) +
        primary('export', 'Download', 'Download current layout', true),
    )
    return
  }
  dialog.dataset.confirm = ''
  dialog.close()
  commit(() => {
    state.layout = id
    state.items = preset(id)
    state.selected = null
    state.tab = 'mine'
  }, false)
  if (id === 'shell') {
    changeRoom('all')
    state.tab = 'gift'
    ui()
  } else changeRoom('master')
  toast(layouts[id] + ' loaded')
}
function download(blob, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'skyline-kuchai-' + name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
function openPop(kind, el) {
  if (openMenu === kind) {
    closePop()
    return
  }
  const s = state
  let html = ''
  if (kind === 'room') {
    html =
      menu('room:all', 'Building2', 'Whole apartment', all()) +
      '<hr>' +
      roomIds.map((id) => menu('room:' + id, 'DoorOpen', roomName(id), s.room === id)).join('')
  } else if (kind === 'layouts') {
    html =
      '<div class="sub">Layouts</div>' +
      Object.entries(layouts)
        .map(([id, name]) => menu('preset:' + id, id === 'shell' ? 'Gift' : 'Layers', name, s.layout === id))
        .join('') +
      '<hr>' +
      menu('compare', 'ClipboardList', 'Compare layouts') +
      menu('restart', 'RefreshCcw', 'Reset current layout')
  } else if (kind === 'save') {
    html =
      '<div class="sub">' +
      (local ? 'Saved in this browser' : 'Local save unavailable') +
      '</div>' +
      menu('export', 'Download', 'Download layout') +
      menu('import', 'Upload', 'Open layout file') +
      menu('capture', 'Camera', 'Export view') +
      '<hr>' +
      menu('help', 'Keyboard', 'Controls & shortcuts')
  } else if (kind === 'settings') {
    html =
      '<div class="sub">Wall height</div>' +
      ['auto', 'low', 'high']
        .map((k, j) =>
          menu('walls:' + k, 'PanelTop', ['Automatic cutaway', 'Low walls', 'Full walls'][j], s.wall === k),
        )
        .join('') +
      '<hr>' +
      menu('dimensions', 'Ruler', 'Room dimensions', s.dimensions) +
      menu('snap', 'Grid2x2', 'Snap to walls', s.snap) +
      menu('decor', 'Image', 'Desk accessories', s.decor) +
      menu('pins', 'Gift', 'Gift markers', s.pins) +
      '<hr>' +
      menu('info', 'Info', 'Dimensions & sources') +
      menu('help', 'Keyboard', 'Controls')
  }
  pop.innerHTML = html
  pop.hidden = false
  openMenu = kind
  const a = el.getBoundingClientRect()
  pop.style.left =
    Math.max(
      8,
      Math.min(
        innerWidth - pop.offsetWidth - 10,
        kind === 'room' || kind === 'layouts' ? a.left : a.right - pop.offsetWidth,
      ),
    ) + 'px'
  pop.style.top = Math.max(8, Math.min(innerHeight - 8 - pop.offsetHeight, a.bottom + 7)) + 'px'
}
function closePop() {
  pop.hidden = true
  openMenu = null
}
function inspect(id) {
  const i = state.items.find((i) => i.id === id)
  if (!i) return
  dialog.close()
  state.selected = id
  state.tab = i.gift ? 'gift' : 'mine'
  document.body.classList.remove('wide')
  expandIcon()
  ui()
  side.querySelector('.detail').scrollTop = 0
}
function expandIcon() {
  const wide = document.body.classList.contains('wide'),
    b = $('[data-a="expand"]')
  b.innerHTML = icon(wide ? 'Minimize' : 'Maximize')
  b.title = wide ? 'Show furniture' : 'Expand canvas'
}
function action(value, el) {
  const [a, id] = value.split(':'),
    i = selected()
  if (['layouts', 'room', 'settings', 'save'].includes(a) && !id) {
    openPop(a, el)
    return
  }
  closePop()
  switch (a) {
    case '3d':
    case '2d':
      if (a === '3d' && !view.has3d) return
      state.mode = a
      changeTool('select')
      view.reset()
      break
    case 'undo':
    case 'redo':
      history(a === 'undo')
      break
    case 'close':
      dialog.close()
      break
    case 'mine':
    case 'gift':
      state.tab = a
      state.selected = null
      ui()
      break
    case 'allgifts':
      changeRoom('all')
      state.tab = 'gift'
      ui()
      break
    case 'room':
      changeRoom(id)
      break
    case 'info':
      sourceInfo()
      break
    case 'fit':
    case 'compare':
      review()
      break
    case 'preset':
      chooseLayout(id)
      break
    case 'restart':
      chooseLayout(state.layout)
      break
    case 'confirm':
      dialog.dataset.confirm = id
      chooseLayout(id)
      break
    case 'select':
    case 'pan':
    case 'measure':
      changeTool(state.tool === a ? 'select' : a)
      if (state.tool === 'measure') toast('Click two points on the floor')
      break
    case 'plus':
    case 'minus':
      view.zoom(a === 'plus' ? 1.15 : 1 / 1.15)
      break
    case 'reset':
      view.reset()
      break
    case 'expand':
      document.body.classList.toggle('wide')
      expandIcon()
      break
    case 'wall':
    case 'walls':
      state.wall = id || { auto: 'low', low: 'high', high: 'auto' }[state.wall]
      view.draw()
      toast({ auto: 'Automatic cutaway', high: 'Full walls', low: 'Low walls' }[state.wall])
      break
    case 'dimensions':
    case 'decor':
    case 'pins':
    case 'snap':
      state[a] = !state[a]
      view.updateItems()
      toast(
        {
          dimensions: 'Room dimensions',
          decor: 'Desk accessories',
          pins: 'Gift markers',
          snap: 'Snap to walls',
        }[a] + (state[a] ? ' on' : ' off'),
      )
      break
    case 'add':
      library()
      break
    case 'choose':
    case 'custom':
      custom(id || 'custom')
      break
    case 'item':
      inspect(id)
      break
    case 'back':
      state.selected = null
      ui()
      break
    case 'hide': {
      const j = state.items.find((it) => it.id === id)
      commit(() => (j.hidden = !j.hidden))
      break
    }
    case 'rotate':
      if (i) commit(() => (i.r = (i.r + 90) % 360))
      break
    case 'duplicate':
      if (i)
        commit(() => {
          const j = { ...i, id: crypto.randomUUID(), hidden: false }
          place(j)
          state.items.push(j)
          state.selected = j.id
        })
      break
    case 'delete':
      if (i)
        commit(() => {
          state.items = state.items.filter((j) => j !== i)
          state.selected = null
        })
      break
    case 'export':
      download(new Blob([snapshot()], { type: 'application/json' }), 'layout.json')
      break
    case 'import':
      $('#import').click()
      break
    case 'capture':
      if (state.mode === '3d') {
        view.render()
        const source = $('canvas'),
          c = document.createElement('canvas')
        c.width = source.width
        c.height = source.height
        const ctx = c.getContext('2d')
        ctx.fillStyle = '#f6f5f1'
        ctx.fillRect(0, 0, c.width, c.height)
        ctx.drawImage(source, 0, 0)
        c.toBlob((b) => download(b, 'view.png'))
      } else
        download(
          new Blob([new XMLSerializer().serializeToString($('svg.plan'))], { type: 'image/svg+xml' }),
          'plan.svg',
        )
      break
    case 'tour':
      window.open('https://my.matterport.com/show/?m=Lh7N631SwyH', '_blank', 'noopener,noreferrer')
      break
    case 'help':
      showDialog(
        'Using your planner',
        '<h3>Explore</h3><p>Drag open space to orbit in 3D. Scroll or pinch to zoom. Use the hand or right-drag to pan. The corners icon resets the camera.</p><h3>Edit</h3><p>Click a piece to edit its size or finish. Drag to move it. Arrow keys move it 1 cm, Shift moves 10 cm, R turns it, and Delete removes it. Undo with Ctrl or ⌘ Z.</p><h3>Measure</h3><p>M selects the floor ruler. Choose two points in plan view for a clear line. Measurements stay on the floor plane. V returns to selection, H pans and Escape clears the selection.</p><h3>Save</h3><p>Edits are stored in this browser. Download a layout to keep multiple versions or move it to another device. Your edits and product links stay local.</p>' +
          primary('info', 'Ruler', 'Dimensions & sources', true),
      )
      break
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]')
  if (b) {
    action(b.dataset.a, b)
    return
  }
  if (!pop.contains(e.target)) closePop()
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close()
  }
})
$('#import').onchange = async (e) => {
  const f = e.target.files[0]
  e.target.value = ''
  if (!f) return
  try {
    if (f.size > 1000000) throw Error()
    const before = snapshot()
    restore(await f.text())
    remember(before)
    persist()
    changeRoom('all')
    toast('Layout loaded')
  } catch {
    toast('Could not read that layout file')
  }
}
let drag = null,
  pinch = 0
const touch = new Map()
function pointer(e) {
  const r = stage.getBoundingClientRect()
  return [e.clientX - r.left, e.clientY - r.top]
}
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
stage.oncontextmenu = (e) => e.preventDefault()
stage.onwheel = (e) => {
  e.preventDefault()
  view.zoom(Math.exp(-Math.max(-150, Math.min(150, e.deltaY)) * 0.0017))
}
stage.onpointerdown = (e) => {
  if (e.target.closest('button')) return
  const link = e.target.closest('[data-room]')
  if (link && state.tool === 'select') {
    changeRoom(link.dataset.room)
    return
  }
  closePop()
  stage.focus({ preventScroll: true })
  const [x, y] = pointer(e)
  stage.setPointerCapture(e.pointerId)
  touch.set(e.pointerId, [x, y])
  if (touch.size === 2) {
    if (drag?.id && drag.moved) endDrag()
    pinch = distance(...touch.values())
    drag = null
    return
  }
  const pt = view.point(x, y)
  if (state.tool === 'measure' && e.button === 0) {
    if (points.length === 2) points = []
    points.push(pt)
    cursor = null
    uiMode()
    view.draw()
    return
  }
  const pan = e.button !== 0 || state.tool === 'pan' || e.shiftKey
  const id = !pan && view.pick(x, y),
    item = state.items.find((i) => i.id === id)
  drag = {
    id,
    item,
    x,
    y,
    pt,
    pan,
    last: [x, y],
    moved: false,
    before: snapshot(),
    initial: item ? [item.x, item.z] : null,
  }
}
function snap(value, n, list) {
  const o = value
  for (const b of list) {
    const gap = Math.abs(o - b)
    if (gap < n) {
      value = b
      n = gap
    }
  }
  return round(value)
}
stage.onpointermove = (e) => {
  const [x, y] = pointer(e)
  if (touch.has(e.pointerId)) touch.set(e.pointerId, [x, y])
  if (touch.size >= 2) {
    const next = distance(...touch.values())
    if (pinch && next) view.zoom(next / pinch)
    pinch = next
    return
  }
  if (!drag) {
    if (state.tool === 'measure') {
      stage.style.cursor = 'crosshair'
      cursor = view.point(x, y)
      view.draw()
    } else stage.style.cursor = state.tool === 'select' && view.pick(x, y) ? 'move' : 'grab'
    return
  }
  if (!drag.moved && distance([x, y], [drag.x, drag.y]) < 4) return
  drag.moved = true
  const dx = x - drag.last[0],
    dy = y - drag.last[1]
  drag.last = [x, y]
  if (drag.item) {
    const i = drag.item
    const pt = view.point(x, y)
    let nx = drag.initial[0] + pt[0] - drag.pt[0],
      nz = drag.initial[1] + pt[1] - drag.pt[1]
    if (all()) {
      const r = roomIds.find((id) => rects(id).some(([a, b, c, d]) => nx >= a && nx < c && nz >= b && nz < d))
      if (r) i.room = r
    }
    const [a, b, c, d] = bounds(i.room),
      [w, l] = size(i)
    nx = Math.min(c, Math.max(a, nx))
    nz = Math.min(d, Math.max(b, nz))
    if (state.snap && !e.altKey) {
      const rs = rects(i.room)
      nx = snap(
        nx,
        5,
        rs.flatMap((r) => [r[0] + w / 2, r[2] - w / 2]),
      )
      nz = snap(
        nz,
        5,
        rs.flatMap((r) => [r[1] + l / 2, r[3] - l / 2]),
      )
    }
    i.x = round(nx)
    i.z = round(nz)
    state.selected = i.id
    view.move(i)
  } else if (drag.pan || state.mode === '2d') view.pan(dx, dy)
  else view.rotate(dx, dy)
}
function endDrag() {
  if (!drag) return
  const d = drag
  drag = null
  if (d.id) {
    if (d.moved) {
      remember(d.before)
      state.dirty = true
      persist()
      view.updateItems()
    }
    inspect(d.id)
  } else if (!d.moved && !d.pan && state.selected) {
    state.selected = null
    ui()
  }
}
stage.onpointerup = stage.onpointercancel = (e) => {
  touch.delete(e.pointerId)
  pinch = 0
  endDrag()
}
document.addEventListener('keydown', (e) => {
  if (dialog.open || ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return
  const k = e.key.toLowerCase(),
    i = selected()
  if (k === 'escape') {
    closePop()
    state.selected = null
    changeTool('select')
    ui()
    return
  }
  if ((e.ctrlKey || e.metaKey) && k === 'z') {
    e.preventDefault()
    history(!e.shiftKey)
    return
  }
  if (e.metaKey || e.ctrlKey) return
  if (['m', 'v', 'h'].includes(k)) changeTool({ m: 'measure', v: 'select', h: 'pan' }[k])
  if (!i) return
  if (k === 'r') action('rotate')
  if (k === 'delete' || k === 'backspace') {
    e.preventDefault()
    action('delete')
  }
  if (k.startsWith('arrow')) {
    e.preventDefault()
    const step = e.shiftKey ? 10 : 1
    commit(() => {
      i.x += step * ((k === 'arrowright') - (k === 'arrowleft'))
      i.z += step * ((k === 'arrowdown') - (k === 'arrowup'))
    })
  }
})
function annotations() {
  if (
    state.wall === 'low' ||
    state.annotationAltitude > 77 ||
    !state.dimensions ||
    state.mode !== '3d' ||
    state.tool === 'measure' ||
    all() ||
    state.room === 'ledge'
  )
    return ''
  const [x, z, u, v] = bounds(state.room)
  const end = state.room === 'master' ? 374 : v
  const width = stage.clientWidth,
    height = stage.clientHeight
  const label = (a, b, dist, dir) => {
    let [l, t] = a,
      [r, d] = b
    const theta = Math.atan2(d - t, r - l),
      length = Math.hypot(r - l, d - t)
    if (length < 102) return ''
    const gap = (width < 550 ? 17 : 27) * dir
    l -= gap * Math.sin(theta)
    t += gap * Math.cos(theta)
    r -= gap * Math.sin(theta)
    d += gap * Math.cos(theta)
    if (
      Math.min(l, r) < 9 ||
      Math.max(l, r) > width - 9 ||
      Math.min(t, d) < 14 ||
      Math.max(t, d) > height - 10
    )
      return ''
    if (Math.min(t, d) < 74 && (Math.min(l, r) < (width < 750 ? 165 : 355) || Math.max(l, r) > width - 112))
      return ''
    if (Math.max(t, d) > height - 68) return ''
    const m = length / 2
    return (
      '<g transform="translate(' +
      l +
      ' ' +
      t +
      ') rotate(' +
      (theta * 180) / Math.PI +
      ')" stroke="#8b887e" fill="none" stroke-width="1"><path d="M0 -5v10 M0 0H' +
      (m - 32) +
      ' M' +
      (m + 32) +
      ' 0H' +
      length +
      ' M' +
      length +
      ' -5v10"/><text x="' +
      m +
      '" y="4" text-anchor="middle" stroke="none" fill="#706e66" font-size="12" font-weight="550" transform="rotate(' +
      (Math.abs(theta) > Math.PI / 2 ? 180 : 0) +
      ' ' +
      m +
      ' 0)">' +
      (dist / 100).toFixed(2) +
      ' m</text></g>'
    )
  }
  const nw = view.screen(x, z - 18, 270),
    ne = view.screen(u, z - 18, 270)
  const a = view.screen(u + 18, z, -16),
    b = view.screen(u + 18, end, -16)
  if (ne[0] <= nw[0] || ne[1] < nw[1] || b[1] <= a[1]) return ''
  return label(nw, ne, u - x, -1) + label(a, b, end - z, -1)
}
state.onDraw = () => {
  const guide = $('#guide')
  if (points.length && state.tool === 'measure') {
    const a = points[0],
      b = points[1] || cursor || a
    const [x, y] = view.screen(...a),
      [u, v] = view.screen(...b)
    const l = (x + u) / 2,
      t = (y + v) / 2 - 19
    guide.innerHTML =
      '<g stroke="#b64a24" stroke-width="2" fill="white"><line x1="' +
      x +
      '" y1="' +
      y +
      '" x2="' +
      u +
      '" y2="' +
      v +
      '"/><circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="4"/><circle cx="' +
      u +
      '" cy="' +
      v +
      '" r="4"/></g><rect x="' +
      (l - 41) +
      '" y="' +
      (t - 13) +
      '" width="82" height="26" rx="7" fill="#282a27"/><text fill="white" font-size="12" x="' +
      l +
      '" y="' +
      (t + 4) +
      '" text-anchor="middle">' +
      round(distance(a, b)) +
      ' cm</text>'
  } else guide.innerHTML = annotations()
  const marks = $('#marks')
  let html = ''
  if (state.tool === 'select') {
    if (all() && state.mode === '3d')
      for (const id of roomIds) {
        if (['hall', 'ledge', 'foyer', 'balcony', 'yard'].includes(id)) continue
        const [a, b, c, d] = rects(id)[0]
        const [x, y] = view.screen((a + c) / 2, (b + d) / 2, 42)
        html +=
          '<button class="room-label" style="left:' +
          x +
          'px;top:' +
          y +
          'px" data-a="room:' +
          id +
          '">' +
          roomName(id) +
          '</button>'
      }
    if (state.pins && (!all() || state.tab === 'gift'))
      for (const i of here()) {
        if (
          !i.gift ||
          i.hidden ||
          ['roll', 'spray'].includes(i.key) ||
          (all() && !['shower', 'hob', 'sink'].includes(i.key))
        )
          continue
        const [x, y] = view.screen(i.x, i.z, i.y + i.h + 4)
        html +=
          '<button style="left:' +
          x +
          'px;top:' +
          y +
          'px" title="' +
          esc(i.name) +
          '" data-a="item:' +
          i.id +
          '">' +
          icon('Gift') +
          '</button>'
      }
  }
  marks.innerHTML = html
}
view.reset()
view.updateScene()
ui()
if (state.layout === 'shell') {
  state.tab = 'gift'
  state.room = 'all'
  view.reset()
  view.updateScene()
  ui()
}
if (!view.has3d) toast('WebGL unavailable · Floor plan active')
