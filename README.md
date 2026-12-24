# herdr-modes

Herdr Desktop 的 mod 分享包。目前包含一个 `multi-repo-sidebar` mod，同时提供：

- **左侧多仓侧边栏**：按「需求 → 工作区仓库 → 代码仓库 → agent / sub-agent」展示多仓库、多 agent 的工作现场，并内置 tbus 任务看板。
- **右侧 Files / Changes 预览**：替换 Herdr 默认的文件和变更面板，支持文件树、分支变更树、Markdown 预览、Diff 和 Mermaid 图表。

仓库结构直接是单个 Herdr 分享包：

```text
mods/multi-repo-sidebar/   # mod 本体：main.js、mod.json、lib/、icons/
layouts/Multi-Repo-Sidebar.json
tests/
tools/build-layout.mjs
docs/plans/
sync.sh
```

## 安装

```bash
./sync.sh        # 安装 mod，并把 Multi-Repo-Sidebar layout 放进 Herdr 设置
./sync.sh --use  # 安装后直接切换到该 layout
```

`sync.sh` 会：

- 把 `mods/multi-repo-sidebar` 安装到 `~/.config/herdr-app/mods/multi-repo-sidebar`
- 安装 `layouts/Multi-Repo-Sidebar.json`（同时包含左侧边栏和右侧 Files/Changes 面板）
- 把仍指向旧 `better-files-preview` 的 layout 自动迁移到 `multi-repo-sidebar`
- 清理旧的 `better-files-preview` mod 安装目录

安装完成后可在 `Settings → Look → Layout → Multi-Repo-Sidebar` 切换，或执行：

```bash
herdr-app do layout.switch '{"name":"Multi-Repo-Sidebar"}'
```

## 多仓侧边栏

Herdr 现有的 `spaces` / `agents` 是两个平铺列表；mod 把同一份 live 数据重新组织成一棵树：

| Herdr 实体 | 在侧边栏中的角色 |
|---|---|
| space | 一个需求 |
| 首个顶层终端的实时 cwd（无终端时回退 `space.folder`） | 需求第二行的工作区仓库名与分支 |
| space 内的顶层终端（parent 为空） | 需求下的顶层节点；可以有多个 |
| 顶层节点的直接子终端 | 按 `cwd` 所在的仓库聚类；同仓库合并 |
| 更深的 sub-agent | 保持 agent → sub-agent 父子关系，不跨仓库重排 |

- 工作区仓库行与需求名齐平；git 状态紧跟仓库名右侧，分支单独一行展示。
- 顶层 agent 前不画树线；仓库 agent 和更深 sub-agent 用树线表达层级。
- 视觉主体是 agent：agent 使用主文本色；仓库名、分支和工作区描述使用弱化色。
- 只展示 `state: "live"` 的终端；不做聚合状态；需求行支持点击折叠/展开、拖动排序。
- 顶部可在「需求」和「Agents」视图间切换；Agents 视图支持按需求分组或按优先级排序。
- 支持手动停靠子 agent、自动停靠为 `子代理组-N` tab 并懒等分网格。
- 宽于 160px 显示完整侧边栏；窄于 160px 切换为 rail 模式。

### 分支和 git 状态

后台对工作区仓库和每个仓库组的 cwd 执行只读 `git`，读取仓库根、当前分支、ahead/behind 和工作区状态。状态参考 powerlevel10k：

- `!N`：N 个未暂存改动
- `+N`：N 个已暂存、待提交改动
- `?N`：N 个未跟踪文件
- `✘N`：N 个冲突
- `⇡N`：N 个提交待推送
- `⇣N`：落后远端 N 个提交

显示设置保存在 `shared()` 的 `multi-repo.preferences`，可在齿轮设置面板里分别开关仓库分支名、git 状态、tbus 任务和自动停靠。

### tbus 任务看板

底部区域仅在 **tbus 已安装**、**当前聚焦终端能对应到 tbus Agent**、且该 Agent **有相关任务** 时显示。需求区占上方 55%，任务看板固定在下方 45%，各自独立滚动；没有 tbus 任务时需求区占满。

