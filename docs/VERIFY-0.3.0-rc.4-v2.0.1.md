# VERIFY — 0.3.0-rc.4-v2.0.1

> 适配版本：在 DeepSeek Harness 0.3.0-rc.4 上验证本插件。业务代码零改动；本版唯一的代码改动是
> `package.json` 的 `version`（→ `0.3.0-rc.4-v2.0.1`）与 `engines.dsh` 下限（`>=0.3.0-rc.3` → `>=0.3.0-rc.4`）。
> 本轮最初做到验收、文档与提交为止；本版随后获用户同意发布（见 §7），各节实测写于发布前。

## 1. 适配结论

换 harness 版本线（0.3.0-rc.3 → 0.3.0-rc.4）时逐条核对：

- host 端不 import 任何 `@deepseek-ai/*` 包，只用 Node 内置模块与 cordis 服务；
- 把 rc.3 与 rc.4 的 388 个 `@deepseek-ai/*` 包逐个比对：排除 `package.json` 后只有 10 个包的内容不同——
  `dsh-client-modules`、`dsh-client-ui-connectors`、`dsh-client-ui-settings-account`、`dsh-client-ui-settings-general`、
  `dsh-client-ui-sidebar`、`dsh-client-ui-tool`、`dsh-cua-windows`、`dsh-exec-host`、`dsh-timeline`、`dsh-tool-bash`
  （主要是客户端 bundle 与无关子系统）；
- 本插件依赖的 host 服务包（`dsh-host-webserver`、`dsh-permission-presets`、`dsh-user-approval`、`dsh-agent-default-model`、
  `dsh-session*`、`dsh-storage-domain`、`dsh-llm`、`dsh-working-directory`、`dsh-plugin-manager` 等）的源内容与 rc.3 相同，
  只有 manifest 的版本号 / 依赖声明变化。

因此本版没有业务代码改动。

## 2. 验证环境

本机运行实例在 2026-12-20 升级到 harness `0.3.0-rc.4` 后启动；profile 里装的仍是已发布的 `dsh-plugin-besket`
`0.3.0-rc.3-v2.0.0`（GitHub release ref，未改 `link:`、未重装）。本轮没有另起隔离实例，也没有把 dev 版本装进 profile：
验证的是 rc.4 对 v2.0.0 运行时（与新 dev 版本的运行时代码相同）的兼容性。`dsh --profile <profile 名> --dump-config`
需要在工作区外写 profile 的 `cordis.yml`，用完全访问执行（workspace-write 下该命令会报 EPERM）。

## 3. 实测结果（2026-12-20）

| 项 | 结果 |
| --- | --- |
| harness 版本 | 设置页底部显示「当前版本：0.3.0-rc.4」；安装目录 `@deepseek-ai/dsh` 的 `package.json` 为 `0.3.0-rc.4` |
| `dsh --profile <profile 名> --dump-config` | exit 0；1541 行，0 error / 0 warn；七行 `besket*` 全在（主行 + session / turn / restart / notify / cost / approve），`name` 为 `dsh-plugin-besket` 与 `dsh-plugin-besket/<组件>` |
| `GET /api/besket/restart/status` | 200；`version: 0.3.0-rc.3-v2.0.0`（本机装的仍是已发布版，dev 未装），`canRestart: true`、`canShutdown: true` |
| 六条组件探针（页面上下文） | `session` / `turn` / `restart` / `notify` / `cost` / `approve` 全 200 |
| 旧前缀 `/api/agent-control/restart/status` | 404 |
| `window.__dshBesket` / `window.__dshAgentControl` | `object` / `undefined` |
| `window.__dshBesket.features()` | 六项全 `true` |
| 设置页（打开设置后读页面文本） | 「热重启」「任务完成提醒」「每轮花费」「自动审批」四节的关键文案都在（含「重启 DSH」「最近一次重启」「判定模型」「预设已就绪」） |

## 4. 离线测试

9 个测试文件逐个直跑，364 项全绿：

```
restart 54 · restart-helper 22 · host 85 · client 94 · features 18 · locale 5 · turn-delete 26 · session-delete 40 · approve 20
node --check 28 个源码 / 测试文件通过
```

## 5. 仍然未验证

- 本版没有在 rc.4 上重跑破坏性操作链路（会话删除、轮次删除、热重启、关闭实例）——只做了只读探针与设置页渲染；相关 host 服务包未变，但没跑过不算验证过。
- 本轮没有隔离实例；`0.3.0-rc.4-v2.0.1` 这个 dev 版本本身没有装进 profile 跑（只改了 `package.json` 的版本号与 `engines.dsh`，运行时代码与已发布版相同）。
- 发布：本版还在 dev 分支，未 push / tag / Release；需要用户明确同意才发布。
- `0.3.0-rc.3-v2.0.0` 原有未验证项（见 [VERIFY-0.3.0-rc.3-v2.0.0.md](VERIFY-0.3.0-rc.3-v2.0.0.md) §3）本版没有重跑。

## 6. 说明

- 隐私检查：已过。

## 7. 发布后（2026-12-20）

- 分支由 `0.3.0-rc.4-v2.0.1/dev` 改名为 `0.3.0-rc.4-v2.0.1` 并推送；tag `release/0.3.0-rc.4-v2.0.1` 指向 `5980d5c`；GitHub Release 已建（非 draft），默认分支切到 `0.3.0-rc.4-v2.0.1`。Z 位发布，旧分支全部保留。
- 本机 profile 的插件依赖从 `release/0.3.0-rc.3-v2.0.0` 切到 `github:ventisyn/dsh-plugin-besket#release/0.3.0-rc.4-v2.0.1`；`node_modules` 里为实体目录，版本 `0.3.0-rc.4-v2.0.1`。
- 发布后在 live 实例核对：`--dump-config` 0 error/warn、七行 `besket*` 全在；热重启成功（ok true、resume delivered），`GET /api/besket/restart/status` 报 `version: 0.3.0-rc.4-v2.0.1`；六条探针 200、旧前缀 404、`window.__dshBesket.features()` 六项全 `true`。
