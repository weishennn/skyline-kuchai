import { products, priceOf, sonyOffer } from './catalogue-my.js'
import { homeSet, listingUrl, listingProduct, previewProduct, compareProducts } from './shopping.js'
import { imperial } from './units.js'
import { mattressPanel, savedPad, mattressStrip, liftButton } from './mattress-panel.js'
import { bedrooms } from './bed-pairing.js'
import { padProduct } from './mattress-products.js'
import { wardrobePanel, wardrobeStrip } from './wardrobe-panel.js'

export const departments = {
  saved: '已存链接',
  master: '大房',
  second: '中房',
  third: '小房',
  wardrobe: '衣柜',
  living: '客厅',
  kitchen: '冰箱',
  yard: '洗烘',
  mattress: '床垫',
}
const money = (n) => 'RM ' + n.toLocaleString('en-MY')
const price = (p) => (p ? money(priceOf(p)) + (p.from ? ' 起' : '') : '价格待确认')
const total = homeSet.reduce((sum, [, p]) => sum + priceOf(p), 0)
export function selection(id) {
  if (id === 'home') return homeSet
  const [room, index] = id.split('-')
  const item = products[Number(index)]
  return item?.rooms.includes(room) ? [[room, item]] : []
}

export function market(channel, items, editing, { esc, thumb, roomName }) {
  const [tab, room, source] = channel.split('.')
  const closetRoom = Object.hasOwn(bedrooms, room) ? room : Object.hasOwn(bedrooms, tab) ? tab : 'second'
  const link = (url, title) =>
    `<a href="${esc(url)}" rel="noopener noreferrer" target="_blank">${esc(title)} ↗</a>`
  const saved = items.filter((i) => listingUrl(i))
  const savedPads = items.filter((i) => padProduct(i))
  const padTab = Object.hasOwn(bedrooms, tab) || tab === 'wardrobe' ? 'mattress.' + closetRoom : 'mattress'
  const closetTab = Object.hasOwn(bedrooms, tab) || tab === 'mattress' ? 'wardrobe.' + closetRoom : 'wardrobe'
  const menus = Object.entries(departments)
    .map(
      ([room, label]) =>
        `<button data-a="products:${room === 'mattress' ? padTab : room === 'wardrobe' ? closetTab : room}" aria-pressed="${tab === room}">${label}${room === 'saved' ? ' · ' + (saved.length + savedPads.length) : ''}</button>`,
    )
    .join('')
  const card = (i, p, t) => {
    const url = t ? p.url : listingUrl(i),
      size = t ? p.size : [i.w, i.d, i.h]
    const image = thumb(i.key, i)
    const category = t
      ? p.kind
      : (departments[i.room] || roomName(i.room)) + (i.parked ? ' · Storage' : i.hidden ? ' · 已隐藏' : '')
    const promo = p?.until && priceOf(p) !== p.regular
    const id = t ? i.room + '-' + products.indexOf(p) : ''
    const message = t && (t.reason || t.warning || t.note || (t.target ? '可替换原位' : '可放入'))
    return `<article class="offer">
      <div class="offer-info">
        ${image ? `<img src="${image}" alt="" width="87" height="87">` : ''}
        <div><small>${esc(category)} · ${esc(p?.model || new URL(url).hostname.replace(/^www\./, ''))}</small>
        <h4>${esc(i.name)}</h4><strong>${price(p)}</strong>${p?.installed ? '<span class="included-shipping">西马包送装</span>' : ''}
        <div class="offer-size">${size.join(' × ')} cm<br>${imperial(size)}</div></div>
      </div>
      ${
        t
          ? `<p>${esc(p.note)}${promo ? `<br>优惠至 ${p.until}${p.code ? ' · ' + link(sonyOffer, p.code) : ''}` : ''}</p>
      <div class="offer-fit ${t.reason ? 'blocked' : t.warning ? 'tight' : ''}">${t.reason ? '此位置放不下 · ' : ''}${esc(message)}</div>`
          : ''
      }
      <div class="offer-actions">${link(url, '商品链接')}
      ${p?.frame && Object.hasOwn(bedrooms, i.room) ? `<button data-a="products:mattress.${i.room}.${p.frame}">配床垫</button>` : ''}
      ${
        t
          ? `${editing ? `<button data-a="addProduct:${id}" title="保留原件，额外加一件">单独添加</button><button data-a="storeProduct:${id}" title="保存至 Storage">收起备用</button>` : ''}
      <button class="try" data-a="tryProduct:${id}" ${t.reason ? 'disabled' : ''}>${t.reason ? '位置冲突' : '试摆'}</button>`
          : ''
      }</div>
    </article>`
  }
  const renderClosets = (list) =>
    [...list]
      .sort((a, b) => priceOf(a) - priceOf(b))
      .map((p) => {
        const trial = previewProduct(p, closetRoom, items)
        return card(trial.piece, p, trial)
      })
      .join('')
  const grouped = new Map()
  for (const p of products.filter((p) => p.rooms.includes(tab))) {
    if (p.closet) continue
    if (!grouped.has(p.kind)) grouped.set(p.kind, [])
    grouped.get(p.kind).push(p)
  }
  const sections = [...grouped]
    .map(([kind, group]) => {
      const cards = group
        .sort((a, b) => priceOf(a) - priceOf(b))
        .map((p) => {
          const trial = previewProduct(p, tab, items)
          return card(trial.piece, p, trial)
        })
        .join('')
      return `<section class="offers"><h3>${kind} <small>· ${group.length} 款</small></h3><div class="offer-grid">${cards}</div></section>`
    })
    .join('')
  let banner = ''
  if (tab === 'saved' || ['living', 'kitchen', 'yard'].includes(tab)) {
    const blocked = compareProducts(items, homeSet).reason
    banner = `<div class="home-set"><div><strong>客厅、厨房和洗衣区 · ${money(total)}</strong><p>Sharp 55″ 电视、KLIPPAN 沙发、341 L 冰箱、8 kg 洗衣机和 8 kg 热泵烘干机。试摆不保存。</p>${blocked ? '<p>组合暂不可用 · ' + esc(blocked) + '</p>' : ''}</div><button data-a="tryProduct:home" ${blocked ? 'disabled' : ''}>一起试摆 5 件</button></div>`
  }
  return `<div class="market" lang="zh-Hans">
    <div class="departments">${menus}</div>
    ${
      tab === 'saved'
        ? `<p>这里列出家具和 Storage 里保存的链接。到 Edit 选择家具可修改链接。选择上方房间看更多商品。</p>
      <div class="offer-grid">${saved.map((i) => card(i, listingProduct(i))).join('') + savedPads.map((i) => savedPad(i, { esc, thumb, roomName, link })).join('') || '<p>还没有已存的商品链接。</p>'}</div>`
        : ''
    }
    ${banner}
    ${tab === 'wardrobe' ? wardrobePanel(closetRoom, source, renderClosets) : tab === 'mattress' ? mattressPanel(items, room, source, { esc, thumb, link }) : tab !== 'saved' ? `<p>按宽 × 深 × 高显示，按当前摆位试算。试摆不会保存，应用时会把原件移入 Storage。${tab === 'master' ? '双桌或双椅只试换左边一件。' : ''}</p>` : ''}
    ${grouped.has('衣柜') ? `<button class="closet-entry" data-a="products:wardrobe.${tab}"><b>推拉衣柜 · 宽 120 cm</b><span>深 50–56.9 cm · RM450 起 →</span></button>` : ''}
    ${grouped.has('床架') ? `<div class="pad-entry"><span>床架单价不含床垫</span>${tab === 'second' ? '<button data-a="products:mattress.second.calista">RM1,000 内 · 双抽屉床 + 床垫</button>' : ''}<button data-a="products:${padTab}">为现有床架选床垫 →</button></div>` : ''}
    ${sections}
    <p class="shop-note">马来西亚参考价 · 2026-12-29 · 除另标含运估价外，均未含运费及安装。起价可能对应其他规格，请在商品页核对所选款式、库存和结账价。3D 外观为示意，购买前请实测净空、柜门、通风及水电位置。</p>
    </div>`
}
export function previewBar(trial, editing, esc, room) {
  if (trial.mattress) return mattressStrip(trial, editing, esc)
  const first = trial.trials[0]
  if (first.product.closet) return wardrobeStrip(trial, editing, esc, price)
  const multiple = trial.trials.length > 1
  const clearance = trial.trials.find((t) => t.room === room && (t.warning || t.note))
  const title = multiple
    ? room === 'yard' && trial.trials.some((t) => t.room === 'yard' && t.warning)
      ? '试摆 · 烘干机取衣时需关房门'
      : clearance
        ? '试摆 · ' + (clearance.warning || clearance.note)
        : '试摆 5 件 · ' + money(total)
    : first.product.name + ' · ' + price(first.product)
  const sub = multiple
    ? '<div class="preview-rooms">' +
      Object.entries({ all: '全屋', living: '客厅', kitchen: '厨房', yard: '洗衣区' })
        .map(
          ([key, label]) => `<button data-a="room:${key}" aria-pressed="${room === key}">${label}</button>`,
        )
        .join('') +
      '</div>'
    : '<small>仅试摆 · ' +
      esc(first.warning || first.note || first.product.size.join(' × ') + ' cm') +
      '</small>'
  return `<div><strong>${esc(title)}</strong>${sub}</div><div class="preview-actions">
    <button data-a="backProducts">返回清单</button>${multiple ? '' : liftButton(first.piece, trial.items)}
    <button data-a="stopProduct">退出试摆</button>
    ${editing ? '<button class="try" data-a="applyProduct">应用并保存</button>' : '<button class="try" data-a="editMode">进入 Edit</button>'}</div>`
}
