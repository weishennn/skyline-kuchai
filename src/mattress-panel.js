import {
  bedrooms,
  frames,
  bedInfo,
  currentBed,
  pairing,
  surfaceHeight,
  tryPad,
  storageGap,
  deliveredPair,
  budgetLimit,
} from './bed-pairing.js'
import { drawerCheck, drawerNotice } from './drawer-bed.js'
import { padProduct } from './mattress-products.js'
import { imperial } from './units.js'
import { priceOf } from './catalogue-my.js'

const money = (n) =>
  'RM ' +
  n.toLocaleString('en-MY', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })
export function liftButton(bed, items) {
  const info = bedInfo(bed)
  if (!info?.storage) return ''
  if (info.drawers) {
    const { canOpen } = drawerCheck(bed, items)
    if (!canOpen && !bed.showStorage) return '<button disabled>抽屉受阻</button>'
    return '<button data-a="liftStorage">' + (bed.showStorage ? '收回抽屉' : '拉开抽屉') + '</button>'
  }
  return '<button data-a="liftStorage">' + (bed.showStorage ? '合上床箱' : '掀开床箱') + '</button>'
}
export function padSummary(i) {
  const p = padProduct(i)
  const info = bedInfo(i)
  return p
    ? `${p.name} · ${p.estimated ? '暂估 ' : ''}${p.size.join(' × ')} cm`
    : info?.options.length
      ? `${info.size.join(' × ')} cm · 床垫待选`
      : ''
}

export function mattressPanel(items, room, source, { esc, thumb, link }) {
  if (!Object.hasOwn(bedrooms, room)) room = 'second'
  const current = currentBed(items, room)
  if (!frames.some((p) => p.frame === source)) source = current ? 'current' : 'edda'
  const options = [
    ['current', current ? '现有床架 · ' + current.name : '本房间暂无床架', !current],
    ...frames.map((p) => [p.frame, p.name + ' · ' + money(priceOf(p)) + (p.from ? ' 起' : '')]),
  ]
  const controls = `<div class="pad-options">
    <div class="pad-rooms">${Object.entries(bedrooms)
      .map(
        ([key, name]) =>
          `<button data-a="products:mattress.${key}" aria-label="${name}床垫" aria-pressed="${key === room}">${name}</button>`,
      )
      .join('')}</div>
    <label>搭配床架<select id="pad-frame" data-room="${room}">${options.map(([key, name, disabled]) => `<option value="${key}" ${key === source ? 'selected' : ''} ${disabled ? 'disabled' : ''}>${esc(name)}</option>`).join('')}</select></label></div>`
  const pair = pairing(items, room, source)
  if (!pair?.info?.options.length) return controls + '<p>这张床的外框放不下现有规格。可在上方换床架试算。</p>'
  const { bed, info, trial } = pair
  const { listed, size } = info
  const header = `<div class="pad-fit"><strong>${bedrooms[room]} · 床垫 ${size.join(' × ')} cm</strong>
    <p>外框 ${bed.w} × ${bed.d} cm · ${listed ? link(listed.url, listed.name) : '按模型估算，请实测床架内径。'}
    ${!listed && bed.d < 200 ? '外长不足 200 cm，按马来西亚 Queen 试算。' : ''}
    ${listed?.frame === 'malm' ? '上掀机构限重 50 kg。' : ''}
    ${info.drawers ? '外框高 30 cm，床板下沉 3.5 cm。' : info.divan ? '床底高 ' + info.base + ' cm，睡面不含枕头。' : '睡面按模型床板高度估算。'}</p>
    ${info.drawers ? `<p>两只可移动抽屉，各 94 × 46 × 12 cm。下单前确认床框内径和 10 cm 板缝能否承托所选床垫。</p>` : info.storage ? `<p>${listed ? esc(listed.note) : '上掀储物床'} 开合为示意，须复核五金及净空。</p>` : ''}
    ${trial.tuck ? `<p class="pad-warning">原位撞椅子 ${trial.overlap} cm。此组合会将椅子朝桌下推 ${trial.tuck} cm，其他家具不动。</p>` : ''}
    ${info.storage && !trial.reason ? `<p class="pad-warning">${storageGap(bed, trial.items)}${info.drawers ? drawerNotice(drawerCheck(bed, trial.items)) : ''}</p>` : ''}
    ${trial.reason ? '<p class="pad-warning">这张床架在原位放不下 · ' + esc(trial.reason) + '</p>' : pair.replace ? '<p>应用组合时会把原床移至 Storage。试摆不会改动家庭布局。</p>' : '<p>只换床垫，保留床架、商品链接和摆位。</p>'}</div>`
  const withinBudget = listed?.frame === 'calista'
  const optionsForBed = [...info.options].sort((a, b) => a.price - b.price)
  const cards = optionsForBed.map((p) => {
    const id =
      'pad.' + room + '.' + source + '.' + p.code + (trial.tuck ? '.' + Math.round(trial.tuck * 10) : '')
    const result = tryPad(items, id, true)
    const img = result.bed && thumb(bed.key, result.bed)
    const total = listed ? money(priceOf(listed) + p.price) + (listed.from ? ' 起' : '') : ''
    const cost = deliveredPair(listed, p)
    return `<article class="offer"><div class="offer-info">
      ${img ? `<img width="87" height="87" alt="" src="${img}">` : ''}
      <div><small>${bed.mattress === p.code ? '已选 · ' : ''}厚 ${p.size[2]} cm · 睡面约 ${surfaceHeight(bed, p)} cm</small>
      <h4>${esc(p.name)}</h4><strong>${money(p.price)}</strong>
      <div class="offer-size">${p.estimated ? '暂估 ' : ''}${p.size.join(' × ')} cm<br>${imperial(p.size)}</div></div>
      </div><p>${esc(p.note)}</p>
      <div class="offer-fit">${cost ? `<div class="pair-cost"><span>床架 + 床垫 <b>${money(cost.items)}</b></span><span>两件运费约 ${money(cost.delivery)}</span><strong>送到约 ${money(cost.total)}</strong><span>另余 ${money(cost.left)} 可用于安装</span></div>` : total ? '床架 + 床垫 · ' + total : '保留现有床架 · 只计床垫费用'}</div>
      <div class="offer-actions">${link(p.url, '床垫链接')}<button class="try" data-a="tryProduct:${id}" ${result.reason ? 'disabled' : ''}>${result.reason ? '位置冲突' : trial.tuck ? '连椅子试摆' : pair.replace ? '试摆组合' : '试铺床垫'}</button></div></article>`
  })
  const grid = (entries) => '<div class="offer-grid">' + entries.join('') + '</div>'
  if (!withinBudget) {
    const shortcut =
      room === 'second' && source === 'current'
        ? '<div class="pad-entry"><span>Queen 双抽屉床 + 床垫</span><button data-a="products:mattress.second.calista">看 RM1,000 内组合 →</button></div>'
        : ''
    return controls + shortcut + header + grid(cards)
  }
  const fits = (_, j) => deliveredPair(listed, optionsForBed[j])?.left >= 0
  const others = cards.filter((v, j) => !fits(v, j))
  return (
    controls +
    header +
    `<div class="budget-head"><h3>${money(budgetLimit)} 内 · 床架和床垫</h3>
    <p>床架 ${money(priceOf(listed))} · ${link('https://www.furnituredirect.com.my/shipping-policy/', '巴生谷运费')}按 15% 计。床垫按各商家显示运费估算，未含安装，上门费用以地址和结账页为准。</p></div>` +
    grid(cards.filter(fits)) +
    (others.length
      ? '<details class="more-pads"><summary>查看其他床垫 · 超出预算或运费待确认</summary>' +
        grid(others) +
        '</details>'
      : '')
  )
}

