// Pure navigation choreography; no model requests, transcript reads, or forks.
export const PROTOCOL = 'sidequestion'
export const TAB_ID = 'dsh-side-question'
export const CHAT_SLOT = 'dsh-side-question.conversation'

export class SideQuestionError extends Error {
  constructor(code, sessionId) {
    super(code)
    this.code = code
    this.sessionId = sessionId
  }
}

export function resourceAddress(sessionId) {
  if (typeof sessionId !== 'string' || !sessionId.trim()) throw new SideQuestionError('invalidAddress')
  return `dsh-resource://${PROTOCOL}/session/${encodeURIComponent(sessionId)}`
}

export function parseAddress(value) {
  try {
    const url = new URL(value)
    if (url.protocol !== 'dsh-resource:' || url.hostname !== PROTOCOL || url.search || url.hash) return undefined
    const parts = url.pathname.split('/')
    if (parts.length !== 3 || parts[1] !== 'session') return undefined
    const id = decodeURIComponent(parts[2])
    return id.trim() && !/[\s/\\\u0000-\u001f]/u.test(id) ? id : undefined
  } catch { return undefined }
}

export function waitForAbort(signal) {
  if (signal.aborted) return Promise.resolve()
  return new Promise(resolve => signal.addEventListener('abort', resolve, { once: true }))
}

/** Model source chosen in the plugin's settings section. */
export const MODEL_MODE = Object.freeze({ follow: 'follow', default: 'default' })

/** Settings used before the user changes anything. */
export const DEFAULT_SIDE_SETTINGS = Object.freeze({
  mode: MODEL_MODE.follow,
  defaultSelection: null,
  lastApplied: null,
})

/**
 * Normalize one model selection read from a projection, the catalog, or storage.
 * Omission of `reasoningEffort` means the model's own default.
 */
export function normalizeSelection(value) {
  if (value === null || typeof value !== 'object') return null
  const provider = typeof value.provider === 'string' ? value.provider.trim() : ''
  const model = typeof value.model === 'string' ? value.model.trim() : ''
  if (!provider || !model) return null
  const effort = typeof value.reasoningEffort === 'string' && value.reasoningEffort.trim()
    ? value.reasoningEffort.trim()
    : undefined
  return { provider, model, ...(effort === undefined ? {} : { reasoningEffort: effort }) }
}

export function selectionEquals(left, right) {
  const a = normalizeSelection(left)
  const b = normalizeSelection(right)
  if (a === null || b === null) return a === b
  return a.provider === b.provider && a.model === b.model && a.reasoningEffort === b.reasoningEffort
}

export function normalizeSettings(value) {
  const source = value !== null && typeof value === 'object' ? value : {}
  return {
    mode: source.mode === MODEL_MODE.default ? MODEL_MODE.default : MODEL_MODE.follow,
    defaultSelection: normalizeSelection(source.defaultSelection),
    lastApplied: normalizeSelection(source.lastApplied),
  }
}

/**
 * Decide which model to apply to a newly opened side conversation.
 *
 * `follow` copies the source conversation's recorded selection (or the catalog
 * default when the source has none). `default` lets the new session inherit the
 * DSH default; if a previous follow mode changed that default, it restores the
 * last user-known default instead of mistaking the followed model for it.
 *
 * Returns `apply` (null when the new session already inherits the right model)
 * and the settings to persist. A caller that fails to apply the selection must
 * keep the previous `lastApplied` so the next attempt can retry.
 */
export function planModelApplication({ mode, sourceSelection, catalogDefault, settings }) {
  const current = normalizeSettings(settings)
  const source = normalizeSelection(sourceSelection)
  const fallback = normalizeSelection(catalogDefault)

  if (mode === MODEL_MODE.follow) {
    const target = source ?? fallback
    if (target === null) return { apply: null, settings: current, reason: 'noModel' }
    return {
      apply: target,
      settings: { ...current, lastApplied: target },
      reason: source === null ? 'followFallback' : 'follow',
    }
  }

  if (fallback === null) return { apply: null, settings: current, reason: 'noDefault' }

  const saved = current.defaultSelection
  const last = current.lastApplied
  if (last !== null && saved !== null && selectionEquals(fallback, last) && !selectionEquals(saved, last)) {
    return {
      apply: saved,
      settings: { ...current, defaultSelection: saved, lastApplied: saved },
      reason: 'restoreDefault',
    }
  }

  return {
    apply: null,
    settings: { ...current, defaultSelection: fallback, lastApplied: null },
    reason: 'default',
  }
}

