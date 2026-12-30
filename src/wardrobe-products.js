// Malaysian listing prices in MYR, dimensions in cm (width, depth, height).
// A link identifies the same colour, front and no-corner option as its model.
const shop = 'https://kitchenz.com.my/products/'
const standard = shop + '4ft-sliding-doors-wardrobe-anti-jump-almari-baju-hmz-fn-wd-6005-wt?variant='
const tall =
  shop + 'free-shipping-free-installation-sliding-doors-wardrobe-2-hanging-rods-storage-almari-baju-6915'
const white = '#f3f0e8',
  oak = '#c9a27b',
  walnut = '#654839'

export function addWardrobes(add, rooms) {
  function closet(id, name, price, depth, height, url, color, style, note, installed = false) {
    add(rooms, '衣柜', 'slim', name, price, [120, depth, height], url, note, color, {
      closet: id,
      style,
      installed,
    })
  }
  function standardDoor(id, model, name, price, variant, color, style) {
    closet(
      id,
      `KitchenZ ${model} · ${name}`,
      price,
      55,
      180,
      standard + variant,
      color,
      style,
      '防跳轨推拉门，带挂杆和抽屉。选择 No Corner Cabinet。',
      true,
    )
  }
  closet(
    'regal',
    'REGAL · 白色推拉柜',
    450,
    55,
    180,
    'https://store1059.store.link/product/regal-sliding-door-wardrobe',
    white,
    'Plain',
    '带挂杆和抽屉。下单前确认吉隆坡是否送货、安装费及门板款式。',
  )
  standardDoor('6985', '6985', '白色带把手', 479, '44325896552674', white, 'Handle')
  standardDoor('6005-oak', '6005', '自然橡木色', 549, '43780886397154', oak, 'Plain')
  standardDoor('6005-dark', '6005', '深棕色', 549, '43780886429922', walnut, 'Plain')
  standardDoor('6015', '6015', '白色线条门', 549, '43266001961186', white, 'Line')
  standardDoor('6025', '6025', '橡木色半镜', 589, '43780886462690', oak, 'Half mirror')
  standardDoor('6045', '6045', '深棕色全镜', 599, '43780886626530', walnut, 'Full mirror')
  closet(
    'orlin',
    'TD Orlin · 双镜门',
    659,
    56.9,
    180,
    'https://www.td-furniture.com/products/orlin-2-door-sliding-wardrobe',
    '#e2d9c8',
    'Twin mirror',
    '白洗木色，双镜面、挂杆和带锁抽屉。吉隆坡送货另计。',
  )
  closet(
    '6915',
    'KitchenZ 6915 · 双挂杆',
    699,
    55,
    200,
    tall,
    white,
    'Double rail',
    '白色推拉柜，双挂杆和五层储物架。比 180 cm 款高 20 cm。',
    true,
  )
  closet(
    'alux',
    'Como Home ALUX · 黑框',
    800,
    50,
    178,
    'https://www.comohome.com.my/product/alux-4ft-sliding-wardrobe',
    '#f1ebdd',
    'Black frame',
    '象牙白，黑色铝框，双挂衣区。外深只有 50 cm，先确认衣架与柜门净距及送装范围。',
  )
}
