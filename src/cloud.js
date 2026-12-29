import { deskChoices } from './plan.js'
// The published GitHub homepage joins the shared plan without a stored invitation.
// Local workspaces, downloaded files and presentation previews stay independent.
const site = 'https://skyline-kuchai-family.honedcockatoo32.chatgpt.site'
export const familyHome = 'https://weishennn.github.io/skyline-kuchai/'
export function familyConnection(location, previous = null) {
  const here = new URL(location)
  if (here.searchParams.has('project') || here.searchParams.has('preview')) return null
  const local = here.origin === 'http://127.0.0.1:4173'
  const published = here.origin + here.pathname.replace(/index\.html$/, '') === familyHome
  const endpoint = (local ? 'http://127.0.0.1:8791' : site) + '/api/sync'
  if (published || local) {
    return { url: local ? here.origin + '/' : familyHome, endpoint }
  }
  // Older links to the alternate host still use their original invitation.
  if (here.origin !== site) return null
  const key = new URLSearchParams(here.hash.slice(1)).get('family') || previous
  if (!isFamilyId(key)) return null
  return { key, url: familyHome, endpoint }
}

export const isFamilyId = (key) =>
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(key)

export function familyAPI({ key, endpoint }, send = fetch) {
  let session, opening
  async function post(message) {
    const body = JSON.stringify(message)
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10000)
    try {
      const result = await send(endpoint, {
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
  // Only the current tab keeps its short-lived editing session. Reuse an
  // in-flight join across overlapping requests and renew it when needed.
  async function join() {
    if (!opening)
      opening = post({ action: 'join' })
        .then((data) => {
          if (!data.session?.signature) throw Error('Session unavailable')
          session = data.session
          return session
        })
        .finally(() => {
          opening = null
        })
    return opening
  }
  return async (message) => {
    if (key) return post({ ...message, key })
    const current = session || (await join())
    try {
      return await post({ ...message, session: current })
    } catch (error) {
      if (error.status !== 401) throw error
      if (current === session) session = null
      return post({ ...message, session: session || (await join()) })
    }
  }
}

// Share the plan, never the camera, selection, draft drag or pasted tracking links.
export function familyPlan(snapshot) {
  const plan = JSON.parse(snapshot)
  plan.items = plan.items.map(({ id, form, url, drawerOpen, ...item }) => {
    const product = deskChoices[item.key]
    if (product) {
      item.model = item.key
      item.key = 'desk'
      if (url === product.url) return { ...item, url }
    }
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
