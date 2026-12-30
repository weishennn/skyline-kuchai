import { products } from './catalogue-my.js'
import { bedrooms } from './bed-pairing.js'

export function wardrobeId(room, model) {
  const index = products.findIndex((p) => p.closet && p.closet === model && p.rooms.includes(room))
  return index >= 0 ? room + '-' + index : ''
}

const filters = [
  ['all', '全部 120'],
  ['50', '深 50'],
  ['55', '深 55'],
  ['569', '深 56.9'],
  ['other', '其他宽度'],
]
export function wardrobePanel(room, filter, render) {
  if (!filters.some(([id]) => id === filter)) filter = 'all'
  const choices = products.filter(
    (p) =>
      p.kind === '衣柜' &&
      p.rooms.includes(room) &&
      (filter === 'other'
        ? !p.closet
        : p.closet && (filter === 'all' || p.size[1] === (filter === '569' ? 56.9 : Number(filter)))),
  )
  const tabs = Object.entries(bedrooms)
    .map(
      ([key, label]) =>
        `<button data-a="products:wardrobe.${key}.${filter}" aria-pressed="${key === room}">${label}</button>`,
    )
    .join('')
  const depths = filters
    .map(
      ([key, label]) =>
        `<button data-a="products:wardrobe.${room}.${key}" aria-pressed="${key === filter}">${label}</button>`,
    )
    .join('')
  return `<div class="closet-heading"><h3>${filter === 'other' ? '其他宽度' : '120 cm 宽 · 深 50 cm 起'}</h3><div class="pad-rooms">${tabs}</div></div>
    <div class="closet-depths">${depths}</div>
    <p>${room === 'second' && filter !== 'other' ? '试摆优先放在左墙靠窗端，其他家具保持不动。' : ''}尺寸为宽 × 深 × 高。柜内分隔仅供示意，外深含门板及轨道，请先确认挂衣净深。试摆不会自动保存。</p>
    <div class="offer-grid">${render(choices)}</div>`
}

export function wardrobeStrip(trial, editing, esc, price) {
  const first = trial.trials[0]
  const p = first.product,
    position = first.piece.slideOpen || 0,
    drawers = first.fit?.drawers
  const drawerButton = !trial.drawerBed
    ? ''
    : `<button data-a="closetDrawers" ${!drawers?.canOpen ? 'disabled' : ''}>${!drawers?.canOpen ? '抽屉受阻' : trial.drawerBed.showStorage ? '收床抽屉' : '拉床抽屉'}</button>`
  const note = trial.drawerBed?.showStorage
    ? '拉出后余 ' + drawers.remaining + ' cm' + (drawers.door ? ' · ' + drawers.door + '抽屉挡门' : '')
    : first.fit
      ? first.fit.summary + (first.fit.issue ? ' · ' + first.fit.issue : '')
      : first.warning || first.note
  return `<div class="closet-info"><strong>${esc(p.name)} · ${price(p)}</strong><small>${esc(note)}</small></div>
    <div class="preview-actions closet-actions"><button data-a="backProducts">清单</button>
    <button data-a="slideDoor">${position === 0 ? '滑开柜门' : position === 1 ? '开另一侧' : '关柜门'}</button>${drawerButton}
    <button data-a="stopProduct">退出</button>
    ${editing ? '<button class="try" data-a="applyProduct">应用并保存</button>' : '<button class="try" data-a="editMode">进入 Edit</button>'}</div>`
}
