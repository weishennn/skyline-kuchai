// All coordinates in centimetres. Origin at the north-west dimension datum.
// Rectangles use left, top, right, bottom. The north A/C ledge projects past the datum.
export const rooms = {
  master: [
    'Master bedroom',
    'oak',
    [
      [10, 54, 320, 374],
      [10, 374, 210, 499],
    ],
  ],
  second: ['Bedroom 2', 'oak', [[338, 54, 598, 374]]],
  third: ['Bedroom 3', 'oak', [[338, 517, 598, 773]]],
  living: ['Living room', 'stone', [[616, 94, 920, 436]]],
  dining: ['Dining area', 'stone', [[616, 436, 920, 791]]],
  hall: ['Hallway', 'stone', [[226, 390, 616, 499]]],
  bath: ['Master bath', 'tile', [[10, 517, 160, 773]]],
  bath2: ['Bathroom 2', 'tile', [[177, 517, 320, 773]]],
  kitchen: [
    'Kitchen',
    'stone',
    [
      [456, 791, 738, 1040],
      [738, 791, 920, 953],
    ],
  ],
  foyer: ['Foyer', 'stone', [[754, 969, 920, 1040]]],
  yard: ['Yard', 'tile', [[338, 791, 440, 1040]]],
  balcony: ['Balcony', 'deck', [[616, 8, 920, 94]]],
  ledge: [
    'A/C ledges',
    'tile',
    [
      [338, -33, 598, 36],
      [272, 925, 322, 1040],
    ],
  ],
}
export const roomIds = Object.keys(rooms)
export const roomName = (id) => (id === 'all' ? 'Whole apartment' : rooms[id][0])
export const rects = (id) => (id === 'all' ? Object.values(rooms).flatMap((v) => v[2]) : rooms[id][2])
export const bounds = (id) =>
  rects(id).reduce(
    ([a, b, c, d], [x, z, r, s]) => [Math.min(a, x), Math.min(b, z), Math.max(c, r), Math.max(d, s)],
    [Infinity, Infinity, -Infinity, -Infinity],
  )
