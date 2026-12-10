# 侧边提问 · dsh-side-question

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![DSH](https://img.shields.io/badge/DSH-0.2.2--rc.5-4d6bfe)
![Platform](https://img.shields.io/badge/platform-DSH%20Web-2f9e63)
![Tests](https://img.shields.io/badge/tests-33%20passing-2f9e63)

**在回复里选中一段话，右侧开一个只带着这段引用的全新会话；主对话、主草稿和历史都不动。**

一个 [DeepSeek (DSH)](https://github.com/deepseek-ai/deepseek-harness) Web 插件，仿 Antigravity 的 Side Question：选中即问，不打断主线。

---

## 它解决什么问题

读长回答时，经常想追问其中一句，但又不想把整段对话拖进主线：

- 用原生「引用文本」会把引用插进**主输入框**，可能覆盖你正在写的草稿；
- 直接把问题发在主对话里，主线的上下文会越来越长，追问和正事混在一起；
- 另开一个会话，又得手动复制那段话，还要重新找同一个工作目录。

这个插件把这三步合成一步：**选中 → 点「侧边提问」→ 右侧新会话里已经放好引用**，你补一句问题就能发送。主对话不切换，主草稿不动。

## 功能

| 能力 | 说明 |
| --- | --- |
| **划选即用** | 在助手回复里选中文字，浮层显示「引用文本」和「侧边提问」 |
| **引用先入草稿** | 所选文字以 DSH 原生引用块进入新会话输入框，**不会自动发送**，也不触发模型请求 |
| **真正的新会话** | 不 fork、不复制主会话的记录、摘要、附件、草稿或会话引用；模型只在「跟随」模式下显式应用 |
| **主草稿隔离** | 引用只写进侧边会话；主输入框和主会话草稿保持原样 |
| **原生聊天** | 侧边会话复用 DSH 的 Conversation、模型选择、停止、重试和草稿恢复 |
| **模型来源可选** | DSH 设置 → 侧边提问 里可选「跟随当前对话」或「使用侧边提问默认模型」；后者可直接选模型与思考强度，只影响侧边提问 |
| **原生侧栏** | 标签、分栏、浮动、折叠、关闭都由 DSH 右侧栏管理 |
| **重复点击保护** | 同一次创建过程中的重复点击不会建出多个会话 |
| **失败可恢复** | 创建或切换会话失败时保留新会话 ID 和引用暂存，可「恢复打开」同一会话，不重复插入 |
| **跟随主题与语言** | 只用 DSH 主题令牌；中文和英文界面文案 |
| **无额外服务** | 不连接外部服务、没有数据库、没有第三方依赖；只有一个受 DSH 同源/认证检查保护的本地模型路由 |

## 和已有侧聊插件的区别

DSH 市场里已有一些侧聊插件（如 side-session、quote-sidechat、ask-aside）。它们大多**继承主会话上下文**，或把回复回传到主线。

这个插件的取舍相反：**只带选中的引用，不继承聊天历史**。适合「问一句就走」的独立追问，而不是把侧聊当成主线的延伸。新会话仍会正常加载 DSH 的系统提示、项目规则和已启用的全局记忆，这一点在下面单独说明。

## 安装

### 方式一：插件页面（推荐）

1. 打开 DSH 的 **插件** 页面。
2. 点 **添加插件**。
3. 粘贴仓库地址：

   ```text
   https://github.com/thomasly/dsh-side-question
   ```

4. 安装后按页面提示启用；不需要重启 DSH。

### 方式二：本地目录

把仓库克隆到本地，在 **插件 → 添加插件** 里选择该目录。也可以让 Agent 用 `plugin_manager install_bundle` 安装本地目录；不要手工改 profile 的 `package.json` 或 `cordis.patch.yml`。

### 方式三：命令行

```sh
dsh plugin --profile web add https://github.com/thomasly/dsh-side-question.git
```

把 `web` 换成你实际使用的 profile 名称。

**要求：**

- DSH **0.2.2-rc.5** 的 Web GUI（`engines.dsh` 声明为 `>=0.2.2-rc.5 <0.2.3-0`）。
- DSH 自带的划选引用、原生 Conversation、资源注册和右侧栏组件；不需要额外安装这些依赖。
- 插件不需要构建步骤，仓库里已包含生成的 `lib/client.js`。

## 使用

1. 在聊天回复中划选一段文字。
2. 浮层出现「引用文本」「侧边提问」。
3. 点「侧边提问」。
4. 右侧新增一个独立会话标签，引用已经在该会话的输入框里。
5. 补充你的问题，用原生发送按钮发送。

后续可以在这个侧边会话里连续追问；关闭、移动、分栏和折叠都用 DSH 右侧栏原本的操作。

每次新的划选都会创建新的独立会话。**同一次创建过程中的重复点击不会重复创建**；创建完成后再划选，才会再开一个。

打开前可以在 **DSH 设置 → 侧边提问 → 模型来源** 里选择使用哪个模型。

## 模型与思考强度

设置页提供两档：

| 选项 | 新侧边会话使用什么 |
| --- | --- |
| **跟随当前对话** | 读取主会话当前记录的模型和思考强度，应用到新会话 |
| **使用侧边提问默认模型** | 在这个设置项里直接选择模型和思考强度；只用于侧边提问 |

「使用侧边提问默认模型」第一次打开时会用 DSH 当前默认值作为初始选择，之后以这里的设置为准。模型和思考强度按浏览器保存在 `localStorage`，不写入 DSH 的全局配置；两台电脑或不同浏览器可以各自选择。

**这里的设置不会修改 DSH 的全局默认模型，也不会影响其它会话或功能。** 插件只在新会话打开前，通过一个受 DSH 同源/认证检查保护的本地 Host 路由，对目标会话调用 `agent.model.select`；它不调用会写全局默认的 `session.selectModel`。

如果模型读取或切换失败，侧边会话顶部会显示「模型设置未能应用，侧边会话已使用默认模型」；聊天本身仍可继续，不会因此打不开。

## 「独立」到底独立什么

**不调用 fork，不复制主会话历史。** 创建时只从主会话取一项：**工作目录**。以下内容都不会带过去：

- 聊天记录、摘要、工具调用记录；
- 附件、输入框草稿、队列消息；
- 模型与思考强度设置不会作为聊天记录复制；选择「跟随当前对话」时，插件会显式读取主会话当前的选择并应用到新会话（见上一节）；
- 会话引用、父会话关系。

进入新会话输入框的唯一新增内容是**你选中的那段文字**。引用不会自动发送，也不会在创建时发起任何模型请求。

### 它不是「完全没有任何背景」

DSH 的新会话仍会按正常配置加载：

- 默认 Agent 模式和系统提示；
- 全局规则、项目指令（`AGENTS.md` 等）；
- 已启用的记忆插件提供的全局记忆；
- 当前工作目录对应的权限和工具设置。

这些是 DSH 本身的行为，本插件不绕过、不关闭，也不宣称完全隔绝。如果你需要真正零背景的模型请求，那是另一个层面的配置，不是这个插件能保证的。

### 引用怎么发送

引用按 DSH 原生格式序列化为普通引用文本，不带主会话链接。实际发送、流式回答、停止、失败后保留草稿，全部由 DSH 原生 Conversation 负责。

## 恢复与排障

| 错误码 | 界面提示 | 怎么处理 |
| --- | --- | --- |
| `navigationChanged` | 主会话已切换，本次侧栏操作已停止 | 回到原来的主会话，在提示里点「恢复打开」；不会重复创建会话或重复插入引用 |
| `emptySelection` | 选中的文字已失效，请重新划选 | 重新选中文字再点一次 |
| `missingDirectory` | 暂时无法确定会话的工作目录 | 确认当前会话已绑定工作区，稍后重试 |
| `openFailed` | 独立会话无法打开 | 点侧栏里的「重试」重连同一会话；不会新建会话 |
| `draftConflict` | 新会话已有草稿或正在发送，未覆盖原内容 | 不会覆盖原草稿；先处理该会话，或关闭提示放弃这一次 |
| `quoteFailed` | 引用暂时无法放入输入框 | 确认新会话输入框可编辑后重试 |
| `cancelled` | 插件已关闭，操作已停止 | 重新启用插件后再试 |
| `invalidAddress` | 侧边会话地址无效 | 关闭该标签，重新划选 |
| `failed` | 无法打开侧边会话 | 查看浏览器控制台 `[dsh-side-question]` 日志，确认 DSH 版本和插件是否启用 |

补充说明：

- **创建期间切换了主会话**：插件不会把侧栏开到别的会话下面。新会话和引用会在本页内存里暂存，回到原主会话后点「恢复打开」即可。**刷新页面、卸载插件或关闭提示会放弃这份暂存**，所以请先恢复打开再刷新。
- **侧栏资源加载失败**：标签里的「重试」会显式唤醒同一个资源流，不会关闭标签，也不会新建会话。
- **看不到「侧边提问」按钮**：DSH 只让第一个接管划选浮层的组件显示界面。如果另一个划选插件优先级更高，本插件的按钮可能不出现。停用那个插件，或停用本插件，都能恢复原来的行为。
- **侧边会话一直空白或打不开**：确认 DSH 版本在兼容范围内；必要时在浏览器控制台看有没有 `slot entry crashed` 或 `[dsh-side-question]` 错误。
- **模型设置未应用**：侧边会话顶部会显示「模型设置未能应用，侧边会话已使用默认模型」。检查 DSH 的模型目录是否可用，或重新在设置里选择模型来源。

## 工作原理

全部走 DSH 的公开扩展点，没有 iframe、没有 DOM 选择器定位、没有替换应用壳、也没有加载 DSH 的内部 Client 包。

1. **划选浮层**：以 `priority: -10` 注册到原生 `conversation.chat.text-interaction` 的 `quote` 单元。这样保留原有「引用文本」按钮，同时增加「侧边提问」，沿用原生的选区校验、浮层定位和消失行为。
2. **新建会话**：调用 `ctx.sessions.create({ cwd })`，**不传 `sessionId`**，因此 Host 创建一个全新的普通会话，不会 fork，也不会读取源会话的事件。
3. **写入引用**：保留新会话的 `SessionReference`，等 `ready` 后通过 `ctx.conversation.input.for(binding.ctx)` 拿到输入框，再调用 `insertQuote(text)` 写入原生引用块。
4. **打开侧栏**：注册自己的资源协议、标签类型和子 Slot，用 `ctx.sidebarRight.openResource(address, { destination: 'sidebar' })` 打开。标签体通过 `SessionProvider` 绑定新会话，再用 `renderFactorySlot('conversation.content', ...)` 渲染原生聊天。
5. **防串会话**：异步创建完成后会再次核对 `ctx.sidebarRight.mounted` 是否还是发起时的主会话；不是就停下来，避免把侧栏开到别的会话下面。
6. **模型来源**：设置页用 DSH 的 `settings.section` 扩展点注册，模型和思考强度直接存在 `localStorage`。打开侧栏前读取 `session.modelCatalog` 取得模型目录，再按设置调用插件 Host 路由 `/dsh-side-question/model`；路由只对目标会话调用 `agent.model.select`，不写全局默认。

### 目录结构

| 路径 | 作用 |
| --- | --- |
| `index.js` | Host 入口，故意为空；本插件不修改模型上下文 |
| `lib/client.js` | 构建产物，浏览器加载的惰性模块 |
| `src/core.mjs` | 新建会话、写入引用、资源生命周期、失败恢复和模型来源决策的纯逻辑 |
| `src/client-factory.js` | 浮层按钮、侧栏标签、设置页、模型应用和原生 Conversation 的界面注册 |
| `cordis.patch.yml` | bundle 清单，插入 Host 行 |
| `locale/` | 中文和英文的插件标题与描述 |
| `assets/icon-180.png` | 市场卡片用的 180×180 位图 |
| `tests/` | 引用隔离、重复点击、切换会话、资源释放等回归测试 |

## 兼容性与边界

- 只支持 **DSH Web**；Desktop 和 CLI 没有这个界面。
- 针对 **0.2.2-rc.5** 开发，兼容范围写在 `engines.dsh`。DSH 升级后如果公开 Slot 或服务签名变化，可能需要跟着更新。
- 只处理聊天回复里的划选；不拦截文件预览、输入框或其它区域的选区。
- 侧栏会话的布局、草稿和聊天记录沿用 DSH 自己的浏览器存储和会话存储；插件没有独立的数据库，也不读取历史来重组上下文。
- 未发送的空会话是否出现在会话列表里，遵循 DSH 自己的空会话筛选规则。
- 插件只提供一个本地 Host 路由 `/dsh-side-question/model`，用于只改目标会话模型；该路由经 DSH `connection` 的同源/认证检查，不读取或保存凭据。

## 数据与隐私

- 选中的文字只在浏览器里被读取，然后写进新会话的 DSH 草稿；发送时由 DSH 按正常消息处理。
- 插件没有自己的服务端、上传接口、遥测或第三方请求。
- 侧边会话的聊天记录保存在 DSH 的会话存储里；关闭标签不会删除或停止已发送的会话。
- 临时失败引用只保存在当前页面内存和 Session 持有中；关闭提示、刷新或卸载会放弃这份暂存。
- 模型来源、默认模型和思考强度只存在当前浏览器的 `localStorage`，不上传、不写入 DSH 全局配置。
- 本地 Host 路由只对目标侧边会话应用模型选择，不写全局默认，也不读取聊天记录或凭据。

## 卸载

在 **插件** 页面停用或移除本插件即可。原来的「引用文本」浮层会自动恢复，不需要改 DSH 配置。

- 已经发送的侧边会话仍保留在会话列表里，可以正常打开。
- 已经创建但未发送的空会话是否保留，遵循 DSH 的空会话规则。
- 已有的侧边标签在插件移除后可能显示「无法查看」；关闭标签即可，不会影响聊天记录。

## 开发与测试

```sh
npm run build   # 由 src/ 生成 lib/client.js（零依赖）
npm run check   # Host 入口和构建产物的语法检查
npm test        # 33 项 Node 原生测试
npm pack        # 生成可分发的 tgz
```

测试覆盖：

- 新建会话只传工作目录，不复制主会话记录、附件、草稿或父会话；
- 引用保留所选原文，不调用 fork 或自动发送；模型选择只在打开前按设置显式应用；
- 重复点击共享同一个创建过程；
- 异步切换主会话时不串栏；
- 失败时暂存引用，恢复同一会话且不重复插入；
- 卸载、取消、关闭提示时释放资源；
- 模型来源：跟随模式复制当前选择；默认模式使用插件保存的模型和思考强度（初始从 DSH 当前默认值 seed）；跟随不会覆盖插件默认；
- Host 路由只对目标会话调用 `agent.model.select`，不写全局默认；
- 资源协议地址校验和资源流生命周期。

只修改 `src/`，不要直接编辑 `lib/client.js`；构建脚本会覆盖它。

## 验证状态

- `npm run build`、`npm run check` 通过；`npm test` **34/34 通过**。
- 已通过本地目录链接安装到当前 `web` profile：0.1.0 首次安装返回 `application: applied`；更新到 0.3.0 后重新加载插件，设置入口和 Host 模型路由已注册（无认证请求返回 403，说明路由存在并被 DSH 认证检查拦截）。同目录更新不会重新安装，profile 里的版本号可能仍显示旧值，重装后才会刷新。
- **真实页面交互验收尚未完成**：测试浏览器访问 DSH 时需要认证，没有绕过登录，因此没有对真实划选、设置里的模型/思考强度选择、Host 路由的浏览器内调用、发送/收流和控制台做端到端验收。详见 [`VERIFICATION.md`](VERIFICATION.md)。
- 本插件不重写主会话的提示词或聊天记录；它只在新会话里应用模型选择。自动化测试验证的是插件接线和隔离边界，不是对真实模型请求的验收。

## English summary

A DSH Web plugin that adds an Antigravity-style **Side question** action to selected reply text.

Select text in an assistant reply, click **Side question**, and a fresh sidebar conversation opens with only that quote in its composer. Nothing is sent automatically. The main conversation does not switch, and its draft and history stay untouched.

It deliberately does **not** fork or copy the main chat. It creates a new ordinary DSH session with the same working directory; normal system instructions, project rules, and enabled global memory still apply. The quote is inserted through DSH's native composer and rendered as ordinary quoted text.

A setting under **DSH Settings → Side question → Model source** chooses whether the new chat follows the current conversation's model and reasoning effort, or uses a side-question-only default that you select right there. That default is stored per browser in `localStorage` and never changes DSH's global default; a same-origin authenticated Host route applies it to the new session only.

Install from the Plugins page with the repository URL, or install the local directory. Requires DSH Web **0.2.2-rc.5** (declared range `>=0.2.2-rc.5 <0.2.3-0`). No external services, no credentials, no third-party services; one same-origin authenticated local route applies the model to the target session.

MIT licensed. Built by [刘阳 (thomasly)](https://github.com/thomasly).

## 许可证

[MIT](LICENSE) © 2026 刘阳 (thomasly)
