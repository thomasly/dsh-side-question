import test from 'node:test'
import assert from 'node:assert/strict'
import { createSideQuestionController, createChatResourceProvider, parseAddress, resourceAddress, waitForAbort, DEFAULT_SIDE_SETTINGS, MODEL_MODE, normalizeSelection, selectionEquals, normalizeSettings, planModelApplication } from '../src/core.mjs'

const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b }); return { promise, resolve, reject } }
function harness(options = {}) {
  const log = []
  const lifetime = new AbortController()
  let mounted = 'main'
  let count = 0
  const references = []
  const binding = { ctx: { id: 'new-only' }, session: { getSnapshot: () => ({ blank: true, openState: 'open', removed: false, ...options.sessionState }) } }
  const input = { insertQuote(text) { log.push(['quote', text]); return options.quoteAccepted ?? true } }
  const sessions = {
    list: { getSnapshot: () => ({ byId: { main: { cwd: 'C:\\project', history: 'SECRET HISTORY', draft: 'SECRET DRAFT', attachments: ['SECRET FILE'], parentId: 'DO NOT COPY' }, child: { cwd: 'C:\\child' } } }) },
    async create(value) { log.push(['create', value]); if (options.created) await options.created; return `new-${++count}` },
    retain(id, config) {
      log.push(['retain', id, config.source]);
      const reference = { binding, ready: options.ready ?? Promise.resolve(binding), releases: 0, release() { this.releases++; log.push(['release', id]) } }
      references.push(reference)
      return reference
    },
  }
  const conversation = { input: {
    for(ctx) { assert.equal(ctx, binding.ctx); return input },
    requestDraftInitialization(b, opts) { assert.equal(b, binding); log.push(['initialize', opts]); return options.initialized ?? 'applied' },
  } }
  const sidebarRight = {
    mounted: { getSnapshot: () => mounted },
    openResource(...args) { if (options.openThrows) throw Error('transport'); log.push(['open', ...args]) },
  }
  const controller = createSideQuestionController({ sessions, conversation, sidebarRight, signal: lifetime.signal })
  return { controller, sessions, binding, log, references, lifetime, setMounted: id => { mounted = id } }
}

test('creates a fresh identity with directory only and inserts only exact selected text', async () => {
  const h = harness()
  const quote = '第一行\n> 引用中的引用\n<script>literal</script>\n  缩进'
  assert.equal(await h.controller.open('main', quote), 'new-1')
  assert.deepEqual(h.log.find(x => x[0] === 'create'), ['create', { cwd: 'C:\\project' }])
  assert.deepEqual(h.log.find(x => x[0] === 'quote'), ['quote', quote])
  assert.deepEqual(h.log.find(x => x[0] === 'initialize'), ['initialize', { prompt: '', whenDraftExists: 'keep' }])
  assert.deepEqual(h.log.find(x => x[0] === 'open'), ['open', resourceAddress('new-1'), { destination: 'sidebar' }])
  assert.equal(h.references[0].releases, 1)
  assert.equal(h.controller.isPending('main'), false)
  assert.ok(!JSON.stringify(h.log).includes('SECRET'))
})

test('repeated clicks share one pending operation, later clicks get new chats', async () => {
  const gate = deferred(); const h = harness({ created: gate.promise })
  const one = h.controller.open('main', 'one')
  const two = h.controller.open('main', 'two')
  assert.equal(one, two)
  assert.equal(h.controller.isPending('main'), true)
  gate.resolve(); await one
  await h.controller.open('main', 'three')
  assert.equal(h.log.filter(x => x[0] === 'create').length, 2)
  assert.deepEqual(h.log.filter(x => x[0] === 'quote').map(x => x[1]), ['one', 'three'])
})

test('selection in an embedded side chat uses its directory and visible main sidebar', async () => {
  const h = harness(); await h.controller.open('child', 'selected reply')
  assert.deepEqual(h.log[0], ['create', { cwd: 'C:\\child' }])
  assert.equal(h.log.filter(x => x[0] === 'open').length, 1)
})

