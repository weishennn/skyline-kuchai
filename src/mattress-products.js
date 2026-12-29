import { padSize } from './pad-sizes.js'
const ikea = 'https://www.ikea.com/my/en/p/'
const joy = 'https://www.joyd.my/products/'
function pad(code, name, price, url, note, extra = {}) {
  return { code, name, price, size: padSize(code), url, note, ...extra }
}
// Keep the seller's standard single-item price. Basket discounts are conditional.
export const mattresses = [
  pad(
    'plush',
    'DEOKETTI Plush Queen',
    349,
    'https://www.wowshop.com.my/d-tv-deoketti-plush-queen-mattress-2795522023001.html?sku=2795522023001',
    '高密度泡棉 · 商家列明 152 × 190 cm，西马免运。',
    { delivery: 0 },
  ),
  pad(
    'magic6',
    'MAGICFOAM Queen · 6″',
    189.99,
    'https://shopee.com.my/-MAGICFOAM-6-QUEEN-MATTRESS-TILAM-QUEEN-6-INCH-HIGH-DENSITY-SYNTHETIC-FEEL-i.107251758.2024682755',
    '泡棉 · Shopee 标示 6 英寸 Queen，长宽暂按马来西亚规格，请先问卖家。',
    { delivery: 31.8, estimated: true },
  ),
  pad(
    'spring8',
    'MAGICFOAM Premium · 8″',
    349.99,
    'https://shopee.com.my/-PREMIUM-SERIES-8-Inch-Queen-Size-Spring-Mattress-Tilam-Queen-Spine-Support-Breathable-Fabric-High-Density-Foam-i.107251758.41384744113',
    '弹簧加泡棉 · Shopee 标示 8 英寸 Queen，长宽暂估。请先确认尺寸与床板要求。',
    { delivery: 15.9, estimated: true },
  ),
  pad(
    'cabana',
    'Dreamland Cabana',
    950,
    joy + 'browse-by-rooms/bedroom/dreamlands-cabana-latex-foam-queen-mattress/',
    '乳胶泡棉 · 20 cm。需向商家确认调货时间。',
  ),
  pad(
    'ezbeli',
    'ezbeli Queen Compressed',
    1399,
    'https://ezbeli.com.my/product/queen-compressed-mattress/',
    '独立袋装弹簧 · 39 kg。使用气撑床架时请确认开合所需重量。',
  ),
  pad(
    'hotel',
    'Dreamland Hotel Supreme',
    1640,
    joy + 'product-features/set-price/dreamlands-hotel-supreme-queen/',
    '加厚款。需向商家确认调货时间。',
  ),
  pad('abygda', 'IKEA ÅBYGDA', 699, ikea + 'abygda-foam-mattress-firm-white-70481468/', '泡棉 · 偏硬款。'),
  pad(
    'vesteroy',
    'IKEA VESTERÖY',
    799,
    ikea + 'vesteroey-pocket-sprung-mattress-firm-light-blue-20450643/',
    '独立袋装弹簧 · 偏硬款。',
  ),
  pad(
    'valevag',
    'IKEA VALEVÅG',
    1199,
    ikea + 'valevag-pocket-sprung-mattress-extra-firm-light-blue-90450673/',
    '独立袋装弹簧 · 特硬款。',
  ),
  pad(
    'king',
    'IKEA VESTERÖY · 180',
    999,
    ikea + 'vesteroey-pocket-sprung-mattress-firm-light-blue-10470118/',
    '独立袋装弹簧 · 偏硬款。仅供 180 × 200 床架。',
  ),
]
export const padProduct = (i) => mattresses.find((p) => p.code === i?.mattress)
