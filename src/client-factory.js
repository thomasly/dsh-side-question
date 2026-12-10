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
`
    return {
      name: 'dsh-side-question/client',
      inject: ['slots', 'locale', 'sessions', 'conversation', 'resources', 'sidebarRight', 'sidebarRightTabs'],
      apply(ctx) {
        const lifetime = new AbortController()
        ctx.effect(() => () => lifetime.abort(), 'side-question: lifetime')
        ctx.effect(() => ctx.locale.register(NS, DICT), 'side-question: locale')
        const t = ctx.locale.bind(NS)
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
                setBusy(true)
                notify(null)
                controller.open(props.sessionId, text).then(() => {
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
        function FixedChatView(props) { return props.renderSlot('conversation.session', { view: 'chat' }) }
        function ConversationBody(props) {
          return props.renderFactorySlot('conversation.content', { variant: 'embedded', phase: 'active', hero: false }, { slots: { views: FixedChatView } })
        }
        function TabBody(props) {
          const translate = useT()
          const { tab } = props.useTabInfo()
          const resource = props.useResource(tab.contentId)
          const id = parseAddress(tab.contentId)
          return h('section', { className: 'dssq-root', 'aria-label': translate('title') },
            h('style', null, CSS),
            h('p', { className: 'dssq-note' }, translate('hint')),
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
      },
    }