test('switching main chat while waiting does not open in the wrong sidebar', async () => {
  const gate = deferred(); const h = harness({ created: gate.promise })
  const pending = h.controller.open('main', 'quote')
  h.setMounted('other'); gate.resolve()
  await assert.rejects(pending, e => e.code === 'navigationChanged' && e.sessionId === 'new-1')
  assert.equal(h.log.filter(x => x[0] === 'open').length, 0)
  assert.equal(h.references[0].releases, 0)
  assert.deepEqual(h.log.find(x => x[0] === 'quote'), ['quote', 'quote'])
  h.setMounted('main')
  assert.equal(await h.controller.recover('new-1'), 'new-1')
  assert.equal(h.log.filter(x => x[0] === 'create').length, 1)
  assert.equal(h.log.filter(x => x[0] === 'quote').length, 1)
  assert.equal(h.references[0].releases, 1)
})

for (const [name, opts, code] of [
  ['nonblank new chat', { sessionState: { blank: false } }, 'draftConflict'],
  ['busy draft', { initialized: 'blocked' }, 'draftConflict'],
  ['existing draft', { initialized: 'preserved' }, 'draftConflict'],
  ['closed session', { sessionState: { removed: true } }, 'openFailed'],
  ['history loading error', { sessionState: { openState: 'error' } }, 'openFailed'],
  ['quote refused', { quoteAccepted: false }, 'quoteFailed'],
  ['sidebar error', { openThrows: true }, 'openFailed'],
]) test(`${name}: explicit error with recovery identity and released reference`, async () => {
  const h = harness(opts)
  await assert.rejects(h.controller.open('main', 'quote'), e => e.code === code && e.sessionId === 'new-1')
  assert.equal(h.references[0].releases, opts.openThrows ? 0 : 1)
  h.controller.discard('new-1')
  assert.equal(h.references[0].releases, 1)
  assert.equal(h.controller.isPending('main'), false)
})

test('empty or unknown source never creates a chat', async () => {
  const h = harness()
  await assert.rejects(h.controller.open('main', ' \n '), e => e.code === 'emptySelection')
  await assert.rejects(h.controller.open('unknown', 'quote'), e => e.code === 'missingDirectory')
  h.setMounted(undefined)
  await assert.rejects(h.controller.open('main', 'quote'), e => e.code === 'navigationChanged')
  assert.equal(h.log.length, 0)
})

test('unload during creation stops later writes', async () => {
  const gate = deferred(); const h = harness({ created: gate.promise })
  const pending = h.controller.open('main', 'quote'); h.lifetime.abort(); gate.resolve()
  await assert.rejects(pending, e => e.code === 'cancelled')
  assert.equal(h.log.filter(x => x[0] !== 'create').length, 0)
})

test('unload during ready releases retention without quote or navigation', async () => {
  const gate = deferred(); const h = harness({ ready: gate.promise })
  const pending = h.controller.open('main', 'quote')
  await Promise.resolve(); h.lifetime.abort(); gate.resolve(h.binding)
  await assert.rejects(pending, e => e.code === 'cancelled')
  assert.equal(h.references[0].releases, 1)
  assert.equal(h.log.filter(x => x[0] === 'quote' || x[0] === 'open').length, 0)
})

test('address parser rejects external, malformed, path injection and query addresses', () => {
  assert.equal(parseAddress(resourceAddress('session-abc_123')), 'session-abc_123')
  for (const value of ['https://example.com', 'dsh-resource://other/session/x', 'dsh-resource://sidequestion/session/', 'dsh-resource://sidequestion/session/x/extra', 'dsh-resource://sidequestion/session/%2fetc', 'dsh-resource://sidequestion/session/%00x', 'dsh-resource://sidequestion/session/%ZZ', 'dsh-resource://sidequestion/session/x?quote=secret', 'dsh-resource://sidequestion/session/x#secret']) assert.equal(parseAddress(value), undefined, value)
})

test('resource owns its own reference until abort, independent of temporary operation', async () => {
  const h = harness(); const abort = new AbortController()
  const provider = createChatResourceProvider(h.sessions, key => key)
  const iterator = provider.open(resourceAddress('new-1'), { signal: abort.signal })
  const first = await iterator.next()
  assert.equal(first.value.ok, true)
  assert.equal(first.value.value.sessionId, 'new-1')
  assert.equal(h.references[0].releases, 0)
  const done = iterator.next(); abort.abort(); assert.equal((await done).done, true)
  assert.equal(h.references[0].releases, 1)
})

test('invalid resource yields failure frame without retaining', async () => {
  const h = harness(); const p = createChatResourceProvider(h.sessions, key => key)
  const frames = []
  for await (const frame of p.open('https://example.com', { signal: new AbortController().signal })) frames.push(frame)
  assert.equal(frames[0].ok, false); assert.equal(h.references.length, 0)
})

