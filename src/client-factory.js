    const React = require('react')
    const h = React.createElement
    const NS = 'dshSideQuestion'
    const DICT = {
      zh: {
        quote: '引用文本', side: '侧边提问', opening: '正在打开…', title: '侧边提问',
        hint: '独立会话 · 只带入所选引用，不复制主会话记录',
        empty: '引用已放入下方输入框，补充问题后发送。',
        loading: '正在打开独立会话…', retry: '重试',
        recovery: '引用暂存在本页内存中。返回原主会话后可恢复打开：', recover: '恢复打开', dismiss: '关闭提示（放弃暂存引用）',
        navigationChanged: '主会话已切换。为避免打开到别处，本次侧栏操作已停止。',
        emptySelection: '选中的文字已失效，请重新划选。',
        missingDirectory: '暂时无法确定会话的工作目录，请稍后重试。',
        openFailed: '独立会话无法打开，请重试。',
        invalidAddress: '侧边会话地址无效。', draftConflict: '新会话已有草稿或正在发送，未覆盖原内容。',
        quoteFailed: '引用暂时无法放入输入框，请稍后重试。', cancelled: '插件已关闭，操作已停止。',
        failed: '无法打开侧边会话，请稍后重试。', errorTitle: '侧边提问未打开',
        settingsNav: '侧边提问', settingsTitle: '侧边提问',
        settingsIntro: '控制打开侧边提问时使用的模型与思考强度。',
        settingsModelSource: '模型来源', settingsModelSourceHint: '新开的侧边会话使用哪个模型。',
        settingsFollow: '跟随当前对话', settingsFollowHint: '使用主会话当前的模型和思考强度。',
        settingsDefault: '使用侧边提问默认模型', settingsDefaultHint: '只影响侧边提问，不会修改 DSH 的全局默认模型。',
        settingsCurrentDefault: '侧边提问默认', settingsEffortDefault: '模型默认',
        settingsModelLabel: '默认模型', settingsEffortLabel: '思考强度', settingsModelPlaceholder: '选择模型',
        settingsLoading: '正在读取模型…', settingsLoadFailed: '无法读取模型目录。', settingsRetry: '重试',
        settingsNoteFollow: '跟随模式只读取主会话当前的模型与思考强度；不会修改 DSH 默认模型。',
        settingsNoteDefault: '这里的模型和思考强度只用于侧边提问，不会改变其它会话或 DSH 全局默认模型。',
        settingsModelFallback: '模型设置未能应用，侧边会话已使用默认模型。',
      },
      en: {
        quote: 'Quote text', side: 'Side question', opening: 'Opening…', title: 'Side question',
        hint: 'Independent chat · Only the selection is quoted; main chat history is not copied',
        empty: 'Your quote is in the composer. Add a question, then send.',
        loading: 'Opening independent chat…', retry: 'Retry',
        recovery: 'The quote is held in this page’s memory. Return to the original main chat to recover:', recover: 'Recover chat', dismiss: 'Dismiss and discard held quote',
        navigationChanged: 'The main chat changed. Opening stopped to avoid targeting the wrong sidebar.',
        emptySelection: 'The selection is no longer available. Select the text again.',
        missingDirectory: 'The chat working directory is unavailable. Please try again.',
        openFailed: 'Could not open the independent chat. Please retry.',
        invalidAddress: 'Invalid side chat address.', draftConflict: 'The new chat has a draft or pending submission. Nothing was overwritten.',
        quoteFailed: 'Could not add the quote to the composer. Please retry.', cancelled: 'The plugin was closed. Opening stopped.',
        failed: 'Could not open the side chat. Please try again.', errorTitle: 'Side question could not open',
        settingsNav: 'Side question', settingsTitle: 'Side question',
        settingsIntro: 'Choose which model and reasoning effort a new side conversation uses.',
        settingsModelSource: 'Model source', settingsModelSourceHint: 'Which model a new side conversation uses.',
        settingsFollow: 'Follow this conversation', settingsFollowHint: 'Use the model and reasoning effort of the current conversation.',
        settingsDefault: 'Use a side-question default', settingsDefaultHint: 'Only side questions use this; DSH\'s global default stays unchanged.',
        settingsCurrentDefault: 'Side-question default', settingsEffortDefault: 'Model default',
        settingsModelLabel: 'Default model', settingsEffortLabel: 'Reasoning effort', settingsModelPlaceholder: 'Select a model',
        settingsLoading: 'Reading models…', settingsLoadFailed: 'Could not read the model catalog.', settingsRetry: 'Retry',
        settingsNoteFollow: 'Follow mode reads the current conversation\'s model and reasoning effort; it never changes the DSH default.',
        settingsNoteDefault: 'This model and reasoning effort apply only to side questions; other conversations and the DSH global default stay unchanged.',
        settingsModelFallback: 'The model setting could not be applied; the side conversation is using the default model.',
      },
    }
    const CSS = `
.dssq-actions{display:inline-flex;align-items:center;flex-wrap:wrap;gap:2px;max-width:min(90vw,360px);padding:3px;border:1px solid var(--dsw-alias-border-l2);border-radius:18px;background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary)}
.dssq-button{font:inherit;font-size:13px;line-height:20px;padding:4px 10px;border:0;border-radius:14px;background:transparent;color:inherit;cursor:pointer;white-space:nowrap}
.dssq-button:hover{background:var(--dsw-alias-bg-layer-2)}.dssq-button:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}.dssq-button:disabled{cursor:wait;color:var(--dsw-alias-label-secondary)}
.dssq-root{height:100%;min-height:0;display:flex;flex-direction:column;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary)}
.dssq-note{flex:none;margin:0;padding:10px 16px;border-bottom:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.6;overflow-wrap:anywhere}
.dssq-chat{flex:1;min-height:0;display:flex;flex-direction:column}.dssq-status{padding:20px 16px;font-size:13px;line-height:1.7;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.dssq-error{color:var(--dsw-alias-state-error-primary)}.dssq-status code{display:block;white-space:pre-wrap;user-select:text;color:var(--dsw-alias-label-primary)}
.dssq-warning{flex:none;margin:0;padding:8px 16px;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-state-warn-primary);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.dssq-settings{max-width:760px;display:flex;flex-direction:column;gap:16px;color:var(--dsw-alias-label-primary)}
.dssq-settings h2{margin:0;font-size:18px;font-weight:600;line-height:26px}
.dssq-settingsIntro{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:1.6}
.dssq-settingsCard{border-bottom:.5px solid var(--dsw-alias-border-l2);display:flex;flex-direction:column;gap:10px;padding:16px 0}
.dssq-settingsRow{display:flex;align-items:flex-start;justify-content:space-between;gap:24px}
.dssq-settingsTitle{font-size:14px;line-height:20px}
.dssq-settingsHint{margin-top:4px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.dssq-segmented{display:inline-flex;flex:none;gap:2px;padding:2px;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-bg-layer-2)}
.dssq-segment{font:inherit;font-size:13px;line-height:20px;padding:6px 12px;border:0;border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;white-space:nowrap}
.dssq-segment[aria-pressed="true"]{background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary);box-shadow:0 0 0 1px var(--dsw-alias-border-l2)}
.dssq-segment:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.dssq-selectors{display:flex;flex-wrap:wrap;align-items:flex-end;gap:12px}
.dssq-selectField{display:flex;flex:1;flex-direction:column;gap:4px;min-width:200px}
.dssq-selectLabel{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.dssq-select{box-sizing:border-box;max-width:100%;padding:6px 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px}
.dssq-select:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.dssq-select:disabled{color:var(--dsw-alias-label-secondary);cursor:default}
.dssq-defaultLine{font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.dssq-defaultLine strong{color:var(--dsw-alias-label-primary);font-weight:500}
.dssq-settingsNote{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
`
    return {
      name: 'dsh-side-question/client',
      inject: ['slots', 'locale', 'sessions', 'conversation', 'resources', 'sidebarRight', 'sidebarRightTabs', 'remote', 'remote.session'],
      apply(ctx) {
        const lifetime = new AbortController()
        ctx.effect(() => () => lifetime.abort(), 'side-question: lifetime')
        ctx.effect(() => ctx.locale.register(NS, DICT), 'side-question: locale')
        const t = ctx.locale.bind(NS)
        const SETTINGS_KEY = 'dsh-side-question:model-settings:v1'
        function readStoredSettings() {
          try {
            const raw = globalThis.localStorage?.getItem(SETTINGS_KEY)
            return normalizeSettings(raw ? JSON.parse(raw) : undefined)
          } catch { return normalizeSettings(undefined) }
        }
        let storedSettings = readStoredSettings()
        const settingsListeners = new Set()
        const settingsSource = {
          getSnapshot: () => storedSettings,
          subscribe(listener) { settingsListeners.add(listener); return () => settingsListeners.delete(listener) },
        }
        function saveSettings(patch) {
          storedSettings = normalizeSettings({ ...storedSettings, ...patch })
          try { globalThis.localStorage?.setItem(SETTINGS_KEY, JSON.stringify(storedSettings)) } catch { /* in-memory only */ }
          for (const listener of settingsListeners) listener()
        }
        const modelWarnings = new Map()
        const modelWarningListeners = new Set()
        const modelWarningSource = {
          get: id => (id === undefined ? null : modelWarnings.get(id) ?? null),
          getSnapshot: () => modelWarnings,
          subscribe(listener) { modelWarningListeners.add(listener); return () => modelWarningListeners.delete(listener) },
        }
        function setModelWarning(id, key) {
          if (key === null) modelWarnings.delete(id)
          else modelWarnings.set(id, key)
          for (const listener of modelWarningListeners) listener()
        }
        ctx.effect(() => () => { settingsListeners.clear(); modelWarningListeners.clear(); modelWarnings.clear() }, 'side-question: settings listeners')
        async function readCatalog() {
          const remote = ctx.remote
          if (remote?.session?.modelCatalog === undefined) throw new Error('model catalog is unavailable')
          const result = await remote.session.modelCatalog()
          if (!result.ok) throw new Error(result.error?.message ?? 'model catalog is unavailable')
          return result.value
        }
        function hostRouteUrl(path) {
          try {
            const base = new URL(document.baseURI)
            base.search = ''
            base.hash = ''
            if (!base.pathname.endsWith('/')) base.pathname += '/'
            return new URL(path.replace(/^\/+/, ''), base).href
          } catch { return path }
        }
        async function selectChildModel(sessionId, selection) {
          if (typeof fetch !== 'function') throw new Error('fetch is unavailable')
          const response = await fetch(hostRouteUrl('dsh-side-question/model'), {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              sessionId,
              provider: selection.provider,
              model: selection.model,
              ...(selection.reasoningEffort === undefined ? {} : { reasoningEffort: selection.reasoningEffort }),
            }),
          })
          let body = null
          try { body = await response.json() } catch { /* keep the status error */ }
          if (!response.ok || body?.ok !== true) throw new Error(body?.error ?? `HTTP ${response.status}`)
        }
        function seedDefaultSelection(catalogDefault) {
          const next = normalizeSelection(catalogDefault)
          if (next === null || storedSettings.defaultSelection !== null) return
          saveSettings({ defaultSelection: next })
        }
        async function applySideQuestionModel(sessionId, sourceSelection) {
          if (lifetime.signal.aborted) return
          const before = storedSettings
          try {
            const catalog = await readCatalog()
            seedDefaultSelection(catalog.default)
            if (storedSettings.mode !== before.mode) return
            const plan = planModelApplication({
              mode: storedSettings.mode,
              sourceSelection,
              catalogDefault: catalog.default,
              settings: storedSettings,
            })
            if (plan.apply !== null) await selectChildModel(sessionId, plan.apply)
            if (storedSettings.mode !== before.mode) return
            saveSettings(plan.settings)
            setModelWarning(sessionId, null)
          } catch (error) {
            setModelWarning(sessionId, 'settingsModelFallback')
            console.error('[dsh-side-question] could not apply the selected model', error)
          }
        }
        void (async () => {
          try {
            const catalog = await readCatalog()
            seedDefaultSelection(catalog.default)
          } catch { /* the settings section retries on open */ }
        })()
        const controller = createSideQuestionController({ sessions: ctx.sessions, conversation: ctx.conversation, sidebarRight: ctx.sidebarRight, signal: lifetime.signal })
        const chatResources = createChatResourceProvider(ctx.sessions, key => t(Object.hasOwn(DICT.en, key) ? key : 'openFailed'))
        const noticeListeners = new Set()
        let notice = null
        const notify = value => {
          if (notice?.sessionId && notice.sessionId !== value?.sessionId) controller.discard(notice.sessionId)
          notice = value
          for (const listener of noticeListeners) listener()
        }
        const noticeSource = {
          getSnapshot: () => notice,
          subscribe(listener) { noticeListeners.add(listener); return () => noticeListeners.delete(listener) },
        }
        ctx.effect(() => () => { noticeListeners.clear(); notice = null }, 'side-question: notices')
        function useT() {
          React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot())
          return t
        }
        function report(error, sourceId) {
          if (lifetime.signal.aborted) return
          const code = Object.hasOwn(DICT.en, error?.code) ? error.code : 'failed'
          notify({ sourceId, code, sessionId: error?.sessionId })
          console.error('[dsh-side-question]', code)
        }
        function SelectionActions(props) {
          const translate = useT()
          const sourceModel = props.useProjection(value => value)
          const [busy, setBusy] = React.useState(false)
          const mounted = React.useRef(false)
          React.useEffect(() => { mounted.current = true; return () => { mounted.current = false } }, [])
          const enabled = props.useSession(s => !s.removed && (s.subagent === null || s.subagent.address.mode === 'continuable'))
          React.useEffect(() => { if (!enabled) props.dismiss() }, [enabled, props.dismiss])
          if (!enabled) return null
          return h(React.Fragment, null, h('style', null, CSS),
            h('div', { className: 'dssq-actions', role: 'group', 'aria-label': translate('title'), onPointerDown: event => event.preventDefault() },
              h('button', { className: 'dssq-button', type: 'button', disabled: busy, onClick() {
                const text = props.readText()
                if (text === null) return props.dismiss()
                if (props.inputActions.insertQuote(text)) { props.clearSelection(); props.dismiss() }
              } }, translate('quote')),
              h('button', { className: 'dssq-button', type: 'button', disabled: busy, 'aria-busy': busy, onClick() {
                const text = props.readText()
                if (text === null) return props.dismiss()
                const sourceSelection = sourceModel?.next ?? sourceModel?.lastUsed ?? null
                setBusy(true)
                notify(null)
                controller.open(props.sessionId, text, {
                  beforeOpen: sessionId => applySideQuestionModel(sessionId, sourceSelection),
                }).then(() => {
                  if (mounted.current) { props.clearSelection(); props.dismiss() }
                }).catch(error => report(error, props.sessionId)).finally(() => { if (mounted.current) setBusy(false) })
              } }, translate(busy ? 'opening' : 'side'))))
        }
        function Notice(props) {
          const translate = useT()
          const value = React.useSyncExternalStore(noticeSource.subscribe, noticeSource.getSnapshot)
          const [busy, setBusy] = React.useState(false)
          if (!value || value.sourceId !== props.sessionId) return null
          return h(React.Fragment, null, h('style', null, CSS), h('div', { className: 'dssq-status dssq-error', role: 'alert' },
            h('strong', null, translate('errorTitle')), h('div', null, translate(value.code)),
            value.sessionId ? h('div', null, translate('recovery'), h('code', null, value.sessionId),
              h('button', { type: 'button', className: 'dssq-button', disabled: busy, onClick() {
                setBusy(true)
                controller.recover(value.sessionId).then(() => notify(null)).catch(error => report(error, props.sessionId)).finally(() => setBusy(false))
              } }, translate(busy ? 'opening' : 'recover'))) : null,
            h('button', { type: 'button', className: 'dssq-button', disabled: busy, onClick: () => notify(null) }, translate('dismiss'))))
        }
        function SettingsIcon(props) {
          const size = props !== null && typeof props === 'object' && typeof props.size === 'number' ? props.size : 18
          return h('svg', {
            width: size, height: size, viewBox: '0 0 36 36', 'aria-hidden': true,
            fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
          },
          h('path', { d: 'M8 8.5h20a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-8l-5 3.5v-3.5H8a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z' }),
          h('path', { d: 'M22 8.5v17' }),
          h('path', { d: 'M13 14.3c-2 0-2.5 1.6-2.5 3.7H13v-2.4h-2.2M18.5 14.3c-2 0-2.5 1.6-2.5 3.7h2.5v-2.4h-2.2' }))
        }
        function SettingsSection() {
          const translate = useT()
          const settings = React.useSyncExternalStore(settingsSource.subscribe, settingsSource.getSnapshot)
          const [catalog, setCatalog] = React.useState({ status: 'loading' })
          const [reload, setReload] = React.useState(0)
          React.useEffect(() => {
            let active = true
            setCatalog({ status: 'loading' })
            readCatalog().then(value => {
              if (!active) return
              setCatalog({ status: 'ready', value })
              seedDefaultSelection(value.default)
            }).catch(error => {
              if (active) setCatalog({ status: 'error', message: error instanceof Error ? error.message : String(error) })
            })
            return () => { active = false }
          }, [reload])
          const catalogDefault = catalog.status === 'ready' ? normalizeSelection(catalog.value.default) : null
          const selected = settings.defaultSelection ?? catalogDefault
          const groups = catalog.status === 'ready' && Array.isArray(catalog.value.groups) ? catalog.value.groups : []
          const selectedGroup = groups.find(group => group.id === selected?.provider)
          const selectedModel = selectedGroup?.models.find(model => model.id === selected?.model)
          const efforts = Array.isArray(selectedModel?.reasoning?.efforts) ? selectedModel.reasoning.efforts : []
          const effortMissing = selected?.reasoningEffort !== undefined && !efforts.some(effort => effort.id === selected.reasoningEffort)
          const describe = selection => {
            if (selection === null) return ''
            if (catalog.status !== 'ready') return `${selection.provider} / ${selection.model}`
            const group = catalog.value.groups.find(candidate => candidate.id === selection.provider)
            const model = group?.models.find(candidate => candidate.id === selection.model)
            const effort = selection.reasoningEffort === undefined
              ? translate('settingsEffortDefault')
              : model?.reasoning?.efforts.find(candidate => candidate.id === selection.reasoningEffort)?.name ?? selection.reasoningEffort
            return `${group?.name ?? selection.provider} / ${model?.name ?? selection.model} · ${effort}`
          }
          const chooseMode = mode => {
            if (mode === settings.mode) return
            if (mode === MODEL_MODE.default) {
              saveSettings({ mode, defaultSelection: settings.defaultSelection ?? catalogDefault })
            } else {
              saveSettings({ mode })
            }
          }
          const chooseModel = value => {
            if (!value) return
            try {
              const parsed = JSON.parse(value)
              if (typeof parsed?.provider !== 'string' || typeof parsed?.model !== 'string') return
              saveSettings({ mode: MODEL_MODE.default, defaultSelection: { provider: parsed.provider, model: parsed.model } })
            } catch { /* a malformed option value is ignored */ }
          }
          const chooseEffort = effort => {
            if (selected === null) return
            saveSettings({
              mode: MODEL_MODE.default,
              defaultSelection: {
                provider: selected.provider,
                model: selected.model,
                ...(effort === '' ? {} : { reasoningEffort: effort }),
              },
            })
          }
          const statusLine = catalog.status === 'loading' ? translate('settingsLoading')
            : catalog.status === 'error' ? translate('settingsLoadFailed')
              : describe(selected)
          const modelValue = selected === null ? '' : JSON.stringify({ provider: selected.provider, model: selected.model })
          const selectedMissing = selected !== null && catalog.status === 'ready' && selectedModel === undefined
          return h('section', { className: 'dssq-settings' },
            h('style', null, CSS),
            h('h2', null, translate('settingsTitle')),
            h('p', { className: 'dssq-settingsIntro' }, translate('settingsIntro')),
            h('div', { className: 'dssq-settingsCard' },
              h('div', { className: 'dssq-settingsRow' },
                h('div', null,
                  h('div', { className: 'dssq-settingsTitle' }, translate('settingsModelSource')),
                  h('div', { className: 'dssq-settingsHint' }, translate('settingsModelSourceHint'))),
                h('div', { className: 'dssq-segmented', role: 'group', 'aria-label': translate('settingsModelSource') },
                  h('button', { type: 'button', 'aria-pressed': settings.mode === MODEL_MODE.follow, className: 'dssq-segment', onClick: () => chooseMode(MODEL_MODE.follow) }, translate('settingsFollow')),
                  h('button', { type: 'button', 'aria-pressed': settings.mode === MODEL_MODE.default, className: 'dssq-segment', onClick: () => chooseMode(MODEL_MODE.default) }, translate('settingsDefault')))),
              h('div', { className: 'dssq-defaultLine' }, translate('settingsCurrentDefault'), ' ', h('strong', null, statusLine)),
              catalog.status === 'error' ? h('div', { className: 'dssq-settingsHint' }, catalog.message) : null,
              catalog.status === 'error' ? h('button', { type: 'button', className: 'dssq-button', onClick: () => setReload(value => value + 1) }, translate('settingsRetry')) : null,
              settings.mode === MODEL_MODE.default ? h('div', { className: 'dssq-selectors' },
                h('label', { className: 'dssq-selectField' },
                  h('span', { className: 'dssq-selectLabel' }, translate('settingsModelLabel')),
                  h('select', {
                    className: 'dssq-select',
                    value: modelValue,
                    disabled: catalog.status !== 'ready',
                    onChange: event => chooseModel(event.target.value),
                  },
                  h('option', { value: '' }, catalog.status === 'ready' ? translate('settingsModelPlaceholder') : translate('settingsLoading')),
                  selectedMissing ? h('option', { value: modelValue }, `${selected.provider} / ${selected.model}`) : null,
                  ...groups.map(group => h('optgroup', { key: group.id, label: group.name },
                    ...group.models.map(model => h('option', { key: model.id, value: JSON.stringify({ provider: group.id, model: model.id }) }, model.name)))))),
                h('label', { className: 'dssq-selectField' },
                  h('span', { className: 'dssq-selectLabel' }, translate('settingsEffortLabel')),
                  h('select', {
                    className: 'dssq-select',
                    value: selected?.reasoningEffort ?? '',
                    disabled: selected === null || efforts.length === 0,
                    onChange: event => chooseEffort(event.target.value),
                  },
                  h('option', { value: '' }, translate('settingsEffortDefault')),
                  effortMissing ? h('option', { value: selected.reasoningEffort }, selected.reasoningEffort) : null,
                  ...efforts.map(effort => h('option', { key: effort.id, value: effort.id }, effort.name)))))
                : h('p', { className: 'dssq-settingsHint' }, translate('settingsFollowHint')),
              catalog.status === 'ready' ? h('div', { className: 'dssq-settingsHint' }, translate('settingsDefaultHint')) : null,
              h('p', { className: 'dssq-settingsNote' }, translate(settings.mode === MODEL_MODE.default ? 'settingsNoteDefault' : 'settingsNoteFollow'))))
        }
        function FixedChatView(props) { return props.renderSlot('conversation.session', { view: 'chat' }) }
        function ConversationBody(props) {
          return props.renderFactorySlot('conversation.content', { variant: 'embedded', phase: 'active', hero: false }, { slots: { views: FixedChatView } })
        }
        function TabBody(props) {
          const translate = useT()
          const { tab } = props.useTabInfo()
          const resource = props.useResource(tab.contentId)
          const id = parseAddress(tab.contentId)
          const warning = React.useSyncExternalStore(modelWarningSource.subscribe, () => modelWarningSource.get(id))
          return h('section', { className: 'dssq-root', 'aria-label': translate('title') },
            h('style', null, CSS),
            h('p', { className: 'dssq-note' }, translate('hint')),
            warning !== null ? h('div', { className: 'dssq-warning', role: 'status' }, translate(warning)) : null,
            resource.value ? h('div', { className: 'dssq-chat' },
              h(props.SessionProvider, { session: resource.value.reference }, props.renderSlot(CHAT_SLOT, {})))
              : h('div', { className: `dssq-status${resource.status === 'failed' || resource.status === 'none' ? ' dssq-error' : ''}`, role: resource.status === 'loading' ? 'status' : 'alert' },
                translate(resource.status === 'loading' ? 'loading' : 'openFailed'),
                resource.status !== 'loading' && id ? h('button', { type: 'button', className: 'dssq-button', onClick() {
                  chatResources.retry(tab.contentId)
                } }, translate('retry')) : null))
        }
        ctx.effect(() => ctx.resources.register(chatResources), 'side-question: resource')
        ctx.effect(() => ctx.sidebarRightTabs.register({ id: TAB_ID, kind: PROTOCOL, patterns: [`dsh-resource://${PROTOCOL}/session/**`], canOpen: address => parseAddress(address) !== undefined, title: () => t('title') }), 'side-question: tab type')
        ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({ name: 'sidebar.right.pane.tab', key: TAB_ID, children: { [CHAT_SLOT]: { kind: 'single', scope: 'session' } } }, TabBody))
        ctx.slots.inject(CHAT_SLOT, () => ctx.slots.register({ name: CHAT_SLOT }, ConversationBody))
        // The stock quote consumer wins gesture admission before later consumers.
        // Intentionally extend ONLY its keyed surface; keep its original quote action.
        // Unloading restores the stock surface, admission, positioning, and dismissal.
        ctx.slots.inject('conversation.chat.text-interaction', () => ctx.slots.register({ name: 'conversation.chat.text-interaction', key: 'quote', priority: -10 }, SelectionActions))
        ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({ name: 'conversation.input.dock', id: TAB_ID, order: 90 }, Notice))
        ctx.slots.inject('settings.section', () => ctx.slots.register({ name: 'settings.section', id: TAB_ID, order: 35, label: () => t('settingsNav') }, SettingsSection))
        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({ name: 'settings.section.icon', id: TAB_ID, order: 35 }, SettingsIcon))
      },
    }
