# VERIFY — 0.3.0-rc.5-v3.0.0

> 版本主题：把插件名从拼错的 `dsh-plugin-besket` 改成 `dsh-plugin-basket`。harness `0.3.0-rc.5`。
> 按版本规则 X 位 +1（包名、路由前缀、组件行 id、客户端抓手、`localStorage` 键与数据目录都换了新名）。

## 1. 变更

| 位置 | 处理 |
| --- | --- |
| `package.json` | `name` → `dsh-plugin-basket`；`version` → `0.3.0-rc.5-v3.0.0`；子路径导出随包名走（`dsh-plugin-basket/<组件>`）。 |
| `cordis.patch.yml` | 七行 id → `basket` / `basket-session` / `basket-turn` / `basket-restart` / `basket-notify` / `basket-cost` / `basket-approve`；name → `dsh-plugin-basket` 与 `dsh-plugin-basket/<组件>`。 |
| `src/shared.mjs` | `PLUGIN_NAME` → `dsh-plugin-basket`；`API_PREFIX` → `/api/basket`；`CORE_SERVICE` → `basketCore`；`FEATURES` 的 plugin / probe 同步。 |
| `src/host-wiring.mjs` 等 | 路由与可信头 → `x-dsh-plugin-basket`；数据目录 `$DSH_HOME/basket/{approval,restart}`；重启日志 `basket-restart-*.log`；预设注释。 |
| `client.js` | API 路径、`LOCALE_NS`、自定义事件、`localStorage` 键、CSS 类前缀（`dsh-plugin-basket-*`）、槽位 id（`basket-*`）、`window.__dshBasket`、`data-basket-*` 属性。 |
| `src/turn-delete.mjs` | `DELETION_PROVIDER` → `dsh-plugin-basket`；`LEGACY_DELETION_PROVIDERS = ['dsh-plugin-besket', 'dsh-agent-control']`，两代旧名写入的删除摘要仍认。 |
| `client.js`（兼容） | `LEGACY_OBSERVE_PREFS_KEYS = ['dsh-plugin-besket:observe', 'dsh-agent-control:observe']`：当前键读不到时按顺序兜底读，保存后写 `dsh-plugin-basket:observe`。 |
| `test/log-inspect.mjs` | 旧墓碑与删除事务的识别同时接受 `dsh-plugin-basket` / `dsh-plugin-besket` / `dsh-agent-control`。 |
| `test/*` | 断言里的名字 / 路由 / 常量全部跟随；`client` +1（上一代 `localStorage` 键兜底）；`turn-delete` 的原兼容测试扩为两代旧 provider。 |
| 文档 | README / AGENTS / CONTRACT / PITFALLS / RELEASING / PLAN-hot-restart / ADR 的现行名字与旧数据兼容说明更新；历史 `docs/VERIFY-*` 与 `docs/research/` 保留原样（记录当时状态）。 |

旧数据兼容与有意打破：

- 旧版写入会话日志的删除摘要 provider：`dsh-plugin-besket`（v3.0.0 之前）与 `dsh-agent-control`（v2.0.0 之前）只读仍认；新写入一律 `dsh-plugin-basket`。
- 旧 `localStorage` 键只读兜底，下一次保存写新键。
- `$DSH_HOME/besket/` 与 `$DSH_HOME/agent-control/` 下的旧运行数据（审批 config / learning、重启 last.json）不自动迁移、不再读取；新目录是 `$DSH_HOME/basket/`，新日志前缀是 `basket-restart-*`。
- 旧路由 `/api/besket/*` 与 `/api/agent-control/*` 都 404 是有意的（X 位破坏性变更）。

## 2. 实测（隔离实例，0.3.0-rc.5）

环境：隔离 `DSH_HOME` + 临时 profile（base + web-app + 本插件 `link:`，本机回环端口）。

- `--dump-config`：exit 0，1461 行，0 error / 0 warn，stderr 为空；七行 id 是 `basket` / `basket-session` / `basket-turn` / `basket-restart` / `basket-notify` / `basket-cost` / `basket-approve`，name 是 `dsh-plugin-basket` 与 `dsh-plugin-basket/<组件>`；输出里没有 `- id: besket`。
- 六条 `/api/basket/{session,turn,restart,notify,cost,approve}/status` 全 200 且 `ok:true`；旧前缀 `/api/besket/restart/status` → 404，更早的 `/api/agent-control/restart/status` → 404。
- `GET /api/basket/sessions` → 200 `ok:true`；`GET /api/basket/restart/status` → 200，`version: 0.3.0-rc.5-v3.0.0`、`canRestart:true`、`canShutdown:true`。
- 页面：`window.__dshBasket` 存在，`window.__dshBesket` 与 `window.__dshAgentControl` 均为 `undefined`；等待页面就绪后 `window.__dshBasket.features()` 六项全 `true`。
- 设置页四节（热重启 / 任务完成提醒 / 每轮花费 / 自动审批）都在；逐节点击后关键文案正常（重启 DSH / 关闭实例 / 最近一次重启；任务完成时响铃 / 系统通知 / 测试通知；每轮显示花费 / 价目表；启用自动审批门控 / 判定模型 / 预设已就绪）。对话框与页面文本里没有旧名 `besket`（不区分大小写）。
- 排障抓手 `window.__dshBasket.observe.save({ volume })` 之后 `localStorage` 出现 `dsh-plugin-basket:observe`。
- `POST /api/basket/shutdown`（cookie + 同源 Origin + JSON + `x-dsh-plugin-basket: 1`）→ 202 `{ok:true}`，实例退出、端口释放。

### 2.1 离线测试

```
restart 54 · restart-helper 22 · host 85 · client 95 · features 18 · locale 5 · turn-delete 26 · session-delete 40 · approve 20 = 365 项全绿
node --check 28 个源码 / 测试文件通过
```

### 2.2 环境观察

- 隔离实例刚冷启动后的第一张页面里，六条探针因为宿主尚未完全就绪而触发 3 秒超时，`features()` 当时全为 `false`；等实例暖和之后重新加载页面，六条探针都在约 1 秒内返回 200，`features()` 六项全 `true`。旧版既有行为，本轮第一次加载时同样碰到，重载后正常。
- 本轮只做隔离实例验证，没有动真实 profile，也没有改真实数据目录。

## 3. 仍然未验证

- 真实旧会话里旧 provider（`dsh-plugin-besket` / `dsh-agent-control`）的删除摘要重放（只做了单测；隔离实例里没有旧删除记录）。
- 真实浏览器里的旧 `localStorage` 键迁移（上一代与更早的两级兜底都只做了单测，用假 `localStorage`）。
- `$DSH_HOME/besket/` 旧运行数据不迁移、不再读取：本版设计如此，没有做自动迁移回放。
- 发布与真实实例切换（仓库改名、项目目录改名、旧会话 `cwd` 的 junction、profile 依赖切换）不在本文件记录范围内。

隐私检查：已过。
