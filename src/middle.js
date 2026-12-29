import { make, rooms, problems, deskChoices, duoListing, box, round } from './plan.js'

// Locations below are from the finished window / left wall corner, cm.
// All four arrangements also leave the last two centimetres of floor clear
// for the difference between the measured scan and the scaled plan.
const ikea = 'https://www.ikea.com/my/en/p/'
const base = [
  'YCH A+B · 带脚分体床架',
  654,
  '152 × 190 × 25 · 无床头板，含 10 cm 脚',
  'https://www.ychhome.com.my/collections/bedframe-and-mattresses/products/divan-only-bed-frame-a-b-box-without-headbroad-free-delivery?variant=17631388',
]
const freya = [
  'Joy Design · Freya Queen',
  419,
  '153 × 205 × 110 · 含床头外框',
  'https://www.joyd.my/products/bed-items/bed-frames/freya-bed-frame-queen-2/',
]
const desk = ['18 mm CF + Drawer', 400, '160 × 60 · 电动升降，按券后 RM400+ 估算', deskChoices.cfdrawer.url]
const chair = ['TTRacing Duo V3 · Black', 399, '按 65.5 × 65.5 的椅脚范围试摆', duoListing]
const foam = [
  'Dreamland Stamina',
  680,
  '152 × 190 × 13 · Queen 床垫',
  'https://www.joyd.my/products/browse-by-rooms/bedroom/dreamlands-stamina-rebond-foam-queen-mattress/',
]
const latex = [
  'Dreamland Cabana',
  950,
  '152 × 190 × 20 · Queen 床垫',
  'https://www.joyd.my/products/browse-by-rooms/bedroom/dreamlands-cabana-latex-foam-queen-mattress/',
]
const hotel = [
  'Dreamland Hotel Supreme',
  1640,
  '152 × 190 × 24.13 · Queen 床垫',
  'https://www.joyd.my/products/bed-items/mattresses/dreamlands-hotel-supreme-queen/',
]
const wardrobes = {
  back: [
    'KLEPPSTAD',
    399,
    '79 × 55 × 176 · 平开门，约 20 件衬衫',
    ikea + 'kleppstad-wardrobe-with-2-doors-white-10437237/',
    79,
    55,
    176,
  ],
  window: [
    'KLEPPSTAD',
    699,
    '117 × 55 × 176 · 推拉门，约 10–12 件衬衫',
    ikea + 'kleppstad-wardrobe-with-sliding-doors-white-30437241/',
    117,
    55,
    176,
  ],
  work: [
    'HAUGA',
    999,
    '118 × 55 × 199 · 推拉门，约 30 件衬衫',
    ikea + 'hauga-wardrobe-with-sliding-doors-beige-10456914/',
    118,
    55,
    199,
  ],
  tall: [
    'PAX / FORSAND',
    1370,
    '75 × 60 × 236.4 · 平开门，约 30 件衬衫',
    ikea + 'pax-forsand-wardrobe-combination-white-white-s69481898/',
    75,
    60,
    236.4,
  ],
}
export const studies = {
  back: {
    tab: '带床头',
    title: '床头靠门侧实墙',
    mattress: foam,
    metric: ['49 cm', '桌前到床尾'],
    note: '左上柜门朝房门，桌子对窗，窗前没有高柜。衣柜可用平开门。这套有完整床头板，桌前空间最小。',
    check: '桌前 49 cm 小于椅脚 65.5 cm，椅子要保持部分收在桌下。桌腿可能挡住侧移，建议先试坐。',
  },
  window: {
    tab: '左桌',
    title: '保留你的窗边桌和右下床',
    mattress: foam,
    metric: ['63 cm', '桌前到床尾'],
    note: '换带脚短床架，椅子中心距左墙 62 cm，可沿床侧后退。右上柜靠桌的一半只有 43 cm，建议推拉门。',
    check:
      '柜侧离窗约 5 cm、离床尾 4 cm，右侧窗扇和窗帘可能受阻。先量窗把手、开启方向及窗帘厚度。取衣前要移动椅子。',
  },
  right: {
    tab: '右桌',
    title: '桌靠右窗，左墙挂衣',
    mattress: foam,
    metric: ['51 cm', '柜前最窄处至床侧'],
    note: '保留右窗书桌和靠门的床。床架改用 152 × 190 cm。把左墙衣柜往门口移，柜子从距窗墙 63 cm 处开始。常穿的衣服放在靠窗半边，拿取空间较大。',
    check:
      '柜前靠床的一段只有 51 cm，优先推拉门。椅子收在桌下时后缘离床约 13 cm，后退量有限。常用电脑建议比较「推荐」。',
  },
  work: {
    tab: '推荐',
    title: '给桌椅留出后退空间',
    mattress: latex,
    metric: ['103 cm', '床侧到柜前'],
    note: '床头靠左，书桌转到右墙，衣柜放在进门右手边。把键盘和椅子移到桌面偏门口的一侧。主通道从门口直达床边，椅子能向后拉出 60 cm。',
    check:
      '桌尾正对柜面最右 18 cm，只隔 5 cm。用推拉门，拿右边衣物时挪开椅子。桌高先设 78 cm，让抽屉从床尾上方拉出，实物需核对。窗侧留 6 cm，适合薄卷帘。',
  },
  tall: {
    tab: '高柜',
    title: '把挂衣空间往上做',
    mattress: hotel,
    metric: ['107 cm', '床左侧至墙'],
    note: '左上角用高柜，门朝向入口，书桌正对窗。门片打开时需让出柜前位置。床与桌之间留 63 cm，椅子需部分收在桌下。柜深 60 cm，适合常挂衣服。',
    check: '先核对梁底、开关和安装空间。PAX 需按说明固定，净高至少 237 cm，拉手另购。高处适合收纳换季物品。',
  },
}
export function studyItems(id) {
  if (!Object.hasOwn(studies, id)) throw Error('Unknown bedroom option')
  const [x, z] = rooms.second[2][0]
  const [name, , info, url, w, d, h] = wardrobes[id === 'right' ? 'window' : id]
  const sliding = id === 'work' || id === 'window' || id === 'right'
  const mattress = studies[id].mattress === foam ? 13 : id === 'tall' ? 24.13 : 20
  const positions = {
    right: [
      [183, 221, 180],
      [178, 33, 0],
      [157, 80, 180],
      [28.5, 121.5, 90],
    ],
    work: [
      [97, 82, 90],
      [228, 176, 270],
      [198, 196, 90],
      [157, 288.5, 180],
    ],
    window: [
      [183, 221, 180],
      [81, 33, 0],
      [62, 80, 180],
      [231.5, 63.5, 270],
    ],
    back: [
      [182.5, 214.5, 180],
      [178, 33, 0],
      [155, 76, 180],
      [43.5, 28.5, 0],
    ],
    tall: [
      [183, 221, 180],
      [178, 33, 0],
      [155, 85, 180],
      [41.5, 31, 0],
    ],
  }[id]
  const part = (key, n, options = {}) => {
    const [u, v, r] = positions[n]
    return make(key, 'second', x + u, z + v, r, options)
  }
  return [
    part(
      'queen',
      0,
      id === 'back'
        ? {
            name: 'Freya · Queen',
            detail: 'Queen frame with headboard · MY 152 × 190 mattress',
            w: 153,
            d: 205,
            h: 110,
            color: '#937864',
            url: freya[3],
          }
        : {
            name: 'YCH A+B · Queen',
            detail:
              'Raised divan · 25 cm base + ' +
              mattress +
              ' cm mattress · ' +
              (50 + mattress) +
              ' cm incl. pillows',
            w: 152,
            d: 190,
            h: 50 + mattress,
            color: '#8a7868',
            url: base[3],
          },
    ),
    part('cfdrawer', 1, { h: id === 'work' ? 78 : 74 }),
    part('duov3', 2),
    part('slim', 3, {
      name,
      detail: (sliding ? 'Sliding' : 'Hinged') + ' · ' + info,
      w,
      d,
      h,
      url,
      color: id === 'work' ? '#c4b7a4' : '#eee8dd',
    }),
  ]
}

