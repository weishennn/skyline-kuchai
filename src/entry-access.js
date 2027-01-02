import { box, doors, rects, round } from './plan.js'
import { deskCorner, entryGap } from './desk-corner.js'
import { drawerCheck, isDrawerBed } from './drawer-bed.js'
import { isAC } from './placement.js'

const [west, north, , south] = rects('second')[0]
const [pivot, doorWall, radius] = doors.find((d) => d[4] === 'second')
const cm2 = (n) => Math.round(n * 100) / 100
const active = (i) => i.room === 'second' && !i.hidden && !i.parked
const near = (a, b) => Math.abs(a - b) < 0.001
const localBox = (item) => box(item).map((n, k) => n - (k % 2 ? north : west))
const matches = (item, target) => item && localBox(item).every((n, k) => near(n, target[k]))
const overlap = (a, b, c, d) => Math.max(0, Math.min(b, d) - Math.max(a, c))

// Two alternative standing positions with the hinged room door closed.
// The walker in Walk mode always sees the *open* leaf, so its collision
// result would not model this particular use of the doorway.
export function entryClearances(items) {
  const list = items.filter(active)
  const part = (s) => list.find((i) => i.key === 'custom' && i.detail === 'Fitted · ' + s)
  const robe = part('entry wardrobe')
  const desk = part('entry desk')
  const ac = list.find(isAC)
  const bed = list.find(isDrawerBed)
  if (!robe) return null
  const [a, t, b, d] = box(robe)
  const doorGap =
    robe.y < 213 && b >= pivot && t <= doorWall
      ? cm2(Math.hypot(Math.max(a - pivot, 0), Math.max(doorWall - d, 0)) - radius)
      : null
  const depth = robe.r === 0 ? cm2(south - d) : null
  const gap = entryGap(robe, desk)
  const air = ac && box(ac)
  const acGap =
    air && overlap(a, b, air[0], air[2]) && overlap(t, d, air[1], air[3])
      ? round(ac.y - robe.y - robe.h)
      : null
  const tray = bed && drawerCheck(bed, list).trays[0]
  const pull = tray && box(tray.box)
  const drawerCover = pull && overlap(t, d, pull[1], pull[3]) ? cm2(overlap(a, b, pull[0], pull[2])) : 0
  const cut = desk && deskCorner(desk)
  // Check the depicted perimeter, not just the unedited design ID.
  const nominal = !!(
    robe.r === 0 &&
    near(robe.y, 0) &&
    near(robe.h, 175) &&
    matches(robe, [0, 162, 91.44, 222.96]) &&
    desk?.r === 180 &&
    matches(desk, [100, 260, 260, 320]) &&
    near(cut?.dx, 45) &&
    near(cut?.dz, 45) &&
    bed?.r === 90 &&
    matches(bed, [67, 3, 260, 160]) &&
    near(drawerCover, 22.44)
  )
  const opening = near(robe.w, 91.44) ? 42.72 : null
  const spots = nominal ? [23.36, 68.08].map((x) => ({ x, z: 260, r: 22 })) : []
  const blocked = list.some((i) => {
    if (i === robe || i === desk || i.y >= 180 || i.y + i.h <= 0) return false
    const [l, top, r, bottom] = localBox(i)
    // Reserve the entire cabinet frontage and the turn around the desk,
    // including the approach between the entrance and either standing spot.
    return (
      (overlap(l, r, 0, 156) > 0 && overlap(top, bottom, 222.96, 285) > 0) ||
      (overlap(l, r, 0, 100) > 0 && overlap(top, bottom, 285, 320) > 0)
    )
  })
  return {
    robe,
    desk,
    depth,
    doorGap,
    gap,
    acGap,
    opening,
    drawerCover,
    spots,
    nominal,
    accessible: nominal && !blocked,
  }
}

