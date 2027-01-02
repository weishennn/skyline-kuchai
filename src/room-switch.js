import { box, round } from './plan.js'
import {
  fanStudy,
  drawerStudy,
  carpentryDefault,
  designItem,
  west,
  fromSwitch,
  designParam,
} from './room-design.js'
import { elevation } from './bedside-study.js'
import { roomDiagram } from './joinery-plan.js'
import { compareBedrooms } from './room-compare.js'
import { imperial } from './units.js'

const button = (key, label, on, kind = '') =>
  `<button type="button" class="${kind}" data-join="${key}" ${on == null ? '' : 'aria-pressed="' + on + '"'}>${label}</button>`
const gap = (n) => (n < 0 ? '重叠 ' + -n + ' cm' : n === 0 ? '刚好相切' : '余 ' + n + ' cm')
const parts = { robe: '床边顶柜', bridge: '书桌吊柜', loft: '床头吊柜' }
const v2Choices = { mixed: '书桌吊柜平开', slide: '书桌吊柜推拉' }
const choices = { mixed: '衣柜推拉 · 吊柜平开', hinge: '顶柜全平开', slide: '顶柜全推拉' }
const labels = { across: '离左墙', along: '离窗墙' }
const presets = [32, 36, 42, 48, 52, 56]
const fanIcon =
  '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="currentColor"><circle cx="12" cy="12" r="2"/><path id="rotor" d="M10.6 8.8C10 6 8.7 4.2 10 2.7C11.7 .6 16 1.6 16 4.2C16 6 14.1 8.3 13 9Z"/><use href="#rotor" transform="rotate(120 12 12)"/><use href="#rotor" transform="rotate(240 12 12)"/></svg>'