// Walls are broken at every door. Vertical walls start at their northern end.
// x, z, length, thickness, vertical, opening, adjacent spaces
export const walls = []
function line(x, z, t, v, owners, ...parts) {
  for (const part of parts) {
    const [l, k = 'wall', ids = owners] = Array.isArray(part) ? part : [part]
    if (k !== 'gap') walls.push({ x, z, l, t, v, k, ids: ids.split(' ') })
    if (v) z += l
    else x += l
  }
}
const H = (x, z, t, o, ...p) => line(x, z, t, false, o, ...p)
const V = (x, z, t, o, ...p) => line(x, z, t, true, o, ...p)
H(
  -10,
  36,
  18,
  'master',
  60,
  [252, 'window'],
  26,
  [118, 'wall', 'second ledge'],
  [152, 'window', 'second ledge'],
)
V(-10, 36, 20, 'master', 463, [292, 'wall', 'bath'])
V(320, 54, 18, 'master second', 320)
H(
  210,
  374,
  16,
  'master hall',
  128,
  [8, 'wall', 'second hall'],
  [86, 'door', 'second hall'],
  [184, 'wall', 'second hall'],
)
V(210, 390, 16, 'master hall', 11, [82, 'door'], 16)
H(
  10,
  499,
  18,
  'master bath',
  68,
  [75, 'door'],
  57,
  [21, 'wall', 'hall bath2'],
  [75, 'door', 'hall bath2'],
  [32, 'wall', 'hall bath2'],
  [168, 'wall', 'hall third'],
  [84, 'door', 'hall third'],
  [26, 'wall', 'hall third'],
)
V(160, 517, 17, 'bath bath2', 256)
V(320, 517, 18, 'bath2 third', 256, [267, 'wall', 'yard ledge'])
H(
  10,
  773,
  18,
  'bath',
  62,
  [88, 'high'],
  [71, 'wall', 'bath2'],
  [89, 'high', 'bath2'],
  [61, 'wall', 'third yard'],
  [65, 'high', 'third yard'],
  [170, 'wall', 'third kitchen'],
)
V(
  598,
  -40,
  18,
  'ledge balcony',
  76,
  [338, 'wall', 'second living'],
  [143, 'gap'],
  [256, 'wall', 'third dining'],
)
V(
  920,
  -8,
  20,
  'balcony',
  102,
  [342, 'wall', 'living'],
  [355, 'wall', 'dining'],
  [178, 'wall', 'kitchen'],
  [89, 'wall', 'foyer'],
)
H(616, 87, 7, 'living balcony', [304, 'slider'])
H(616, -8, 16, 'balcony', [258, 'rail'], 46)
H(322, -41, 8, 'ledge', [276, 'rail'])
V(322, -33, 16, 'ledge', [69, 'rail'])
V(440, 791, 16, 'yard kitchen', 78, [74, 'door'], 37, [60, 'high'])
H(738, 953, 16, 'kitchen foyer', 55, [103, 'entry'], 24)
V(738, 969, 16, 'kitchen foyer', 71)
H(262, 1040, 18, 'yard', 76, 118, [298, 'wall', 'kitchen'], [166, 'edge', 'foyer'])
V(262, 917, 10, 'ledge', [123, 'rail'])
H(272, 917, 8, 'ledge', [50, 'rail'])
export const doors = [
  // pivot x,z, swing extents toward each axis, room
  [210, 483, -82, -82, 'master'],
  [346, 374, 86, -86, 'second'],
  [590, 517, -84, 84, 'third'],
  [153, 517, -75, 75, 'bath'],
  [306, 517, -75, 75, 'bath2'],
  [440, 869, -74, 74, 'yard'],
  [896, 953, -103, -103, 'kitchen'],
]
export const catalog = {
  magnus: ['MAGNUS Pro', 'Secretlab · Regular · Black', 150, 70, 74, 'desk', '#242427'],
  malm165: ['MALM · 165', 'Storage bed · Black-brown · Requested frame', 165, 210, 100, 'bed', '#302522'],
  pax46: [
    'PAX / MEHAMN · 46',
    'Sliding doors · Dark grey / Walnut · Requested depth',
    200,
    46,
    236,
    'wardrobe',
    '#684534',
  ],
  malm: ['MALM', 'Storage bed · Black-brown', 195, 210, 100, 'bed', '#382921'],
  pax: ['PAX / MEHAMN', 'Sliding wardrobe · Dark grey / Walnut', 200, 66, 236.4, 'wardrobe', '#705039'],
  desk: ['UTMANING', 'Electric gaming desk · Black', 160, 80, 74, 'desk', '#262629'],
  cfdrawer: ['18 mm CF + Drawer', 'Carbon weave · Electric 71–118 cm', 160, 60, 74, 'desk', '#2a2c30'],
  arise160: ['OKDO ARISE 160', 'Walnut 160 · Electric 70.5–113 cm · Drawer', 160, 60, 74, 'desk', '#875539'],
  arise140: ['OKDO ARISE 140', 'Walnut 140 · Electric 70.5–113 cm · Drawer', 140, 60, 74, 'desk', '#875539'],
  anker160: ['Anker 160', 'Dark oak · Fixed 74.5 cm · Side drawers', 160, 60, 74.5, 'desk', '#765035'],
  regular: ['TITAN Evo', 'Stealth · Regular', 70, 70, 132, 'chair', '#222224'],
  small: ['TITAN Evo', 'Stealth · Small', 70, 70, 128, 'chair', '#252527'],
  duov3: ['TTRacing Duo V3', 'Black · Hybrid leatherette · Low setting', 65.5, 65.5, 112, 'chair', '#222428'],
  cabinet: ['LANESUND', 'Glass-door cabinet · Grey-brown', 121, 37, 152, 'cabinet', '#847361'],
  showcase: ['Wall showcase', 'Smoked glass · Warm LED · Custom', 198, 26, 52, 'showcase', '#413833'],
  collectors: ['Window shelf', 'Collectibles · Custom', 180, 18, 23, 'showcase', '#3b322a'],
  pegboard: ['Gear board', 'Black steel · Wall mounted', 70, 15, 64, 'pegboard', '#292a2b'],
  slimpax: ['Slim sliding unit', 'Custom · Folded clothes', 200, 40, 236.4, 'wardrobe', '#6e4d39'],
  office: ['Desk chair', 'Walnut · Upholstered', 48, 51, 82, 'seat', '#797068'],
  single: ['Single bed', '90 × 200 mattress', 96, 205, 88, 'bed', '#ae8967'],
  queen: ['Queen bed', '150 × 200 mattress', 156, 205, 93, 'bed', '#775139'],
  table: ['Dining table', 'Oak · Four place settings', 160, 85, 75, 'table', '#a47653'],
  diningchair: ['Dining chair', 'Upholstered seat', 48, 51, 82, 'seat', '#c7b49a'],
  sofa: ['Three-seat sofa', 'Linen upholstery', 215, 90, 84, 'sofa', '#d3c5af'],
  slim: ['Slim cupboard', 'Sliding panels · Folded storage', 80, 40, 200, 'wardrobe', '#ad8768'],
  vanity: ['Writing table', 'Oak · Single drawer', 80, 40, 75, 'vanity', '#b68a61'],
  stool: ['Dressing stool', 'Upholstered · Tucks under table', 32, 32, 44, 'stool', '#aba98c'],
  tvunit: ['TV cabinet', 'Low oak console', 180, 38, 50, 'tvunit', '#a17752'],
  tv: ['55″ television', 'Flat screen with stand', 123, 26, 77, 'tv', '#262726'],
  plant: ['Potted plant', 'Indoor foliage · Ceramic pot', 45, 45, 126, 'plant', '#d5c3aa'],
  fridge: ['Refrigerator', 'Two doors', 90, 72, 180, 'fridge', '#767474'],
  washer: ['Washer', 'Front load', 60, 62, 85, 'washer', '#eeefef'],
  glass: ['Shower glass', 'Fixed screen · Estimated size', 80, 3, 200, 'glass', '#a6d7da'],
  custom: ['Custom piece', 'Sized block', 80, 45, 80, 'box', '#b18b69'],
  base: ['Kitchen cabinets', 'Base units & worktop', 282, 60, 88, 'base', '#d9d4c9'],
  hob: ['Electric hob', 'Black glass', 60, 51, 2, 'hob', '#26252a'],
  hood: ['Cooker hood', 'Electrolux', 60, 41, 14, 'hood', '#b4b4b1'],
  sink: ['Sink & mixer', 'Tap marked · Basin per plan', 58, 44, 37, 'sink', '#acb1b0'],
  toilet: ['Toilet', 'Close-coupled WC', 40, 68, 77, 'toilet', '#fffdf7'],
  basin: ['Basin', 'Wall-mounted estimate', 55, 45, 20, 'basin', '#fffdf7'],
  shower: ['Shower heater', 'Instant heater & spray', 54, 22, 113, 'heater', '#e4e3df'],
  spray: ['Bidet spray', 'Handheld spray', 10, 9, 60, 'spray', '#b5b6b4'],
  roll: ['Roll holder', 'Bathroom accessory', 16, 10, 6, 'roll', '#b5b6b4'],
}
export const types = Object.keys(catalog)
export const duoListing = 'https://ttracing.my/products/ttracing-duo-v3-gaming-chair?variant=7196603121726'
const ariseLink =
  'https://www.lazada.com.my/products/okdo-arise-walnut-standing-desk-with-drawer-electric-height-adjustable-study-table-705-113cm-sit-stand-80w-motor-48db-3-memory-150kg-120140160cm-i15032296905-s'
