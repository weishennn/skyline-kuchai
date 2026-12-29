// Only presentation state lives here. Furniture and wall geometry never depend on viewport size.
const shortQuery = '(max-width: 1000px) and (max-height: 540px) and (orientation: landscape)'
const media = (query) => globalThis.matchMedia?.(query) ?? { matches: false }
export const shortLandscape = media(shortQuery)
export const phone = media('(max-width: 760px), ' + shortQuery)

export function pinchPair(touches) {
  if (touches.size !== 2) return null
  const [a, b] = touches.values()
  return {
    mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    span: Math.max(8, Math.hypot(a[0] - b[0], a[1] - b[1])),
  }
}

export function nextPanel(panel, dy) {
  const sizes = ['peek', 'dock', 'full']
  if (Math.abs(dy) < 14) return panel === 'full' ? 'dock' : 'full'
  const delta = Math.abs(dy) > 145 ? 2 : 1
  return sizes[Math.max(0, Math.min(2, sizes.indexOf(panel) - Math.sign(dy) * delta))]
}

export function createTray({ closePop }) {
  const tray = document.querySelector('#tray')
  const grip = document.querySelector('#grip')
  const toggle = document.querySelector('#trayToggle')
  let panel = innerHeight < 700 && !shortLandscape.matches ? 'peek' : 'dock'
  let pressed = null,
    selected = null
  function set(size) {
    panel = size
    tray.dataset.panel = size
    const open = size === 'full'
    for (const button of [grip, toggle]) {
      const label = open ? 'Collapse furniture panel' : 'Expand furniture panel'
      button.title = label
      button.setAttribute('aria-expanded', open)
      button.setAttribute('aria-label', label)
    }
  }
  set(panel)
  const flip = () => set(nextPanel(panel, 0))
  toggle.onclick = flip
  grip.onpointerdown = (e) => {
    if (e.button !== 0 || pressed) return
    grip.setPointerCapture(e.pointerId)
    pressed = { id: e.pointerId, y: e.clientY }
  }
  grip.onpointermove = (e) => {
    if (e.pointerId !== pressed?.id) return
    const dy = e.clientY - pressed.y
    grip.style.setProperty('--pull', Math.min(7, Math.max(-7, dy / 6)) + 'px')
  }
  const release = () => {
    pressed = null
    grip.style.removeProperty('--pull')
  }
  grip.onpointercancel = grip.onlostpointercapture = release
  grip.onpointerup = (e) => {
    if (e.pointerId !== pressed?.id) return
    const dy = e.clientY - pressed.y
    release()
    set(nextPanel(panel, dy))
  }
  grip.onclick = (e) => {
    if (!e.detail) flip()
  }
  grip.onkeydown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      set(nextPanel(panel, e.key === 'ArrowUp' ? -30 : 30))
    }
  }
  tray.addEventListener('focusin', (e) => {
    if (phone.matches && e.target.matches('input,textarea,select')) set('full')
  })
  const keyboard = window.visualViewport
  function fitKeyboard() {
    const inField = document.activeElement?.matches('input,textarea,select')
    const compact =
      phone.matches && inField && keyboard && innerHeight - keyboard.height > 100 && keyboard.scale === 1
    document.body.classList.toggle('typing', !!compact)
    if (compact) {
      document.documentElement.style.setProperty('--visible-height', Math.round(keyboard.height) + 'px')
      document.documentElement.style.setProperty('--visible-top', Math.round(keyboard.offsetTop) + 'px')
      document.activeElement.scrollIntoView({ block: 'nearest' })
    }
  }
  keyboard?.addEventListener('resize', fitKeyboard)
  document.addEventListener('focusout', () => requestAnimationFrame(fitKeyboard))
  window.addEventListener('resize', closePop)
  return {
    sync(id) {
      if (id && id !== selected && panel === 'peek') set('dock')
      if (!id && selected && panel === 'full') set('dock')
      selected = id
    },
    browse() {
      if (panel === 'full' || selected) set('dock')
    },
    openTab(same) {
      if (panel === 'peek') set('dock')
      else if (same && panel === 'dock') set('full')
    },
    minimize() {
      set('peek')
    },
  }
}
