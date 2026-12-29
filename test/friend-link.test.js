import test from 'node:test'
import assert from 'node:assert/strict'
import { familyConnection, familyHome } from '../src/cloud.js'
import { connectFamily } from '../src/family-ui.js'

const site = 'https://skyline-kuchai-family.honedcockatoo32.chatgpt.site'
const viewer = site + '/view.html'

test('view-only URLs omit invitations, fragments and editor parameters', () => {
  const key = crypto.randomUUID()
  for (const editor of [familyHome, site + '/planner.html']) {
    const connection = familyConnection(editor + '?room=second&ideas=work#family=' + key, key)
    assert.equal(connection.url, familyHome)
    assert.equal(connection.viewURL, viewer)
  }
  assert.equal(familyConnection('http://127.0.0.1:4173/?room=all').viewURL, 'http://127.0.0.1:8791/view.html')
  for (const path of ['/view', '/view.html']) {
    assert.equal(familyConnection(site + path + '#family=' + key, key), null)
  }
})

test('the share menu distinguishes both links and falls back to the same URL when copying fails', async (t) => {
  const copied = [],
    notices = [],
    dialogs = []
  let selections = 0
  const clipboard = { writeText: async (text) => copied.push(text) }
  const globals = {
    document: { addEventListener() {} },
    window: { addEventListener() {} },
    navigator: { clipboard },
    setInterval() {},
  }
  for (const [key, value] of Object.entries(globals)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value, configurable: true })
    t.after(() => {
      if (old) Object.defineProperty(globalThis, key, old)
      else delete globalThis[key]
    })
  }
  const family = connectFamily({
    connection: familyConnection(site + '/planner.html#family=' + crypto.randomUUID()),
    menu: (action, icon, label) => action + '=' + label + '\n',
    toast: (text) => notices.push(text),
    esc: String,
    showDialog: (title, body) => dialogs.push({ title, body }),
    dialog: { querySelector: () => ({ select: () => selections++ }) },
  })
  assert.match(family.display(), /shareView=Copy view-only link\nshareFamily=Copy family link · Edit/)
  for (const action of ['shareView', 'shareFamily']) {
    assert.equal(family.action(action), true)
    await Promise.resolve()
  }
  assert.deepEqual(copied, [viewer, familyHome])
  assert.match(notices[0], /View-only/)
  assert.match(notices[1], /can edit/)
  clipboard.writeText = async () => {
    throw Error('Clipboard unavailable')
  }
  for (const action of ['shareView', 'shareFamily']) {
    family.action(action)
    await Promise.resolve()
  }
  assert.equal(selections, 2)
  assert.match(dialogs[0].title, /View-only/)
  assert.ok(dialogs[0].body.includes('value="' + viewer + '"'))
  assert.ok(!dialogs[0].body.includes(familyHome))
  assert.ok(dialogs[1].body.includes('value="' + familyHome + '"'))
})