export const deskChoices = {
  cfdrawer: {
    label: 'Carbon 160',
    price: 'RM400+',
    range: [71, 118],
    plate: 18,
    url: 'https://shopee.com.my/product/593840847/24110784773?rModelId=275090961724',
  },
  arise160: {
    label: 'Walnut 160',
    price: 'RM432.65',
    range: [70.5, 113],
    plate: 15,
    url: ariseLink + '128796521492.html',
  },
  arise140: {
    label: 'Walnut 140',
    price: 'RM390.15',
    range: [70.5, 113],
    plate: 15,
    url: ariseLink + '128796521490.html',
  },
  anker160: {
    label: 'Oak 160',
    price: 'RM320',
    url: 'https://www.amazinghome.my/products/anker-160cm-study-table-office-desk-with-drawer',
  },
}
// Family snapshots retain the standard desk type so older editor tabs can
// still load, reposition, and save the correct footprint.
export function modelKey(item) {
  if (item.key !== 'desk') return item.key
  if (Object.hasOwn(deskChoices, item.model)) return item.model
  return Object.keys(deskChoices).find((key) => item.detail === catalog[key][1]) || 'desk'
}
export const make = (key, room, x, z, r = 0, extra = {}) => {
  const [name, detail, w, d, h, form, color] = catalog[key]
  return {
    id: crypto.randomUUID(),
    key,
    room,
    x,
    z,
    r,
    name,
    detail,
    w,
    d,
    h,
    form,
    color,
    y: 0,
    ...(key === 'duov3' ? { url: duoListing } : {}),
    ...(deskChoices[key] ? { url: deskChoices[key].url } : {}),
    ...extra,
  }
}
export function gifts() {
  const g = (key, room, x, z, r = 0, y = 0) => make(key, room, x, z, r, { gift: true, y })
  const bath = (room, left) => [
    g('basin', room, left + 23, 561, 90, 65),
    g('toilet', room, left + 34, 630, 90),
    g('shower', room, left + 11, 723, 90, 97),
    g('glass', room, left + catalog.glass[2] / 2, 680),
    g('spray', room, left + 5, 666, 90, 25),
    g('roll', room, left + 5, 599, 90, 63),
  ]
  return [
    g('base', 'kitchen', 597, 1010, 180),
    g('hob', 'kitchen', 654, 1010, 180, 88),
    g('hood', 'kitchen', 654, 1019, 180, 153),
    g('sink', 'kitchen', 511, 1011, 180, 88),
    ...bath('bath', 10),
    ...bath('bath2', 177),
  ]
}
// Older saved layout identifiers still inform walking and camera angles.
export const studio = (mode) => ['malm165', 'twin', 'solo', 'roomy'].includes(mode)
export const furnished = (layout) => layout === 'home' || layout === 'entry' || studio(layout)
// Owner-confirmed inclusion. Mounts and casing dimensions are estimates.
export const acDetail = 'Split AC · indoor unit'
export function cooling() {
  const unit = (room, x, z, r, w = 85) =>
    make('custom', room, x, z, r, {
      name: 'Air conditioner · 冷气',
      detail: acDetail,
      y: 225,
      w,
      d: 23,
      h: 29,
      color: '#f4f3ee',
      gift: true,
    })
  return [
    unit('living', 627.5, 237, 90, 100),
    unit('master', 21.5, 180, 90),
    unit('second', 586.5, 152, 270),
    unit('third', 508, 761.5, 180),
  ]
}
// Seed a first visit or an offline copy. The shared home loads its own saved furniture.
export function defaultHome() {
  const [left, top, right, bottom] = rects('master')[0]
  const station = (x, chair) => [
    make('magnus', 'master', x, top + 37),
    make(chair, 'master', x, top + 72, 180),
  ]
  return [
    ...station(left + 79, 'regular'),
    ...station(left + 231, 'small'),
    // Headboard on the east wall, 1 cm clear of the wall return.
    make('malm165', 'master', right - 210 / 2, bottom - 1 - 165 / 2, 270),
    make('pax46', 'master', left + 46 / 2, top + 344, 90),
    make('cabinet', 'master', left + 19.5, top + 182.5, 90, {
      color: '#776150',
      url: 'https://www.ikea.com/my/en/p/lanesund-glass-door-cabinet-grey-brown-60466557/',
    }),
    make('queen', 'second', 518, 269.5, 180, { color: '#4b372c' }),
    make('cfdrawer', 'second', 420, 86),
    make('duov3', 'second', 400, 158, 180),
    make('slim', 'second', 360, 254, 90, { w: 60, color: '#76543d' }),
    make('queen', 'third', 418, 621.5, 0, { color: '#4b372c' }),
    make('slim', 'third', 576, 647, 270, { color: '#76543d' }),
    make('vanity', 'third', 576, 731, 270, { color: '#875f46' }),
    make('stool', 'third', 576, 731, 90, { color: '#766d60' }),
    make('sofa', 'living', 870, 246, 270, { color: '#b6a794' }),
    make('tvunit', 'living', 638, 246, 90, { color: '#79523b' }),
    make('tv', 'living', 638, 246, 90, { y: 50 }),
    make('table', 'dining', 747, 630, 90, { color: '#825a42' }),
    ...[-1, 1].flatMap((side) =>
      [-1, 1].map((end) =>
        make('diningchair', 'dining', 747 + side * 70, 630 + end * 40, side < 0 ? 90 : 270, {
          color: '#9e8c77',
        }),
      ),
    ),
    make('plant', 'balcony', 875, 46),
    ...cooling(),
    ...gifts().map((item) => (item.key === 'base' ? { ...item, color: '#876851' } : item)),
  ]
}
// Compare the requested pair even when a desk was omitted or moved to another room.
export function masterFit(items = []) {
  const [left, , right] = rooms.master[2][0]
  const width = right - left
  const fullWidth =
    catalog[items.some((i) => i.key === 'magnus' && i.room === 'master' && !i.hidden) ? 'magnus' : 'desk'][2]
  const needed = 2 * fullWidth
  return { width, needed, shortfall: Math.max(0, needed - width) }
}
export const round = (n) => Math.round(n * 10) / 10
export const size = (i) => (i.r % 180 ? [i.d, i.w] : [i.w, i.d])
export function box(i) {
  const [w, d] = size(i)
  return [i.x - w / 2, i.z - d / 2, i.x + w / 2, i.z + d / 2]
}
function area([a, b, c, d], [x, z, u, v]) {
  return Math.max(0, Math.min(c, u) - Math.max(a, x)) * Math.max(0, Math.min(d, v) - Math.max(b, z))
}
export const contained = (i) => {
  const footprint = box(i)
  return i.w * i.d - rects(i.room).reduce((a, r) => a + area(footprint, r), 0) < 1e-7
}