test('resource open errors become failure frames and release the reference', async () => {
  const h = harness({ sessionState: { openState: 'error' } }); const p = createChatResourceProvider(h.sessions, key => key)
  const abort = new AbortController(); const iterator = p.open(resourceAddress('new-1'), { signal: abort.signal })
  const { value } = await iterator.next(); assert.equal(value.ok, false); assert.equal(value.error.message, 'openFailed')
  abort.abort(); await iterator.return(); assert.equal(h.references[0].releases, 1)
})

test('resource retry reconnects the same pinned address after failure', async () => {
  const options = { sessionState: { openState: 'error' } }
  const h = harness(options); const provider = createChatResourceProvider(h.sessions, key => key)
  const abort = new AbortController(); const address = resourceAddress('new-1')
  const iterator = provider.open(address, { signal: abort.signal })
  assert.equal((await iterator.next()).value.ok, false)
  assert.equal(h.references[0].releases, 1)
  options.sessionState.openState = 'open'
  provider.retry(address)
  const second = await iterator.next()
  assert.equal(second.value.ok, true)
  assert.equal(second.value.value.sessionId, 'new-1')
  assert.equal(h.log.filter(x => x[0] === 'create').length, 0)
  const done = iterator.next(); abort.abort(); await done
  assert.equal(h.references[1].releases, 1)
})

test('unloading releases a held quote after failed sidebar navigation', async () => {
  const h = harness({ openThrows: true })
  await assert.rejects(h.controller.open('main', 'held quote'))
  assert.equal(h.references[0].releases, 0)
  h.lifetime.abort()
  assert.equal(h.references[0].releases, 1)
  await assert.rejects(h.controller.recover('new-1'))
})

test('discarding a failed quote releases exactly once', async () => {
  const h = harness({ openThrows: true })
  await assert.rejects(h.controller.open('main', 'held quote'))
  h.controller.discard('new-1'); h.controller.discard('new-1'); h.lifetime.abort()
  assert.equal(h.references[0].releases, 1)
})

test('recovering a failed navigation does not duplicate quote or create a new identity', async () => {
  const options = { openThrows: true }; const h = harness(options)
  await assert.rejects(h.controller.open('main', 'selected only'))
  options.openThrows = false
  assert.equal(await h.controller.recover('new-1'), 'new-1')
  assert.equal(h.log.filter(x => x[0] === 'create').length, 1)
  assert.equal(h.log.filter(x => x[0] === 'quote').length, 1)
  assert.equal(h.references[0].releases, 1)
})

test('model hook runs after the quote and before navigation, and cannot block opening', async () => {
  const h = harness()
  let hookCalls = 0
  await h.controller.open('main', 'quote', {
    beforeOpen: sessionId => { hookCalls += 1; assert.equal(sessionId, 'new-1') },
  })
  assert.equal(hookCalls, 1)
  const quoteIndex = h.log.findIndex(entry => entry[0] === 'quote')
  const openIndex = h.log.findIndex(entry => entry[0] === 'open')
  assert.ok(quoteIndex >= 0 && quoteIndex < openIndex)

  const failed = harness()
  await failed.controller.open('main', 'quote', {
    beforeOpen: () => { throw new Error('model failed') },
  })
  assert.equal(failed.log.filter(entry => entry[0] === 'open').length, 1)
  assert.equal(failed.references[0].releases, 1)
})

test('model settings normalize invalid values and compare exact selections', () => {
  assert.deepEqual(normalizeSelection({ provider: ' deepseek ', model: ' deepseek-chat ', reasoningEffort: ' high ' }), {
    provider: 'deepseek', model: 'deepseek-chat', reasoningEffort: 'high',
  })
  assert.equal(normalizeSelection({ provider: '', model: 'x' }), null)
  assert.equal(normalizeSelection({ provider: 'p', model: '  ' }), null)
  assert.equal(normalizeSelection(null), null)
  assert.equal(normalizeSettings(null).mode, MODEL_MODE.follow)
  assert.equal(normalizeSettings({ mode: 'unknown' }).mode, MODEL_MODE.follow)
  assert.equal(normalizeSettings({ mode: 'default' }).mode, MODEL_MODE.default)
  assert.equal(selectionEquals({ provider: 'p', model: 'm' }, { provider: 'p', model: 'm', reasoningEffort: undefined }), true)
  assert.equal(selectionEquals({ provider: 'p', model: 'm', reasoningEffort: 'high' }, { provider: 'p', model: 'm' }), false)
})

