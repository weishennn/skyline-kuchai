import { familyAPI, familyConnection, familyPlan, familySync, familyHome, isFamilyId } from './cloud.js'

const lastKey = 'skyline-kuchai-last-family'
const labels = {
  connecting: ['Connecting', 'Opening the family layout…'],
  saving: ['Saving…', 'Saving changes for everyone…'],
  saved: ['Family · Saved', 'Anyone with the family link can edit. Compatible changes save together.'],
  waiting: ['New edits', 'Finish editing to see the new layout.'],
  conflict: ['Review edits', 'Some changes conflict. Open Save to choose what to keep.'],
  offline: ['Offline', 'Waiting to reconnect. Retrying automatically.'],
  invalid: ['Check link', 'Open the GitHub homepage to sync.'],
  rejected: ['Check layout', 'This edit could not sync. Undo or reduce the layout size.'],
}
const time = (stamp) =>
  new Date(stamp).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  })
const button = () => document.querySelector('header [data-a="save"]')
const fragment = () => location.hash
export function workspace(offline) {
  if (offline || location.protocol === 'file:') return {}
  const url = new URL(location.href)
  let previous
  try {
    const last = localStorage.getItem(lastKey)
    if (isFamilyId(last)) previous = last
  } catch {}
  const connection = familyConnection(url, previous)
  if (connection && !connection.key && url.hash.startsWith('#family=')) {
    url.hash = ''
    url.searchParams.delete('v')
    window.history.replaceState(null, '', url)
  }
  const old = fragment()
  window.addEventListener('hashchange', () => {
    if (fragment() !== old) location.reload()
  })
  const home = url.origin === 'http://127.0.0.1:4173' ? url.origin + '/' : familyHome
  return { connection, home, previous }
}

// Carry over a previously synced family's pending draft. Never import a
// device-only layout into the public plan when its owner visits the homepage.
export function familyCache(storage, storeKey, previous, tab) {
  // A second tab can have its own unsynced edit on this same device.
  try {
    const draft = (tab ?? window.sessionStorage).getItem(storeKey)
    if (draft) return draft
  } catch {}
  const current = storage.getItem(storeKey)
  if (current || !isFamilyId(previous)) return current
  return storage.getItem('skyline-family-' + previous)
}