// A closest legal centre on each axis is either the requested coordinate or flush
// against a wall. Test the whole footprint across the union of floor rectangles so
// an item can straddle a floor seam, but cannot cross the inside corner of an L.
export function fitInside(i, targetX = i.x, targetZ = i.z) {
  const [w, d] = size(i)
  if (![targetX, targetZ, w, d].every(Number.isFinite) || w <= 0 || d <= 0) return null
  const xs = new Set([targetX])
  const zs = new Set([targetZ])
  for (const [left, top, right, bottom] of rects(i.room)) {
    xs.add(left + w / 2).add(right - w / 2)
    zs.add(top + d / 2).add(bottom - d / 2)
  }
  let nearest = null
  let best = Infinity
  for (const x of xs) {
    for (const z of zs) {
      const distance = (x - targetX) ** 2 + (z - targetZ) ** 2
      if (distance >= best || !contained({ ...i, x, z })) continue
      if (distance === 0) return [x, z]
      nearest = [x, z]
      best = distance
    }
  }
  return nearest
}
function swing(i) {
  const [l, t, r, b] = box(i)
  return doors.some(([x, z, dx, dz, room]) => {
    if (i.room !== room || i.y > 210) return false
    if ((dx > 0 ? r <= x : l >= x) || (dz > 0 ? b <= z : t >= z)) return false
    const cx = Math.min(r, Math.max(x, l)),
      cz = Math.min(b, Math.max(z, t))
    return Math.hypot(x - cx, z - cz) < Math.abs(dx) - 0.1
  })
}