// A bed beside the chair does not obstruct a straight roll backwards.
export function chairBedGap(items) {
  const list = items.filter((i) => i.room === 'second' && !i.hidden)
  const chairs = list.filter((i) => i.form === 'chair')
  if (chairs.length !== 1) return null
  const c = chairs[0],
    a = box(c),
    k = c.r % 180 ? 0 : 1
  let gap = Infinity
  for (const target of list) {
    if (target.form !== 'bed') continue
    const b = box(target)
    if (Math.min(a[3 - k], b[3 - k]) - Math.max(a[1 - k], b[1 - k]) < 0.01) continue
    const distance = c.r >= 180 ? b[k] - a[k + 2] : a[k] - b[k + 2]
    if (distance >= -0.01) gap = Math.min(gap, Math.max(0, distance))
  }
  return Number.isFinite(gap) ? round(gap) : null
}

// Update only the four matching pieces. Never remove extra family furniture,
// overwrite a second desk, undo a stored item or touch other rooms.
export function fitStudy(items, id) {
  const proposal = studyItems(id)
  const replace = new Map()
  for (const next of proposal) {
    const matches = items.filter((i) => i.room === 'second' && !i.hidden && !i.gift && i.form === next.form)
    if (matches.length !== 1) return null
    const current = matches[0]
    if (current.key !== next.key) return null
    const keepLink = current.url && (['cfdrawer','duov3'].includes(next.key) ||
      (next.name===current.name && next.w===current.w && next.d===current.d))
    replace.set(current, { ...next, id: current.id, ...(keepLink ? {url:current.url} : {}) })
  }
  const updated = items.map((i) => replace.get(i) ?? i)
  return problems(updated).length ? null : updated
}
const link = ([name, price, desc, url]) =>
  '<a target="_blank" rel="noopener noreferrer" href="' +
  url +
  '"><span><b>' +
  name +
  ' ↗</b><small>' +
  desc +
  '</small></span><strong>RM ' +
  price.toLocaleString('en-MY') +
  (name === desk[0] ? '+' : name === 'FortyTwo Quotelight' ? ' 起' : '') +
  '</strong></a>'