export function roomSwitch(state, view, { select, refresh, blocked = () => false, toast }) {
  const bar = document.createElement('div')
  bar.id = 'bedroom-switch'
  bar.hidden = true
  bar.className = 'float'
  bar.setAttribute('role', 'group')
  bar.setAttribute('aria-label', '中房布局')
  document.querySelector('#workspace').append(bar)
  const panel = document.createElement('dialog')
  panel.id = 'joinery-review'
  panel.setAttribute('aria-labelledby', 'fit-title')
  document.body.append(panel)
  const comparison = document.createElement('dialog')
  comparison.id = 'room-comparison'
  comparison.setAttribute('aria-labelledby', 'comparison-title')
  document.body.append(comparison)
  function compare() {
    if (blocked() || state.room !== 'second') return
    comparison.innerHTML =
      '<div class="join-head"><h2 id="comparison-title">中房 · 装修对比</h2>' +
      button('closeCompare', '关闭') +
      '</div>' +
      compareBedrooms(state) +
      '<div class="join-bottom">' +
      button('fitted', '看装修 1.0') +
      button('v2', '看装修 2.0', null, 'join-go') +
      '</div>'
    comparison.showModal()
    comparison.scrollTop = 0
  }
  comparison.addEventListener('click', (event) => {
    const key = event.target.closest('button[data-join]')?.dataset.join
    if (!key && event.target !== comparison) return
    event.stopPropagation()
    comparison.close()
    if (key === 'v2' || key === 'fitted') choose(fromSwitch(key))
  })
  const q = (s) => panel.querySelector(s)
  function update() {
    const active = state.renovated,
      c = state.cabinet
    const hidden = state.room !== 'second' || state.mode === 'walk' || blocked()
    document.body.classList.toggle('room-choice', !hidden)
    document.body.classList.toggle('with-headboard', !hidden && active === 'v2')
    bar.hidden = hidden
    if (hidden) return
    const text =
      button('base', '原布局', !active) +
      button('fitted', '装修 1.0', active === true) +
      button('v2', '装修 2.0', active === 'v2') +
      button('compare', '对比', null, 'join-compare') +
      (active
        ? '<i></i>' +
          (active === 'v2' ? button('camera', c.deskView ? '看床头' : '看书桌') : '') +
          button('doors', c.opened === 1 ? '开另一边' : c.opened === 2 ? '关柜门' : '开柜门') +
          button(
            'study',
            fanIcon + (active === 'v2' ? '<span>尺寸与净距</span>' : '<span>风扇和尺寸</span>'),
            null,
            'join-study',
          ) +
          (c.fan || c.tray ? button('clear', '收起', null, 'join-off') : '')
        : '')
    if (bar.dataset.key !== text) {
      bar.dataset.key = text
      bar.innerHTML = text
    }
  }
  function address(fitted) {
    if (!/^https?:$/.test(location.protocol)) return
    const u = new URL(location.href)
    if (u.searchParams.has('preview')) return
    for (const key of ['walk', 'clean', 'shop', 'model', 'inspect', 'ideas', 'frame', 'show', 'angle'])
      u.searchParams.delete(key)
    u.searchParams.set('room', 'second')
    if (fitted) u.searchParams.set('layout', designParam(fitted))
    else u.searchParams.delete('layout')
    window.history.replaceState(null, '', u.href)
  }
  function choose(fitted) {
    if (blocked()) return toast('请先完成或取消当前修改')
    select(fitted)
    address(fitted)
  }
  function paint() {
    const config = state.cabinet
    const study = fanStudy(state.items, config)
    q('.diagram').innerHTML = roomDiagram(state.items, config)
    for (const key of Object.keys(labels)) q('[data-read="' + key + '"]').textContent = config[key] + ' cm'
    q('.fan-diameter').textContent = '直径 ' + round(2 * study.radius) + ' cm'
    for (const key of Object.keys(state.renovated === 'v2' ? v2Choices : choices))
      q('[data-join="style-' + key + '"]').setAttribute('aria-pressed', String(key === config.doors))
    const lines = Object.entries(study.parts)
      .map(
        ([part, p]) => `<tr>
      <th>${parts[part]}</th>${['slide', 'hinge'].map((mode) => (part === 'loft' && mode === 'hinge' ? '<td>仅推拉</td>' : `<td class="${p[mode] <= 0 ? 'hit' : ''} ${(mode === 'slide') === p.slider ? 'marked' : ''}">${gap(p[mode])}</td>`)).join('')}</tr>`,
      )
      .join('')
    q('.sweep-read').innerHTML =
      `<table><thead><tr><th>扇叶净距</th><th>推拉</th><th>平开至 90°</th></tr></thead><tbody>${lines}</tbody></table>`
    const hits = Object.entries(study.parts)
      .filter(([, p]) => p.clear <= 0)
      .map(([k]) => parts[k])
    if (study.acGap !== null && study.acGap <= 0) hits.push('冷气')
    if (study.wall <= 0) hits.push('墙面')
    const result = q('.fit-summary')
    result.classList.toggle('warning', !!hits.length)
    result.textContent = hits.length
      ? '按所选开法，' + hits.join('、') + '会碰到扇叶范围。'
      : '所选柜门与扇叶投影无交叠，安装仍需核对净距。'
    q('.wall-gap').textContent =
      '扇尖至最近墙面' +
      gap(study.wall) +
      (study.acGap === null ? '' : '，至冷气机身' + gap(study.acGap)) +
      '。'
  }
  const dimensions = () => {
    const a = designItem(state.items, 'robe') || designItem(state.items, 'lowRobe'),
      b = designItem(state.items, 'desk') || designItem(state.items, 'angled'),
      d = designItem(state.items, 'bridge')
    const size = (i, label) =>
      i
        ? `<li><b>${label}</b><span>${[i.w, i.d, i.h].map((n) => Math.round(n * 100) / 100).join(' × ')} cm · ${imperial([i.w, i.d, i.h])}</span></li>`
        : ''
    return `<h3>木作尺寸 <small>宽 × 深 × 高</small></h3><ul>${size(designItem(state.items, 'head'), '床头柜') + size(designItem(state.items, 'loft'), '床头吊柜') + size(a, '衣柜') + size(b, '书桌') + size(d, '书桌吊柜')}</ul>
      <p>${d ? '吊柜底离地 ' + round(d.y) + ' cm，顶标高 ' + round(d.y + d.h) + ' cm。' : ''}${b && d ? '桌面至吊柜底 ' + round(d.y - b.y - b.h) + ' cm。' : ''}${b && b.r === 180 && box(b)[3] === 374 ? '桌边距房门最宽开启线 ' + round(box(b)[0] - west - 94) + ' cm。' : ''}</p>`
  }
  function review() {
    if (!state.renovated || blocked()) return
    const c = state.cabinet
    const check = drawerStudy(state.items)
    const v2 = state.renovated === 'v2'
    const tray = check
      ? `<div class="tray-note">
      <b>床下抽屉 · 拉出 ${check.depth} cm</b>
      <p>床头净距 ${check.head.gap} cm，${check.headOK ? '可以拉开' : '抽屉受阻'}。床尾净距 ${check.foot.gap} cm，${check.footOK ? '拉开后余 ' + round(check.foot.gap - check.depth) + ' cm' : '抽屉受阻'}。</p>
      ${v2 ? '<p>2.0 默认朝过道拉出。CALISTA 的活动抽屉可换边，其他床架请先核实。取物时先挪开椅子。</p>' : ''}
      ${check.footOK || check.headOK ? button('tray', check.footOK && check.headOK ? '试拉两格抽屉' : check.headOK ? '试拉床头抽屉' : '试拉床尾抽屉') : ''}</div>`
      : ''
    panel.classList.toggle('review-v2', v2)
    panel.innerHTML = `<div class="join-head"><h2 id="fit-title">${v2 ? '中房 2.0 · 木作与净距' : '中房 · 木作与风扇'}</h2>${button('done', '关闭')}</div>
      <div class="join-grid">
      <div class="join-figure">
        <div class="diagram"></div>
        <p class="legend">虚线圆为扇叶范围，扇形为柜门开启范围。红框标出受阻的床抽屉。</p>
        ${tray}
      </div>
      <div class="join-options">
        ${v2 ? elevation(state.items) + dimensions() : ''}
        <h3>风扇试摆 <small>位置及尺寸为估算</small></h3>
        <div class="join-select"><label>扇叶直径 <select aria-label="扇叶直径" data-fan="diameter">${presets.map((n) => `<option value="${n}" ${n === c.diameter ? 'selected' : ''}>${n} 寸</option>`).join('')}</select></label>
        <span class="fan-diameter"></span>${button('centre', '还原居中')}</div>
        ${Object.entries(labels)
          .map(
            ([k, title]) =>
              `<label class="fan-range">${title}<input type="range" min="40" max="${k === 'across' ? 220 : 280}" value="${c[k]}" step="1" data-fan="${k}"/><output data-read="${k}"></output></label>`,
          )
          .join('')}
        <h3>上层柜门 <small>${v2 ? '床头吊柜和衣柜固定推拉' : '下层衣柜固定推拉'}</small></h3>
        <div class="door-select">${Object.entries(v2 ? v2Choices : choices)
          .map(([k, label]) => button('style-' + k, label, c.doors === k))
          .join('')}</div>
        <div class="sweep-read"></div><p class="fit-summary" aria-live="polite"></p>
        <p>扇叶暂设离地 240 cm。按柜门和扇叶同高算平面扫幅，未扣门厚、把手和安装误差。<span class="wall-gap"></span>以 <a target="_blank" rel="noreferrer" href="https://www.alphamalaysia.com/buying-guide-for-ceiling-fan">Alpha Malaysia 指引</a> 为例，叶尖离墙至少 100 cm，扇叶离地至少 250 cm、离顶至少 30 cm。本模型假设净高 270 cm，无法同时满足。下单前要实测吊点和净高，并按实际型号说明书复核。</p>
        ${v2 ? '' : dimensions()}
        <p>试开、风扇参数和抽屉只在本次预览显示。家具位置和尺寸可在 Edit 分开保存。</p>
      </div></div>
      <div class="join-bottom">${button('hide', '隐藏风扇') + button('see', view.has3d ? '3D 试开柜门' : '平面试开柜门', null, 'join-go')}</div>`
    paint()
    panel.showModal()
    panel.scrollTop = 0
  }
  function resetScene(open, fan, tray, top = false) {
    state.cabinet.opened = open
    state.cabinet.fan = fan
    state.cabinet.tray = tray
    state.selected = null
    state.overhead = top
    if (view.has3d) state.mode = '3d'
    panel.close()
    refresh()
    view.reset()
    view.updateItems()
    update()
  }
  function act(event) {
    const key = event.target.closest('button[data-join]')?.dataset.join
    if (!key) return
    event.stopPropagation()
    if (blocked() && !panel.open) return toast('请先完成或取消当前修改')
    const c = state.cabinet
    if (['base', 'fitted', 'v2'].includes(key)) return choose(fromSwitch(key))
    if (key === 'compare') return compare()
    if (key === 'camera') {
      c.deskView = !c.deskView
      return resetScene(c.opened, c.fan, false)
    }
    if (key === 'done') return panel.close()
    if (key === 'study') return review()
    if (key === 'centre') {
      const def = carpentryDefault()
      for (const k of Object.keys(labels)) {
        q('[data-fan="' + k + '"]').value = def[k]
        c[k] = def[k]
      }
      return paint()
    }
    if (key.startsWith('style-')) {
      c.doors = key.slice(6)
      paint()
      return
    }
    if (key === 'see') return resetScene(1, true, false)
    if (key === 'hide' || key === 'clear') return resetScene(0, false, false)
    if (key === 'tray') return resetScene(0, false, true, true)
    if (key === 'doors') {
      const slide = c.doors !== 'hinge'
      const next = c.opened === 0 ? 1 : c.opened === 1 ? 2 : 0
      resetScene(next, c.fan, false)
      if (!slide && next === 1 && fanStudy(state.items, c).parts.robe?.clear <= 0)
        toast('平开测试 · 顶门扫入扇叶范围')
    }
  }
  panel.addEventListener('input', (e) => {
    const k = e.target.dataset.fan
    if (!Object.hasOwn(labels, k) && k !== 'diameter') return
    state.cabinet[k] = Number(e.target.value)
    paint()
  })
  panel.addEventListener('click', (e) => {
    if (e.target === panel) panel.close()
    else act(e)
  })
  panel.addEventListener('close', () => {
    view.updateItems()
    update()
  })
  bar.addEventListener('click', act)
  return {
    update,
    choose,
    compare,
    review,
    get open() {
      return panel.open || comparison.open
    },
  }
}