export function connectFamily({
  connection,
  initial,
  storeKey,
  apply,
  available,
  showDialog,
  toast,
  menu,
  primary,
  esc,
  dialog,
  refreshMenu,
  onStatus,
  shareAddress = (url) => url,
}) {
  let message,
    local = true
  const controller = familySync({
    request: familyAPI(connection),
    initial,
    available,
    apply,
    cache(record) {
      const encoded = JSON.stringify(record)
      try {
        if (record.mutation) sessionStorage.setItem(storeKey, encoded)
        else sessionStorage.removeItem(storeKey)
      } catch {}
      try {
        const old = JSON.parse(localStorage.getItem(storeKey))
        // A second tab polling the server cannot clear this tab's offline draft.
        if (!record.mutation && old?.mutation && old.mutation !== ownDraft) return
        if (!record.mutation && old?.base > record.base) return
        localStorage.setItem(storeKey, encoded)
        ownDraft = record.mutation
        local = true
      } catch {
        local = false
      }
    },
    status({ phase, base, updated, pending }) {
      const previous = message
      const [short, long] = labels[phase]
      const el = button()
      const changed = el.dataset.phase !== phase
      el.dataset.phase = phase
      el.title = short + ' · ' + long
      el.setAttribute('aria-label', short + ' · Family sharing and history')
      el.querySelector('span').textContent = short
      const phone = document.querySelector('#phoneSync')
      phone.textContent = short
      phone.classList.toggle('warn', !['connecting', 'saving', 'saved'].includes(phase))
      onStatus?.()
      message =
        '<div class="family-status"><b>' +
        short +
        '</b><p>' +
        long +
        '</p>' +
        (base ? '<small>Version ' + base + ' · ' + esc(time(updated)) + '</small>' : '') +
        (pending && phase !== 'saving'
          ? '<p>' +
            (local ? 'Your changes are on this device only.' : 'Keep this tab open until it syncs.') +
            '</p>'
          : '') +
        '</div>'
      if (phase === 'saved' && connection.key) {
        try {
          localStorage.setItem(lastKey, connection.key)
        } catch {}
      }
      if (changed && ['conflict', 'offline', 'invalid', 'rejected'].includes(phase)) toast(long)
      if (message !== previous) refreshMenu()
    },
  })
  let ownDraft = initial?.mutation
  function display() {
    const pending = controller.phase === 'conflict'
    return (
      (message || '') +
      (pending ? menu('reviewEdits', 'TriangleAlert', 'Review conflicting edits') : '') +
      (['offline', 'waiting', 'rejected'].includes(controller.phase)
        ? menu(
            'retrySync',
            'RefreshCcw',
            controller.phase === 'waiting' ? 'Load latest family layout' : 'Sync now',
          )
        : '') +
      menu('shareView', 'Eye', 'Copy view-only link') +
      menu('shareFamily', 'Link2', 'Copy family link · Edit') +
      menu('versions', 'RotateCcw', 'Version history') +
      '<hr>'
    )
  }
  async function copy(viewOnly) {
    const url = shareAddress(viewOnly ? connection.viewURL : connection.url)
    try {
      await navigator.clipboard.writeText(url)
      toast(viewOnly ? 'View-only link copied' : 'Family link copied · Anyone with it can edit')
    } catch {
      const title = viewOnly ? 'View-only link' : 'Family link · Edit'
      const hint = viewOnly
        ? 'Friends can view the latest saved layout here.'
        : 'Anyone with this link can edit.'
      showDialog(
        title,
        '<p>' +
          hint +
          ' Copy the full link below.</p><input readonly id="shareURL" aria-label="' +
          title +
          '" value="' +
          esc(url) +
          '">',
      )
      dialog.querySelector('input').select()
    }
  }
  const pause = () => controller.pending || controller.phase === 'waiting'
  async function versions() {
    if (controller.phase === 'conflict') return review()
    if (pause()) return toast('Finish editing and wait for sync first')
    showDialog('Version history', '<p data-loading>Getting the latest versions…</p>')
    try {
      const rows = await controller.versions()
      if (!dialog.open || !dialog.querySelector('[data-loading]')) return
      showDialog(
        'Version history',
        '<p>The last 25 saved layouts are kept. Restoring a layout creates another version for everyone.</p>' +
          (rows.length
            ? rows
                .map(({ revision, updated }) =>
                  menu(
                    'restoreVersion:' + revision,
                    'RotateCcw',
                    'v' + revision + ' · ' + time(updated),
                    revision === controller.revision,
                  ),
                )
                .join('')
            : '<p>No changes yet.</p>'),
      )
    } catch {
      if (dialog.open && dialog.querySelector('[data-loading]'))
        showDialog('Version history', '<p>Reconnect to see the saved versions.</p>')
    }
  }
  function review() {
    const conflict = controller.conflict
    if (!conflict) return
    if (!available()) return toast('Finish the current edit first')
    const targeted = !!conflict.ours
    showDialog(
      'Review edits',
      '<p class="fit-warning" style="white-space:pre-line;overflow-wrap:anywhere">' +
        esc(conflict.issue) +
        '</p>' +
        (targeted
          ? '<p>Choose which changes to keep for the items above. Other compatible edits from both sides will be saved together.</p>'
          : '<p>Choose one complete layout. Using the family layout discards your unsynced changes. Saving yours keeps the previous layout in version history.</p>') +
        primary('chooseFamily', 'RefreshCcw', targeted ? 'Keep family changes' : 'Use family layout') +
        primary('chooseMine', 'Save', targeted ? 'Keep my changes' : 'Save my layout for everyone', true),
    )
  }
  async function restore(id) {
    if (pause()) return toast('Wait for the current edits to sync')
    if (+id === controller.revision) {
      dialog.close()
      return
    }
    showDialog(
      'Restore version ' + Number(id) + '?',
      '<p>This will change the layout for everyone. Your current version stays in history.</p>' +
        primary('confirmVersion:' + Number(id), 'RotateCcw', 'Restore for everyone') +
        primary('close', 'X', 'Cancel', true),
    )
  }
  async function confirm(id) {
    if (pause()) return
    const confirm = dialog.querySelector('[data-a^="confirmVersion:"]')
    if (!confirm || confirm.disabled) return
    confirm.disabled = true
    try {
      const selected = await controller.version(+id)
      if (!dialog.open || !confirm.isConnected || pause()) return
      dialog.close()
      apply(selected, true)
      controller.edit(selected, { replace: true })
      await controller.sync()
    } catch {
      if (dialog.open && confirm.isConnected)
        showDialog('Version unavailable', '<p>Check your connection and reopen version history.</p>')
    }
  }
  function action(name, id) {
    switch (name) {
      case 'shareView':
      case 'shareFamily':
        copy(name === 'shareView')
        break
      case 'retrySync':
        if (controller.phase === 'waiting' && !available()) {
          toast('Finish the current edit first')
          break
        }
        controller.sync()
        break
      case 'versions':
        versions()
        break
      case 'restoreVersion':
        restore(id)
        break
      case 'confirmVersion':
        confirm(id)
        break
      case 'reviewEdits':
        review()
        break
      case 'chooseFamily':
      case 'chooseMine':
        dialog.close()
        controller.resolve(name === 'chooseMine')
        break
      default:
        return false
    }
    return true
  }
  const flush = () => {
    if (controller.pending) controller.sync()
  }
  const check = () => {
    if (!document.hidden) controller.sync()
  }
  window.addEventListener('online', check)
  window.addEventListener('focus', check)
  document.addEventListener('visibilitychange', () => (document.hidden ? flush() : check()))
  window.addEventListener('pagehide', flush)
  setInterval(check, 3000)
  return {
    action,
    display,
    start: controller.sync,
    save: (snapshot, replace = false) => controller.edit(familyPlan(snapshot), { replace }),
  }
}
