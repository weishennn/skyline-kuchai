import { box, doors, round, rects } from './plan.js'
import { entryGap, deskCutCm } from './desk-corner.js'
import { isAC } from './placement.js'
import { designItem, joineryRun } from './room-design.js'

const [west, north, , south] = rects('second')[0]
const [hinge, doorZ, sweep] = doors.find((d) => d[4] === 'second')
const leftRun = (i) => i && i.r === 90 && Math.abs(box(i)[0] - west) < 0.15

export function bedsideStudy(items) {
  const ac = items.find((i) => isAC(i) && i.room === 'second' && !i.hidden)
  const get = (k) => designItem(items, k)
  const robe = get('entryRobe') || get('lowRobe'),
    head = get('head'),
    loft = get('loft'),
    desk = get('entryDesk') || get('angled')
  const gap = entryGap(robe, desk)
  const plain = gap === null ? null : entryGap(robe, { ...desk, detail: '' })
  const alongside =
    leftRun(robe) || (get('entryRobe') && robe.r === 0 && Math.abs(box(robe)[0] - west) < 0.15)
  const doorGap = alongside && box(robe)[2] >= hinge ? round(doorZ - box(robe)[3] - sweep) : null
  const acAbove = leftRun(ac) && alongside && box(ac)[3] > box(robe)[1] && box(ac)[1] < box(robe)[3]
  const height = acAbove ? round(ac.y - robe.y - robe.h) : null
  const lateral = leftRun(ac) && leftRun(loft) ? round(box(ac)[1] - box(loft)[3]) : null
  return { ac, head, robe, loft, desk, gap, plain, doorGap, height, lateral }
}
export function elevation(items) {
  const { ac, head, robe, loft, desk, gap, plain, doorGap, height, lateral } = bedsideStudy(items)
  const cutCm = desk ? deskCutCm(desk) : 0
  const shape = (i, c, label) => {
    if (!leftRun(i)) return ''
    const x = south - box(i)[3],
      y = 270 - i.y - i.h,
      w = i.w,
      h = i.h
    const rail =
      i === ac
        ? `<path d="M${x + 4} ${y + h - 4}h${Math.max(w - 8, 0)}" stroke="#324e54" stroke-width="2"/>`
        : `<path d="M${x + w / 2} ${y}v${h}" stroke="#685540" opacity=".58"/>`
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.3" fill="${c}" stroke="#74685a"/>${rail}
      <text x="${x + w / 2}" y="${y + h / 2 + 4}" stroke="${c}" stroke-width="4" paint-order="stroke" text-anchor="middle">${label}</text>`
  }
  const arrow = (x, y, w, h) =>
    `<path d="M${x} ${y}l${w} ${h}m-3 -3l6 6m${-w - 6} ${-h - 6}l6 6" stroke="#986341" fill="none"/>`
  const run = joineryRun(items)
  const infill = (a, b, h, k, c, label = '') =>
    `<rect x="${a}" y="${270 - k}" width="${b - a}" height="${k - h}" fill="${c}" stroke="#896746"/><text x="${(a + b) / 2}" y="${270 - (k + h) / 2 + 4}" text-anchor="middle">${label}</text>`
  const join = [
    run.portal ? infill(0, 90, 152, 270, '#d3b899') : '',
    run.seam ? infill(south - box(robe)[1], south - box(head)[3], robe.y, robe.y + robe.h, '#b18a66') : '',
    run.cap ? infill(south - run.stop, south - box(loft)[3], loft.y, robe.h + robe.y, '#c6a47d') : '',
    run.filler ? infill(south - box(head)[1], south - run.start, head.y, head.y + head.h, '#bd986e') : '',
    run.niche
      ? infill(south - run.stop, south - run.start, head.y + head.h, loft.y, '#f3dfb9', '通长灯带层架')
      : '',
  ].join('')
  const wall = `<svg viewBox="-6 -6 332 295" role="img" aria-label="面向左墙的立面图，左边靠房门，右边靠窗" font-size="12" font-weight="600" fill="#373630"><rect x="0" y="0" width="320" height="270" fill="#f8f5ee" stroke="#a89c88"/>
    ${join}<path d="M0 270V59H86V270Z" fill="#e2ded5" stroke="#938575" stroke-dasharray="5 3"/><text x="43" y="156" text-anchor="middle">门扇预留</text>
    ${shape(head, '#dbbf9d', '床头收纳')}${shape(loft, '#e7d6bc', '床头吊柜')}${shape(robe, '#d5b690', '衣柜')}${shape(ac, '#c3dcdc', '冷气')}
    ${height > 0 ? arrow(south - box(robe)[3] + 11, 270 - ac.y, 0, height) : ''}
    ${lateral > 0 ? arrow(south - box(ac)[1], 270 - ac.y - ac.h / 2, lateral, 0) : ''}
    <text x="2" y="285">房门</text><text x="318" y="285" text-anchor="end">窗边</text></svg>`
  const text = [
    leftRun(ac) ? '冷气中心距窗墙 ' + round(ac.z - north) + ' cm（暂估）' : '',
    height !== null ? '柜顶到冷气底 ' + height + ' cm' : '',
    lateral !== null && lateral >= 0 ? '吊柜侧边距冷气 ' + lateral + ' cm' : '',
    doorGap !== null ? '衣柜距开门范围 ' + doorGap + ' cm' : '',
  ]
    .filter(Boolean)
    .join(' · ')
  const offset =
    desk && desk.r === 180 && Math.abs(box(desk)[3] - south) < 0.15
      ? round(box(desk)[0] - hinge - sweep)
      : null
  return `<div class="cab-elevation"><h3>左墙立面 <small>${run.seam && run.niche ? '一体式床头衣柜' : '床头与冷气'}</small></h3>
      ${[ac, head, robe, loft].some(leftRun) ? wall : ''}
      <p>${text}</p>${run.portal ? '<p>床头、衣柜、书桌通过同色侧板、门套和门顶饰板相连。门洞上方不设储物柜。</p>' : ''}
      ${height !== null ? '<p>柜体在出风口下方。净距按模型估算，请核对实际机型的向下送风、排水与拆洗空间。</p>' : ''}
      ${
        gap === null
          ? ''
          : `<h3>门边书桌</h3><p>衣柜到桌角的最短距离</p><div class="corner-read"><span>直角 <b>${plain} cm</b></span><span>斜切 <b>${gap} cm</b></span></div>
      <p>桌角两边各切 ${round((cutCm * desk.w) / 160)} × ${round((cutCm * desk.d) / 60)} cm。${offset === null ? '' : '桌边与门扇的横向预留 ' + offset + ' cm。'}家具移动时仍按桌面外框检查碰撞。</p>`
      }
    </div>`
}
