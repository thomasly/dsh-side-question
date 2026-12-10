/**
 * Host half: apply a model selection to one live side-question session without
 * touching DSH's global default model. The browser half calls this route after
 * creating the session and before opening the sidebar tab.
 */
export const name = 'dsh-side-question'
export const inject = ['webServer', 'connection', 'agents', 'llm']

const ROUTE = '/dsh-side-question/model'
const MAX_BODY_BYTES = 64 * 1024

function sendJson(res, status, body) {
  if (res.headersSent === true) {
    res.destroy?.()
    return
  }
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(JSON.stringify(body))
}

async function readJson(req) {
  const chunks = []
  let total = 0
  for await (const chunk of req) {
    const buffer = Buffer.from(chunk)
    total += buffer.length
    if (total > MAX_BODY_BYTES) throw new Error('request body is too large')
    chunks.push(buffer)
  }
  if (total === 0) return {}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

function text(value) {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined
}

export function apply(ctx) {
  const fence = req => {
    try {
      return ctx.connection.requestRejection({ headers: req.headers }) === undefined
    } catch {
      return false
    }
  }

  const handler = async (req, res) => {
    if (!fence(req)) {
      sendJson(res, 403, { ok: false, error: 'forbidden' })
      return
    }
    if (req.method !== 'POST') {
      res.setHeader('allow', 'POST')
      sendJson(res, 405, { ok: false, error: 'method not allowed' })
      return
    }

    let payload
    try {
      payload = await readJson(req)
    } catch (error) {
      sendJson(res, 400, { ok: false, error: error instanceof Error ? error.message : String(error) })
      return
    }

    const sessionId = text(payload?.sessionId)
    const provider = text(payload?.provider)
    const model = text(payload?.model)
    const effort = text(payload?.reasoningEffort)
    if (sessionId === undefined || provider === undefined || model === undefined) {
      sendJson(res, 400, { ok: false, error: 'sessionId, provider, and model are required' })
      return
    }

    const agent = ctx.agents.get(sessionId)
    if (agent === undefined) {
      sendJson(res, 404, { ok: false, error: 'the session has no live agent' })
      return
    }

    try {
      const selection = {
        provider,
        model,
        ...(effort === undefined ? {} : { reasoningEffort: effort }),
      }
      if (typeof ctx.llm?.resolveCallConfig === 'function') await ctx.llm.resolveCallConfig(selection)
      if (typeof agent.model?.select !== 'function') throw new Error('the session cannot select a model')
      // Session-scoped selection only. Unlike the session command, this never
      // writes the global default, so other conversations keep their model.
      agent.model.select(selection)
      sendJson(res, 200, { ok: true, selection })
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      ctx.logger?.warn?.(`dsh-side-question: model selection failed: ${message}`)
      sendJson(res, 400, { ok: false, error: message })
    }
  }

  ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: ROUTE, handler }), 'dsh-side-question: model route')
}
