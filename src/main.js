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
  Pencil,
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
  ArrowUp,
  ArrowDown,
  SquarePen,
  Camera,
  Move3d,
  RotateCcw,
  PanelTop,
  Grid2x2,
  ClipboardList,
  Keyboard,
  Footprints,
  LogOut,
  ChevronUp,
  ChevronLeft,
  MapPin,
  Map as MapIcon,
  LocateFixed,
  CircleHelp,
  Archive,
} from 'lucide'
import {
  rooms,
  roomIds,
  rects,
  roomName,
  bounds,
  deskChoices,
  modelKey,
  types,
  make,
  defaultHome,
  round,
  size,
  box,
  problems,
  parseSizes,
} from './plan.js'
import { createTray, shortLandscape, phone, pinchPair } from './mobile.js'
import { createMover } from './redesign.js'
import {
  relocate,
  supportedScreen,
  clearances,
  stash,
  findPlace,
  suggestPlacement,
  withScreens,
  bedSwap,
  replaceBed,
  violation,
  safeItems,
  masterGap,
} from './placement.js'
import { createTour } from './tour.js'
import { createView } from './view.js'
import { workspace, connectFamily, familyCache } from './family-ui.js'
import { identify, validId } from './coedit.js'
import { familyPlan, rebaseStack } from './cloud.js'
import { deskAt, drawerTrial, comparePanel, deskBedGap } from './desks.js'
import { feet, metric, imperial, lengthLabel, sizeLabel } from './units.js'
import { dimensionOverlay } from './dimensions.js'
import { roomLabels } from './room-labels.js'
import { sharedProductUrl } from './products.js'
import { listingUrl, compareProducts, sample } from './shopping.js'
import { choices, sections, labels, libraryPiece } from './library.js'
import { bedrooms, bedInfo, tryPad, mattressCount } from './bed-pairing.js'
import {
  drawerCheck,
  drawerNotice,
  drawerDetail,
  drawerSign,
  preferredDrawers,
  isDrawerBed,
} from './drawer-bed.js'
import { padProduct } from './mattress-products.js'
import { padSummary } from './mattress-panel.js'
import { departments, market, selection, previewBar } from './shopping-ui.js'
import { wardrobeId } from './wardrobe-panel.js'
import { wardrobeSpace, closetBed } from './wardrobe.js'
import { createAccess } from './access.js'
import {
  packDesign,
  restoreDesign,
  changeDesign,
  designURL,
  carpentryDefault,
  requestedDesign,
  fromSwitch,
} from './room-design.js'
import { roomSwitch } from './room-switch.js'
import { displayItems } from './seat-control.js'
import { studies, studyItems, fitStudy, chairBedGap } from './middle.js'
import { studyPanel } from './middle-panel.js'
import { measurementList, bindMeasurementSearch } from './measurements.js'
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
  Pencil,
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
  ArrowUp,
  ArrowDown,
  SquarePen,
  Camera,
  Move3d,
  RotateCcw,
  PanelTop,
  Grid2x2,
  ClipboardList,
  Keyboard,
  Footprints,
  LogOut,
  ChevronUp,
  ChevronLeft,
  MapPin,
  Map: MapIcon,
  LocateFixed,
  CircleHelp,
  Archive,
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
  side = $('#sidebar'),
  dialog = $('dialog'),
  pop = $('#popover')
