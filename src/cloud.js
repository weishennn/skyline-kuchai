// Family links carry the shared editing permission in the URL fragment.
// Never put it in a request URL, a checked-in default, or a layout export.
const site = 'https://skyline-kuchai-family.honedcockatoo32.chatgpt.site'
export function familyConnection(location) {
  const here = new URL(location)
  const key = new URLSearchParams(here.hash.slice(1)).get('family')
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(key)) return null
  const local = here.hostname === '127.0.0.1'
  const endpoint = local ? (here.port === '4173' ? 'http://127.0.0.1:8791' : here.origin) : site
  const url = new URL(here)
  url.search = ''
  url.hash = 'family=' + key
  return { key, url: url.href, endpoint: endpoint + '/api/sync' }
}

export function familyAPI({ key, endpoint }) {
  return async (message) => {
    const body = JSON.stringify({ ...message, key })
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10000)
    try {
      const result = await fetch(endpoint, {
        method: 'POST',
        body,
        signal: controller.signal,
        keepalive: message.action === 'save' && new Blob([body]).size < 60000,
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      })
      if (!result.ok && result.status !== 409) {
        const error = new Error('Family sync unavailable')
        error.status = result.status
        throw error
      }
      const data = await result.json()
      return result.status === 409 ? { ...data, conflict: true } : data
    } finally {
      clearTimeout(timeout)
    }
  }
}

// Share the plan, never the camera, selection, draft drag or pasted tracking links.
export function familyPlan(snapshot) {
  const plan = JSON.parse(snapshot)
  plan.items = plan.items.map(({ id, form, url, ...item }) => {
    if (url) {
      try {
        const u = new URL(url)
        if (
          u.protocol === 'https:' &&
          /(^|\.)(ikea\.com|ttracing\.my|shopee\.com\.my|secretlab\.co|secretlab\.co\.my)$/.test(u.hostname)
        ) {
          const variant = u.searchParams.get('variant')
          const link = u.origin + u.pathname + (variant && /^\d+$/.test(variant) ? '?variant=' + variant : '')
          if (link.length <= 1200) item.url = link
        }
      } catch {}
    }
    return item
  })
  return plan
}

// Full-plan compare-and-swap. Keep a draft on disk before starting a request.
// A draft based on an older revision always requires an explicit decision.
export function familySync({ request, cache, initial, apply, available, status, delay = 450 }) {
  let { base = 0, mutation = null, plan = null, parent = null, updated = 0 } = initial || {}
  let busy = false,
    timer,
    remote = null,
    phase = 'connecting'
  function report(next) {
    phase = next
    status({ phase, base, updated, pending: !!mutation, remote: remote?.revision })
  }
  function write() {
    cache({ base, mutation, plan, parent, updated })
  }
  function later() {
    clearTimeout(timer)
    timer = setTimeout(sync, delay)
  }
  function edit(next) {
    plan = next
    mutation = crypto.randomUUID()
    write()
    report(remote ? 'conflict' : 'saving')
    if (!remote) later()
  }
  function receive(row, accepted = false) {
    if (!row.plan || !Number.isSafeInteger(row.revision) || row.revision <= base) return
    if (mutation || (!accepted && !available())) {
      remote = row
      report(mutation ? 'conflict' : 'waiting')
      return
    }
    apply(row.plan)
    plan = row.plan
    base = row.revision
    updated = row.updated
    remote = null
    write()
    report('saved')
  }
  async function sync() {
    if (busy) return
    clearTimeout(timer)
    if (remote) {
      if (mutation) return report('conflict')
      if (!available()) return report('waiting')
      receive(remote)
    }
    busy = true
    const sent = mutation
    try {
      if (sent) {
        report('saving')
        const row = await request({ action: 'save', base, mutation: sent, plan })
        // A response can be lost after a committed write. On the next
        // attempt the server identifies the exact same edit by mutation.
        if (row.conflict && (!parent || row.mutation !== parent)) {
          if (!row.plan) throw Error('Missing revision')
          remote = row
          report('conflict')
          return
        }
        if (!Number.isSafeInteger(row.revision) || row.revision !== base + 1) throw Error('Invalid revision')
        base = row.revision
        updated = row.updated
        parent = null
        if (sent === mutation && !row.conflict) mutation = null
        write()
        report(mutation ? 'saving' : 'saved')
        if (mutation) later()
      } else {
        const row = await request({ action: 'read', base })
        if (row.unchanged) report(mutation ? 'saving' : 'saved')
        else receive(row)
        if (mutation && !remote) later()
      }
    } catch (error) {
      if (sent && mutation !== sent) {
        parent = sent
        write()
      }
      report(error.status === 403 ? 'invalid' : [400, 413].includes(error.status) ? 'rejected' : 'offline')
    } finally {
      busy = false
    }
  }
  function resolve(keepMine) {
    if (!remote || busy) return
    const row = remote
    if (!keepMine) {
      mutation = parent = null
      receive(row, true)
      return
    }
    base = row.revision
    updated = row.updated
    remote = parent = null
    edit(plan)
    return sync()
  }
  return {
    sync,
    acceptWaiting() {
      if (remote && !mutation) receive(remote, true)
    },
    edit,
    resolve,
    get phase() {
      return phase
    },
    get pending() {
      return !!mutation
    },
    get revision() {
      return base
    },
    versions: async () => (await request({ action: 'history' })).versions,
    version: async (base) => (await request({ action: 'version', base })).plan,
  }
}