export function studyShopping(id) {
  const items = [
    id === 'back' ? freya : base,
    studies[id].mattress,
    wardrobes[id === 'right' ? 'window' : id],
    desk,
    chair,
  ]
  const total = items.reduce((sum, p) => sum + p[1], 0)
  return (
    '<div class="buy-heading"><b>马来西亚购买清单</b><strong>约 RM ' +
    total.toLocaleString('en-MY') +
    '+</strong></div><div class="buy-list">' +
    items.map(link).join('') +
    '</div>' +
    '<p class="shop-foot">单位 cm，点击看商品。预算含上列五件，未计运送、安装和配件。床架按 Queen 规格计价。分体床架的模型总高含靠枕，实际睡面为 25 cm 加床垫厚度。</p>' +
    '<details><summary>更多选择与量尺提示</summary><div class="buy-list">' +
    link(['Anker 160 · 固定桌', 320, '160 × 60 × 74.5 · 侧柜会减少椅子横移空间', deskChoices.anker160.url]) +
    link([
      'FortyTwo Quotelight',
      299,
      '网页起价 · Queen 外框 154 × 191 × 20，选规格后再核价',
      'https://www.fortytwo.my/bedroom-furniture/beds/bedframe/quotelight-fabric-divan.html',
    ]) +
    link([
      'RAKKESTAD · 黑棕',
      799,
      '117 × 55 × 176 · 可替换同尺寸推拉柜',
      ikea + 'rakkestad-wardrobe-with-sliding-doors-black-brown-40453768/',
    ]) +
    link([
      'Ninja Divan · 胡桃色',
      1219,
      '152.4 × 195.6 × 25.4 · 比推荐款长 5.6 cm，需重排',
      'https://www.joyd.my/products/bed-items/bed-frames/ninja-divan-queen-bed-frame-walnut/',
    ]) +
    '</div><p>普通 <a target="_blank" rel="noreferrer" href="' +
    ikea +
    'bumerang-hanger-natural-30238538/">BUMERANG 衣架</a>宽 43 cm。40 cm 外深适合叠衣或前后向挂杆。常规横挂先看 55–60 cm 总深，确认内部净深和轨道。柜门、抽屉打开时还需要操作空间。</p><p>模型墙内净尺寸 260 × 320 cm（8.53 × 10.50 ft），已扣墙厚。样板房量尺约 260 × 318 cm。下单前量净墙、门套、踢脚线、窗把手、插座和冷气位，向商家要含床头及所有突出件的外尺寸。价格、颜色和货量以当地结账页为准。</p></details>'
  )
}
