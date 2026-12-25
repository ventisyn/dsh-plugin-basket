# 0.3.0-rc.5-v3.0.3 · 自动授权盾牌图标修复与中文显示名调整（隔离实例复验）

## 发布后隔离补验（0.3.0-rc.5-v3.0.2）

- **抱怨**：在真实宿主页面上，权限菜单里的「自动授权 / Auto-authorization」没有盾牌图标；插件注入的样式存在，但界面只有文字。
- **通道**：用独立 `DSH_HOME`、profile、工作区和空闲端口启动临时隔离实例，加载已发布 tag；通过隔离实例自己启动日志中的本地登录 URL 在浏览器打开，只操作该隔离页面。
- **读数（修复前）**：中文界面下权限菜单含「工作区内修改」「完全权限」「自动授权 / Auto-authorization」；选自动授权后，触发器 `aria-label` 与名称为「访问模式，当前：自动授权 / Auto-authorization」，子元素为标签和箭头两个 `SPAN`。注入的样式表有 1 个；但触发器与菜单行的 `data-basket-approve-glyph` 都是 `null`，全页标记数 0，触发器 `::before` 的 computed `content` 为 `none`，自动授权菜单行只有一个标签 `SPAN`。
- **根因**：宿主的 `ctx.remote.permissionPresets.catalog()` 返回 `{ ok, value, error }` 包装，官方客户端先检查 `result.ok`，再从 `result.value.options` 读目录；插件此前直接 `const { options } = await ...catalog()`，真实返回下 `options` 为 `undefined`，异常又被静默 `catch`。离线测试替身也返回平铺 `{ options }`，因此未拦住。宿主实现只作只读对照，没有修改宿主安装目录。
- **当次实际页面读数（同版本）**：设置页含「热重启」「任务完成提醒」「每轮花费」「自动授权」四节；自动授权节显示判定模型 deepseek-official / deepseek-flash（跟随会话默认模型）、确认次数 3、规则 0 / 0、「预设已就绪」，开关 `aria-checked=true`。宿主语言 `zh-CN → en → ja → zh-CN` 时，插件四节名称为中文 → Hot restart / Completion chime / Per-turn cost / Auto-authorization → 日语宿主下仍为英文四节名 → 中文；自动授权节内容为中文 → 英文 → 英文 → 中文，符合缺少翻译时回退英文。实际选择了自动授权预设，之后切回工作区内修改；语言恢复中文。
- **清场**：只改隔离 profile；未向模型发送请求，未在真实工作 profile 安装当次修复。隔离实例在用其自身关闭路由退出后已停止。

## 0.3.0-rc.5-v3.0.3 修复与复验

- **改动**：`attachApproveGlyph()` 先读取 `result`，仅在 `result.ok` 且 `result.value.options` 是数组时继续；目录读取失败或形状不完整时不装饰；旧标记仍由 `sync()` 先撤销。测试替身改为真实包装，并覆盖目录读取失败时撤销旧标记、恢复后重新标记。
- **通道**：在同一隔离实例环境中把插件依赖切到本地 `link:` 修复副本，确认安装副本版本为 `0.3.0-rc.5-v3.0.3`，关闭旧进程后重新启动；通过新进程自己的登录 URL 打开页面。读取页面实际 DOM、computed `::before` 样式并截图目视确认。
- **读数（修复后）**：`/api/basket/restart/status` 报 `version: 0.3.0-rc.5-v3.0.3`，六条 `/api/basket/*/status` 全 200，旧前缀 404，`features()` 六项 `true`，`/api/basket/sessions` 只有隔离工作区内的唯一会话。
  - 中文 + 选中自动授权：权限触发器有 `data-basket-approve-glyph="trigger"`，`::before` 为 `content: ""`、16px × 16px、`mask-image` 是内联 SVG；打开菜单后自动授权行有 `data-basket-approve-glyph="item"`，`::before` 为 14px × 14px、同样是 SVG mask；其余两项没有标记、`content: none`；全页标记共 2 个。截图里触发器和菜单行都能看到盾牌。
  - 切回工作区内修改：触发器 `aria-label` 为「访问模式，当前：工作区内修改」、无标记、`::before content: none`、全页标记 0；重新打开菜单时仅自动授权行仍有 `item` 标记、其余两行无标记、共 1 个。再选回自动授权后进入英文检查。
  - 英文宿主界面：`document.documentElement.lang === 'en'`，触发器 `aria-label` 为「Access mode, current: 自动授权 / Auto-authorization」，仍有 `trigger` 标记、`::before` 16px；菜单行 Workspace Write / Full access 无标记，自动授权行仍有 `item` 标记、`::before` 14px，全页标记 2 个。
  - 恢复：切回 Workspace Write、切回中文，`lang=zh-CN`，触发器为「访问模式，当前：工作区内修改」且无标记，设置四节名恢复中文。
