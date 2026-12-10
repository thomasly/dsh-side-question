# 验证记录

环境：Windows，DSH Web 0.2.2-rc.5，2026-12-10。

## 自动检查

- `npm run build`：通过，由 `src/` 生成 `lib/client.js`，无第三方构建依赖。
- `npm run check`：Host 入口和构建产物语法检查通过。
- `npm test`：**34/34 通过**。
- `npm pack`：成功；归档包含 Host 入口、Client 产物、源码、bundle 清单、中英文 locale、原创图标、构建脚本和测试。

测试覆盖：

- 新建会话只传源工作目录，不复制主会话记录、附件、草稿或父会话；
- 引用保留所选原文，不调用 fork 或自动发送；
- 重复点击共享同一个创建过程，不会建出多个会话；
- 创建过程中切换主会话不会把侧栏开到别的会话下面；
- 失败时暂存引用，恢复同一会话且不重复插入；
- 卸载、取消、关闭提示时释放资源；
- 模型来源：跟随当前选择；默认模式使用插件保存的模型与思考强度（初始从 DSH 当前默认值 seed）；跟随不会覆盖插件默认；
- Host 路由只对目标会话调用 `agent.model.select`，不写全局默认；
- 模型钩子在引用写入后、侧栏打开前执行，失败不阻塞打开；
- 资源协议地址校验、资源流生命周期和显式重试。

## 运行时核验

当前 profile 以本地目录链接安装本插件。0.1.0 首次安装时 DSH 返回 `application: applied`。更新到 0.3.0 后，通过插件管理器重新加载 `include:side-question`（禁用再启用，均返回 `applied`）；Host 模型路由 `/dsh-side-question/model` 已注册（无认证 POST 返回 403，说明被 DSH 认证检查拦截），`settings.section` 与图标入口仍然激活。profile 页面的版本号可能显示旧值，重装或重启后才会刷新。

运行时确认：

- Host 条目 `include:side-question` 已出现；
- `conversation.chat.text-interaction` 的 `quote` 单元由 `dsh-side-question/client` 以 `priority: -10` 激活，内置单元退居备用；
- `sidebar.right.pane.tab` 的 `dsh-side-question` 单元已激活；
- `dsh-side-question.conversation` 子单元已声明、注册并激活；
- `settings.section` 中出现 `dsh-side-question/client` 的「侧边提问」入口（order 35），并注册了对应图标；
- Host 路由 `/dsh-side-question/model` 已注册，并经 `connection.requestRejection` 做同源/认证检查。
- 2026-12-10：用户刷新页面后确认设置页可用，能正常显示并选择模型来源、默认模型和思考强度。

## 修复记录

- 2026-12-10：设置页首次打开报 `cannot get property "remote" without inject`，补 `remote` 后又报 `cannot get property "remote.session" without inject`。对照官方模型选择插件的声明，客户端 `inject` 需要同时包含 `'remote'` 和 `'remote.session'`；已补齐。
- 2026-12-10：按需求把默认模型改为插件独立设置，不再使用 DSH 全局默认。设置页直接提供模型和思考强度选择；打开侧栏前通过 Host 路由 `/dsh-side-question/model` 只对目标会话调用 `agent.model.select`，不调用会写全局默认的 `session.selectModel`。重新加载插件后 Host 路由已注册，34/34 测试通过。

## 仍未完成的页面验收

浏览器测试工具访问 DSH 测试页面时仍要求认证，没有绕过登录，也没有读取或转移任何认证信息。因此以下项目没有做端到端验收：

- 真实划选时的浮层位置；
- 点击后侧栏标签的实际显示；
- 主输入框草稿保持不变的视觉核对；
- 跟随模式是否把主会话的模型与思考强度正确应用到新会话；
- 插件默认模型是否通过 Host 路由只应用到目标会话，且不改变 DSH 全局默认；
- 深浅主题和图标在真实界面中的显示；
- 真实模型发送、流式收流、停止和失败恢复；
- 浏览器控制台无错误的最终确认。

自动化测试验证的是模型来源决策、插件接线、隔离边界和资源生命周期，不等于真实页面或真实 LLM 请求验收。安装和运行时注册成功也不等于页面交互验收通过。

## 隔离边界

不继承主会话聊天历史。默认系统提示、项目规则、权限、默认模型和已启用的全局记忆仍按普通新会话配置生效；本插件不绕过这些设置，也不宣称完全隔绝。

临时失败引用只保存在当前页面内存和 Session 持有中；关闭提示、刷新页面或卸载插件会放弃这份暂存。插件不删除新建会话，也不修改主草稿。
