# VERIFY — 0.3.0-rc.5-v2.0.2

> 适配版本：在 DeepSeek Harness 0.3.0-rc.5 上验证本插件。业务代码零改动；本版唯一的代码改动是
> `package.json` 的 `version`（→ `0.3.0-rc.5-v2.0.2`）与 `engines.dsh` 下限（`>=0.3.0-rc.4` → `>=0.3.0-rc.5`）。
> 本轮做到验收、文档与提交为止，待用户明确同意后才发布。

## 1. 适配结论

换 harness 版本线（0.3.0-rc.4 → 0.3.0-rc.5）时逐条核对：

- host 端不 import 任何 `@deepseek-ai/*` 包，只用 Node 内置模块与 cordis 服务；客户端只 `require` `react` 与 `@deepseek-ai/dsh-client-ui-primitives`。
- 把 rc.4 与 rc.5 的 388 个 `@deepseek-ai/*` 包逐个比对：排除 `package.json` 后只有 10 个包的内容不同：
  - `dsh-client-modules`（`lib/index.js` 里仅嵌的构建 commit hash 变了）；
  - `dsh-exec-host`（`lib/daemon.js` 首行注释里的版本号变了）；
  - `dsh-client-ui-settings-general`、`dsh-client-ui-settings-account`、`dsh-client-ui-connectors`、`dsh-client-ui-sidebar`、`dsh-timeline`（压缩后的 `lib/client.js` 里只把版本字符串 `0.3.0-rc.4` 改成 `0.3.0-rc.5`，页面结构、槽位名、菜单、账号接口与导出内容都没有变化）；
  - `dsh-cua-windows`（原生二进制文件）；
  - `dsh-tool-pwsh`（PowerShell 工具的参数与持久 shell 处理）；
  - `dsh-client-ui-tool`（终端 / bash 工具卡片的渲染与文案）。
- 其中只有前两类「看起来像客户端」的包与本插件有间接关系：`dsh-client-modules` 只改 commit hash，说明 `window.__ModuleLoader__.load` 机制未变；改到内容的几个 UI 包都只是版本字符串。`dsh-cua-windows`、`dsh-tool-pwsh`、`dsh-client-ui-tool` 不在本插件的调用链里。
- 本插件依赖的 host 服务包（`dsh-host-webserver`、`dsh-permission-presets`、`dsh-user-approval`、`dsh-agent-default-model`、`dsh-session*`、`dsh-storage-domain`、`dsh-llm`、`dsh-working-directory`、`dsh-plugin-manager` 等）的源内容与 rc.4 相同，只有 manifest 里的版本号与相互依赖声明变化。

因此本版没有业务代码改动。

## 2. 验证环境

本机运行实例在 2026-12-25 已是 harness `0.3.0-rc.5`（设置页显示「当前版本：0.3.0-rc.5」，安装目录的 `@deepseek-ai/dsh` 版本也是 `0.3.0-rc.5`）。profile 里装的还是上一轮发布的 `dsh-plugin-besket` `0.3.0-rc.4-v2.0.1`（没改 `link:`、没重装）；它在本轮只读验证中由 rc.5 正常加载。没有另起隔离实例，也没有把 dev 版本装进 profile：验证的是 rc.5 对 v2.0.1 运行时（与 dev 版本运行时代码相同）的兼容性。`dsh --profile <profile 名> --dump-config` 会写 profile 下的 `cordis.yml`，在本机用完全访问执行。

## 3. 实测结果（2026-12-25）

| 项 | 结果 |
| --- | --- |
| harness 版本 | 设置页底部「当前版本：0.3.0-rc.5」；安装目录 `@deepseek-ai/dsh` 的 `package.json` 为 `0.3.0-rc.5` |
| `dsh --profile <profile 名> --dump-config` | exit 0；1737 行，0 error / 0 warn；七行 `besket*` 全在（主行 + session / turn / restart / notify / cost / approve），`name` 为 `dsh-plugin-besket` 与 `dsh-plugin-besket/<组件>` |
| `GET /api/besket/restart/status` | 200；`version: 0.3.0-rc.4-v2.0.1`（profile 里仍装已发布版，dev 未装），`ok: true`、`canRestart: true`、`canShutdown: true` |
| 六条组件探针（页面上下文） | `session` / `turn` / `restart` / `notify` / `cost` / `approve` 全 200；前五条 `ok: true`、`enabled: true`，`approve` 额外回报 `presetReady: true` |
| 旧前缀 `/api/agent-control/restart/status` | 404 |
| `window.__dshBesket` / `window.__dshAgentControl` | `object` / `undefined`；`usingNativePrimitives()` 为 `true` |
| `window.__dshBesket.features()` | 六项全 `true`（session / turn / restart / notify / cost / approve） |
| `GET /api/besket/sessions`、`GET /api/besket/turns?sessionId=…` | 200、`ok: true`；会话行含 `sessionId / workspaceTitle / cwd / running / live / removable / reasons`，轮次接口返回数字数组 |
| 设置页（打开设置后逐节点击并读对话框文本） | 导航列出「热重启」「任务完成提醒」「每轮花费」「自动审批」；「热重启」有运行状态 / 最近一次重启 / 重启 DSH / 关闭实例；「任务完成提醒」有任务完成时响铃 / 音效 / 试听 / 提醒范围 / 系统通知 / 尚未授权 / 测试通知；「每轮花费」有每轮显示花费 / 价目表 / 保存价目表 / 恢复内置价目表；「自动审批」有启用自动审批门控 / 判定模型 / 预设已就绪 |

## 4. 离线测试

9 个测试文件逐个直跑，364 项全绿：

```
restart 54 · restart-helper 22 · host 85 · client 94 · features 18 · locale 5 · turn-delete 26 · session-delete 40 · approve 20
node --check 28 个源码 / 测试文件通过
```

## 5. 仍然未验证

- 本版没有在 rc.5 上重跑破坏性操作链路（会话删除、轮次删除、热重启、关闭实例）——只做了只读探针、只读数据接口与设置页渲染；相关 host 服务包内容与 rc.4 相同，但没跑过不算验证过。
- 本轮没有隔离实例；`0.3.0-rc.5-v2.0.2` 这个 dev 版本本身没有装进 profile 跑（只改了 `package.json` 的版本号与 `engines.dsh`，运行时代码与已发布版相同）。
- 发布：本版还在 dev 分支，未 push / tag / Release；需要用户明确同意才发布。
- `0.3.0-rc.3-v2.0.0` 与 `0.3.0-rc.4-v2.0.1` 原有的未验证项本版没有重跑。

## 6. 说明

- 已发布版 `0.3.0-rc.4-v2.0.1` 的 `engines.dsh` 是 `>=0.3.0-rc.4`，所以 rc.5 仍接受并加载它；新版本线把下限提到 `>=0.3.0-rc.5`，发布并装进 profile、重启后才由 live 实例回报新版本号。
- 隐私检查：已过。
