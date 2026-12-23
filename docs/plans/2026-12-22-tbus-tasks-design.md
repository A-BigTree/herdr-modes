# Multi-Repo Sidebar 底部 tbus 任务区设计

日期：2026-12-22
状态：已确认，待实现
分支：feat/multi-repo-sidebar-tbus

## 背景

多仓侧边栏已经按「需求 → 工作区仓库 → 仓库 → agent / sub-agent」展示 Herdr 现场；多 Agent 协作时，任务进度记录在 tbus 账本里。希望在侧边栏底部看到与当前聚焦 Agent 相关的 tbus 任务，减少来回切终端查 `tbus` 的成本。

## 目标

- 当 tbus 已安装、当前聚焦终端能对应到 tbus Agent、且该 Agent 有相关任务时，在侧边栏底部展示 tbus 任务区。
- 展示「直接相关任务 + 所在需求/父子树」：`owner` 或 `assignee` 等于当前 Agent 的任务是直接相关任务；把它们所在的整棵需求树（或普通根任务子树）补齐。
- 以可折叠分组树展示，支持点击任务行聚焦对应执行方的 live 终端。
- 保持无 tbus、无聚焦 Agent、无相关任务时完全不占空间。

## 非目标

- 不在侧边栏里执行 tbus 写操作（创建、派发、申报、取消任务）。
- 不做 tbus 详情页、附注、事件流转和全文展示。
- 不修改 Herdr 数据模型，不新增 layout。
- 不展示远程机器上的 tbus 任务（tbus 命令运行在本机）。

## 数据获取

- 通过 `exec` 以操作者身份读取：
  - `tbus agent ls --json`
  - `tbus task ls --all --json`
- Unix 上经 `sh -c 'unset HC_TERMINAL_ID; exec tbus "$@"' tbus ...` 执行，避免被 tbus 识别成某个受限 Agent；Windows 上直接 `exec("tbus", ...)`。
- 轮询间隔 2 秒检查一次，成功结果缓存 4 秒；失败后 15 秒重试，避免 tbus 未安装时频繁起进程。
- `window()?.visible === false` 时暂停轮询；`checking()` 时不启动 timer、不执行命令。
- 任一命令失败、输出不是 JSON 数组时视为 tbus 不可用，隐藏整个区域，保留上一次结果用于重试后比较。

## 筛选与树构造

纯函数放在 `lib/tbus.js`：

- `parseTbusJson(result)`：只接受 `code === 0` 且 stdout 解析为数组的结果。
- `agentForTerminal(agents, terminalAddress)`：忽略带机器前缀（含 `/`）的远程地址；按 `runtime_id` 匹配终端本地地址，只取 `state !== "gone"` 的记录，多条时取编号最小的 `rN`。
- `selectTbusTrees(tasks, agentId)`：
  1. 直接相关：`owner === agentId` 或 `assignee === agentId`。
  2. 对每个直接相关任务找所在树根：有 `requirement` 且该任务存在时用需求根；否则沿 `parent` 走到最顶层根任务。
  3. 从根收集整棵子树，节点带 `direct` 标记；直接相关行用主文本色，其余行弱化。
  4. 每个节点计算后代 `done` / `total`（不含自身），根行显示进度 pill。
  5. 根排序：未结束在前，再按 `update_time` 降序，再按任务编号数值升序；子任务按编号数值升序。
  6. 遇到缺失父任务或环时停止遍历，不抛错。

## 界面与交互

- 底部区域仅在满足展示前提时渲染：顶部分隔线 + 28px 标题行（`tbus 任务`、当前 Agent 名称/编号、任务计数 pill、折叠按钮）+ 内容滚动区（最大高度 200px）。
- 树节点行：折叠箭头（有子任务时）、状态图标、`jN`、标题、右侧执行方 `rN` 与 `done/total` 进度 pill。
- 状态图标：`running` 旋转 spinner、`blocked`/`failed`/`lost` 徽标、`done` 实心点、`queued` 强调色圆环、`waiting`/`ready` 空闲圆环、`cancelled` 短横。
- 点击有子任务的箭头折叠/展开节点，折叠集合存 `localStorage`（`multi-repo.tbus.collapsed`）；标题行折叠整个区域（`multi-repo.tbus.section-collapsed`）。
- 点击任务行：按 `assignee` 找到 tbus Agent 的 `runtime_id`，再找当前侧边栏模型里对应的本地 live 终端并聚焦（`pane.focus` 或 `terminal.peek`）；找不到 live 终端时若节点有子任务则切换折叠，否则无动作。
- 设置面板增加「tbus 任务」开关（`showTbus`，默认开启）；保存到现有 `multi-repo.preferences`。
- 侧边栏窄于 160px 的 rail 模式不展示 tbus 区域。

## 文件

- 新增 `mods/multi-repo-sidebar/lib/tbus.js`、`tests/tbus.test.mjs`。
- 修改 `mods/multi-repo-sidebar/main.js`、`lib/model.js`（返回 `nodes` 以定位终端）、`lib/preferences.js`、`lib/ui.js`（任务状态图标）。
- 修改 `tests/preferences.test.mjs`、`README.md`、`RECIPE.md`、`mod.json`（版本升至 `0.4.0`）。

## 错误处理

- tbus 未安装、常驻进程不可用、输出非法：隐藏 tbus 区域，不弹错、不影响需求树和 git 状态。
- 聚焦终端不是 tbus Agent、或筛选后无相关任务：隐藏 tbus 区域。
- 任务父子关系缺失、成环、字段为空：容错跳过该分支，不抛错。
- 重绘只在 tbus 数据、错误状态或聚焦终端发生变化时触发。

## 测试

- `parseTbusJson`：正常数组、非零退出码、非数组 JSON、非法 JSON、空结果。
- `agentForTerminal`：匹配 runtime_id、忽略 gone、多条取最小、远程带前缀地址不匹配、缺字段。
- `selectTbusTrees`：无直接相关返回空；需求树补齐与直接/间接标记；普通根任务补齐祖先和兄弟子树；进度计数；根排序与子任务数值编号排序；环/缺失父任务容错。
- 偏好：默认值包含 `showTbus`、可独立切换。
- 验证：`node --test tests/*.test.mjs`、`herdr-app check mods/multi-repo-sidebar`。
