import { studies, studyItems, studyShopping, chairBedGap } from './middle.js'
import { lengthLabel } from './units.js'
import { rooms } from './plan.js'

// Use the same cm coordinates as the editable scene. The door arc shows
// the full reserved opening, including both jambs.
function floor(id) {
  const parts = studyItems(id)
  const [left, top] = rooms.second[2][0]
  const piece = (i, shape) =>
    `<g transform="translate(${i.x - left} ${i.z - top}) rotate(${-i.r})">${shape}</g>`
  const [bed, desk, chair, cup] = parts
  const box = (x, z, w, d, r, c, stroke = 'none') =>
    `<rect x="${x - w / 2}" y="${z - d / 2}" width="${w}" height="${d}" rx="${r}" fill="${c}" stroke="${stroke}"/>`
  const label = (name, measure, color = '#343a36') =>
    `<g fill="${color}" text-anchor="middle" font-size="11"><text y="-1" font-size="12" font-weight="700">${name}</text><text y="13">${measure}</text></g>`
  const hinged = cup.detail.startsWith('Hinged')
  const door = (x, end, sign) =>
    `<path d="M${x} ${cup.d / 2} v${end} a${end} ${end} 0 0 ${sign === 1 ? 0 : 1} ${end * sign} -${end}" fill="none" stroke="#a77345" stroke-dasharray="3 2"/>`
  const split = id === 'tall' ? 25 : cup.w / 2
  return `<svg class="room-diagram" viewBox="-24 -35 308 389" role="img" aria-label="中房平面图，窗在上方，左下为内开门，尺寸单位厘米">
  <defs><pattern id="plank" width="32" height="124" patternUnits="userSpaceOnUse"><rect width="32" height="124" fill="#efe5d6"/><path d="M0 0V124M16 0V124M0 35H16M16 108H32" stroke="#e2d2bc" stroke-width=".8"/></pattern></defs>
  <path d="M0 -16H260M0 -20V-12M260 -20V-12" stroke="#828981"/>
  ${box(130, -16, 64, 18, 4, '#f8f7f4')}
  <text x="130" y="-12" font-size="11" text-anchor="middle" fill="#4a534e">260 cm</text>
  <rect width="260" height="320" fill="url(#plank)"/>
  <path d="M8 320H0V0H260V320H94" stroke="#494b45" stroke-width="7" fill="none"/>
  <path d="M108 0H250" stroke="#a6ced4" stroke-width="7"/><path d="M108 0H250" stroke="white" stroke-width="2"/>
  <text x="279" y="160" transform="rotate(-90 279 160)" font-size="11" fill="#49524a" text-anchor="middle">320 cm</text>
  <g fill="#626b63" font-size="10" text-anchor="middle"><text x="51" y="341">入口 86</text><text x="178" y="341">蓝线为窗 · 单位 cm</text></g>
  <path d="M8 320V234A86 86 0 0 1 94 320" stroke="#b56d41" stroke-dasharray="4 3" fill="#dfaf782f"/>
  <path d="M8 320V234" stroke="#be8158" stroke-width="3.8"/>
  ${piece(bed, box(0, 0, bed.w, bed.d, 3, '#725543') + box(0, 0, bed.w - 5, bed.d - 6, 4, '#f8f6f1') + [-1, 1].map((s) => box(36 * s, -bed.d / 2 + 26, 62, 34, 6, '#ded8ce', '#cbc0b0')).join('') + box(0, 22, bed.w - 4, bed.d - 50, 5, '#abbdaf') + box(0, -bed.d / 2 + 57, bed.w - 4, 14, 3, '#8d9f93'))}
  <g transform="translate(${bed.x - left} ${bed.z - top + 19})">${label('Queen', bed.w + ' × ' + bed.d)}</g>
  ${piece(cup, box(0, 0, cup.w, cup.d, 2, '#d4b083', '#ae875c') + box(0, cup.d / 2 - 3, cup.w - 2, 3, 1, '#966d48') + (hinged ? door(-cup.w / 2, split, 1) + door(cup.w / 2, cup.w - split, -1) : box(-cup.w / 4, cup.d / 2 - 5, cup.w / 2, 2, 1, '#fff9ef')) + `<g transform="rotate(${cup.r === 180 ? 180 : 0})">${label(hinged ? '平开柜' : '推拉柜', cup.w + ' × ' + cup.d)}</g>`)}
  ${piece(desk, box(0, 0, 160, 60, 2, '#3e4245') + box(0, -21, 102, 4, 1, '#1d1e20') + box(0, -24, 100, 1.5, 0, '#778286') + '<g transform="translate(' + (id === 'work' ? -36 : 34) + ' 0)">' + label('电动桌', '160 × 60', '#fff') + '</g>')}
  ${piece(chair, `<circle r="32.75" stroke="#363f3d" stroke-dasharray="3 2" fill="#302e291a"/>` + box(0, 0, 47, 43, 8, '#303235') + box(0, 0, 36, 33, 6, '#525454') + box(0, -18, 44, 9, 4, '#202529'))}
  </svg>`
}

export function studyPanel(id, preview, canApply, items = [], editing = true) {
  const chosen = studies[id]
  const gap = chairBedGap(items)
  const comparison =
    gap === null
      ? ''
      : '<div class="study-live">' +
        (preview ? '当前试摆' : '当前布局') +
        ' · 椅脚后缘到床 <b>' +
        lengthLabel(gap) +
        '</b></div>'
  const tabs = Object.entries(studies)
    .map(([key, opt]) => `<button data-a="ideas:${key}" aria-pressed="${key === id}">${opt.tab}</button>`)
    .join('')
  return `<section class="study" lang="zh-Hans">
    <div class="study-tabs">${tabs}</div>
    ${comparison}
    <div class="study-choices"><button data-a="products:wardrobe.second">衣柜 · 120 cm 宽，50 cm 深起 →</button><button data-a="products:mattress.second.calista">RM1,000 内 · 比较双抽屉床和床垫 →</button><button data-a="products:mattress.second.customlift">试配上掀床</button></div>
    <div class="study-preview">
      ${floor(id)}
      <div class="study-story">
        <div class="study-number">${chosen.metric[0]} <span>${chosen.metric[1]}</span></div>
        <h3>${chosen.title}</h3><p>${chosen.note}</p>
        <p class="study-watch">${chosen.check}</p>
        <div class="study-choices">
        <a class="try-room" href="?room=second&amp;preview=second-${id}" target="_blank" rel="noopener noreferrer">3D 试摆 ↗</a>
        ${
          preview
            ? `<a href="?room=second&amp;ideas=${id}">回家庭版</a>`
            : !editing
              ? '<button data-a="editMode">进入编辑模式</button>'
              : canApply
                ? `<button data-a="confirmStudy:${id}">采用此方案</button>`
                : ''
        }
        </div>
        <small>${preview ? '试摆仅保存在本机。' : !editing ? '查看模式不会改变布局。切换到编辑模式可继续比较。' : canApply ? '试摆不改变家人布局。采用前会再确认。' : '仅预览。需要原有的四件家具和无冲突的空间才能套用。'}</small>
      </div>
    </div>
    ${studyShopping(id)}
  </section>`
}