// Keep old version identifiers readable without offering layout replacement.
const layoutIds = [
  'malm165',
  'twin',
  'solo',
  'roomy',
  'home',
  'entry',
  'plan',
  'aisle',
  'compact',
  'split',
  'shell',
]
const state = {
  renovated: false,
  cabinet: carpentryDefault(),
  room: 'master',
  layout: 'malm165',
  items: defaultHome(),
  overhead: true,
  labels: false,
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
const dimensionKey = 'skyline-show-dimensions'
try {
  state.dimensions = localStorage.getItem(dimensionKey) !== 'off'
} catch {}
const access = createAccess(state, state.dimensions)
const params = new URLSearchParams(location.search)
const studyPreview = Object.keys(studies).find((id) => params.get('preview') === 'second-' + id)
let studySelection =
  studyPreview || (Object.hasOwn(studies, params.get('ideas')) ? params.get('ideas') : 'work')
// The furnished apartment has its own autosave. A pre-existing design can
// still be opened and edited without either workspace replacing the other.
const offline = !!document.body.dataset.startRoom
const { connection, home: familyURL, previous: oldFamily } = workspace(offline)
let family, initial
const storeKey = studyPreview
  ? 'skyline-second-preview-v1-' + studyPreview
  : connection
    ? 'skyline-family-' + (connection.key || 'home-v1')
    : offline
      ? 'skyline-malm165-offline'
      : 'skyline-malm165'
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
  JSON.stringify({ version: 4, layout: state.layout, ...packDesign(state), dirty: state.dirty })
function restore(data) {
  const parsed = JSON.parse(data),
    { items, layout, version } = parsed
  if (
    ![1, 2, 3, 4].includes(version) ||
    !Array.isArray(items) ||
    items.length > 302 ||
    !layoutIds.includes(layout)
  )
    throw Error('Invalid file')
  const used = new Set()
  const readItem = (i) => {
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
    let id = i.uid ?? i.id
    if (!validId(id) || used.has(id)) id = crypto.randomUUID()
    used.add(id)
    return make(modelKey(i), i.room, i.x, i.z, i.r, {
      id,
      name: i.name.slice(0, 80),
      color: i.color,
      detail: String(i.detail || '').slice(0, 110),
      url: listingUrl(i),
      ...(padProduct(i) && ['queen', 'malm', 'malm165'].includes(i.key) ? { mattress: i.mattress } : {}),
      w: i.w,
      d: i.d,
      h: i.h,
      y: i.y,
      hidden: !!i.hidden,
      parked: !!i.parked && !!i.hidden,
      gift: !!i.gift,
    })
  }
  const valid = items.map(readItem)
  function readRoom(other) {
    if (other === undefined) return
    if (!Array.isArray(other) || other.length > 302 || other.some((i) => i?.room !== 'second'))
      throw Error('Invalid second bedroom')
    return safeItems(other.map(readItem))
  }
  restoreDesign(
    state,
    safeItems(withScreens(valid, version)),
    readRoom(parsed.builtins),
    readRoom(parsed.builtins2),
    readRoom(parsed.builtins3),
  )
  state.dirty = !!parsed.dirty
  state.layout = layout
  state.selected = null
}
if (studyPreview)
  state.items = state.items.filter((i) => i.room !== 'second').concat(studyItems(studyPreview))
try {
  const saved = connection
    ? familyCache(localStorage, storeKey, connection.key ? null : oldFamily)
    : localStorage.getItem(storeKey)
  if (saved && connection) {
    const record = JSON.parse(saved)
    record.plan = identify(record.plan, record.base)
    restore(JSON.stringify(record.plan))
    initial = record
  } else if (saved) restore(saved)
} catch {
  local = false
}
// A desk comparison affects the renderer only. Keep edits, undo and sync
// attached to the actual layout until someone picks "Use this desk".
let deskPreview = null,
  previewSeat = null
const previewItem = (i) =>
  i.id === deskPreview?.id
    ? deskPreview
    : deskPreview?.drawerOpen && i.id === previewSeat?.id
      ? previewSeat
      : i
function toggleDrawer(open) {
  const { issue, chair } = open ? drawerTrial(deskPreview, state.items) : {}
  deskPreview.drawerOpen = open && !issue
  previewSeat = chair || null
}
let shoppingTrial = null,
  shopTab = 'saved',
  shopScroll = 0
// The camera and walking controller see the same trial. Saving, undo and
// family sync always read the real items, even if the tab closes mid-preview.
const rendered = new Proxy(state, {
  get(target, key) {
    if (key === 'shopping') return !!shoppingTrial
    return key === 'items' ? (shoppingTrial?.items ?? displayItems(target)) : target[key]
  },
})
const view = createView(stage, () =>
  deskPreview && !state.trial && state.mode !== 'walk' && deskPreview.id === state.selected
    ? { ...state, items: state.items.map(previewItem) }
    : rendered,
)
const tray = createTray({ closePop })
let step = 1
const mover = createMover(state, view, { commit, changeTool, toast, ui })
const tour = createTour(rendered, view, { leave: leaveWalk, toast, closePop })
const designs = roomSwitch(rendered, view, {
  editChair(next) {
    if (!access.editing) return false
    commit(() => {
      Object.assign(next.chair, next.piece)
      state.selected = null
    })
    return true
  },
  blocked: () => !!(shoppingTrial || deskPreview || mover.active() || $('#edit[data-touched]')),
  select(active) {
    closePop()
    const changed = active !== state.renovated
    changeDesign(state, active)
    if (changed) {
      state.overhead = !active
      undo = []
      redo = []
    }
    changeRoom('second')
  },
  refresh() {
    closePop()
    changeTool('select')
    ui()
  },
  toast,
})
let previousMode = '3d'
function startWalk(room = state.room) {
  if (!view.has3d || state.mode === 'walk') return
  previousMode = state.mode
  if (!tour.enter(room)) return
  state.mode = 'walk'
  state.selected = null
  changeTool('select')
  view.updateScene()
  stage.focus({ preventScroll: true })
  if (phone.matches) toast('Drag the joystick to move. Swipe to look around.')
}
function quiet(active) {
  if (active) tour.stop()
  document.body.classList.toggle('quiet', active)
  const el = $('[data-a="quiet"]')
  el.innerHTML = icon(active ? 'Eye' : 'EyeOff')
  el.title = active ? 'Show walk controls' : 'Hide walk controls'
  el.setAttribute('aria-label', el.title)
  if (active) $('#toast').textContent = ''
}
function leaveWalk(mode = previousMode) {
  if (state.mode !== 'walk') return
  quiet(false)
  tour.exit()
  state.mode = mode
  changeTool('select')
  view.updateScene()
  ui()
}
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
function persist(replace = false) {
  if (!access.editing) return
  if (family) return family.save(snapshot(), replace)
  try {
    localStorage.setItem(storeKey, snapshot())
    local = true
  } catch {
    local = false
  }
  localStatus()
}
function localStatus() {
  const button = $('header [data-a="save"]')
  button.querySelector('span').textContent = local
    ? studyPreview
      ? '试摆 · 仅本机'
      : 'Saved locally'
    : 'Unsaved'
  if (studyPreview) $('#phoneSync').textContent = local ? '试摆 · 仅本机' : 'Unsaved'
  button.dataset.phase = local ? 'local' : 'offline'
  button.title = local ? 'Saved on this device · Layout options' : 'This browser could not save your changes'
}
function commit(edit, dirty = true) {
  if (!access.editing) return
  remember()
  edit()
  state.dirty = dirty
  saveChange(!dirty)
}
function saveChange(replace = false) {
  persist(replace)
  view.updateItems()
  ui()
}
function history(back) {
  if (!access.editing) return
  const source = back ? undo : redo,
    target = back ? redo : undo
  if (!source.length) return
  const n = state.items.filter((i) => i.parked).length
  target.push(snapshot())
  restore(source.pop())
  if (state.tab === 'storage' && n > state.items.filter((i) => i.parked).length) state.tab = 'mine'
  $('#toast').textContent = ''
  if (state.tab === 'storage' && !state.items.some((i) => i.parked)) state.tab = 'mine'
  if (state.tab === 'mine' && !here().some((i) => !i.gift && !i.parked) && here().some((i) => i.parked))
    state.tab = 'storage'
  persist()
  view.updateScene()
  ui()
}
function changeRoom(room) {
  tray.browse()
  if (shoppingTrial)
    state.overhead =
      !shoppingTrial.mattress &&
      !shoppingTrial.trials[0]?.product.storage &&
      !shoppingTrial.trials[0]?.product.closet &&
      !['living', 'yard', 'kitchen'].includes(room)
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
function cameraLabel() {
  const el = $('#angle')
  const top = state.overhead
  if (el.dataset.top === String(top)) return
  el.dataset.top = top
  el.innerHTML = icon(top ? 'Box' : 'Grid2x2') + '<span>' + (top ? 'Angle' : 'Top view') + '</span>'
  el.title = top ? 'Switch to angled 3D' : 'Straight overhead view'
  el.setAttribute('aria-label', el.title)
}
function uiMode() {
  const toggle = $('.unit-toggle')
  toggle.setAttribute('aria-pressed', String(state.dimensions))
  toggle.title = (state.dimensions ? 'Hide' : 'Show') + ' dimensions (cm + ft)'
  toggle.setAttribute('aria-label', toggle.title)
  for (const n of ['2d', '3d', 'walk', 'measure', 'pan', 'select']) {
    const el = $('[data-a="' + n + '"]')
    el.classList.toggle('active', n === state.tool || n === state.mode)
    el.setAttribute('aria-pressed', el.classList.contains('active'))
  }
  $('[data-a="3d"]').disabled = $('[data-a="walk"]').disabled = !view.has3d
  $('[data-a="wall"]').disabled = state.mode === '2d'
  $('#angle').hidden = state.mode !== '3d'
  const select = $('[data-a="select"]')
  select.title = access.editing
    ? 'Select and move (V)'
    : state.mode === '3d'
      ? 'Orbit (V)'
      : 'Pan floor plan (V)'
  select.setAttribute('aria-label', select.title)
  cameraLabel()
  $('#hint').innerHTML =
    state.tool === 'measure'
      ? icon('Ruler') + (points.length === 1 ? 'Choose the second point' : 'Pick two floor points')
      : icon('Mouse') +
        (state.tool === 'pan' || (!access.editing && state.mode === '2d')
          ? 'Drag to pan · Scroll to zoom'
          : !access.editing
            ? 'Drag to rotate · Scroll to zoom'
            : state.mode === '3d'
              ? 'Drag a piece to move · Drag space to orbit'
              : 'Drag to move · Drag outside to store')
  stage.className = state.tool
}
function imageFor(i) {
  const src = view.thumb(i.key, i.id ? i : undefined)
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
function pieceSizes(i, compact = false) {
  const span = compact ? [i.w, i.d] : [i.w, i.d, i.h]
  return metric(span) + '<br>' + imperial(span)
}
function itemRow(i) {
  return (
    '<div class="row ' +
    (i.hidden && !i.parked ? 'dim' : '') +
    '"><button class="item" data-a="item:' +
    i.id +
    '">' +
    imageFor(i) +
    '<span class="phone-size">' +
    (all() || i.parked ? esc(roomName(i.room)) : pieceSizes(i, true)) +
    '</span>' +
    '<span class="copy"><strong>' +
    title(i) +
    '</strong><small>' +
    (all() || i.parked ? esc(roomName(i.room)) + '<br>' : '') +
    (i.key === 'duov3'
      ? 'RM399 · Low setting<br>'
      : i.key === 'glass' && i.gift
        ? 'Unconfirmed gift<br>'
        : '') +
    pieceSizes(i) +
    '</small></span></button>' +
    (i.parked
      ? '<button class="restore-piece" data-a="move:' +
        i.id +
        '" aria-label="Place ' +
        esc(i.name) +
        '">Place</button>'
      : btn('store:' + i.id, 'Archive', 'Store ' + i.name) +
        btn('hide:' + i.id, i.hidden ? 'EyeOff' : 'Eye', (i.hidden ? 'Show ' : 'Hide ') + i.name)) +
    '</div>'
  )
}
function chairOption() {
  const pieces = state.items.filter((i) => i.room === 'master' && !i.hidden)
  const pair = pieces.filter((i) => ['regular', 'small'].includes(i.key)).sort((a, b) => a.x - b.x)
  if (
    pair.length !== 2 ||
    ![126, 156].includes(pair[0].z) ||
    pair.some(
      (chair, index) =>
        chair.x !== [89, 241][index] ||
        chair.z !== pair[0].z ||
        chair.w !== 70 ||
        chair.d !== 70 ||
        chair.r !== 180 ||
        !pieces.some((i) => i.key === 'magnus' && i.x === chair.x && i.z === 91 && i.r === 0 && i.d === 70),
    )
  )
    return null
  const tucked = pair[0].z === 126
  const bed = pieces.find(
    (i) => i.form === 'bed' && box(i)[0] < 241 && box(i)[2] > 241 && box(i)[1] > pair[0].z,
  )
  if (!bed) return null
  const gap = round(box(bed)[1] - box(pair[1])[3])
  return {
    pair,
    z: tucked ? 156 : 126,
    gap,
    html:
      '<div class="aisle-check"><strong>' +
      lengthLabel(gap) +
      ' behind the chair</strong> · ' +
      (gap < 44 ? 'Path blocked' : '44 cm walker fits') +
      '<br><button data-a="testChairs">' +
      (tucked ? 'Pull both chairs out 30 cm' : 'Tuck both chairs in') +
      ' →</button></div>',
  }
}
function roomNotes(room) {
  const desk =
    room === 'second' &&
    (deskPreview || state.items.find((i) => i.room === room && !i.hidden && deskChoices[i.key]))
  if (desk) {
    const gap = deskBedGap(desk, state.items)
    const behind = chairBedGap(state.items.map(previewItem))
    return (
      '<div class="unplaced"><b>' +
      (gap !== null ? lengthLabel(gap) + ' from desk to bed' : esc(desk.name)) +
      '</b>' +
      sizeLabel([desk.w, desk.d]) +
      ' · ' +
      esc(desk.detail) +
      '. The desk-to-bed measurement excludes the chair and open drawers.' +
      (behind === null ? '' : '<b style="margin-top:6px">椅脚后缘到床 · ' + lengthLabel(behind) + '</b>') +
      '</div>'
    )
  }
  return ''
}
function ui() {
  uiMode()
  $('#roomName').textContent = roomName(state.room)
  designs.update()
  $('#product-count').textContent =
    state.items.filter((i) => listingUrl(i)).length + mattressCount(state.items)
  $('[data-a="undo"]').disabled = !access.editing || !undo.length
  $('[data-a="redo"]').disabled = !access.editing || !redo.length
  const i = selected()
  if (deskPreview && (i?.id !== deskPreview.id || state.trial || i.hidden)) {
    deskPreview = null
    view.updateItems()
  }
  document.body.classList.toggle('editing', !!i)
  tray.sync(i?.id)
  const strip = $('#shop-preview')
  strip.hidden = !shoppingTrial
  document.body.classList.toggle('shopping-preview', !!shoppingTrial)
  strip.innerHTML = shoppingTrial ? previewBar(shoppingTrial, access.editing, esc, state.room) : ''
  if (!access.editing || shoppingTrial) {
    side.replaceChildren()
    view.draw()
    return
  }
  if (deskPreview) {
    side.innerHTML = comparePanel(deskPreview, i, state.items, { btn, esc, icon })
    const range = $('#deskHeight')
    if (range) {
      range.oninput = () => {
        deskPreview.h = Number(range.value)
        $('.desk-lift b').textContent = lengthLabel(deskPreview.h)
        if (deskPreview.drawerOpen) toggleDrawer(true)
        view.updateItems()
      }
      range.onchange = () => ui()
    }
    view.draw()
    return
  }
  if (i) {
    detail(i)
    view.draw()
    return
  }
  const isgift = state.tab === 'gift',
    stored = state.items.filter((i) => i.parked),
    storage = state.tab === 'storage',
    list = storage ? stored : here().filter((i) => !i.parked && !!i.gift === isgift)
  const [x1, z1, x2, z2] = rects(state.room)[0]
  const mainSpan = all() ? [930, 1050] : [x2 - x1, z2 - z1]
  const roomSize =
    state.room === 'ledge'
      ? 'All dimensions'
      : '<span>' + metric(mainSpan) + '<br>' + imperial(mainSpan) + '</span>'
  const space = storage ? 'Stored pieces' : 'Room items'
  const issues = problems(here())
  const n = issues.length
  const showMaster = all() || state.room === 'master'
  const gap = showMaster ? masterGap(state.items) : null
  const chairs = showMaster ? chairOption() : null
  const blocked = chairs && chairs.gap < 44
  const narrow = gap !== null && gap < 44
  const compareDesk =
    state.room === 'second' && !storage && !isgift && list.find((i) => !i.hidden && deskChoices[i.key])
  const alert = narrow || n > 0 || blocked
  const review = narrow
    ? 'Narrow aisle · ' + lengthLabel(gap)
    : blocked
      ? 'Chairs · ' + lengthLabel(chairs.gap)
      : n
        ? n + ' fit issues'
        : gap !== null
          ? lengthLabel(gap) + ' foot gap'
          : 'Check layout'
  const notes = compareDesk ? roomNotes(state.room) : ''
  const gapNote =
    narrow && !isgift
      ? '<div class="fit-warning">Only <b>' +
        gap +
        ' cm</b> between the bed and PAX. The 44 cm walker cannot pass.</div>'
      : ''
  const lastList = side.querySelector('.list[data-list="' + state.tab + '-' + state.room + '"]')
  const scroll = lastList?.scrollTop || 0,
    across = lastList?.scrollLeft || 0
  const mine = !isgift && !storage
  side.innerHTML =
    '<div class="aside-head"><div class="between"><div class="flex"><h2>' +
    space +
    '</h2><span class="count">' +
    list.length +
    '</span></div>' +
    btn('info', 'Info', 'Dimensions and sources') +
    '</div>' +
    '<div class="tabs">' +
    '<button data-a="mine" class="' +
    (mine ? 'active' : '') +
    '">' +
    icon('Armchair') +
    'Furniture</button>' +
    '<button data-a="gift" class="' +
    (isgift ? 'active' : '') +
    '" title="Developer gifts">' +
    icon('Gift') +
    'Gifts</button>' +
    '<button data-a="storage" class="' +
    (storage ? 'active' : '') +
    '">' +
    icon('Archive') +
    'Storage' +
    (stored.length ? ' <b>' + stored.length + '</b>' : '') +
    '</button></div></div>' +
    '<div class="list" data-list="' +
    state.tab +
    '-' +
    state.room +
    '">' +
    (storage
      ? '<div class="store-copy">Choose Place, then drag or tap a spot in ' +
        (all() ? 'any room' : esc(roomName(state.room))) +
        '. Release in a clear spot to save. Rotate to try a different angle.</div>'
      : '<div class="line-actions"><button data-a="measurements" title="All dimensions">' +
        icon('Ruler') +
        roomSize +
        '</button>' +
        (mine && list.length
          ? '<button data-a="storeAll">' +
            icon('Archive') +
            (all() ? 'Store all furniture' : 'Clear room') +
            '</button>'
          : '') +
        '</div>') +
    (state.room === 'second' && mine && !offline
      ? '<button class="study-entry" data-a="ideas:' +
        studySelection +
        '">' +
        icon('ClipboardList') +
        '<span>中房方案 · 家具清单</span>' +
        icon('ChevronRight') +
        '</button>'
      : '') +
    (mine && chairs ? chairs.html : '') +
    (list.length
      ? list.map(itemRow).join('')
      : '<div class="blank">' +
        icon(isgift ? 'Gift' : 'PackageOpen') +
        '<b>' +
        (storage ? 'Storage is empty' : isgift ? 'No gifts marked here' : 'An empty room') +
        '</b>' +
        (storage
          ? 'Use Store on any piece to move it out of the way.'
          : isgift
            ? 'See the sticker-marked kitchen and bathroom fittings.'
            : 'Add a piece or bring one back from Storage.') +
        (isgift
          ? primary('allgifts', 'House', 'See all gifts', true)
          : mine && stored.length
            ? primary('storage', 'Archive', 'Open storage', true)
            : '') +
        '</div>') +
    notes +
    (storage ? '' : gapNote) +
    (isgift && list.length
      ? '<div class="note">Red marks included items. AC positions and dimensions are estimates. Amber marks unconfirmed shower glass.</div>'
      : '') +
    '</div>' +
    '<div class="aside-foot">' +
    (compareDesk && !alert
      ? primary('compareDesk:' + compareDesk.id, 'Layers', 'Compare desks', true)
      : '<button class="fit ' +
        (!alert ? 'good' : '') +
        '" data-a="fit">' +
        icon(alert ? 'TriangleAlert' : 'CheckCircle2') +
        review +
        icon('ChevronRight') +
        '</button>') +
    primary('add', 'Plus', 'Add furniture') +
    '</div>'
  side.querySelector('.list').scrollTop = scroll
  side.querySelector('.list').scrollLeft = across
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
    '" type="number" inputmode="decimal" step="any" min="' +
    min +
    '" max="' +
    max +
    '" value="' +
    Math.round(n * 1000) / 1000 +
    '" required><span class="field-feet">' +
    feet(n) +
    ' ft</span></label>'
  )
}
function updateFeet(input) {
  const display = input.nextElementSibling
  if (display?.classList.contains('field-feet')) {
    display.textContent = Number.isFinite(input.valueAsNumber) ? feet(input.valueAsNumber) + ' ft' : ''
  }
}
document.addEventListener('input', (e) => updateFeet(e.target))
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
  const gaps = i.hidden
    ? ''
    : '<div class="gap-card"><b>Gaps in plan view</b><div>' +
      clearances(i, state.items)
        .map(
          ({ gap }, index) =>
            '<span>' +
            ['Left', 'Top', 'Right', 'Bottom'][index] +
            '<strong>' +
            metric([gap]) +
            '</strong>' +
            imperial([gap]) +
            '</span>',
        )
        .join('') +
      '</div><small>Nearest piece or room edge in each direction</small></div>'
  side.innerHTML =
    '<div class="bar">' +
    btn('back', 'ArrowLeft', 'Back to room') +
    '<h2>Item details</h2>' +
    (i.parked ? '' : btn('hide:' + i.id, i.hidden ? 'EyeOff' : 'Eye', 'Toggle visibility')) +
    '</div><div class="detail">' +
    '<div class="flex">' +
    imageFor(i) +
    '<div><h3>' +
    title(i) +
    '</h3><small>' +
    esc((i.form === 'bed' && padSummary(i)) || i.detail) +
    '</small></div></div>' +
    '<div class="flex">' +
    primary('move:' + i.id, 'Move', i.parked ? 'Place' : 'Move', true) +
    (i.parked ? '' : primary('store:' + i.id, 'Archive', 'Store', true)) +
    btn('rotate', 'RotateCw', 'Rotate') +
    btn('duplicate', 'Copy', 'Duplicate') +
    '</div>' +
    '<div class="gap-card live-preview"></div>' +
    '<div class="item-size"><span>Width × depth × height</span><b>' +
    metric([i.w, i.d, i.h]) +
    '</b>' +
    imperial([i.w, i.d, i.h]) +
    '</div>' +
    (i.form === 'bed' && !i.hidden && Object.hasOwn(bedrooms, i.room)
      ? primary('products:mattress.' + i.room, 'Layers', '床垫 · Mattresses', true)
      : '') +
    (isDrawerBed(i) && !i.hidden
      ? '<div class="note">' +
        drawerNotice(drawerCheck(i, state.items)) +
        '</div>' +
        primary('swapDrawers', 'RotateCw', '抽屉换边', true)
      : '') +
    (padProduct(i)
      ? '<div class="note"><a target="_blank" rel="noopener noreferrer" href="' +
        esc(padProduct(i).url) +
        '">床垫链接 ↗</a></div>'
      : '') +
    (i.form === 'wardrobe' && Object.hasOwn(bedrooms, i.room)
      ? primary('products:wardrobe.' + i.room, 'Layers', '120 cm 衣柜 · 选购和试摆', true) +
        (!i.hidden ? '<div class="note">' + esc(wardrobeSpace(i, state.items).summary) + '</div>' : '')
      : '') +
    (deskChoices[i.key] && !i.hidden ? primary('compareDesk:' + i.id, 'Layers', 'Compare desks', true) : '') +
    (i.key === 'duov3'
      ? '<div class="note">Duo V3 Black · RM399 before shipping. Modelled at the lowest setting. <a target="_blank" rel="noreferrer" href="https://ttracing.my/products/ttracing-duo-v3-gaming-chair?variant=7196603121726">View on TTRacing ↗</a></div>'
      : '') +
    (i.room === 'master' && !i.hidden && ['malm', 'malm165', 'queen'].includes(i.key)
      ? primary(
          'swapBed',
          'RotateCw',
          i.key !== 'queen'
            ? 'Swap to Queen · 156 × 205 cm'
            : state.layout === 'malm165'
              ? 'Swap to MALM · 165 × 210 cm'
              : 'Swap to MALM · 195 × 210 cm',
          true,
        )
      : '') +
    (i.key === 'custom' && i.detail === 'Split AC · indoor unit'
      ? '<div class="note">壁挂冷气 · 型号、墙位和安装高度暂估，可在此调整。Lift 为机身底部离地高度。</div>'
      : '') +
    (i.key === 'malm165' && i.w === 165
      ? '<div class="note">165 × 210 cm is the requested outer frame. The 70⅞ × 78¾ inch mattress would be 180 cm wide and does not fit.</div>'
      : '') +
    (['pax46', 'pax'].includes(i.key) && !i.hidden && i.room === 'master' && i.r === 90
      ? primary(
          'comparePax',
          'RotateCw',
          i.key === 'pax46' ? 'Try IKEA depth · 66 cm' : 'Try requested depth · 46 cm',
          true,
        )
      : '') +
    (i.key === 'glass'
      ? '<div class="note">Estimated fixed glass panel. The depth includes the brackets. Confirm supply and dimensions with the developer.</div>'
      : '') +
    (supportedScreen(i, state.items)
      ? '<div class="note">The TV moves with this cabinet. You can move the TV separately or retrieve it from Storage after putting the cabinet away.</div>'
      : '') +
    gaps +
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
    (i.key === 'glass'
      ? '>Possible developer gift · Unconfirmed</label>'
      : '>Included by developer</label>') +
    '<button type="submit" class="primary">Apply changes</button></form>' +
    (issue
      ? '<button class="fit" data-a="fit">' +
        icon('TriangleAlert') +
        (issue.i === i ? esc(issue.text) : 'Overlaps ' + esc(issue.i.name)) +
        icon('ChevronRight') +
        '</button>'
      : '') +
    '<div class="note">X and Z are measured from the room’s top-left corner in plan view. Use Move to reposition or rotate. Use Store to free up space. In Whole apartment, drag across rooms. ' +
    (phone.matches ? 'Tap Move to nudge by 1 or 5 cm.' : 'Arrow keys nudge 1 cm.') +
    '</div>' +
    '<button class="menu remove" data-a="delete">' +
    icon('Trash2') +
    'Remove item</button></div>'
  $('#edit').oninput = (e) => {
    e.currentTarget.dataset.touched = 'true'
  }
  $('#edit').onsubmit = (e) => {
    e.preventDefault()
    if (!access.editing || !validateListing(e.target.elements.url)) return
    delete e.currentTarget.dataset.touched
    const f = new FormData(e.target),
      dest = f.get('room')
    const changed = {
      ...i,
      room: dest,
      name: f.get('name').trim() || i.name,
      w: +f.get('w'),
      d: +f.get('d'),
      h: +f.get('h'),
      color: f.get('color'),
      url: (connection ? sharedProductUrl : url)(f.get('url')),
      r: +f.get('r'),
      gift: f.has('gift'),
      x: left + Number(f.get('x')),
      z: top + Number(f.get('z')),
      y: Number(f.get('y')),
    }
    if (padProduct(i) && !bedInfo(changed)?.options.includes(padProduct(i))) changed.mattress = undefined
    if (i.parked) {
      commit(() => Object.assign(i, changed))
      toast('Saved in Storage · Choose Place to position it')
      return
    }
    const candidate = i.room !== dest ? findPlace(changed, state.items) : changed
    if (!candidate || violation(candidate, state.items)) {
      if (!all() && dest !== state.room) changeRoom(dest)
      mover.begin(i, { proposal: changed })
      return
    }
    const switched = i.room !== dest
    commit(() => {
      relocate(i, candidate, state.items)
      if (switched && !all()) changeRoom(dest)
      state.selected = i.id
      state.tab = i.parked ? 'storage' : i.gift ? 'gift' : 'mine'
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
    '<h3>Skyline Kuchai · Type C</h3><p>920 sq ft is the stated unit area. The planning model follows the 9.30 × 10.50 m dimension lines on the supplied drawing, with a stepped footprint and a projecting A/C ledge. Measurements use the clear floor between wall faces. The plan dimensions are reference lines. Wall thicknesses are estimated from the drawing. The ceiling is assumed to be 2.70 m high. The scenery through the windows and ceiling lights are illustrative.</p>' +
      '<div class="info"><h3>Master bedroom</h3><p>Estimated bare walls measure 3.10 × 3.20 m with a 2.00 × 1.25 m entry leg. Wall thickness has already been allowed for. The left exterior wall is modelled at 20 cm, window and Bedroom 2 walls at 18 cm and hallway walls at 16 cm. The furnished <a target="_blank" rel="noopener noreferrer" href="https://my.matterport.com/show/?m=Lh7N631SwyH">Matterport scan</a> measured about 2.87 m across the lined sleeping area, 3.06 m from curtain to wall return, 4.29 m through the entry and 1.99 m across the entry. Curtains and joinery obscure the bare walls.</p></div>' +
      '<p>The furnished scan shows about 2.60 × 3.18 m in Bedroom 2 and 2.57 × 2.60 m in Bedroom 3. The fixed model uses 2.60 × 3.20 m and 2.60 × 2.56 m respectively. Living and dining measured about 2.93–2.96 m across, compared with 3.04 m in the drawing. The common bath measured 2.54 m deep, compared with 2.56 m in the model. Verify finished dimensions, sockets, swing and delivery clearance on site before ordering.</p>' +
      '<h3>MALM 165 · Requested dimensions</h3><p>The 165 × 210 cm frame and 200 × 46 × 236 cm wardrobe follow your measurements. Confirm both outer sizes. The quoted 70⅞ × 78¾ inch mattress is 180 × 200 cm. The matching <a href="https://www.ikea.com/my/en/p/pax-mehamn-wardrobe-with-sliding-doors-dark-grey-black-double-sided-walnut-s39630588/" target="_blank" rel="noreferrer">PAX / MEHAMN</a> is listed at 66 cm deep. Use the wardrobe detail panel to compare depths.</p><h3>Furniture dimensions</h3><p>The <a target="_blank" rel="noreferrer" href="https://assets.secretlab.co/assets/secretlab-magnus-pro-compact-pro-proxl-tech-spec-en.pdf">MAGNUS Pro Regular</a> is 150 × 70 cm including the cable tray. Two need 300 cm of clear width. Studio wall cases, boards and the shallow wardrobe are custom planning sizes. The displays and speakers are illustrative.</p><p>The <a href="https://www.ikea.com/ph/en/p/malm-storage-bed-black-brown-60404809/" target="_blank" rel="noreferrer">MALM</a> frame is 195 × 210 cm including the headboard. <a target="_blank" rel="noreferrer" href="https://assets.secretlab.co/assets/secretlab-titan-evo-technical-specification.pdf">Secretlab</a> lists a 70 cm wheelbase for both chair sizes. Chair heights and arm settings are approximate. The <a href="https://www.ikea.com/my/en/p/utmaning-gaming-desk-sit-stand-electric-black-s29571693/" target="_blank" rel="noreferrer">UTMANING</a> desks are set to 74 cm high. The 66 cm PAX is modelled at 236.4 cm high and needs installation clearance. Sample queen beds use a 156 × 205 cm frame. The small cupboards, writing table, sofa, dining set, TV and cabinet are editable planning sizes. A nominal 55-inch TV is modelled as 123 × 26 × 77 cm including its stand. Finishes and shapes are visual approximations.</p>' +
      '<h3>Developer gifts</h3><p>The model follows red stickers seen on the base cabinetry, electric hob, hood, tap, basins, toilets, heaters and bathroom accessories. The owner confirmed that air conditioning is included. Split-unit sizes and mounting locations are estimates. The sink follows the plan. Small fittings are grouped or mirrored between baths. Both shower glass panels are assumed to be 80 cm wide and 200 cm tall, with 3 cm allowed for hardware. Amber question marks indicate unconfirmed supply. Verify individual accessories and supply terms with the developer. Screens and accessories on desks are styling only.</p>' +
      primary('tour', 'ExternalLink', 'View developer tour', true),
  )
}
function review() {
  const issues = problems(here().map(previewItem)),
    master = all() || state.room === 'master'
  const gap = masterGap(state.items)
  const notice = master
    ? (gap !== null
        ? '<div class="info">Bed to wardrobe · ' +
          lengthLabel(gap) +
          (gap < 44 ? ' · Too narrow for a 44 cm walker' : '') +
          '</div>'
        : '') + (chairOption()?.html || '')
    : ''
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
    roomNotes(state.room) +
      notice +
      (issues.length ? text : '<p>All visible pieces are inside the fixed walls.</p>') +
      '<p>Checks cover visible footprints, door swings, overlaps and the assumed ceiling. Chair tuck under desks is allowed. Walking room, working space and cabinet opening clearance need a manual check.</p>' +
      primary('info', 'Ruler', 'See measurements', true),
  )
}
function library(tab = 0) {
  const tabs = sections
    .map(([label], n) => `<button data-a="library:${n}" aria-pressed="${n === tab}">${label}</button>`)
    .join('')
  showDialog(
    'Add furniture',
    `<div class="shelf">
  <div class="shelf-nav">${tabs}</div>
  <div class="shelf-actions">
    <button data-a="products:${state.room}">${icon('Link2')} 商品选购</button>
    <button data-a="custom">${icon('SquarePen')} 链接 / 自定尺寸</button>
  </div>${Object.hasOwn(bedrooms, state.room) || state.room === 'all' ? '<button class="closet-entry" data-a="products:wardrobe"><b>120 cm 推拉衣柜</b>看款式、价格和试摆 →</button>' : ''}<p>单独添加到 ${esc(roomName(state.room))}，保留原有家具。可在下一步更换房间。</p>
  <div class="grid">${sections[tab][1]
    .map((k) => {
      const i = libraryPiece(k, state.room)
      const name = title(i) + (labels[k] ? ' · ' + labels[k] : '')
      return `<button class="product" data-a="choose:${k}">${imageFor(i)}<strong>${name.replace(/ · ([\u3400-\u9fff]+)$/, '<span>$1</span>')}</strong><small>${pieceSizes(i, true)}</small></button>`
    })
    .join('')}</div></div>`,
  )
}
function validateListing(input) {
  if (!input || !input.value.trim()) return true
  if ((connection ? sharedProductUrl : url)(input.value)) return true
  input.setCustomValidity(
    connection
      ? 'This link can’t be shared. Use a direct HTTPS listing from a supported retailer, such as Shopee, IKEA or Lazada.'
      : 'Use an http or https product URL.',
  )
  input.reportValidity()
  input.addEventListener('input', () => input.setCustomValidity(''), { once: true })
  return false
}
function custom(key) {
  const i = libraryPiece(key, state.room)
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
          ['custom', ...choices]
            .map((k) => {
              const model = libraryPiece(k, state.room)
              return `<option value="${k}">${k === 'custom' ? 'Simple block' : esc(model.name + ' · ' + model.detail)}</option>`
            })
            .join('') +
          '</select></label>'
        : '<p>' +
          esc(i.detail) +
          '</p>' +
          (key === 'ac'
            ? '<p>这会新增一台冷气。发展商配套的四台可在 Gifts 单独移动。自动放置会找空墙，Lift 是机身底部离地高度。</p>'
            : key === 'liftbed'
              ? '<p>封闭上掀床 · 床箱高 32 cm，示意床垫 20 cm，含枕头总高 77 cm。试换现有床可到商品选购。</p>'
              : key === 'drawerbed'
                ? '<p>床架 RM450，外框高 30 cm。含示意床垫和枕头约 64.5 cm。选中后可换抽屉方向或另配床垫。</p>'
                : '')) +
      roomOptions(i.room) +
      '<div class="sub" style="padding:16px 0 0">Outer size in cm</div>' +
      dimFields(i) +
      (!fromLink && i.y ? field('lift', 'Lift · 离地高度', i.y, 0, 270) : '') +
      '<label class="flex"><input name="gift" type="checkbox" style="width:auto;margin:0;accent-color:var(--accent)">Included by developer · 赠品</label>' +
      '<div class="fields two"><label>Finish<input name="color" type="color" value="' +
      i.color +
      '"></label><label>Rotation<select name="r"><option value="auto">Auto fit</option>' +
      [0, 90, 180, 270].map((r) => '<option value="' + r + '">' + r + '°</option>').join('') +
      '</select></label></div><button class="primary" type="submit">' +
      icon('Plus') +
      'Add to room</button><button class="secondary" type="submit" value="store">' +
      icon('Archive') +
      'Add to storage</button></form>',
  )
  const form = $('#new')
  if (key === 'ac')
    form.elements.room.onchange = () => {
      const w = form.elements.w
      if (w.value === w.defaultValue)
        w.value = w.defaultValue = String(libraryPiece(key, form.elements.room.value).w)
      updateFeet(w)
    }
  if (fromLink) {
    form.elements.key.onchange = () => {
      const model = libraryPiece(form.elements.key.value, form.elements.room.value)
      for (const k of ['w', 'd', 'h', 'name', 'color']) {
        const input = form.elements[k]
        if (input.value === input.defaultValue) input.value = input.defaultValue = String(model[k])
        updateFeet(input)
      }
    }
    form.elements.url.oninput = form.elements.spec.oninput = () => {
      const triplet = parseSizes(form.elements.spec.value) || parseSizes(form.elements.url.value)
      if (triplet && triplet.every((n) => n >= 1 && n <= 1200)) {
        ;['w', 'd', 'h'].forEach((n, j) => {
          form.elements[n].value = triplet[j]
          updateFeet(form.elements[n])
        })
        $('#parsed').textContent = 'Found ' + sizeLabel(triplet) + '. Confirm the dimension order below.'
      } else $('#parsed').textContent = 'No full size found. Enter width, depth and height in cm below.'
    }
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    if (!access.editing || !validateListing(form.elements.url)) return
    const f = new FormData(form),
      room = f.get('room')
    const choice = f.get('key') || key
    const auto = f.get('r') === 'auto'
    if (state.items.length >= 302) return toast('Storage 已满，请先移除不用的家具')
    const model = libraryPiece(choice, room)
    const j = {
      ...model,
      r: auto ? 0 : Number(f.get('r')),
      w: +f.get('w'),
      d: +f.get('d'),
      h: +f.get('h'),
      name: f.get('name').trim() || model.name,
      color: f.get('color'),
      url: (connection ? sharedProductUrl : url)(f.get('url')) || model.url,
      gift: f.has('gift'),
      y: f.has('lift') ? +f.get('lift') : model.y,
    }
    if (e.submitter?.value === 'store') {
      stash(j)
      dialog.close()
      commit(() => {
        state.items.push(j)
        state.selected = null
        state.tab = 'storage'
      })
      toast('Added to Storage')
      return
    }
    dialog.close()
    addPiece(j, auto)
  }
}
function addPiece(j, auto = true) {
  if (!all() && j.room !== state.room) changeRoom(j.room)
  const placed = suggestPlacement(j, state.items, { auto })
  if (!placed) {
    mover.begin(j, { added: true })
    return
  }
  if (isDrawerBed(placed)) placed.detail = drawerDetail(placed, preferredDrawers(placed, state.items).sign)
  commit(() => {
    state.items.push(placed)
    state.tab = placed.gift ? 'gift' : 'mine'
    state.selected = placed.id
  })
  toast(placed.name + ' · ' + placed.r + '° · Added to ' + roomName(j.room))
}
function tryMove(i, patch) {
  const j = { ...i, ...patch }
  const message = violation(j, state.items)
  if (message) {
    if (!i.hidden) mover.begin(i, { proposal: j })
    else toast('Blocked · ' + message)
    return
  }
  commit(() => relocate(i, j, state.items))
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
  if (kind === 'location') {
    tour.stop()
    html =
      '<div class="sub">Start in a room</div>' +
      roomIds
        .filter((r) => r !== 'ledge')
        .map((r) => menu('jump:' + r, 'MapPin', roomName(r), r === s.walk.room))
        .join('')
  } else if (kind === 'room') {
    html =
      menu('room:all', 'Building2', 'Whole apartment', all()) +
      '<hr>' +
      roomIds
        .map((id) =>
          id === 'second' && !shoppingTrial && !studyPreview
            ? menu('roomDesign:base', 'DoorOpen', 'Bedroom 2 · 原布局', s.room === id && !s.renovated) +
              menu(
                'roomDesign:fitted',
                'Layers',
                'Bedroom 2 · 装修版 1.0',
                s.room === id && s.renovated === true,
              ) +
              menu(
                'roomDesign:v2',
                'Layers',
                'Bedroom 2 · 装修版 2.0',
                s.room === id && s.renovated === 'v2',
              ) +
              menu(
                'roomDesign:v3',
                'Layers',
                'Bedroom 2 · 3.0 衣柜朝门',
                s.room === id && s.renovated === 'v3',
              )
            : menu('room:' + id, 'DoorOpen', roomName(id), s.room === id),
        )
        .join('')
  } else if (kind === 'save' && !access.editing) {
    html =
      (family
        ? '<div class="sub">Share with friends</div>' +
          menu('shareView', 'Eye', 'Copy view-only link') +
          '<a class="menu guest-link" target="_blank" rel="noopener noreferrer" href="' +
          esc(designURL(connection.viewURL, state.renovated)) +
          '">' +
          icon('ExternalLink') +
          'Open view-only tour</a><hr>'
        : '') +
      menu('capture', 'Camera', 'Export view') +
      menu('help', 'Keyboard', 'Controls & shortcuts')
  } else if (kind === 'save') {
    html =
      '<div class="sub">' +
      (family ? 'Family layout' : local ? 'Saved in this browser' : 'Local save unavailable') +
      '</div>' +
      (family
        ? family.display() + menu('switchProject:local', 'House', 'Open local layout')
        : familyURL
          ? menu('familyHome', 'House', 'Open family layout')
          : menu('familyHelp', 'Link2', 'How to join family layout')) +
      (phone.matches && undo.length ? menu('undo', 'Undo2', 'Undo last edit') : '') +
      (phone.matches && redo.length ? menu('redo', 'Redo2', 'Redo last edit') : '') +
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
      menu('dimensions', 'Ruler', 'Show sizes · cm + ft', s.dimensions) +
      menu('measurements', 'ClipboardList', 'All dimensions') +
      menu('labels', 'Building2', 'Room labels in 3D', s.labels !== false) +
      (access.editing ? menu('snap', 'Grid2x2', 'Snap to walls', s.snap) : '') +
      menu('decor', 'Image', 'Decor & accessories', s.decor) +
      (access.editing ? menu('pins', 'Gift', 'Gift markers', s.pins) : '') +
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
        kind === 'room' || kind === 'location' ? a.left : a.right - pop.offsetWidth,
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
  state.tab = i.parked ? 'storage' : i.gift ? 'gift' : 'mine'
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
// The guide is in screen coordinates. The plan SVG uses model centimetres.
// Nesting the guide under its own viewBox preserves the on-screen scale.
function exportPlan() {
  view.render()
  const plan = $('svg.plan').cloneNode(true)
  const { x, y, width, height } = plan.viewBox.baseVal
  const guide = $('#guide').cloneNode(true)
  guide.setAttribute('viewBox', [0, 0, stage.clientWidth, stage.clientHeight].join(' '))
  for (const [name, value] of Object.entries({ x, y, width, height })) guide.setAttribute(name, value)
  guide.append(...Array.from($('#footprint').cloneNode(true).children))
  plan.append(guide)
  return new Blob([new XMLSerializer().serializeToString(plan)], { type: 'image/svg+xml' })
}
function accessChrome() {
  const editing = access.editing
  document.body.classList.toggle('viewing', !editing)
  stage.setAttribute('aria-label', editing ? 'Interactive apartment editor' : 'View the apartment')
  for (const mode of ['viewMode', 'editMode']) {
    $('[data-a="' + mode + '"]').setAttribute('aria-pressed', String((mode === 'editMode') === editing))
  }
  const button = $('header [data-a="save"]')
  const rememberIcon = editing ? 'Save' : connection ? 'Link2' : 'Camera'
  if (button.dataset.icon !== rememberIcon) {
    button.dataset.icon = rememberIcon
    button.querySelector('svg').outerHTML = icon(rememberIcon)
  }
  const label = button.querySelector('span')
  if (!editing) {
    label.textContent = connection ? 'Share' : 'Options'
    button.title = connection ? 'Share a view-only link' : 'View options'
    button.setAttribute('aria-label', button.title)
  } else if (connection) {
    label.textContent = $('#phoneSync').textContent || 'Connecting'
    button.title = label.textContent + ' · Family sharing and history'
    button.setAttribute('aria-label', button.title)
  } else {
    button.removeAttribute('aria-label')
    localStatus()
  }
}
function switchAccess(editing, discard = false) {
  closePop()
  if (editing === access.editing || state.mode === 'walk') return
  if (!editing && !discard && (mover.active() || $('#edit[data-touched]'))) {
    showDialog(
      'Leave this edit?',
      '<p>The current preview or unapplied form changes will be discarded. Saved changes stay in the layout.</p>' +
        primary('close', 'Pencil', 'Keep editing') +
        primary('viewMode:discard', 'Eye', 'Discard and view', true),
    )
    return
  }
  const comparing = dialog.open && dialog.querySelector('.study')
  state.chairTrial = null
  dialog.close()
  clearPointers()
  mover.cancel()
  deskPreview = previewSeat = null
  access.switchTo(editing)
  state.tab = ['bath', 'bath2', 'kitchen'].includes(state.room) ? 'gift' : 'mine'
  document.body.classList.remove('wide')
  expandIcon()
  accessChrome()
  changeTool('select')
  view.updateItems()
  ui()
  if (comparing && editing) action('ideas:' + studySelection)
}
function showProducts(tab, scroll = 0) {
  if (tab === 'wardrobe') tab = 'wardrobe.' + (Object.hasOwn(bedrooms, state.room) ? state.room : 'second')
  if (tab === 'mattress') tab = 'mattress.' + (Object.hasOwn(bedrooms, state.room) ? state.room : 'second')
  shopTab =
    Object.hasOwn(departments, tab) || tab?.startsWith('mattress.') || tab?.startsWith('wardrobe.')
      ? tab
      : 'saved'
  showDialog(
    'Product links · 家居选购',
    market(shopTab, state.items, access.editing, { esc, thumb: view.thumb, roomName }),
  )
  const select = $('#pad-frame')
  if (select) select.onchange = () => showProducts('mattress.' + select.dataset.room + '.' + select.value)
  dialog.scrollTop = scroll
}
function tryProducts(id, revealMattress = true) {
  const choices = id.startsWith('pad.') ? id : selection(id)
  if (!choices.length) return
  const result =
    typeof choices === 'string'
      ? tryPad(state.items, choices, revealMattress)
      : compareProducts(state.items, choices)
  if (result.reason) {
    showProducts(shopTab)
    return
  }
  shopScroll = dialog.open ? dialog.scrollTop : 0
  dialog.close()
  deskPreview = previewSeat = null
  // Reopening a frame that is already in the room still needs a private
  // scene object for the drawer/lid toggle. Never touch the saved bed.
  const first = result.trials?.[0]
  if (first?.unchanged && (bedInfo(first.target)?.storage || first.product.closet)) {
    first.piece = { ...first.target }
    result.items = result.items.map((i) => (i === first.target ? first.piece : i))
  }
  shoppingTrial = { ...result, originalRoom: state.room, originalOverhead: state.overhead, choices }
  if (first?.product.closet) {
    first.piece.slideOpen = 0
    const existing = closetBed(first.room, result.items)
    if (existing) {
      shoppingTrial.drawerBed = { ...existing }
      shoppingTrial.items = result.items.map((i) => (i === existing ? shoppingTrial.drawerBed : i))
    }
  }
  changeRoom(result.room)
}
function finishProducts(action) {
  if (!shoppingTrial) return
  const { originalRoom, originalOverhead, choices } = shoppingTrial
  const apply = action === 'applyProduct'
  if (apply) {
    const next =
      typeof choices === 'string' ? tryPad(state.items, choices) : compareProducts(state.items, choices)
    if (next.reason) return toast(next.reason)
    if (next.items.length + next.parked.length > 302) return toast('Storage 已满，请先移除不用的家具')
    shoppingTrial = null
    if (next.items !== state.items)
      commit(() => {
        state.items = [...next.items, ...next.parked]
      })
    else {
      changeRoom(next.room)
      return toast('已是相同商品，保留现有摆位')
    }
    changeRoom(next.room)
    toast(next.parked.length ? '已应用 · 原件已移至 Storage' : '已应用')
  } else {
    shoppingTrial = null
    state.overhead = originalOverhead
    changeRoom(originalRoom)
    if (action === 'backProducts') showProducts(shopTab, shopScroll)
  }
}
function action(value, el) {
  const [a, id] = value.split(':'),
    i = selected()
  if (!access.allows(a) || (shoppingTrial && !access.allowsPreview(a))) return
  if (a === 'products' && (mover.active() || $('#edit[data-touched]'))) return toast('请先完成或取消当前修改')
  if (a === 'viewMode' || a === 'editMode') return switchAccess(a === 'editMode', id === 'discard')
  if (mover.active()) {
    if (a === 'step') {
      step = step === 1 ? 5 : 1
      el.textContent = step + ' cm'
      return
    }
    if (a === 'nudge')
      return mover.nudge(
        step * ((id === 'right') - (id === 'left')),
        step * ((id === 'down') - (id === 'up')),
      )
    if (a === 'spin' || a === 'rotate') return mover.rotate()
    if (a === 'turn') return mover.rotate(+id)
    if (a === 'putHere') return state.trial.reason ? mover.findFit() : mover.save()
    if (a === 'putAway' || (a === 'store' && i?.id === state.trial.item.id)) return mover.save(true)
    if (a === 'stopPlace') return mover.cancel()
    if (a === 'undo') return mover.cancel()
    if (a !== '2d' && a !== '3d') mover.cancel()
  }
  if (['location', 'room', 'settings', 'save'].includes(a) && !id) {
    openPop(a, el)
    return
  }
  closePop()
  if (family?.action(a, id)) return
  switch (a) {
    case 'products':
      return showProducts(id)
    case 'slideDoor': {
      const first = shoppingTrial?.trials[0]
      if (!first?.product.closet) return
      const unit = first.piece
      unit.slideOpen = unit.slideOpen === 1 ? -1 : unit.slideOpen === -1 ? 0 : 1
      if (state.mode === '3d' && state.overhead) {
        state.overhead = false
        view.reset()
      }
      view.updateItems()
      ui()
      return
    }
    case 'closetDrawers': {
      const bed = shoppingTrial?.drawerBed
      if (!bed || !drawerCheck(bed, shoppingTrial.items).canOpen) return
      bed.showStorage = !bed.showStorage
      if (state.mode === '3d' && !state.overhead) view.reset()
      view.updateItems()
      ui()
      return
    }
    case 'liftStorage': {
      const bed = shoppingTrial?.bed || shoppingTrial?.trials[0]?.piece
      if (!view.has3d && !isDrawerBed(bed)) return toast('需要 3D 视图才能查看床箱')
      if (bedInfo(bed)?.storage) {
        if (isDrawerBed(bed) && !bed.showStorage && !drawerCheck(bed, shoppingTrial.items).canOpen)
          return toast('抽屉拉出空间不足')
        bed.showStorage = !bed.showStorage
        if (!isDrawerBed(bed) || (view.has3d && state.mode !== '2d')) {
          state.overhead = false
          state.mode = '3d'
        }
        view.updateScene()
        view.reset()
        ui()
      }
      return
    }
    case 'bedding':
      if (shoppingTrial?.mattress) {
        shoppingTrial.bed.showMattress = !shoppingTrial.bed.showMattress
        view.updateItems()
        ui()
      }
      return
    case 'tryProduct':
      return tryProducts(id)
    case 'backProducts':
    case 'stopProduct':
    case 'applyProduct':
      return finishProducts(a)
    case 'addProduct':
    case 'storeProduct': {
      const [[room, p] = []] = selection(id)
      if (!p || id === 'home') return
      dialog.close()
      if (state.items.length >= 302) return toast('Storage 已满，请先移除不用的家具')
      const piece = sample(p, room)
      changeRoom(room)
      if (a === 'addProduct') return addPiece(piece)
      commit(() => {
        state.items.push({ ...piece, parked: true, hidden: true })
        state.tab = 'storage'
      })
      return toast('已加入 Storage · ' + piece.name)
    }
    case 'ideas':
      if (!Object.hasOwn(studies, id)) return
      studySelection = id
      showDialog(
        '中房方案 · 260 × 320 cm',
        studyPanel(id, studyPreview, !!family && !!fitStudy(state.items, id), state.items, access.editing),
      )
      return
    case 'confirmStudy':
      if (!family || !Object.hasOwn(studies, id)) return
      showDialog(
        '采用「' + studies[id].tab + '」方案？',
        '<p>这会更新家庭共享中房的床、衣柜、桌子与椅子，包括尺寸、颜色和摆位。其他房间、储藏和其他物件保持原样。可用 Undo 撤销。</p>' +
          primary('applyStudy:' + id, 'Check', '确认更新家庭中房') +
          primary('ideas:' + id, 'ArrowLeft', '返回比较', true),
      )
      return
    case 'applyStudy': {
      if (!family || !Object.hasOwn(studies, id)) return
      const updated = fitStudy(state.items, id)
      if (!updated) {
        toast('布局已变动，请重新检查中房')
        dialog.close()
        return
      }
      dialog.close()
      commit(() => {
        state.items = updated
        state.selected = null
      })
      toast('中房已更新 · Undo 可撤销')
      return
    }
    case 'compareDesk': {
      const original = state.items.find((j) => j.id === id && deskChoices[j.key] && !j.hidden)
      if (!original) break
      state.selected = id
      deskPreview = { ...original }
      ui()
      break
    }
    case 'tryDesk':
      if (!deskPreview || !i || !Object.hasOwn(deskChoices, id)) break
      deskPreview = id === i.key ? { ...i } : deskAt(i, id)
      view.updateItems()
      ui()
      break
    case 'tryTray':
      if (!deskPreview) break
      toggleDrawer(!deskPreview.drawerOpen)
      view.updateItems()
      ui()
      break
    case 'endDesk':
      deskPreview = null
      view.updateItems()
      ui()
      break
    case 'useDesk': {
      if (!i || !deskPreview || violation(deskPreview, state.items)) break
      const { drawerOpen, ...next } = deskPreview
      deskPreview = null
      commit(() => {
        Object.assign(i, next)
        state.selected = null
      })
      toast('Desk updated · Undo to restore')
      break
    }
    case 'familyHome':
      if (familyURL) location.assign(familyURL)
      break
    case 'familyHelp':
      showDialog(
        'Join the family layout',
        '<p>Open the <a href="https://weishennn.github.io/skyline-kuchai/" rel="noreferrer">Skyline Kuchai website</a> for the shared plan. Everyone who visits it can edit. Changes here stay on this device.</p>',
      )
      break
    case 'walk':
      startWalk()
      break
    case 'leave':
      leaveWalk()
      break
    case 'jump':
      tour.jump(id)
      break
    case 'quiet':
      quiet(!document.body.classList.contains('quiet'))
      break
    case 'recenter':
      tour.jump(state.walk.room || state.room)
      break
    case 'pace':
      tour.cyclePace()
      break
    case 'minimap':
      $('#mini').classList.toggle('collapsed')
      break
    case 'walkHelp':
      tour.stop()
      showDialog(
        'Walk through the apartment',
        '<h3>Move</h3><p>Use W and S to go forward and back, A and D to sidestep, or drag the joystick. You can also tap a visible patch of floor to walk straight towards it. Tap the speed button to switch between 1×, 1.5× and 2×. Hold Shift for 2× or push the joystick gently for finer movement.</p><h3>Look around</h3><p>Drag the view or use the left and right arrows to turn. The room menu lets you start in another room. The map shows your position and direction.</p><h3>Clearance</h3><p>This model uses a 160 cm eye height and a 44 cm body width. Furniture, closed windows and walls block movement. Check clearances in the current home with the ruler.</p><p>Press Escape or tap Exit walk to return to your previous view.</p>',
      )
      break
    case '3d':
    case '2d':
      if (a === '3d' && !view.has3d) return
      if (state.mode === 'walk') {
        leaveWalk(a)
        break
      }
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
    case 'move': {
      const piece = state.items.find((j) => j.id === id)
      if (piece) mover.begin(piece)
      break
    }
    case 'store': {
      const piece = state.items.find((j) => j.id === id)
      if (!piece) break
      const paired = supportedScreen(piece, state.items)
      commit(() => {
        stash(piece, state.items)
        state.selected = null
        state.tab = piece.gift ? 'gift' : 'mine'
      })
      toast(piece.name + (paired ? ' and TV' : '') + ' moved to Storage')
      break
    }
    case 'storeAll': {
      const pieces = here().filter((j) => !j.gift && !j.parked)
      if (pieces.length) {
        commit(() => {
          pieces.forEach((j) => stash(j))
          state.tab = 'storage'
          state.selected = null
        })
        toast(pieces.length + ' items stored · Undo to restore')
      }
      break
    }
    case 'storage':
    case 'mine':
    case 'gift':
      tray.openTab(state.tab === a)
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
    case 'roomDesign':
      designs.choose(fromSwitch(id))
      break
    case 'info':
      sourceInfo()
      break
    case 'measurements':
      showDialog(
        'All dimensions',
        measurementList(state.room, rendered.items.map(previewItem)) +
          primary('info', 'Info', 'Measurements & sources', true),
      )
      bindMeasurementSearch(dialog)
      break
    case 'fit':
      review()
      break
    case 'select':
    case 'pan':
    case 'measure':
      if (a === 'measure' && state.tool !== a) tray.minimize()
      changeTool(state.tool === a ? 'select' : a)
      if (state.tool === 'measure')
        toast(phone.matches ? 'Tap two points on the floor' : 'Click two points on the floor')
      break
    case 'plus':
    case 'minus':
      view.zoom(a === 'plus' ? 1.15 : 1 / 1.15)
      break
    case 'angle':
      state.overhead = !state.overhead
      view.reset()
      break
    case 'reset':
      state.overhead = true
      view.reset()
      break
    case 'expand':
      document.body.classList.toggle('wide')
      tray.browse()
      expandIcon()
      break
    case 'wall':
    case 'walls':
      state.wall = id || { auto: 'low', low: 'high', high: 'auto' }[state.wall]
      view.draw()
      toast({ auto: 'Automatic cutaway', high: 'Full walls', low: 'Low walls' }[state.wall])
      break
    case 'labels':
      state.labels = state.labels === false
      view.draw()
      break
    case 'dimensions':
      state.dimensions = !state.dimensions
      if (!state.dimensions && state.tool === 'measure') changeTool('select')
      try {
        if (access.editing) localStorage.setItem(dimensionKey, state.dimensions ? 'on' : 'off')
      } catch {}
      uiMode()
      view.draw()
      break
    case 'decor':
    case 'pins':
    case 'snap':
      state[a] = !state[a]
      if (a === 'decor') view.updateScene()
      else view.updateItems()
      toast(
        {
          decor: 'Decor & accessories',
          pins: 'Gift markers',
          snap: 'Snap to walls',
        }[a] + (state[a] ? ' on' : ' off'),
      )
      break
    case 'add':
      library()
      break
    case 'library':
      library(Number(id))
      break
    case 'choose':
    case 'custom':
      custom(id || 'custom')
      break
    case 'item':
      inspect(id)
      break
    case 'back':
      tray.browse()
      state.selected = null
      ui()
      break
    case 'hide': {
      const j = state.items.find((it) => it.id === id)
      if (j.hidden) {
        const reason = violation(j, state.items)
        if (reason) {
          mover.begin(j, { proposal: j })
          break
        }
      }
      commit(() => {
        const screen = supportedScreen(j, state.items)
        if (screen) stash(screen)
        j.hidden = !j.hidden
        j.parked = false
      })
      break
    }
    case 'swapDrawers':
      if (isDrawerBed(i) && !i.hidden) {
        commit(() => {
          i.detail = drawerDetail(i, -drawerSign(i))
        })
        toast(drawerNotice(drawerCheck(i, state.items)))
      }
      break
    case 'rotate':
      if (i) {
        const r = (i.r + 90) % 360
        if (i.parked)
          commit(() => {
            i.r = r
          })
        else if (violation({ ...i, r }, state.items)) mover.begin(i, { rotate: true })
        else tryMove(i, { r })
      }
      break
    case 'testChairs': {
      dialog.close()
      const option = chairOption()
      if (!option) break
      const { pair, z } = option
      const issue = pair.map((i) => violation({ ...i, z }, state.items)).find(Boolean)
      if (issue) toast(issue)
      else {
        commit(() => pair.forEach((i) => (i.z = z)))
        const gap = chairOption()?.gap
        toast(gap + ' cm behind the chair' + (gap < 44 ? ' · Path blocked' : ''))
      }
      break
    }
    case 'comparePax': {
      if (!i || i.r !== 90 || !['pax46', 'pax'].includes(i.key)) break
      const next = make(i.key === 'pax46' ? 'pax' : 'pax46', i.room, i.x, i.z, i.r, {
        id: i.id,
        y: i.y,
        color: i.color,
      })
      next.x += (next.d - i.d) / 2
      const reason = violation(next, state.items)
      if (reason) toast(reason)
      else commit(() => Object.assign(i, next))
      break
    }
    case 'swapBed': {
      if (!i || i.hidden || !['malm', 'malm165', 'queen'].includes(i.key)) break
      const { next, proposal, fit } = bedSwap(i, state.items, state.layout === 'malm165' ? 'malm165' : 'malm')
      if (!fit) mover.begin(i, { proposal, replacement: next })
      else {
        commit(() => {
          replaceBed(i, next, fit, state.items)
          state.selected = null
          state.tab = 'mine'
        })
        toast(next.name + ' placed · ' + i.name + ' in Storage')
      }
      break
    }
    case 'duplicate':
      if (i) {
        const copy = { ...i, id: crypto.randomUUID(), hidden: false, parked: false }
        addPiece(copy)
      }
      break
    case 'delete':
      if (i)
        commit(() => {
          const screen = supportedScreen(i, state.items)
          if (screen) stash(screen)
          state.items = state.items.filter((j) => j !== i)
          state.selected = null
        })
      break
    case 'switchProject': {
      const destination = new URL(location.href)
      destination.searchParams.delete('room')
      destination.searchParams.delete('walk')
      destination.searchParams.delete('preview')
      destination.searchParams.delete('ideas')
      destination.hash = ''
      destination.searchParams.set('project', id)
      location.assign(destination.href)
      break
    }
    case 'export':
      download(new Blob([snapshot()], { type: 'application/json' }), 'layout.json')
      break
    case 'import':
      $('#import').click()
      break
    case 'capture':
      if (state.mode === '3d' || state.mode === 'walk') {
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
      } else download(exportPlan(), 'plan.svg')
      break
    case 'tour':
      window.open('https://my.matterport.com/show/?m=Lh7N631SwyH', '_blank', 'noopener,noreferrer')
      break
    case 'help':
      if (!access.editing) {
        showDialog(
          'Explore in View',
          '<p>Drag to orbit in 3D or pan the floor plan. Pinch or scroll to zoom. Choose a room, or use Walk to explore from eye level.</p><p>Tap cm / ft for sizes or select the ruler to measure two points. These controls only change your view.</p><p>Switch to Edit to move furniture, add items or use Undo. Each visit starts in View.</p>' +
            (family
              ? '<p>Share the view-only link with friends. Anyone with the family homepage can switch to Edit.</p>'
              : ''),
        )
        break
      }
      showDialog(
        'Using your planner',
        '<h3>Explore</h3><p>Drag open space to orbit in 3D. Scroll or pinch to zoom. Pan with two fingers. On phones, swipe the furniture handle up for the full list or down for more drawing space. Tap a piece and choose Move to position it in 1 or 5 cm steps along the plan axes. Use the hand or right-drag to pan. Use Angle to tilt the view and Top view to return to scale. The corners icon resets the camera. Select wall pieces from the item list when hidden overhead.</p><h3>Walk</h3><p>Choose Walk to start at eye level. Drag to look around and use WASD, the joystick or a tap on open floor to move. Use the room menu to start elsewhere. The eye hides the controls and the camera saves an image. Escape returns to the editor.</p><h3>Edit</h3><p>Click a piece to edit its size or finish. Drag across other pieces and drop in a clear spot. Drag well outside the room to store a piece. Select a piece in the floor plan to measure gaps to furniture and room edges. Use Whole apartment to move between rooms. Store or press S to set pieces aside. Clear room moves all your furniture into Storage, keeping developer gifts. Choose Place in Storage and tap or drag to save. A red preview stays editable. Use Rotate or R for a quarter-turn, Find fit to search for space, Done or Enter for fine adjustments, or Escape to cancel. Arrow keys move it 1 cm, Shift moves 10 cm, R turns it, and Delete removes it. Undo with Ctrl or ⌘ Z.</p><h3>Measure</h3><p>The cm / ft button toggles room and furniture sizes on this device. Feet are decimal. Tap a piece for height and nearby gaps. View settings → All dimensions lists walls, doors, windows and furniture by room.</p><p>M selects the floor ruler. Choose two points in plan view for a clear line. Measurements stay on the floor plane. V returns to selection, H pans and Escape clears the selection.</p><h3>Save</h3><p>The family homepage starts in View on each visit. Switch to Edit to make changes. Valid changes save automatically, including moves, undo, storage and furniture edits. Use Copy view-only link for friends. Copy family link · Edit gives editing access. The save menu also lets you restore a previous version. Anyone who visits the homepage can edit. Independent edits save together. Choose Review edits if two changes conflict. Keep the page open until Family · Saved appears. Choose Open local layout for a design that stays on this device. Shopping links are shared only for supported stores.</p>' +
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
  if (!access.editing || !f) return
  try {
    if (f.size > 1000000) throw Error()
    const contents = await f.text()
    if (!access.editing) return
    const before = snapshot()
    restore(contents)
    remember(before)
    persist(true)
    changeRoom('all')
    toast(
      state.items.some((i) => i.parked) ? 'Layout loaded · Stored pieces are in Storage.' : 'Layout loaded',
    )
  } catch {
    toast('Could not read that layout file')
  }
}
let drag = null,
  pinch = null
const touch = new Map()
function pointer(e) {
  const r = stage.getBoundingClientRect()
  return [e.clientX - r.left, e.clientY - r.top]
}
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
stage.oncontextmenu = (e) => e.preventDefault()
stage.onwheel = (e) => {
  e.preventDefault()
  if (state.mode === 'walk') return
  view.zoom(Math.exp(-Math.max(-150, Math.min(150, e.deltaY)) * 0.0017))
}
stage.onpointerdown = (e) => {
  if (state.mode === 'walk') return tour.down(e)
  const link = e.target.closest('[data-room]')
  if (e.target.closest('button') && !link) return
  closePop()
  stage.focus({ preventScroll: true })
  const [x, y] = pointer(e)
  stage.setPointerCapture(e.pointerId)
  touch.set(e.pointerId, [x, y])
  if (touch.size >= 2) {
    if (drag?.item && drag.moved) mover.cancel()
    if (drag?.placing) mover.interrupt(drag.start)
    if (drag?.measure) {
      cursor = null
      view.draw()
    }
    pinch = pinchPair(touch)
    drag = null
    return
  }
  const pt = view.point(x, y)
  if (mover.active()) {
    const j = state.trial.item
    const [l, t, r, b] = box(j)
    const onPiece = (pt[0] >= l && pt[0] <= r && pt[1] >= t && pt[1] <= b) || view.pick(x, y) === j.id
    // Keep the grab point under the pointer. A tap away from the piece
    // still moves its centre to the chosen position.
    const offset = onPiece ? [j.x - pt[0], j.z - pt[1]] : [0, 0]
    drag = { placing: true, x, y, pt, moved: false, offset, onPiece, start: state.trial }
    return
  }
  if (state.tool === 'measure' && e.button === 0) {
    drag = { measure: true, pt }
    return
  }
  const pan = e.button !== 0 || state.tool === 'pan' || e.shiftKey
  const id = access.editing && !shoppingTrial && !deskPreview && !pan && view.pick(x, y),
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
    link: !pan && link?.dataset.room,
    initial: item ? [item.x, item.z] : null,
  }
}
stage.onpointermove = (e) => {
  if (state.mode === 'walk') return tour.move(e)
  const [x, y] = pointer(e)
  if (touch.has(e.pointerId)) touch.set(e.pointerId, [x, y])
  if (touch.size >= 2) {
    const next = pinchPair(touch)
    if (pinch && next) view.gesture(pinch.mid, next.mid, next.span / pinch.span)
    pinch = next
    return
  }
  if (drag?.measure) {
    drag.pt = view.point(x, y)
    if (points.length === 1) {
      cursor = drag.pt
      view.draw()
    }
    return
  }
  if (drag?.placing) {
    if (!drag.moved && distance([x, y], [drag.x, drag.y]) < (e.pointerType === 'touch' ? 7 : 3)) return
    drag.moved = true
    const [u, v] = view.point(x, y)
    mover.aim(u + drag.offset[0], v + drag.offset[1], e)
    return
  }
  if (!drag) {
    if (mover.active()) {
      stage.style.cursor = 'crosshair'
      return
    }
    if (state.tool === 'measure') {
      stage.style.cursor = 'crosshair'
      cursor = view.point(x, y)
      view.draw()
    } else
      stage.style.cursor =
        access.editing && !shoppingTrial && state.tool === 'select' && view.pick(x, y) ? 'move' : 'grab'
    return
  }
  if (!drag.moved && distance([x, y], [drag.x, drag.y]) < (e.pointerType === 'touch' ? 8 : 4)) return
  drag.moved = true
  const dx = x - drag.last[0],
    dy = y - drag.last[1]
  drag.last = [x, y]
  if (access.editing && drag.item) {
    if (!mover.active()) mover.begin(drag.item, { drag: true })
    const pt = view.point(x, y)
    mover.aim(drag.initial[0] + pt[0] - drag.pt[0], drag.initial[1] + pt[1] - drag.pt[1], e)
  } else if (drag.pan || state.mode === '2d') view.pan(dx, dy)
  else view.rotate(dx, dy)
}
function endDrag() {
  if (!drag) return
  const d = drag
  drag = null
  if (d.measure) {
    if (points.length === 2) points = []
    points.push(d.pt)
    cursor = null
    uiMode()
    view.draw()
  } else if (d.placing || (d.item && d.moved)) {
    if (d.placing && !d.moved && !d.onPiece) mover.aim(...d.pt)
    mover.finish()
  } else if (d.link && !d.moved) {
    changeRoom(d.link)
  } else if (access.editing && d.id) {
    inspect(d.id)
  } else if (!d.moved && !d.pan && state.selected) {
    state.selected = null
    ui()
  }
}
stage.onpointerup = stage.onpointercancel = (e) => {
  if (state.mode === 'walk') return tour.up(e)
  if (!touch.delete(e.pointerId)) return
  pinch = pinchPair(touch)
  if (e.type === 'pointercancel') {
    if (drag?.item && drag.moved) mover.cancel()
    if (drag?.placing) mover.interrupt(drag.start)
    drag = null
    return
  }
  if (!touch.size) endDrag()
}
function clearPointers() {
  if (drag?.item && drag.moved) mover.cancel()
  if (drag?.placing) mover.interrupt(drag.start)
  drag = pinch = null
  touch.clear()
}
stage.addEventListener('lostpointercapture', (e) => {
  if (touch.has(e.pointerId)) clearPointers()
})
window.addEventListener('blur', clearPointers)
window.addEventListener('orientationchange', clearPointers)
document.addEventListener('keydown', (e) => {
  if (
    state.mode === 'walk' ||
    dialog.open ||
    designs.open ||
    ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)
  )
    return
  const k = e.key.toLowerCase(),
    i = selected()
  if (shoppingTrial) {
    if (k === 'escape') action('stopProduct')
    return
  }
  if (mover.active()) {
    if (k === 'tab' || ((k === ' ' || k === 'enter') && e.target.closest('button'))) return
    e.preventDefault()
    if (((e.ctrlKey || e.metaKey) && k === 'z') || k === 'escape') {
      drag = null
      mover.cancel()
    } else if (k === 'r') mover.rotate()
    else if (k === 'enter') {
      drag = null
      mover.save()
    } else if (k === 's' && !e.metaKey && !e.ctrlKey) {
      drag = null
      mover.save(true)
    } else if (k.startsWith('arrow')) {
      const step = e.shiftKey ? 10 : 1
      mover.nudge(
        step * ((k === 'arrowright') - (k === 'arrowleft')),
        step * ((k === 'arrowdown') - (k === 'arrowup')),
      )
    }
    return
  }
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
  if (!access.editing || !i || deskPreview) return
  if (k === 's' && !i.parked) action('store:' + i.id)
  if (k === 'r') action('rotate')
  if (k === 'delete' || k === 'backspace') {
    e.preventDefault()
    action('delete')
  }
  if (k.startsWith('arrow')) {
    e.preventDefault()
    const step = e.shiftKey ? 10 : 1
    tryMove(i, {
      x: i.x + step * ((k === 'arrowright') - (k === 'arrowleft')),
      z: i.z + step * ((k === 'arrowdown') - (k === 'arrowup')),
    })
  }
})
state.onDraw = (drawn) => {
  const occupied = mover.draw(drawn.items)
  cameraLabel()
  const guide = $('#guide')
  if (points.length && state.tool === 'measure') {
    const a = points[0],
      b = points[1] || cursor || a
    const [x, y] = view.screen(...a),
      [u, v] = view.screen(...b)
    const l = Math.max(78, Math.min(stage.clientWidth - 78, (x + u) / 2)),
      t = Math.max(15, Math.min(stage.clientHeight - 15, (y + v) / 2 - 19))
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
      (l - 74) +
      '" y="' +
      (t - 13) +
      '" width="148" height="26" rx="7" fill="#282a27"/><text fill="white" font-size="12" x="' +
      l +
      '" y="' +
      (t + 4) +
      '" text-anchor="middle">' +
      lengthLabel(distance(a, b)) +
      '</text>'
  } else
    guide.innerHTML = dimensionOverlay(
      drawn,
      view.screen,
      stage.clientWidth,
      stage.clientHeight,
      occupied,
      shortLandscape.matches,
    )
  const marks = $('#marks')
  if (!access.editing || shoppingTrial) {
    if (state.tool === 'select' && state.labels)
      roomLabels(marks, state, view.screen, stage.clientWidth, stage.clientHeight, true)
    else marks.replaceChildren()
    return
  }
  let html = ''
  if (state.tool === 'select') {
    if (all() && state.mode === '3d' && !state.dimensions && state.labels !== false)
      for (const id of roomIds) {
        if (['hall', 'ledge', 'foyer', 'balcony', 'yard'].includes(id)) continue
        const [a, b, c, d] = rects(id)[0]
        const [x, y] = view.screen((a + c) / 2, (b + d) / 2, 42)
        html +=
          '<button class="room-label" style="left:' +
          x +
          'px;top:' +
          y +
          'px" data-room="' +
          id +
          '" data-a="room:' +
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
        const pending = i.key === 'glass'
        html +=
          '<button class="' +
          (pending ? 'unconfirmed' : '') +
          '" style="left:' +
          x +
          'px;top:' +
          y +
          'px" title="' +
          esc(i.name) +
          (pending ? ' · Developer inclusion unconfirmed' : '') +
          '" data-a="item:' +
          i.id +
          '">' +
          icon(pending ? 'CircleHelp' : 'Gift') +
          '</button>'
      }
  }
  marks.innerHTML = html
}
const initialRoom = params.get('room') || document.body.dataset.startRoom
if (roomIds.includes(initialRoom) || initialRoom === 'all') state.room = initialRoom
else state.room = 'all'
if (requestedDesign(params.get('layout')) && !studyPreview) {
  changeDesign(state, requestedDesign(params.get('layout')))
  if (!initialRoom) state.room = 'second'
  state.overhead = false
}
if (['bath', 'bath2', 'kitchen'].includes(state.room)) state.tab = 'gift'
accessChrome()
view.reset()
view.updateScene()
ui()
function initialWalk() {
  if (state.room === 'second' && state.renovated === 'v3' && params.get('inspect') === 'access')
    return designs.tryEntry()
  if (state.room === 'second' && params.get('inspect') === 'compare') return designs.compare()
  if (state.renovated && state.room === 'second' && params.get('inspect') === 'fan') return designs.review()
  if (params.get('angle') === '1' && view.has3d) {
    state.overhead = false
    view.reset()
  }
  const shop = params.get('shop')
  if (shop === 'wardrobe') {
    const room = Object.hasOwn(bedrooms, state.room) ? state.room : 'second'
    shopTab = 'wardrobe.' + room
    const id = wardrobeId(room, params.get('model'))
    if (id) return tryProducts(id)
    return showProducts(shopTab)
  }
  if (shop === 'home') return action('tryProduct:home')
  if (shop === 'mattress' && Object.hasOwn(bedrooms, state.room)) {
    const frame = params.get('frame') || 'current'
    const tab = 'mattress.' + state.room + '.' + frame
    // A direct storage preview always starts in View and never applies a choice.
    if (frame === 'calista' && params.get('show') === 'drawers') {
      shopTab = tab
      const requested = params.get('pad')
      const pad = ['magic6', 'spring8'].includes(requested) ? requested : 'plush'
      tryProducts('pad.' + state.room + '.calista.' + pad, false)
      if (shoppingTrial) action('liftStorage')
      return
    }
    if (frame === 'customlift' && params.get('show') === 'storage' && view.has3d) {
      shopTab = tab
      tryProducts('pad.' + state.room + '.customlift.cabana')
      if (shoppingTrial) action('liftStorage')
      return
    }
    return showProducts(tab)
  }
  if (Object.hasOwn(departments, shop)) return action('products:' + shop)
  if (state.room === 'second' && !studyPreview && Object.hasOwn(studies, params.get('ideas'))) {
    action('ideas:' + studySelection)
    return
  }
  const walkRoom = params.get('walk')
  if (!view.has3d) toast('WebGL unavailable · Floor plan active')
  else if (walkRoom === 'all' || roomIds.includes(walkRoom)) {
    startWalk(walkRoom)
    if (params.get('clean') === '1' && state.mode === 'walk') quiet(true)
  }
}
if (connection) {
  family = connectFamily({
    connection,
    shareAddress: (base) => designURL(base, state.renovated),
    initial,
    storeKey,
    showDialog,
    toast,
    menu,
    primary,
    esc,
    dialog,
    onStatus: accessChrome,
    refreshMenu() {
      if (openMenu === 'save') {
        closePop()
        openPop('save', $('header [data-a="save"]'))
      }
    },
    available: () =>
      !drag &&
      !mover.active() &&
      !shoppingTrial &&
      !deskPreview &&
      !$('#edit[data-touched]') &&
      !designs.open &&
      !dialog.open &&
      state.mode !== 'walk',
    apply(plan, asEdit = false, { merged, replaced } = {}) {
      const before = snapshot()
      const selectedId = state.selected
      const scroll = side.querySelector('.detail')?.scrollTop
      restore(JSON.stringify(plan))
      if (asEdit) remember(before)
      else if (replaced) {
        undo = []
        redo = []
      } else {
        const from = familyPlan(before),
          to = familyPlan(snapshot())
        undo = rebaseStack(undo, from, to)
        redo = rebaseStack(redo, from, to)
        if (state.items.some((i) => i.id === selectedId && (all() || i.room === state.room)))
          state.selected = selectedId
      }
      if (state.tab === 'storage' && !state.items.some((i) => i.parked)) state.tab = 'mine'
      view.updateScene()
      ui()
      if (state.selected && scroll && side.querySelector('.detail'))
        side.querySelector('.detail').scrollTop = scroll
      if (!asEdit && family) toast(merged ? 'Family edits combined' : 'Family layout updated')
    },
  })
  family.start().finally(initialWalk)
} else {
  localStatus()
  accessChrome()
  initialWalk()
}