- 通过 `exec` 以操作者身份读取 `tbus agent ls --json` 和 `tbus task ls --all --json`，执行前清掉 `HC_TERMINAL_ID`。
- 直接相关任务：`owner` 或 `assignee` 等于聚焦终端对应的 `rN`；再把这些任务所在的整棵需求树（或普通根任务子树）补齐。直接相关行用主文本色，其余行弱化。
- 标题为 `tbus任务看板`，右侧显示 Agent 名称和根需求数；最近 2 个需求组默认展开，其余默认折叠，折叠状态持久化到 `localStorage`。
- 任务行用 TODO 方框 / 对号 / 叉号图标表示状态，标题和 `done/total` 进度 pill；子任务用竖线包裹和缩进，不画树状字符，一级任务不显示下拉箭头，`jN`/`rN` 仅保留在 tooltip。
- **依赖关系**：读取任务的 `after` 前置任务数组（支持单前置、多前置和跨需求前置）。有依赖的任务行在进度 pill 前显示紧凑标记：单前置 `← j26`，多前置 `← N 项`；有未完成前置时用 `working` 色，全部完成时用 `dim` 色。tooltip 列出每个前置的标题与状态；点击标记会展开并滚动到该前置任务，或聚焦其执行方终端。
- 同级子任务按依赖拓扑排序：前置任务排在依赖方之前，其余保持编号顺序；存在环时按编号回退，不会卡死。
- 点击任务行聚焦对应执行方的 live 终端；找不到 live 终端时可折叠/展开。
- 每 2 秒检查一次，成功结果缓存 4 秒，失败后 15 秒重试；窗口不可见时暂停轮询。
- 远程机器上的终端不匹配本机 tbus；窄于 160px 的 rail 模式不显示看板。

## Files / Changes 预览

`multi-repo-sidebar` 同时承担右侧 `Files` 和 `Changes` 面板（layout 中通过 `props: { tab: "files" | "changes" }` 区分）：

- **Files**：以懒加载文件树浏览当前终端所在目录，标出未提交改动的 `A` / `M` / `D` / `U`。
- **Changes**：展示当前分支相对基线的全部变更文件（含已提交和未提交），显示状态、`+N −N` 和未提交改动圆点。
- **预览**：Markdown 渲染为富文本并支持相对链接跳转；其他文本只读显示语法高亮；`预览 | Diff` 可切换。
- **Mermaid**：Markdown 中的 `mermaid` 代码块可点击「渲染」，调用本机 `mmdc` 生成 SVG 并缓存。
- 对比基线自动检测（`origin/HEAD`、`origin/main`、`origin/master`、`main`、`master`、`develop` 等），也可在 Changes 头部手动选择。

## 接入现有 layout

分享的 layout 在 `layouts/Multi-Repo-Sidebar.json`。如果只想改自己的 layout：

1. 克隆当前 layout：`herdr-app do layout.clone '{"name":"main","as":"my-multi-repo"}'`
2. 编辑 `~/.config/herdr-app/layouts/my-multi-repo.json`
3. 把侧边栏里的 `spaces` 和 `agents` 两个 block 换成一个：

```json
{
  "id": "requirements",
  "type": "block",
  "size": { "weight": 1 },
  "min": 90,
  "content": { "mod": "multi-repo-sidebar" }
}
```

4. 把右侧面板的 `files` / `changes` 两个 block 换成：

```json
{ "id": "files", "type": "block", "content": { "mod": "multi-repo-sidebar", "props": { "tab": "files" } } }
{ "id": "changes", "type": "block", "content": { "mod": "multi-repo-sidebar", "props": { "tab": "changes" } } }
```

5. `herdr-app do layout.switch '{"name":"my-multi-repo"}'`

## 开发

```bash
node --test tests/*.test.mjs
herdr-app check mods/multi-repo-sidebar
./sync.sh
```

修改 `mods/multi-repo-sidebar/main.js` 或 `mods/multi-repo-sidebar/lib/*.js` 后 Herdr 会热加载。若渲染出错，检查 `~/.config/herdr-app/mods/multi-repo-sidebar.error`（如存在）。

设计文档：`docs/plans/2026-11-20-multi-repo-sidebar-design.md`、`docs/plans/2026-12-22-tbus-tasks-design.md`、`docs/plans/2026-12-23-herdr-modes-unify-design.md`。
