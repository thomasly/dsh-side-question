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
  async function run(sourceId, text) {
    const ownerId = sidebarRight.mounted.getSnapshot()
    if (!current(ownerId)) throw new SideQuestionError('navigationChanged')
    if (typeof text !== 'string' || !text.trim()) throw new SideQuestionError('emptySelection')
    const source = sessions.list.getSnapshot().byId[sourceId]
    if (!source || typeof source.cwd !== 'string' || !source.cwd.trim()) throw new SideQuestionError('missingDirectory')
    // Deliberately allowlist directory only: no history, parent, model or fork.
    const sessionId = await sessions.create({ cwd: source.cwd })
    return prepare({ sessionId, text, ownerId, quoted: false })
  }
  return {
    open(sourceId, text) {
      if (pending.has(sourceId)) return pending.get(sourceId)
      const operation = run(sourceId, text).finally(() => pending.delete(sourceId))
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
