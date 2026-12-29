import { deskChoices } from './plan.js'
import { identify, mergePlans, sameLayout, validId } from './coedit.js'
// The published GitHub homepage joins the shared plan without a stored invitation.
// Local workspaces, downloaded files and presentation previews stay independent.
const site = 'https://skyline-kuchai-family.honedcockatoo32.chatgpt.site'
export const familyHome = 'https://weishennn.github.io/skyline-kuchai/'
export function familyConnection(location, previous = null) {
  const here = new URL(location)
  if (here.searchParams.has('project') || here.searchParams.has('preview')) return null
  const local = here.origin === 'http://127.0.0.1:4173'
  const published = here.origin + here.pathname.replace(/index\.html$/, '') === familyHome
  // Build from a fixed origin so a guest link never inherits an invitation,
  // session, room query or fragment from the editor's address.
  const server = local ? 'http://127.0.0.1:8791' : site
  const endpoint = server + '/api/sync'
  const viewURL = server + '/view.html'
  if (here.pathname === '/view.html' || here.pathname === '/view') return null
  if (published || local) {
    return { url: local ? here.origin + '/' : familyHome, endpoint, viewURL }
  }
  // Older links to the alternate host still use their original invitation.
  if (here.origin !== site) return null
  const key = new URLSearchParams(here.hash.slice(1)).get('family') || previous
  if (!isFamilyId(key)) return null
  return { key, url: familyHome, endpoint, viewURL }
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
    if (validId(id)) item.uid = id
    const model = item.key === 'desk' ? item.model : item.key
    const product = Object.hasOwn(deskChoices, model) && deskChoices[model]
    if (product) {
      item.model = model
      item.key = 'desk'
      if (url === product.url) return { ...item, url }
    }
    if (url) {
      try {
        const u = new URL(url)
        if (
          u.protocol === 'https:' &&
          /(^|\.)(ikea\.com|ttracing\.my|shopee\.com\.my|secretlab\.co|secretlab\.co\.my|joyd\.my|ychhome\.com\.my)$/.test(
            u.hostname,
          )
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

// Apply incoming changes to each undo/redo target too. Stop at an unsafe
// step so undoing a local move can never roll back another person's work.
export function rebaseStack(stack, before, after) {
  const result = []
  for (let n = stack.length - 1; n >= 0; n--) {
    const { plan } = mergePlans(before, familyPlan(stack[n]), after)
    if (!plan) break
    result.push(JSON.stringify(plan))
  }
  return result.reverse()
}

// One transaction per revision. Rebase compatible drafts against the exact
// snapshot last acknowledged by the server and retry with its new revision.
export function familySync({ request, cache, initial, apply, available, status, delay = 450 }) {
  let { base = 0, mutation = null, plan = null, parent = null, updated = 0 } = initial || {}
  plan = identify(plan, base)
  let ancestor = mutation ? initial?.ancestor : plan
  let dispute = null
  let busy = false,
    timer,
    remote = null,
    phase = 'connecting'
  function report(next) {
    phase = next
    status({ phase, base, updated, pending: !!mutation, remote: remote?.revision, issue: dispute?.issue })
  }
  function write() {
    cache({ base, mutation, plan, parent, updated, ...(mutation ? { ancestor } : {}) })
  }
  function later() {
    clearTimeout(timer)
    timer = setTimeout(sync, delay)
  }
  function edit(next, { replace = false } = {}) {
    const epoch = replace ? crypto.randomUUID() : plan?.epoch
    plan = epoch && Array.isArray(next?.items) ? { ...next, epoch } : next
    dispute = null
    mutation = crypto.randomUUID()
    write()
    report('saving')
    later()
  }
  function advance(row) {
    base = row.revision
    updated = row.updated
    parent = remote = dispute = null
  }
  function adopt(row, next, merged = false) {
    if (!sameLayout(plan, next)) apply(next, false, { merged, replaced: plan?.epoch !== next?.epoch })
    advance(row)
    ancestor = row.plan
    plan = next
    mutation = sameLayout(plan, ancestor) ? null : crypto.randomUUID()
    write()
    report(mutation ? 'saving' : 'saved')
  }
  function receive(row, accepted = false) {
    if (!row?.plan || !Number.isSafeInteger(row.revision) || row.revision <= base)
      throw Error('Invalid revision')
    remote = { ...row, plan: identify(row.plan, row.revision) }
    const result = mutation ? mergePlans(ancestor, plan, remote.plan) : { plan: remote.plan }
    if (!result.plan) {
      dispute = result
      report('conflict')
      return false
    }
    if (!accepted && !available()) {
      report('waiting')
      return false
    }
    adopt(remote, result.plan, !!mutation)
    return true
  }
  async function sync() {
    if (busy) return
    clearTimeout(timer)
    if (dispute) return
    busy = true
    let sent = null
    try {
      if (remote) {
        if (!receive(remote) || !mutation) return
      } else if (!mutation) {
        const row = await request({ action: 'read', base })
        if (row.unchanged) {
          report(mutation ? 'saving' : 'saved')
          if (mutation) later()
          return
        }
        if (!receive(row) || !mutation) return
      }
      // Bound immediate retries if several people are moving pieces at once.
      for (let attempt = 0; attempt < 4; attempt++) {
        sent = mutation
        const uploaded = plan
        const recovering = !!parent
        // Keep the request ID even if this tab is closed mid-upload.
        if (!parent) {
          parent = sent
          write()
        }
        report('saving')
        const row = await request({ action: 'save', base, mutation: sent, plan: uploaded })
        if (row.conflict) {
          if (recovering && row.revision > base + 1) {
            // A lost receipt can be followed by another person's edit or
            // removal. Recover the actual base before replaying our draft.
            let receipt
            try {
              receipt = await request({ action: 'version', base: base + 1 })
            } catch (error) {
              if (error.status !== 404) throw error
              ancestor = null
            }
            if (receipt?.mutation === parent && receipt.revision === base + 1) {
              ancestor = identify(receipt.plan, receipt.revision)
              advance(receipt)
              write()
            }
          }
          if (parent && row.mutation === parent && row.revision === base + 1) {
            ancestor = identify(row.plan, row.revision)
            advance(row)
            write()
          } else if (!receive(row) || !mutation) return
          continue
        }
        if (!Number.isSafeInteger(row.revision) || row.revision !== base + 1) throw Error('Invalid revision')
        advance(row)
        ancestor = uploaded
        if (sent === mutation) mutation = null
        write()
        report(mutation ? 'saving' : 'saved')
        if (mutation) later()
        return
      }
      later()
    } catch (error) {
      if (sent && !remote) {
        parent ??= sent
        write()
      }
      report(error.status === 403 ? 'invalid' : [400, 413].includes(error.status) ? 'rejected' : 'offline')
    } finally {
      busy = false
    }
  }
  function resolve(keepMine) {
    if (!remote || !dispute || busy) return
    const chosen = keepMine ? (dispute.ours ?? plan) : (dispute.theirs ?? remote.plan)
    adopt(remote, chosen, true)
    if (mutation) return sync()
  }
  return {
    sync,
    acceptWaiting() {
      if (remote && !dispute && !busy && receive(remote, true) && mutation) later()
    },
    get conflict() {
      return dispute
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
    version: async (base) => identify((await request({ action: 'version', base })).plan, base),
  }
}