// Measured on the model at its nominal size: highest part that goes under
// the desk and how far the chair centre can pass its front edge before the
// curved backrest reaches the desktop. Keep a few cm clear of the backrest.
// Chair meshes and fitted cabinetry both scale with their edited dimensions.
const seatedProfiles = {
  duov3: [62, 10],
  regular: [67.5, 6],
  small: [67.5, 6],
  office: [48.5, 7.5],
  diningchair: [48.5, 7.5],
}
const normal = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
]

// Nominal cuts on a 160 × 60 desk. Share the profile with the plan,
// walk, 3D top and clearance diagram so the chair respects the entire cut.
export const cutCm = 30
export const entryCutCm = 45
export function deskCutCm(item) {
  if (item?.key !== 'custom') return 0
  if (item.detail === 'Fitted · entry desk') return entryCutCm
  return item.detail === 'Fitted · angled desk' ? cutCm : 0
}

// Return a chair's position in the fitted desk's local frame. Only the open
// knee bay in front of the named models is eligible for this overlap.
export function kneeSpace(chair, desk) {
  const cut = deskCutCm(desk)
  if (
    desk?.key !== 'custom' ||
    !(cut || desk.detail === 'Fitted · writing desk') ||
    !Object.hasOwn(seatedProfiles, chair?.key) ||
    chair.room !== desk.room ||
    chair.hidden ||
    desk.hidden ||
    chair.r !== (desk.r + 180) % 360
  )
    return null
  const [arm, setback] = seatedProfiles[chair.key]
  const nominal = catalog[chair.key]
  const [nx, nz] = normal[desk.r / 90]
  const dx = chair.x - desk.x,
    dz = chair.z - desk.z
  // joinery-3d.js: the low rail is at 69.6 cm on a 75 cm desk. Allow 1 cm
  // tolerance. Leave the rear 4.8 cm ledger and side gable clear, and stay
  // on the full-depth part of the clipped front.
  const vertical = desk.y + desk.h * (69.6 / 75) - chair.y - chair.h * (arm / nominal[4])
  const end = cut || 2.2
  return {
    nx,
    nz,
    across: dx * nz - dz * nx,
    depth: (desk.d + chair.d) / 2 - dx * nx - dz * nz,
    min: (chair.w - desk.w) / 2 + 2,
    max: (desk.w - chair.w) / 2 - desk.w * (end / 160) - 2,
    // Round down to a quarter cm, so resubmitting a scaled pose in the
    // editor never takes its backrest a fraction beyond the stop.
    limit: Math.floor(4 * Math.min(chair.d * (0.5 + setback / nominal[3]), desk.d * (55.2 / 60) - 1)) / 4,
    vertical,
  }
}
export function isTucked(chair, desk) {
  const bay = kneeSpace(chair, desk)
  return (
    !!bay &&
    bay.vertical >= 1 &&
    bay.depth > 1e-7 &&
    bay.depth <= bay.limit + 1e-7 &&
    bay.across >= bay.min - 1e-7 &&
    bay.across <= bay.max + 1e-7
  )
}