- **离线复验**：`node scripts/audit.mjs --json` 无 error；10 个测试文件逐文件运行共 391 项通过，失败 / 取消 / 跳过均 0（client 101、approve 32、host 85、features 18、locale 7、restart 54、restart-helper 22、session-delete 40、turn-delete 26、workspace 6）。
- **收尾**：隔离实例已通过其自身 `POST /api/basket/shutdown` 返回 202 后退出，端口释放；隔离 profile 的本地目录联接已用 `rmdir` 摘除，仓库未受影响；临时验证产物移入本地 `trash/`，不提交。

## 显示名调整（发布前复验）

- **改动**：`approvePresetName` 从固定双语 `自动授权 / Auto-authorization` 改为中文 `自动授权`；预设说明不变。`renameGeneratedPreset()` 同时识别 `自动审批` 与 `自动授权 / Auto-authorization` 两种旧默认名称，以及新旧两种生成注释头；只迁移结构完整的插件生成模板，换行符、其他配置与自定义名称保持原样。README、DETAIL、CONTRACT 同步更新。
- **离线复验**：`node scripts/audit.mjs --json` 无 error；10 个测试文件逐文件运行退出码全 0（client 101、approve 32、host 85、features 18、locale 7、restart 54、restart-helper 22、session-delete 40、turn-delete 26、workspace 6，共 391 项）。
- **隔离环境**：另起独立的 `DSH_HOME`、`iso303` profile、隔离工作区和空闲端口，加载本地 `link:` 修复副本；初始 profile patch 预置为旧双语名称，启动后该行已迁移为 `name: 自动授权`，旧双语名称全文不再出现。首次页面探测后强制刷新，六条探针均 200，`features()` 六项全为 `true`。
- **中文界面读数**：设置页四节为「热重启 / 任务完成提醒 / 每轮花费 / 自动授权」。权限菜单三行为「工作区内修改」「完全权限」「自动授权」；只有自动授权行带 `data-basket-approve-glyph="item"`，其 `::before` 为 14px × 14px SVG mask；另两行无标记且 `content: none`。选择后触发器 `aria-label` 为「访问模式，当前：自动授权」，子元素 2 个，带 `trigger` 标记，`::before` 为 16px × 16px SVG mask；全页共 2 个标记，截图中触发器和菜单行都可见盾牌。切回「工作区内修改」后触发器 `aria-label` 恢复、标记为空、`::before content: none`，全页标记数 0。
- **英文界面读数**：切换到 English 后，设置页页签仍用插件自身英文文案 `Auto-authorization`；权限菜单三行为 `Workspace Write`、`Full access`、`自动授权`，自动授权行仍有 `item` 标记，页面不再出现旧标签 `自动授权 / Auto-authorization`。选择自动授权后触发器 `aria-label` 为 `Access mode, current: 自动授权`、子元素 2 个、带 `trigger` 标记、`::before` 为 16px × 16px，全页标记数 1。

## 仍然未验证

- 真实模型的自动授权判定准确率、线上批准/拒绝、审批弹窗实际渲染、判定审计与学习记录的跨进程持久化；本轮隔离页面未配置模型，没有向模型发送请求，也没有触发真实越界申请。
- 其他浏览器、窄屏下的图标视觉与读屏效果。
- v3.0.3 发布后在工作 profile 的加载与重启回验（须在用户另行同意发布后执行）。