function frontage({ spots, gap }) {
  const standing = spots
    .map(
      ({ x, z, r }, index) => `<g transform="translate(${x} ${z})">
    <circle r="${r}" fill="#e2efe7" stroke="#256655" stroke-width=".95" stroke-dasharray="${index ? '3 1.5' : 'none'}"/>
    <path d="M-3 -15L0 -19L3 -15Z" fill="#256655"/>
    <text y="3" fill="#1d5949">${index ? '右侧' : '左侧'}</text>
    <path d="M-9 8h6v6h-6zM3 8h6v6H3z" fill="#82a89a"/>
    </g>`,
    )
    .join('')
  return `<svg viewBox="-6 132 168 206" width="100%" style="display:block;max-height:296px" role="img"
    aria-label="门内局部平面。关房门后可分别站在左右两处，面向推拉衣柜。棕色虚线为房门打开范围。"
    font-size="8" font-weight="550" text-anchor="middle" fill="#46392f">
    <rect y="136" width="156" height="184" fill="#faf6ee"/>
    <path d="M0 136V320H8M94 320H156" fill="none" stroke="#5b534a" stroke-width="3"/>
    <path d="M67 136V160H156V136" fill="#e2d8ca" stroke="#aa9d89" stroke-width=".75"/>
    <text x="111" y="151">床头</text>
    <rect x="0" y="162" width="91.44" height="60.96" fill="#cfad86" stroke="#77583e" stroke-width=".8"/>
    <path d="M69 162H156V206H69Z" fill="#ffffff88" stroke="#a15530" stroke-width=".8" stroke-dasharray="3 2"/>
    <path d="M69 162H91.44V206H69Z" fill="#b45c3038"/>
    <text x="123" y="186">床头抽屉</text>
    <text x="34" y="184">衣柜</text><text x="34" y="196">91.44 cm</text>
    <path d="M2 220H44.72M46.72 220H89.44" stroke="#206451" stroke-width="3.2"/>
    <g font-size="7.3"><text x="23.36" y="215">42.72</text><text x="68.08" y="215">42.72</text></g>
    <path d="M8 320V234A86 86 0 0 1 94 320Z" fill="#e9bb7740" stroke="#ad6832" stroke-width=".8" stroke-dasharray="3 2"/>
    <path d="M8 320H94" stroke="#875233" stroke-width="3"/>
    <text x="51" y="333">房门关上</text>
    <path d="M100 320V305L145 260H156V320Z" fill="#dcc5a5" stroke="#87634e" stroke-width=".8"/>
    <text x="132" y="307">书桌</text>
    <path d="M91.44 222.96L136.74 268.26M88.44 225.96l6 -6M133.74 271.26l6 -6" fill="none" stroke="#856b52" stroke-width=".9"/>
    <text x="126" y="236">${gap} cm</text>
    ${standing}
  </svg>`
}

export function entryReview(items) {
  const m = entryClearances(items)
  if (!m) return ''
  const { depth, doorGap, gap, acGap, opening, drawerCover, accessible } = m
  const details = [
    depth === null ? '' : '柜面到门墙 ' + round(depth) + ' cm',
    doorGap === null ? '' : '柜面距开门范围 ' + round(doorGap) + ' cm',
    gap === null ? '' : '柜角到桌角 ' + gap + ' cm',
    acGap === null ? '' : '柜顶到冷气底 ' + acGap + ' cm',
  ]
    .filter(Boolean)
    .join(' · ')
  return `<div class="cab-elevation"><h3>柜前取衣 <small>入口局部平面</small></h3>
    ${
      accessible
        ? frontage(m) +
          `<p>先关房门，再分别从左、右侧取衣。两处站位（直径 44 cm）都在房门开合区内。绿色线标出两侧开口，一次只开一侧，约 ${opening} cm。</p>`
        : '<p>摆位已改变，请重新核对柜前站位、门扇和通行空间。</p>'
    }
    <p>${details}</p>
    ${m.nominal ? '<p>挂杆距下层约 96 cm，适合衬衣和上衣。柜体面向房门，书桌靠门一角两边各切去 45 cm，保留进出通道。</p>' : ''}
    ${drawerCover > 0 ? `<p>床头抽屉拉出后，有约 ${round(drawerCover)} cm 宽位于柜下。${m.nominal ? '柜底右侧预留 64 cm 高的凹位，取物从外露一侧操作。' : '需核对凹位是否仍能避让。'}</p>` : ''}
    </div>`
}