export function savedPad(i, { esc, thumb, link, roomName }) {
  const p = padProduct(i)
  const img = thumb(i.key, { ...i, showMattress: true })
  return `<article class="offer"><div class="offer-info">
  ${img ? `<img width="87" height="87" alt="" src="${img}">` : ''}
  <div><small>${esc(bedrooms[i.room] || roomName(i.room))} · 床垫${i.parked ? ' · Storage' : i.hidden ? ' · 已隐藏' : ''}</small>
  <h4>${esc(p.name)}</h4><strong>${money(p.price)}</strong>
  <div class="offer-size">${p.estimated ? '暂估 ' : ''}${p.size.join(' × ')} cm<br>${imperial(p.size)}</div></div></div>
  <div class="offer-actions">${link(p.url, '床垫链接')}</div></article>`
}
export function mattressStrip(trial, editing, esc) {
  const p = trial.mattress,
    show = trial.bed.showMattress
  const budget = trial.total ? '合计 ' + money(trial.total) + (trial.from ? ' 起' : '') : money(p.price)
  const info = bedInfo(trial.bed),
    cost = deliveredPair(info.listed, p)
  const check = info.drawers && drawerCheck(trial.bed, trial.items)
  const label = cost ? '含运约 ' + money(cost.total) : budget
  const opened = check
    ? '拉出后余 ' + check.remaining + ' cm' + (check.door ? ' · ' + check.door + '抽屉挡门' : '')
    : '上掀示意'
  return `<div><strong>${esc(p.name)} · ${label}</strong><small>${trial.tuck ? '椅子前移 ' + trial.tuck + ' cm · ' : ''}${trial.bed.showStorage ? opened : (p.estimated ? '长宽暂估 · ' : '') + '厚 ' + p.size[2] + ' cm'} · 睡面约 ${surfaceHeight(trial.bed, p)} cm</small></div>
 <div class="preview-actions"><button data-a="backProducts">返回清单</button>${liftButton(trial.bed, trial.items)}<button data-a="bedding">${show ? '铺上被子' : '查看床垫'}</button><button data-a="stopProduct">退出</button>
 ${editing ? '<button class="try" data-a="applyProduct">应用并保存</button>' : '<button class="try" data-a="editMode">进入 Edit</button>'}</div>`
}
