# herdr-modes 合并与 tbus 依赖展示设计

日期：2026-12-23
分支：`feat/herdr-modes-unify`

## 背景

当前仓库 `tree-agent-tools` 里有两个 Herdr 分享包：`herdr-mods/multi-repo-sidebar` 和 `herdr-mods/better-files-preview`。安装后的目录路径为 `herdr-mods/<plugin>/mods/<mod>/...`，层级较深；两个包各自维护 `sync.sh`、`layouts/` 与 `tests/`，右侧 Files/Changes 面板需要靠 `better-files-preview/sync.sh` 改写 layout 才能接入。

本轮要完成：

1. GitHub 仓库改名为 `herdr-modes`，仓库根目录扁平化为单个 Herdr 分享包，不再嵌套多层。
2. 把 `better-files-preview` 直接合入 `multi-repo-sidebar`，不再分两个插件。
3. tbus 任务看板展示子任务之间的依赖关系（`after` 前置任务），采用行内标记 + 同级拓扑排序。

## 1. 仓库与目录结构

- GitHub 仓库由 `tree-agent-tools` 改名为 `herdr-modes`（`gh repo rename herdr-modes`），同步 `origin` remote URL；本地工作目录名保持不变。
- 仓库根目录即 Herdr 分享包，移除 `herdr-mods/` 外层和每个插件自己的包装目录：

```text
herdr-modes/
  mods/
    multi-repo-sidebar/
      mod.json
      main.js
      lib/
      icons/
      THIRD_PARTY.md
  layouts/
    Multi-Repo-Sidebar.json
  tools/
    build-layout.mjs
  tests/
  docs/plans/
  sync.sh
  package.json
  README.md
  RECIPE.md
  preview.png
  LICENSE
```

- mod 名仍为 `multi-repo-sidebar`，layout 名仍为 `Multi-Repo-Sidebar`。
- `sync.sh` 合并为一个：安装 `mods/multi-repo-sidebar` 到 `$HERDR_APP_HOME/mods/multi-repo-sidebar`，安装 layout，并清理旧 `better-files-preview` 安装目录与旧生成 layout（不删除其它 layout）。
- 现有 `docs/plans/` 历史设计文档保留。

## 2. 合并 better-files-preview 到 multi-repo-sidebar

两个 View 共用一个 mod 入口：

- `mods/multi-repo-sidebar/main.js` 只做角色路由（参考 `win98` 的 roles 写法）：
  - `props().tab === "files" | "changes"` 或 `props().panel === "base" | "diagram"` → 右侧文件预览 View。
  - 其余（包括侧边栏设置/排序/操作弹层）→ 原侧边栏 View。
- 原侧边栏代码移到 `lib/sidebar.js`；原预览代码移到 `lib/files-panel.js`；两边 `lib/` 文件合并到同一个 `lib/`。
- 预览图标路径从 `mods/better-files-preview/icons/...` 改为 `mods/multi-repo-sidebar/icons/...`；补齐合并后的图标集合。
- `shared()` 中已有的 `better-files-preview.base` / `better-files-preview.mmdc` 键保留，避免用户已配置的对比基线和 mmdc 路径丢失。
- layout 中 `files` / `changes` block 改为：

```json
{ "mod": "multi-repo-sidebar", "props": { "tab": "files" } }
{ "mod": "multi-repo-sidebar", "props": { "tab": "changes" } }
```

- `tools/build-layout.mjs` 同步改为把 `files` / `changes` 指向 `multi-repo-sidebar`；`sync.sh` 安装的 `Multi-Repo-Sidebar` layout 自带合并后的右侧面板。
- 两边测试合并到根 `tests/`，导入路径统一为 `../mods/multi-repo-sidebar/lib/...` 与 `../tools/build-layout.mjs`。
- `package.json` 合并为一个，`npm test` 运行全部测试，`npm run check` 检查 `mods/multi-repo-sidebar`。
- `mod.json` 版本升到 `0.6.0`。

## 3. tbus 依赖展示

tbus 任务字段 `after: string[]` 是前置任务编号；任一前置未 `done` 时任务停在 `waiting` / `queued`。数据来自 `tbus task ls --all --json`，可解析任意前置任务（包括其它需求里的任务）。

### 数据层（`lib/tbus.js`）

- 每个树节点新增 `deps`：把 `task.after` 解析为 `{ id, title, state, done, requirement }`；找不到的任务保留 `id`、`done: false`。
- 标记是否满足：只有前置 `state === "done"` 才算满足。
- 同级子任务按依赖拓扑排序：前置在当前同级集合内时排到依赖方之前；其余用原编号顺序作为稳定 tie-break；遇到环时按编号回退，保证确定性。
- 根节点排序规则保持不变。

### 展示层（侧边栏看板）

- 任务行右侧、进度 pill 左侧展示紧凑依赖标记：
  - 单个前置：`← j26`；多个前置：`← N 项`。
  - 有未完成前置：用 `working` 色；全部已完成：用 `dim` 色。
  - 任务行 tooltip 追加每个前置的编号、标题、状态；跨需求前置附带需求编号。
- 点击依赖标记：
  - 前置任务在当前看板树内：展开其折叠的根节点，滚动到对应根节点（`ScrollHandle.scroll_to_item`）。
  - 前置任务有 live 执行方终端：聚焦该终端。
  - 前置不在当前看板（例如跨需求）：仅在其执行方有 live 终端时聚焦终端，不报错。
- 依赖标记点击需阻止冒泡，避免触发行本身的折叠/聚焦行为。
- 保持现有紧凑行高，不新增副标题行；不画树状连线。

### 测试

- `tests/tbus.test.mjs` 增加：单/多前置解析、前置状态与 `done` 判定、跨需求前置解析、同级拓扑排序、环回退。
- 保留并更新 layout/build-layout 测试，验证 files/changes block 指向 `multi-repo-sidebar` 且带 `props.tab`。
