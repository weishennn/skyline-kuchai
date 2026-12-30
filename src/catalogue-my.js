import { deskChoices, duoListing } from './plan.js'
import { addWardrobes } from './wardrobe-products.js'

// Price snapshots in MYR. The same retailer URLs are used for the source links
// shown beside each price and for the piece after an explicit edit.
const ikea = (slug) => 'https://www.ikea.com/my/en/p/' + slug + '/'
const electrolux = (category, model) =>
  'https://www.electrolux.com.my/appliances/' + category + '/' + model.toLowerCase() + '/'
export const sonyOffer = 'https://store.sony.com.my/pages/year-end-sale-2026'
const bedrooms = ['master', 'second', 'third']
const desks = ['master', 'second']
const rows = []
function add(rooms, kind, key, name, price, size, url, note, color, extras = {}) {
  rows.push({ rooms, kind, key, name, price, size, url, note, color, ...extras })
}
add(
  bedrooms,
  '床架',
  'queen',
  'FortyTwo Quotelight',
  299,
  [154, 191, 20],
  'https://www.fortytwo.my/quotelight-fabric-divan.html',
  '有脚分体床底，配 152 × 190 床垫。页面多规格起价，需选 Queen 查价。',
  '#78685e',
  { from: true, divan: true, frame: 'quote' },
)
add(
  bedrooms,
  '床架',
  'queen',
  'CALISTA · 双抽屉 Queen',
  450,
  [157, 193, 30],
  'https://www.furnituredirect.com.my/product/calista-queen-size-drawers-bed-base-white/',
  '白色低床架，需自行组装。两只活动抽屉各 94 × 46 × 12 cm，可选一侧。按 152 × 190 cm 试配，先确认内径和床板间距。',
  '#e9e6de',
  { frame: 'calista', divan: true, storage: true, drawers: true, deck: 26.5, deliveryRate: 0.15 },
)
add(
  bedrooms,
  '床架',
  'queen',
  'YCH A+B · Queen',
  507,
  [152, 190, 25],
  'https://www.ychhome.com.my/products/divan-only-bed-frame-a-b-box-without-headbroad-free-delivery',
  '分体式床架，含 10 cm 床脚。页面多规格起价，Queen 价格待确认。',
  '#8d8178',
  { from: true, divan: true, frame: 'ych' },
)
add(
  bedrooms,
  '床架',
  'queen',
  'Ruma Edda · Queen',
  699,
  [152, 191, 29],
  'https://www.ruma-home.com/edda-pebble-grey-queen-divan',
  '灰色带脚床架，适配 152 × 190 床垫。床头板和床垫另购。',
  '#a29890',
  { divan: true, frame: 'edda' },
)
add(
  bedrooms,
  '床架',
  'malm165',
  'IKEA MALM · 储物床',
  1999,
  [166, 209, 100],
  ikea('malm-ottoman-bed-white-90404803'),
  '白色上掀床，外框按实物尺寸。仅配 150 × 200 床垫。',
  '#e0dcd4',
  { frame: 'malm' },
)
add(
  bedrooms,
  '床架',
  'queen',
  'FortyTwo Austex · 布面上掀',
  1099,
  [153, 196, 42.5],
  'https://www.fortytwo.my/bedroom-furniture/beds/storage-beds/austex-fabric-storage-divan-queen.html',
  '液压缓降，有底板。内箱 140 × 183 × 34 cm。配 152 × 190 cm 床垫，建议厚 8–13 英寸，需核对 45 kg 规格。多尺寸起价，Queen 另询。',
  '#817469',
  { frame: 'austex', divan: true, storage: true, from: true },
)
add(
  bedrooms,
  '床架',
  'queen',
  'The M · 订制上掀床',
  2100,
  [153, 190, 32],
  'https://themrenovation.my/bed-frame/',
  '订制目标尺寸，须量尺确认。Queen 平台 RM1,500 起，气撑加 RM600 起。建议无床头、整板上掀、封闭底板。确认拉手方向及承重。',
  '#887463',
  { frame: 'customlift', divan: true, storage: true, from: true },
)
add(
  bedrooms,
  '床架',
  'queen',
  'Harvey Norman · Queen Storage Divan',
  3339,
  [153, 190, 33],
  'https://www.harveynorman.com.my/bed-frames-and-mattresses-en/bedroom-en/bed-frames/storage-divan.html',
  '隐藏式储物，不含床头板。门市询价。需核实适配 152 × 190 cm、开启方向和内部结构，模型仅示意。',
  '#95877c',
  { frame: 'hn', divan: true, storage: true },
)
add(
  bedrooms,
  '衣柜',
  'slim',
  'IKEA KLEPPSTAD · 双门',
  399,
  [79, 55, 176],
  ikea('kleppstad-wardrobe-with-2-doors-white-10437237'),
  '平开门，每扇约 40 cm，柜前要预留开门和站立空间。',
  '#f1ede5',
  { hinged: true },
)
add(
  bedrooms,
  '衣柜',
  'slim',
  'IKEA KLEPPSTAD · 推拉',
  699,
  [117, 55, 176],
  ikea('kleppstad-wardrobe-with-sliding-doors-white-30437241'),
  '推拉门，适合窄走道。55 cm 是柜体外深，需确认衣架净深。',
  '#efebe3',
)
add(
  bedrooms,
  '衣柜',
  'slim',
  'IKEA HAUGA · 推拉',
  999,
  [118, 55, 199],
  ikea('hauga-wardrobe-with-sliding-doors-white-40456917'),
  '比 117 cm 款高 23 cm，适合增加上层收纳。',
  '#eeeadf',
)
add(
  bedrooms,
  '衣柜',
  'slim',
  'IKEA PAX / FORSAND',
  1370,
  [75, 60, 236.4],
  ikea('pax-forsand-wardrobe-combination-white-white-s69481898'),
  '平开门。需检查门扇、装配净高和墙面固定。',
  '#eeeae4',
  { hinged: true },
)
add(
  ['master'],
  '衣柜',
  'pax',
  'IKEA PAX / MEHAMN',
  3500,
  [200, 66, 236.4],
  ikea('pax-mehamn-wardrobe-with-sliding-doors-dark-grey-black-double-sided-walnut-s39630588'),
  '胡桃木推拉门。66 cm 外深会压缩床尾走道。',
  '#705039',
)
add(
  ['master'],
  '展示柜',
  'cabinet',
  'IKEA LANESUND',
  2690,
  [121, 37, 152],
  ikea('lanesund-glass-door-cabinet-grey-brown-60466557'),
  '玻璃门款，试摆只计算柜门关闭时的占地。',
  '#776150',
)
add(
  ['third'],
  '书桌',
  'vanity',
  'IKEA TORALD',
  79,
  [65, 40, 75],
  ikea('torald-desk-white-70493956'),
  '40 cm 深，适合笔电。',
  '#eae5de',
)
add(
  ['third'],
  '书桌',
  'vanity',
  'IKEA MICKE',
  199,
  [73, 50, 75],
  ikea('micke-desk-black-brown-20354279'),
  '黑褐色抽屉桌，需预留拉出椅子的空间。',
  '#493429',
)
add(
  desks,
  '书桌',
  'desk',
  'IKEA LAGKAPTEN / ADILS',
  169,
  [140, 60, 73],
  ikea('lagkapten-adils-desk-black-brown-black-s59417474'),
  '固定高度。主卧只试换靠左的一张。',
  '#352922',
)
add(
  desks,
  '书桌',
  'anker160',
  'AmazingHome Anker 160',
  320,
  [160, 60, 74.5],
  deskChoices.anker160.url,
  '固定桌，右侧抽屉会限制椅脚活动。',
  '#714b39',
)
add(
  desks,
  '书桌',
  'cfdrawer',
  '18 mm CF + Drawer',
  400,
  [160, 60, 74],
  deskChoices.cfdrawer.url,
  '你提供的券后参考价。可升降 71–118 cm，试摆设在 74 cm。',
  '#262629',
  { from: true },
)
add(
  desks,
  '书桌',
  'magnus',
  'Secretlab MAGNUS Pro',
  2999,
  [150, 70, 74],
  'https://secretlab.my/pages/magnus-pro',
  'Regular 单张起价。高度按 74 cm 试摆。',
  '#262528',
  { from: true },
)
add(
  desks,
  '椅子',
  'duov3',
  'TTRacing Duo V3 · Black',
  399,
  [65.5, 65.5, 112],
  duoListing,
  '按模型中 65.5 cm 的椅脚范围估算，扶手设低位。',
  '#2f2e31',
)
add(
  ['living'],
  '沙发',
  'sofa',
  'IKEA GLOSTAD · 三人',
  449,
  [171, 78, 68],
  ikea('glostad-3-seat-sofa-knisa-medium-blue-30595933'),
  '窄版三人座，68 cm 为靠背高，软垫可能更高。',
  '#57788a',
)
add(
  ['living'],
  '沙发',
  'sofa',
  'IKEA KLIPPAN · 双人',
  895,
  [180, 88, 66],
  ikea('klippan-2-seat-sofa-vissle-grey-s49010615'),
  '灰色布套，180 cm 宽。',
  '#868485',
  { seats: 2 },
)
add(
  ['living'],
  '沙发',
  'sofa',
  'IKEA KIVIK · 双人',
  1165,
  [190, 95, 83],
  ikea('kivik-2-seat-sofa-gunnared-beige-s19484861'),
  '米色深座，原价 RM1,395。',
  '#c9b49f',
  { until: '2027-01-03', regular: 1395, seats: 2 },
)
add(
  ['living'],
  '电视',
  'tv',
  'Sony BRAVIA 2 II · 50″',
  2099,
  [111.1, 25.5, 71.4],
  'https://www.sony.com.my/bravia/products/bravia-2m2?sku=k-50s20m2-my1',
  'K-50S20M2，含底座。',
  '#252526',
  { regular: 2499, until: '2027-01-01', code: 'YES50S20M2' },
)
add(
  ['living'],
  '电视',
  'tv',
  'Sharp AQUOS QLED · 55″',
  2899,
  [122.6, 32.78, 78.54],
  'https://www.homepro.com.my/p/1081093',
  '4TC55HL6500X，含底座。',
  '#292927',
)
add(
  ['living'],
  '电视',
  'tv',
  'Sony BRAVIA 3 · 65″',
  3766,
  [145.2, 33.4, 90.9],
  'https://www.sony.com.my/bravia/products/bravia-3?sku=k-65s30-my1',
  'K-65S30，含底座。',
  '#202024',
  { regular: 4699, until: '2027-01-01', code: 'YES65S30' },
)
add(
  ['living'],
  '电视柜',
  'tvunit',
  'IKEA LACK',
  249,
  [160, 35, 36],
  ikea('lack-tv-bench-black-brown-80498915'),
  '需核对电视重量、底座与柜体承重。',
  '#3a3029',
)
add(
  ['living'],
  '电视柜',
  'tvunit',
  'IKEA BESTÅ',
  355,
  [180, 40, 38],
  ikea('besta-tv-bench-white-stained-oak-effect-60294858'),
  '白橡木纹开放柜。核对承重及墙面固定。',
  '#ceb291',
)
function appliance(kind, key, model, label, price, size, note, color, extras = {}) {
  const fridge = key === 'fridge'
  const category = fridge ? 'refrigerators' : kind === '烘干机' ? 'dryers' : 'washing-machines'
  add(
    [fridge ? 'kitchen' : 'yard'],
    kind,
    key,
    'Electrolux ' + label,
    price,
    size,
    electrolux(category, model),
    note,
    color,
    { model, ...extras },
  )
}
appliance(
  '冰箱',
  'fridge',
  'ETM2500A-A',
  '247 L',
  1399,
  [54, 55.5, 166.7],
  '两侧、背面和顶部各留 5 cm。开门 90° 总深 105.3 cm。',
  '#929390',
  { open: 105.3 },
)
appliance(
  '冰箱',
  'fridge',
  'ETM3400L-B',
  '341 L',
  2099,
  [59.8, 65, 175.6],
  '顶部需 9 cm。开门 90° 总深 119.9 cm。',
  '#525151',
  { open: 119.9 },
)
appliance(
  '冰箱',
  'fridge',
  'ETM4302C-B',
  '431 L',
  2699,
  [69.9, 72.3, 172.5],
  '顶部需 9 cm。开门 90° 总深 136 cm。',
  '#454344',
  { open: 136 },
)
appliance(
  '洗衣机',
  'washer',
  'EWF8024D3EC',
  '8 kg',
  1799,
  [60, 57.5, 85],
  '前开门。背后须留进水管和排水管位置。',
  '#ebeae7',
)
appliance(
  '洗衣机',
  'washer',
  'EWF9024D3EC',
  '9 kg',
  1999,
  [60, 65.9, 85],
  '前开门。柜体较深，需量过门通道。',
  '#e6e4df',
)
appliance(
  '烘干机',
  'washer',
  'EDV804H3WC',
  '8 kg 排气式',
  1559,
  [60, 62.5, 85],
  '须有合适的排气路径。与洗衣机分开放。',
  '#e4e3df',
)
appliance(
  '烘干机',
  'washer',
  'EDH803J5WC',
  '8 kg 热泵式',
  2589,
  [59.6, 66.2, 85],
  '需考虑冷凝水处理和机门开启。与洗衣机分开放。',
  '#efeee9',
)
appliance(
  '洗烘一体',
  'washer',
  'EWW1023P5WC',
  '10 / 7 kg',
  3199,
  [60, 65.9, 85],
  '洗 10 kg，烘 7 kg。单机节省占地。',
  '#e9e9e6',
)
addWardrobes(add,bedrooms)
export const products = rows
export function priceOf(p, day = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10)) {
  return p.until && day > p.until ? p.regular : p.price
}