test('follow mode applies the source model, or the catalog default when the source has none', () => {
  const source = { provider: 'deepseek', model: 'deepseek-reasoner', reasoningEffort: 'high' }
  const fallback = { provider: 'deepseek', model: 'deepseek-chat', reasoningEffort: 'low' }
  const followed = planModelApplication({ mode: MODEL_MODE.follow, sourceSelection: source, catalogDefault: fallback, settings: DEFAULT_SIDE_SETTINGS })
  assert.deepEqual(followed.apply, source)
  assert.deepEqual(followed.settings.lastApplied, source)
  assert.equal(followed.reason, 'follow')

  const fallbackOnly = planModelApplication({ mode: MODEL_MODE.follow, sourceSelection: null, catalogDefault: fallback, settings: DEFAULT_SIDE_SETTINGS })
  assert.deepEqual(fallbackOnly.apply, fallback)
  assert.equal(fallbackOnly.reason, 'followFallback')
  assert.deepEqual(fallbackOnly.settings.lastApplied, fallback)

  const none = planModelApplication({ mode: MODEL_MODE.follow, sourceSelection: null, catalogDefault: null, settings: DEFAULT_SIDE_SETTINGS })
  assert.equal(none.apply, null)
  assert.equal(none.reason, 'noModel')
})

test('default mode inherits the DSH default and records it', () => {
  const fallback = { provider: 'deepseek', model: 'deepseek-chat' }
  const plan = planModelApplication({ mode: MODEL_MODE.default, sourceSelection: null, catalogDefault: fallback, settings: DEFAULT_SIDE_SETTINGS })
  assert.equal(plan.apply, null)
  assert.equal(plan.reason, 'default')
  assert.deepEqual(plan.settings.defaultSelection, fallback)
  assert.equal(plan.settings.lastApplied, null)
})

test('default mode restores the saved default after follow mode changed the global default', () => {
  const fallback = { provider: 'deepseek', model: 'deepseek-chat' }
  const followed = { provider: 'deepseek', model: 'deepseek-reasoner', reasoningEffort: 'high' }
  const plan = planModelApplication({
    mode: MODEL_MODE.default,
    sourceSelection: followed,
    catalogDefault: followed,
    settings: { mode: MODEL_MODE.default, defaultSelection: fallback, lastApplied: followed },
  })
  assert.deepEqual(plan.apply, fallback)
  assert.equal(plan.reason, 'restoreDefault')
  assert.deepEqual(plan.settings.lastApplied, fallback)
  assert.deepEqual(plan.settings.defaultSelection, fallback)
})

test('default mode adopts a user-changed DSH default instead of the followed model', () => {
  const followed = { provider: 'deepseek', model: 'deepseek-reasoner' }
  const newDefault = { provider: 'deepseek', model: 'deepseek-chat', reasoningEffort: 'max' }
  const plan = planModelApplication({
    mode: MODEL_MODE.default,
    sourceSelection: followed,
    catalogDefault: newDefault,
    settings: { mode: MODEL_MODE.default, defaultSelection: followed, lastApplied: followed },
  })
  assert.equal(plan.apply, null)
  assert.equal(plan.reason, 'default')
  assert.deepEqual(plan.settings.defaultSelection, newDefault)
  assert.equal(plan.settings.lastApplied, null)
})

test('default mode does not reapply a default that is already in force', () => {
  const fallback = { provider: 'deepseek', model: 'deepseek-chat' }
  const plan = planModelApplication({
    mode: MODEL_MODE.default,
    sourceSelection: null,
    catalogDefault: fallback,
    settings: { mode: MODEL_MODE.default, defaultSelection: fallback, lastApplied: fallback },
  })
  assert.equal(plan.apply, null)
  assert.equal(plan.settings.lastApplied, null)
})

test('already-aborted waits and resources finish immediately', async () => {
  const abort = new AbortController(); abort.abort(); await waitForAbort(abort.signal)
  const h = harness(); const p = createChatResourceProvider(h.sessions, key => key)
  assert.equal((await p.open(resourceAddress('new-1'), { signal: abort.signal }).next()).done, true)
  assert.equal(h.references.length, 0)
})
