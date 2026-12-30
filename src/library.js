import { acDetail, make, roomIds } from './plan.js'
import { products } from './catalogue-my.js'
import { sample } from './shopping.js'

// Keep the original wire types so older tabs can still open the shared home.
const models = {
  ac: [
    'custom',
    { name: 'Air conditioner · 冷气', detail: acDetail, w: 85, d: 23, h: 29, y: 225, color: '#f4f3ee' },
  ],
  loveseat: ['sofa', { name: 'Two-seat sofa · 双人沙发', detail: 'Two-seat sofa', w: 175, d: 86, h: 82 }],
  dryer: ['washer', { name: 'Dryer · 烘干机', detail: 'Dryer · Front load', d: 65 }],
  combo: ['washer', { name: 'Washer dryer · 洗烘一体', detail: 'Washer dryer · Front load', d: 66 }],
  liftbed: [
    'queen',
    {
      name: 'Storage Queen · 上掀床',
      detail: 'Storage divan · 32 cm base + 20 cm mattress',
      w: 153,
      d: 190,
      h: 77,
      color: '#827568',
    },
  ],
  showcase: ['showcase', { y: 207 }],
  collectors: ['collectors', { y: 242 }],
  pegboard: ['pegboard', { y: 114 }],
  basin: ['basin', { y: 65 }],
  shower: ['shower', { y: 97 }],
  spray: ['spray', { y: 25 }],
  roll: ['roll', { y: 63 }],
  hob: ['hob', { y: 88 }],
  hood: ['hood', { y: 153 }],
  sink: ['sink', { y: 88 }],
}
export const sections = [
  ['常用', 'ac sofa loveseat tv tvunit fridge washer dryer combo drawerbed liftbed table diningchair'],
  [
    '卧室',
    'drawerbed liftbed queen single malm165 malm slide55 slide60 slide50 slim slimpax pax46 pax vanity stool',
  ],
  ['办公', 'cfdrawer magnus desk arise160 arise140 anker160 regular small duov3 office'],
  ['客餐厅', 'sofa loveseat tv tvunit table diningchair cabinet plant'],
  ['家电', 'ac fridge washer dryer combo tv hood hob'],
  ['收纳', 'slide55 slide60 slide50 cabinet slim slimpax pax46 pax showcase collectors pegboard tvunit'],
  ['厨卫', 'base sink hob hood glass toilet basin shower spray roll'],
].map(([name, keys]) => [name, keys.split(' ')])
export const choices = [...new Set(sections.flatMap(([, keys]) => keys))]
export function libraryPiece(id, room, patch = {}) {
  if (!choices.includes(id) && id !== 'custom') throw Error('Unknown furniture')
  if (!roomIds.includes(room)) {
    room =
      sections[3][1].includes(id) || id === 'ac'
        ? 'living'
        : ['washer', 'dryer', 'combo'].includes(id)
          ? 'yard'
          : ['fridge', 'base', 'sink', 'hob', 'hood'].includes(id)
            ? 'kitchen'
            : sections[6][1].includes(id)
              ? 'bath'
              : id === 'liftbed' || id === 'drawerbed' || id.startsWith('slide')
                ? 'second'
                : 'master'
    if (['table', 'diningchair'].includes(id)) room = 'dining'
  }
  if (id === 'drawerbed') {
    const frame = products.find((p) => p.frame === 'calista')
    return { ...sample(frame, room), ...patch }
  }
  if (id.startsWith('slide')) {
    const d = Number(id.slice(5))
    return make('slim', room, 0, 0, 0, {
      name: '120 × ' + d + ' · 推拉衣柜',
      detail: 'Sliding · Plain',
      w: 120,
      d,
      h: 200,
      color: d === 55 ? '#f3f0e8' : d === 60 ? '#c9a27b' : '#654839',
      ...patch,
    })
  }
  const [key, defaults] = models[id] || [id, {}]
  return make(key, room, 0, 0, 0, {
    ...defaults,
    ...(id === 'ac' && room === 'living' ? { w: 100 } : {}),
    ...patch,
  })
}
export const labels = {
  sofa: '三人沙发',
  tv: '电视机',
  tvunit: '电视柜',
  fridge: '冰箱',
  washer: '洗衣机',
  table: '餐桌',
  diningchair: '餐椅',
  queen: '双人床',
  slim: '衣柜',
  glass: '淋浴玻璃',
  single: '单人床',
  cabinet: '展示柜',
  plant: '绿植',
  vanity: '书桌',
}