// A source-session keyed lock prevents repeated clicks from minting extra chats.
// This operation lives with the plugin, NOT with the short-lived selection popup.
export function createSideQuestionController({ sessions, conversation, sidebarRight, signal }) {
  const pending = new Map()
  const recoveries = new Map()
  const current = ownerId => !signal.aborted && ownerId !== undefined && sidebarRight.mounted.getSnapshot() === ownerId
  const discard = id => { recoveries.get(id)?.reference?.release(); recoveries.delete(id) }
  signal.addEventListener('abort', () => { for (const id of recoveries.keys()) discard(id) }, { once: true })
  async function prepare(record) {
    const { sessionId, text, ownerId } = record
    if (signal.aborted) throw new SideQuestionError('cancelled', sessionId)
    let completed = false
    try {
      record.reference ??= sessions.retain(sessionId, { source: 'dshSideQuestion', signal })
      const binding = await record.reference.ready
      if (signal.aborted) throw new SideQuestionError('cancelled', sessionId)
      const session = binding.session.getSnapshot()
      if (session.openState !== 'open' || session.removed) throw new SideQuestionError('openFailed', sessionId)
      if (!record.quoted) {
        const input = conversation.input.for(binding.ctx)
        if (!session.blank || conversation.input.requestDraftInitialization(binding, { prompt: '', whenDraftExists: 'keep' }) !== 'applied') {
          throw new SideQuestionError('draftConflict', sessionId)
        }
        if (!input.insertQuote(text)) throw new SideQuestionError('quoteFailed', sessionId)
        record.quoted = true
      }
      if (typeof record.beforeOpen === 'function') {
        // The callback owns its own reporting; a model failure must not stop the
        // quote or the chat from opening.
        try { await record.beforeOpen(sessionId) } catch { /* reported by the callback */ }
      }
      if (!current(ownerId)) throw new SideQuestionError('navigationChanged', sessionId)
      sidebarRight.openResource(resourceAddress(sessionId), { destination: 'sidebar' })
      completed = true
      recoveries.delete(sessionId)
      return sessionId
    } catch (error) {
      if (!record.quoted) { record.reference?.release(); record.reference = undefined }
      if (!signal.aborted) recoveries.set(sessionId, record)
      if (error instanceof SideQuestionError) throw error
      throw new SideQuestionError('openFailed', sessionId)
    } finally {
      // A failure keeps its exact editor generation alive until recovery or
      // explicit dismissal. This prevents losing a quote before React binds
      // the native draft persistence writer. Unload releases all failed holds.
      if (completed || signal.aborted) { record.reference?.release(); record.reference = undefined }
    }
  }
  async function run(sourceId, text, beforeOpen) {
    const ownerId = sidebarRight.mounted.getSnapshot()
    if (!current(ownerId)) throw new SideQuestionError('navigationChanged')
    if (typeof text !== 'string' || !text.trim()) throw new SideQuestionError('emptySelection')
    const source = sessions.list.getSnapshot().byId[sourceId]
    if (!source || typeof source.cwd !== 'string' || !source.cwd.trim()) throw new SideQuestionError('missingDirectory')
    // Deliberately allowlist directory only: no history, parent, model or fork.
    const sessionId = await sessions.create({ cwd: source.cwd })
    return prepare({ sessionId, text, ownerId, quoted: false, beforeOpen })
  }
  return {
    open(sourceId, text, options = {}) {
      if (pending.has(sourceId)) return pending.get(sourceId)
      const operation = run(sourceId, text, options.beforeOpen).finally(() => pending.delete(sourceId))
      pending.set(sourceId, operation)
      return operation
    },
    recover(sessionId) {
      const record = recoveries.get(sessionId)
      if (!record) return Promise.reject(new SideQuestionError('openFailed', sessionId))
      if (!current(record.ownerId)) return Promise.reject(new SideQuestionError('navigationChanged', sessionId))
      const key = `recover:${sessionId}`
      if (pending.has(key)) return pending.get(key)
      const operation = prepare(record).finally(() => pending.delete(key))
      pending.set(key, operation)
      return operation
    },
    discard,
    isPending(sourceId) { return pending.has(sourceId) },
  }
}

export function createChatResourceProvider(sessions, failureMessage) {
  const retries = new Map()
  return {
    // Retry the existing stream explicitly; a still-mounted resource reader must
    // not depend on close/open causing its holder count to reach zero.
    retry(address) { retries.get(address)?.() },
    protocol: PROTOCOL,
    async *open(address, { signal }) {
      const sessionId = parseAddress(address)
      if (!sessionId) {
        yield { ok: false, error: { code: 'INVALID_ARGUMENT', message: failureMessage('invalidAddress'), details: {} } }
        return
      }
      while (!signal.aborted) {
        let reference
        let failed
        try {
          reference = sessions.retain(sessionId, { source: 'dshSideQuestion', signal })
          const binding = await reference.ready
          if (signal.aborted) return
          const state = binding.session.getSnapshot()
          if (state.openState !== 'open' || state.removed) throw new SideQuestionError('openFailed')
          yield { ok: true, value: { sessionId, reference } }
          await waitForAbort(signal)
          return
        } catch (error) { failed = error }
        finally { reference?.release() }
        if (signal.aborted) return
        let wake
        const retry = new Promise(resolve => { wake = resolve })
        retries.set(address, wake)
        signal.addEventListener('abort', wake, { once: true })
        try {
          yield { ok: false, error: { code: 'UNAVAILABLE', message: failureMessage(failed?.code || 'openFailed'), details: {} } }
          await retry
        } finally {
          signal.removeEventListener('abort', wake)
          if (retries.get(address) === wake) retries.delete(address)
        }
      }
    },
  }
}
