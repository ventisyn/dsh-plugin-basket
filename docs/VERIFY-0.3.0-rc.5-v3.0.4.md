# 0.3.0-rc.5-v3.0.4 · 自动授权预设名随界面语言切换（隔离实测）

- **抱怨**：v3.0.3 把自动授权预设名改成固定中文「自动授权」后，英文界面里这个自定义预设仍显示中文；希望它能像内置权限一样随界面语言切换。
- **根因与边界**：宿主的 `dsh-permission-presets` 配置 schema 中自定义预设的 `name` / `description` 只接受字符串；客户端 `displayPermissionPreset()` 只对 `read-only`、`workspace-write`、`danger-full-access` 三个内置项查翻译，`auto-approve` 直接回退为原始字符串。所以单靠 profile 配置无法本地化，也不能改宿主安装副本。插件改为在已有的权限控件装饰层上做显示名本地化。

## 改动

- `client.js` 的 `attachApproveGlyph()` 继续只装饰唯一的 `auto-approve` 选项，同时识别插件默认配置名「自动授权」：
  - 权限触发器：把标签与 `aria-label` 改写为插件词表的 `approve.presetName`（中文「自动授权」，其余语言回退英文 `Auto-authorization`），保留盾牌标记。
  - 会话权限菜单：把自动授权行的可见标签一起改写；只有带锚点的权限菜单项挂盾牌。
  - 设置页「会话默认权限」：下拉复用同一套菜单项，单独改写其自动授权行；若默认权限选中自动授权，选择器按钮上的直接文本也改写。这些设置页的位置不加盾牌。
  - 监听 `localeService` 语言变化；观察器补充 `characterData`，这样宿主把选择器文本改回原值时也能重新本地化。宿主 DOM 变化后只触碰文字与既有标记，不改点击、选择、确认与焦点。
  - 只处理插件默认名「自动授权」，用户自定义名称不改写；还原文本、`aria-label` 与盾牌标记都在目录刷新、语言切回中文、关闭或卸载时进行。
- `client.js` 词典新增 `approve.presetName`；`test/client.test.mjs` 新增一条渲染测试，覆盖中文、英文、切回中文、`characterData` 观察和卸载还原，并验证设置页默认权限菜单/选择器的文字与「设置页项不加盾牌」。旧的自定义名图标测试仍保留。
- README、DETAIL、CONTRACT 同步说明「配置里是固定中文，显示名由客户端跟随界面语言本地化」。没有修改宿主安装目录，也没有改配置 schema。

## 隔离实测

- **环境**：另起独立 `DSH_HOME`、`iso304` profile、独立工作区与空闲端口，`link:` 加载本地开发副本；配置里的预设名保持「自动授权」，没有写入任何真实 profile。通过隔离实例自身启动日志的本地登录 URL 在浏览器打开。
- **版本与探针**：`/api/basket/restart/status` 报 `0.3.0-rc.5-v3.0.4`；六条 `/api/basket/*/status` 全 200；强制刷新后 `features()` 六项 `true`。
- **中文界面**（`lang=zh-CN`）：权限菜单三行为「工作区内修改」「完全权限」「自动授权」，自动授权行 `data-basket-approve-glyph="item"`；选中后触发器文本与 `aria-label` 为「自动授权」，带 `trigger` 标记，`::before` 为 16px × 16px 盾牌；菜单行 `::before` 为 14px × 14px；设置页四节中的自动授权一节正常。
- **切到 English**（`lang=en`）：触发器的可见标签由「自动授权」变为 `Auto-authorization`，`aria-label` 为 `Access mode, current: Auto-authorization`，仍有 `trigger` 标记且 `::before` 16px；权限菜单三行为 `Workspace Write`、`Full access`、`Auto-authorization`，自动授权行带 `item` 标记且 `::before` 14px；页面不再出现旧的固定标签。截图已人工查看，盾牌与英文标签同时可见。
- **设置页默认权限**：English 下打开「会话默认权限」下拉，三行为 `Workspace Write`、`Full access`、`Auto-authorization`；选中自动授权后，设置选择器按钮文本为 `Auto-authorization`。切回 `Workspace Write` 再重新选自动授权，选择器仍显示 `Auto-authorization`（修复 `characterData` 观察后复测）。中文下该下拉与选择器均显示「自动授权」。设置页下拉里的自动授权行不带盾牌标记。
- **切回中文**：`lang=zh-CN`；触发器文本与 `aria-label` 恢复「自动授权」，设置选择器恢复「自动授权」，页面没有旧双语名。隔离默认权限已还原为「工作区内修改」。
- **对照**：v3.0.3 在同样英文界面下触发器、菜单与设置选择器都显示固定中文「自动授权」；v3.0.4 在插件客户端显示为 `Auto-authorization`。原生内置权限项（Workspace Write / Full access）的中英切换不受影响。自定义名称不改写（离线测试用 `fast-check` 名称验证盾牌仍可装饰但不被本地化）。

## 离线验证

- `node scripts/audit.mjs --json`：无 error（仅提示隔离临时目录与旧本地资料，按预期保留）。
- 10 个测试文件逐文件运行，全部退出码 0：client 102、approve 32、host 85、features 18、locale 7、restart 54、restart-helper 22、session-delete 40、turn-delete 26、workspace 6，共 392 项；失败 / 取消 / 跳过均 0。

## 收尾

- 隔离实例通过其自身 `POST /api/basket/shutdown` 返回 202 后退出；隔离页已关闭，临时产物归档到本地 `trash/`；临时 profile 的目录联接已用 `rmdir` 摘除，仓库未受影响。
- 隐私检查：已过。

## 仍然未验证

- 日文、西班牙文、法文、德文、俄文、葡萄牙文等其余宿主语言下只回退英文 `Auto-authorization`（插件只有中英词典）；未逐语言实测。宿主的 `auto`（内置自动审批）不是本插件的 `auto-approve`，不受本改动影响。
- 真实模型的自动授权判定准确率、线上批准/拒绝、审批弹窗实际渲染、判定审计与学习记录的跨进程持久化；本轮隔离页面未配置模型，没有向模型发送请求，也没有触发真实越界申请。
- 其他浏览器、窄屏下的标签/盾牌排版与读屏效果；宿主未来改权限控件 DOM 结构时客户端改写可能失效（属于已知的 DOM 层增强风险）。