export function problems(items) {
  const a = items.filter((i) => !i.hidden),
    out = []
  a.forEach((i, t) => {
    if (!contained(i)) {
      const [l, z, r, b] = box(i),
        [x, y, u, v] = bounds(i.room),
        n = round(Math.max(x - l, y - z, r - u, b - v))
      out.push({ i, text: n > 0 ? n + ' cm past the room boundary' : 'Crosses an inside corner' })
    }
    if (swing(i)) out.push({ i, text: 'Inside the door swing' })
    if (i.y + i.h > 270) out.push({ i, text: 'Above the assumed ceiling' })
    for (const j of a.slice(t + 1)) {
      if (Math.min(i.y + i.h, j.y + j.h) - Math.max(i.y, j.y) < 0.01) continue
      const overlap = area(box(i), box(j))
      if (overlap < 0.01) continue
      if (isTucked(i, j) || isTucked(j, i)) continue
      const [seat, top] = i.form === 'stool' ? [i, j] : [j, i]
      if (seat.form === 'stool' && top.form === 'vanity' && seat.y + seat.h <= top.y + top.h * 0.82) {
        const across = top.r % 180 ? Math.abs(seat.z - top.z) : Math.abs(seat.x - top.x)
        const span = top.r % 180 ? size(seat)[1] : size(seat)[0]
        if (across + span / 2 <= top.w * 0.34) continue
      }
      const [c, d] = i.form === 'chair' ? [i, j] : [j, i]
      if (c.form === 'chair' && d.form === 'desk' && c.r === (d.r + 180) % 360) {
        const clears =
          c.key === 'duov3' && deskChoices[d.key]?.range
            ? c.y + (62 * c.h) / 112 <= d.y + d.h - 6.6
            : d.h >= 72
        const dz =
          (c.x - d.x) * Math.sin((d.r * Math.PI) / 180) + (c.z - d.z) * Math.cos((d.r * Math.PI) / 180)
        const across =
          (c.x - d.x) * Math.cos((d.r * Math.PI) / 180) - (c.z - d.z) * Math.sin((d.r * Math.PI) / 180)
        // The Anker drawer pedestal occupies the rightmost quarter.
        const free = d.key !== 'anker160' || across + c.w / 2 <= d.w / 4
        if (clears && free && dz >= d.d / 2 - 6 && Math.abs(across) + c.w / 2 <= d.w / 2 - 10) continue
      }
      out.push({ i, j, text: 'Overlaps ' + j.name })
    }
  })
  return out
}
export function parseSizes(s) {
  let text = s
  try {
    text = decodeURIComponent(s)
  } catch {}
  const labelled = [
    ...text
      .toLowerCase()
      .matchAll(
        /(?:^|[^a-z])(width|depth|height|length|[wdhl])\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(mm|cm|m)?(?![a-z])/g,
      ),
  ]
  if (labelled.length >= 3) {
    const dims = {},
      unit = labelled.findLast((a) => a[3])?.[3] || 'cm'
    for (const [, key, num, u] of labelled)
      dims[key[0]] = round(Number(num) * { mm: 0.1, cm: 1, m: 100 }[u || unit])
    if (dims.w && dims.h && (dims.d || dims.l)) return [dims.w, dims.d || dims.l, dims.h]
  }
  const m = text.match(
    /(\d+(?:\.\d+)?)\s*(mm|cm|m)?\s*[x×*]\s*(\d+(?:\.\d+)?)\s*(mm|cm|m)?\s*[x×*]\s*(\d+(?:\.\d+)?)\s*(mm|cm|m)?/i,
  )
  if (!m) return null
  const cm = (k) =>
    round(Number(m[k]) * { mm: 0.1, cm: 1, m: 100 }[(m[k + 1] || m[6] || m[2] || 'cm').toLowerCase()])
  return [cm(1), cm(3), cm(5)]
}
