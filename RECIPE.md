# herdr-modes / Multi-Repo Sidebar

One Herdr share package in the `herdr-modes` repository. The single `multi-repo-sidebar` mod serves both the sidebar and the right-hand Files/Changes preview panel, selected by layout props (`tab: "files" | "changes"` or an overlay panel). The sidebar turns each space into a requirement, with the workspace repository and agents underneath and sub-agent repositories shown as dim labels above the agents. Powerlevel10k-style git state sits after each repository name; branch names stay on their own line. A `需求 | Agents` switch opens an agents view grouped by requirement or ordered by priority. When tbus is installed, a fixed-height footer shows the focused Agent's related tbus tasks, their requirement/parent tree, and their `after` prerequisites. The preview panel replaces Herdr's built-in Files and Changes blocks with lazy file trees, branch change trees, Markdown previews, Diffs and Mermaid diagrams. A gear button opens a small display-settings panel. The share also installs a layout card named `Multi-Repo-Sidebar` under `Settings → Look → Layout`, keeping Herdr's default thumbnail.

![Multi-Repo Sidebar](preview.png)

## What you see

The mod fills one sidebar block. The recommended width is 280px; the block needs `min: 90`, and below 160px it switches to a compact rail.

- **Header**, 40px tall: a segmented `需求 | Agents` control with count pills, plus 26px icon buttons. The requirement view shows gear and `+`; the agents view shows the sort toggle (`layers` for grouped, `clock` for priority) and gear.
- **Requirement row**, 28px tall: an 18px colored avatar, the requirement name in `foreground`, a live-terminal count pill, and — when the row is the active space — the `selected` background. The avatar color is the stored `space.colors` value or a deterministic color from the name. Drag it up or down to reorder spaces; the drop edge shows a 2px `accent` line.
- **Workspace repository line**, 23px tall, flush left with the requirement name: a 12px folder icon in `muted`, the workspace repository name in `muted`, then git state on the right.
- **Workspace branch line**, 20px tall, left-aligned with the folder icon: 10.5px branch name in `dim`. Long branches get their own line instead of being truncated behind the repository name.
- **Top-level agent**, 26px tall, indented 12px, with no tree glyph. When the tab has one top-level agent and is named, the row uses the tab name; otherwise it uses the terminal title. It shows the program icon and agent status on the right.
- **Repository label**, 24px tall, indented 24px: a 12px branch icon and repository name both in `dim`, git state on the right, and a count pill when more than one direct agent lives in that repository.
- **Repository branch line**, 20px tall, left-aligned with the repository icon: branch name in `dim`.
- **Repository agents and sub-agents**, 26px tall: repository agents are indented 24px and use a 12px tree rail; deeper sub-agents keep the same rail style at 12px per level. Agent names use `foreground`, so agents read as the subject and repositories read as descriptions. Agent status is on the right.
- **tbus task board**, only when the focused terminal maps to a tbus Agent with related tasks: a 1px top border, a 32px header (`tbus任务看板` with an accent bar, the Agent name, a root-requirement count pill), and an independently scrolling task list. The requirements area takes 55% and the board 45% of the sidebar; without tbus tasks the requirements area fills the height. Rows show a todo/check/cross task-state icon, title, an optional dependency marker (`← j26` or `← N 项`), and a `done/total` pill for descendants; child tasks sit inside a thin vertical guide line without tree glyphs, leading arrows, or visible `jN`/`rN` ids. The newest two requirement groups open by default and the rest collapse by default. Directly related tasks use `foreground`; context tasks in the same tree use `muted`.
- **Agents group header**, 28px tall: the requirement name or priority section (`Needs you`, `Done`, `Working`, `Idle`), a count, and, when folded, the most urgent status badge plus `›`.
- **Agent row**, 30px tall: a 16px program icon, the agent name, an optional `· detail`, the machine for remote agents, a sub-agent fold chevron, relative time, and the status. Hovering swaps the time for a 13px pin button.
- **Agent sub-agent row**, 26px tall: 8px indent with 8px tree rails and a 6px gap (each deeper level adds 10px), a 14px program icon, the terminal name, and status.
- **Rail below 160px**: the requirement view keeps 32×28 avatar cells (the tbus board is hidden there); the agents view shows compact 32×26 rows with a small index and status. Both end with an `≡` / `A` view toggle and a `»` expand control.

### Files and Changes preview

The same mod fills the right side panel (368px by default) as a rounded card on `background` with a `border`. Its role is chosen from layout props.

- **Files header**, 42px: `Files`, then the folder name on the right in `dim`.
- **Changes header**, 42px: `Changes`, a file count, the base name (for example `main` or `origin/main`) in `muted`, then `+N` in `ansi2` and `−N` in `ansi1`. Click the base name to pick another one; a failed git read adds a `!` with the error as its tooltip.
- **File row**, 26px: a chevron for an open or closed folder (files get a 12px gap instead), a folder or file icon in `muted`, the name, and in the Files view an `A` / `M` / `D` / `U` mark for uncommitted changes (`A` in `ansi2`, `D` and `U` in `ansi1`, `M` in `blocked`). Each nesting level adds 14px.
- **Change row**, 26px: the status letter in the same colors (untracked files show `A`), the icon, the name (a rename shows `old → new`), then `+N` and `−N`. Folder rows show the number of files beneath them; a 5px `working` dot marks files that still have uncommitted edits.
- **Preview header**, 42px: `←` to go back, a `预览 | Diff` segmented control (`selected` background on the active half), and the file path on the right.
- **Markdown preview**: rendered headings, lists, code blocks and links. Relative links open the target file in the panel; `http(s)` and `mailto:` links open in the system browser.
- **Mermaid block**: when `mmdc` is installed, a bordered row with `mermaid 图表` and a `渲染` button; while drawing it says `渲染中…`, then the diagram shows as an image inside a horizontally scrolling frame. A failed render shows the error and a `重试` button. Without `mmdc` the block stays a normal code block.
- **Diff**: monospaced rows with a line-number gutter; `+` rows tinted `ansi2`, `−` rows `ansi1`, hunk headers on `raised`. At most 1,500 rows and 4,000 characters per row.

All colors come from `theme()`: `chrome`, `border`, `foreground`, `muted`, `dim`, `selected`, `hover`, `working`, `accent`, `blocked`, `ansi1`, `ansi2`.

## How it behaves

Agent status, right side of terminal rows:

- `blocked`: 14px rounded badge with `!` on a `blocked` tint.
- `working`: 12px spinner, `900ms` rotation.
- `done`: 7px filled `done` dot.
- `idle`: 7px ring in `idle`/`dim`.
- Plain terminals with no agent status show nothing.

Git state, after the repository name:

- `!N` uncommitted changes, `working` color.
- `+N` staged changes, `accent` color.
- `?N` untracked files, `muted` color.
- `✘N` conflicts, `blocked` color.
- `⇡N` commits to push, `ansi2` color.
- `⇣N` commits to pull, `ansi1` color.
- Icon and number are separate 10.5px text nodes with `gap(2)`; status groups have `gap(7)`.

tbus task state glyphs, left of the title:

- `done`: check icon in `done`/`ansi2` color.
- `failed`/`lost`/`cancelled`: cross icon in `blocked` color (`cancelled` in `dim`).
- everything else (`waiting`, `ready`, `queued`, `running`, `blocked`): todo box icon in `muted` color.

Child tasks are indented instead of using agent tree rails; task and assignee ids stay in the tooltip only.

tbus dependencies come from each task's `after` array (prerequisite task ids, one or many, possibly in another requirement):

- A row with prerequisites shows a compact marker before the progress pill: one prerequisite `← j26`, several `← N 项`.
- Unmet prerequisites (`state !== "done"`) use the `working` color; all-done prerequisites use `dim`.
- The marker sits right after the task title and its tooltip lists each prerequisite's id, title and state; clicking it expands/scrolls to that task when visible, and focuses its assignee's live terminal when available. Cross-requirement prerequisites are resolved from the full task list.
- Siblings are ordered topologically so prerequisites come before dependents; ties keep numeric id order and cycles fall back deterministically instead of hanging.

Files/Changes preview behavior:

- The panel follows the focused terminal: its folder is the focused pane's `cwd`, else the focused terminal's `cwd`, else the active space's folder. Remote spaces run git on their machine through `exec`'s `on`.
- A visit to another folder starts a new context; results from the previous folder are dropped. Expanded folders are remembered per folder while the mod is open.
- Folders load one level at a time: 500 entries per folder, 5,000 in total, folders first. Clicking a folder expands or collapses it.
- Clicking a file opens its preview. `.md` and `.markdown` files start in `预览`; in the Changes view every other file starts in `Diff`; in the Files view they start in `预览`. Deleted files open in `Diff` because they have no content to preview. The last choice per file extension is remembered for the session.
- A Markdown preview is split at ` ```mermaid ` fences. The text parts render through `TextView.markdown`; each diagram is its own block. When a Markdown file with diagrams first opens, the mod runs `mmdc --version` once; only when that succeeds does it draw the `渲染` buttons.
- Rendering writes the diagram to `cache/better-files-preview-mermaid/` in Herdr's config folder (the directory name is kept for compatibility with existing cached diagrams) and runs `mmdc -i <name>.mmd -o <name>.svg -b transparent -c <name>.json`. The config turns off `htmlLabels` and picks mermaid's `dark` or `default` theme from the Herdr background color. On macOS with Google Chrome installed it also passes `-p puppeteer.json` so `mmdc` uses that browser instead of a downloaded Chromium. A diagram whose SVG already exists shows without running `mmdc`.
- `Diff` in the Changes view is `git diff <base> -- <path>`; untracked files show their whole content as added lines. `Diff` in the Files view is against `HEAD`, and a clean file reports `没有未提交的改动`.
- Files over 1 MiB cannot be read (`readTextFile`'s limit); text over 400,000 characters is truncated; binary files report that there is no text preview.
- Base detection, in order: an override saved in `shared("better-files-preview.base")`; the first of `origin/HEAD`, `origin/main`, `origin/master`, `main`, `master`, `develop` that exists (merge-base with `HEAD`); else the empty tree. The branch's own upstream is never used.
- The base picker is the same mod under `props().panel === "base"`, opened as a 260×320 popup. The diagram window is the same mod under `props().panel === "diagram"`.
- Changed files come from three reads against the base: `git diff --name-status -M -z`, `git ls-files --others --exclude-standard -z` and `git diff --numstat -M -z`. At most 2,000 files are listed.
- The tree keeps only the folders on the way to a changed file. Folders start expanded; a click folds one. The list scrolls once to the row matching the focused folder.

Agents view, mirroring Herdr's built-in `agents` mod:

- `shared("multi-repo.view")` is `"requirements"` or `"agents"`; `shared("agents.sort")` is `"grouped"` or `"priority"`, the same key the built-in mod uses.
- Rows come from `agents()`; live `terminals()` children become a tree. A sub-agent that also appears in `agents()` gets no row of its own unless pinned. Sub status: `error` → `blocked`, `done` → `idle`; a listed sub-agent keeps its own state.
- `grouped`: groups are requirements, ordered by their most urgent agent; agents inside a group are ordered by urgency, last change time, then `seq`.
- `priority`: `Needs you`, `Working`, `Done`, `Idle` sections; rows read `requirement · detail`.
- A parent's urgency is the max of its own rank and its sub-agents' ranks. Grouped headers hide their count while open; folded groups show the count and the most urgent status.
- Status changes are stamped in `localStorage["multi-repo.agents.changed"]` (separate from the built-in mod's `changed`); relative time refreshes on a 30s tick. Agents view sets `setAgentOrder` to its visible order; the requirement view sets it to the tree order.

Clicks and keys:

- Requirement row drag: mouse down stores the space id, mouse move marks the row under the pointer when it is on the same machine, mouse up runs `run("space.move", { id: from, index: target + 1 })`; a 2px `accent` line marks the drop edge and the dragged row dims to 0.5 opacity.
- Requirement row, inactive: `run("space.select", { id })`.
- Requirement row, active: toggles collapse. Collapsed IDs persist in `localStorage` under `multi-repo.collapsed`.
- Header gear button: `openOverlay` with this same mod, `kind: "popup"`, `width: 280`, `height: 320`, `props: { panel: "settings" }`. The copy renders four checkbox rows (`仓库分支名`, `Git 状态`, `tbus 任务`, `自动停靠子 agent`) plus a column stepper instead of the sidebar; a click toggles `shared("multi-repo.preferences")` through `setShared`, and `×` or Esc closes it.
- Requirement row, right click: `openOverlay` with the `menu` mod, `props: { tab: "space", target: { id } }`.
- Workspace repository line: `run("space.select", { id })`.
- Repository label: focuses its first agent.
- Terminal with a pane: `run("pane.focus", { pane })`.
- Terminal with no pane (a child sub-agent): `run("terminal.peek", { terminal })`, which opens the peek window.
- tbus root task click: toggles its children, stored as a set under `multi-repo.tbus.collapsed`; child task rows have no collapse control.
- tbus task row click: focuses the task assignee's live terminal (`pane.focus`, or `terminal.peek` when it has no pane); when no live terminal matches and the node has children, it toggles the node instead.
- tbus dependency marker click: stops propagation, expands collapsed ancestors, scrolls the board to the prerequisite's root (`ScrollHandle.scroll_to_item`), and focuses the prerequisite assignee's live terminal when available.
- Agents view row: `run("pane.focus", { pane })`; right click reuses this mod's `panel: "actions"` popup. A listed sub-agent uses `pane.focus` by terminal, others use `terminal.peek`. The hover pin calls `run("terminal.pin", { terminal, pinned })`.
- Agents group header or fold chevron: toggles that group or agent in memory.
- Sort button: `openOverlay` with this mod and `props: { panel: "sort" }`; an item writes `shared("agents.sort")` and closes the popup.
- Narrow rail avatar: selects the space. `≡` / `A`: switches the sidebar view. `»`: restores `sidebar.width` from `shared()` or calls `run("layout.resize", { id: "sidebar", px: 76/44 })`.

Right-click an agent row opens this mod's small popup (`props: { panel: "actions", terminal }`). Its item dock count comes from `dockableChildren(terminals(), panes(), address)`; clicking it writes `shared("multi-repo.dockRequest")` and closes the popup. The sidebar instance picks the request up on its next tick, clears it, drops any `dockOff` entry for that parent, and runs the same `startDock` state machine (create or append).

Auto docking runs on a 1000ms tick while `autoDock` is on:

- The first tick records every live child terminal without a pane as a baseline and moves nothing.
- New children are grouped by their direct parent; the parent space comes from `labels["herdr.space"]` or the parent chain.
- A new tab is named `子代理组-N`, where N is one past the highest existing `子代理组-N` in that space and is stored per space under `multi-repo.dockSeq`.
- A new tab is created with `run("tab.new", { name, space, focus: false })`. Because `run()` returns `null`, the next tick finds it by comparing the space's tab ids with the snapshot taken before the call.
- Children are placed with `pane.focus` + `run("terminal.keep", { terminal, place })` following `gridPlan`: stack the first column downwards, then split each row to the right. The tab's initial shell pane is the spacer and is closed at the end.
- Later batches for the same parent reuse the recorded tab and append downwards from its last pane.
- Lazy equalization runs only while the tab is shown. Each grid spec (rows of terminal addresses, learned px per cell) is kept under `multi-repo.grids`. One divider move per tick, left-to-right and top-to-bottom: grow pane j with `pane.resize` direction `right`/`down` on pane j, shrink it by moving the next pane's `left`/`up` divider `px` back. Terminal `cols`/`rows` are the feedback; the loop stops when every row differs by at most one cell.
- Later batches relayout the tab instead of appending: `terminal.park` gives the panes back (terminals keep running), a temporary shell pane is split out, the grid is rebuilt from all children, and the new spec replaces the old one.
- A tab the person closes is recorded under `multi-repo.dockOff`; its parent is not docked again for 24 hours or until the parent exits.

Branch data loads after 500ms, then a 1500ms tick checks the 15s TTL. Up to six git reads run at once. Local repository roots are watched with `watchFolder`; a change only marks the cache stale, so the last branch/status stays visible while the next read runs. The view only redraws when a visible branch or status value actually changes.

tbus data loads after 500ms and a 2000ms tick checks a 4s TTL on success or a 15s retry after failure. It pauses while `window()?.visible === false` and never runs during `checking()`. Two reads run in parallel: `tbus agent ls --json` and `tbus task ls --all --json`. The footer is rendered only when tbus succeeds, the focused terminal maps to a live tbus Agent, and that Agent has at least one directly related task; otherwise the requirements list takes the full height. The view only redraws when agents, tasks, error state or the focused terminal key changes.

## Built from

```text
layouts/Multi-Repo-Sidebar.json
mods/multi-repo-sidebar/
  mod.json
  main.js                    # role router: sidebar vs Files/Changes preview
  lib/sidebar.js             # sidebar view
  lib/files-panel.js         # Files/Changes preview view
  lib/model.js
  lib/agents-view.js
  lib/branches.js
  lib/docking.js
  lib/grid.js
  lib/preferences.js
  lib/tbus.js
  lib/ui.js
  lib/git-changes.js
  lib/tree.js
  lib/links.js
  lib/location.js
  lib/mermaid.js
  icons/{branch,check,chevron-down,chevron-right,clock,cross,file,folder,layers,pin,pin-off,plus,settings,spinner,todo}.svg
  THIRD_PARTY.md
tools/build-layout.mjs
```

`mod.json`:

```json
{ "version": "0.6.0", "place": "none", "title": "Multi-Repo Sidebar" }
```

## Install

Copy both parts: the mod draws the sidebar, the layout gives Herdr Settings an entry.

```sh
app="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
mkdir -p "$app/mods" "$app/layouts"
rm -rf "$app/mods/multi-repo-sidebar"
cp -R mods/multi-repo-sidebar "$app/mods/multi-repo-sidebar"
cp "layouts/Multi-Repo-Sidebar.json" "$app/layouts/Multi-Repo-Sidebar.json"
herdr-app check "$app/mods/multi-repo-sidebar"
```

Then switch with `Settings → Look → Layout → Multi-Repo-Sidebar` or:

```sh
herdr-app do layout.switch '{"name":"Multi-Repo-Sidebar"}'
```

A mod-only install leaves Settings unchanged; the layout file is the manual entry point.

Add the mod to any layout:

```json
{
  "id": "requirements",
  "type": "block",
  "size": { "weight": 1 },
  "min": 90,
  "content": { "mod": "multi-repo-sidebar" }
}
```

The right-panel blocks use the same mod with props:

```json
{ "id": "files", "type": "block", "content": { "mod": "multi-repo-sidebar", "props": { "tab": "files" } } }
{ "id": "changes", "type": "block", "content": { "mod": "multi-repo-sidebar", "props": { "tab": "changes" } } }
```

`./sync.sh` installs the mod and layout, migrates layouts that still reference `better-files-preview`, and removes the legacy `better-files-preview` mod folder and cache.

The share also ships `layouts/Multi-Repo-Sidebar.json`. Herdr Settings lists layouts, not mods: without that file there is no Settings entry. The card's label is the layout filename (`Multi-Repo-Sidebar`), and it deliberately has no `"preview"`, so Herdr draws its default thumbnail instead of a screenshot. The install script must copy the layout file and the mod folder; switching is `Settings → Look → Layout → Multi-Repo-Sidebar` or `run("layout.switch", { name: "Multi-Repo-Sidebar" })`.

Data path:

- `spaces()`, `agents()`, `terminals()`, `panes()`, `focused()`, `layout()` from `herdr`.
- Agents view uses `agents()` as rows, `terminals()` for live sub-agent trees, `spaces()` for tab names, and `panes()` for the lead terminal of each tab. It reads no git data and starts no git timers.
- All live terminals in a space enter one tree. A terminal without `herdr.space` inherits the space from its parent; if the parent is gone, the `where` label is a fallback.
- Workspace repository: the first live top-level terminal's `cwd` that is not `home()`, else `space.folder`. Repository name and branch come from git.
- Direct children of each top-level agent are grouped by their git root (`git rev-parse --path-absolute --show-toplevel`), not by the immediate `cwd`. Same root means one repository label. Deeper sub-agents stay under their parent.
- The workspace repository's branch status is read from its own `cwd`; each repository label reads its own first agent `cwd`.
- tbus footer: the focused terminal address must be a local bare terminal id (no machine prefix). `agentForTerminal` matches it against a live tbus Agent's `runtime_id` (smallest `rN` wins). `selectTbusTrees` marks tasks whose `owner` or `assignee` equals that Agent id as direct, resolves each direct task to its requirement root (or the topmost parent when there is no requirement), then pulls in that whole subtree. Roots sort open first, then newest `update_time`, then numeric id; children sort topologically by `after` prerequisites with numeric id as the stable tie-break. Each node carries descendant `done`/`total` counts, a `direct` flag, and resolved `deps` (`id`, `title`, `state`, `done`, `requirement`, `requirementTitle`) for its `after` array.

Herdr API and commands used:

- Views: `View`, `div`, `v_flex`, `h_flex`, `ScrollHandle`.
- Read: `spaces`, `agents`, `terminals`, `panes`, `focused`, `layout`, `theme`, `home`, `window`, `shared`, `checking`.
- Actions: `run("space.select")`, `run("space.new")`, `run("pane.focus")`, `run("terminal.peek")`, `run("layout.resize")`, `run("app.settings")`, `openOverlay`, `closeOverlay`, `setAgentOrder`, `setShared`, `props`.
- Process/files: `exec("git", ...)`, `watchFolder(repoRoot)`, and `exec("sh", ["-c", 'unset HC_TERMINAL_ID; exec tbus "$@"', "tbus", ...])` for tbus reads (Windows falls back to `exec("tbus", ...)`).

Git reads, per repository `cwd`:

```sh
git rev-parse --path-format=absolute --show-toplevel
git --no-optional-locks status --porcelain=v2 --branch --untracked-files=normal
```

`lib/branches.js` parses porcelain v2: `# branch.head`, `# branch.upstream`, `# branch.ab`, `1`/`2` entries, `u` conflicts, `?` untracked. Cache key is `[machine ?? "", cwd]`; entries are `{ repoRoot, branch, upstream, ahead, behind, stagedCount, unstagedCount, untrackedCount, conflictedCount, checkedAt }`.

No `keys.json`: this mod defines no default shortcuts.

Display preferences live in `shared("multi-repo.preferences")`, `{ showBranch, showStatus, showTbus, autoDock, dockColumns }`, with the first four defaulting to true and `dockColumns` defaulting to 2. `lib/preferences.js` normalizes malformed values and flips one key at a time; the sidebar reads it on every render, so the settings panel updates every open copy without a custom event.

Icons are Lucide SVG files, ISC licensed; `THIRD_PARTY.md` carries the notice.

## Watch out

- **This mod runs programs and reads outside its own folder.** It calls `exec("git", ...)` in each visible repository `cwd`, watches local repository roots with `watchFolder`, and runs `tbus agent ls --json` / `tbus task ls --all --json` while the sidebar is shown. It makes no network requests. Git failures keep the last successful value and retry later; tbus failures hide the footer and retry after 15s.
- **tbus reads must clear `HC_TERMINAL_ID`.** Without `unset HC_TERMINAL_ID`, tbus treats the caller as a restricted runtime Agent instead of the operator and only returns that Agent's slice. The first tbus command may also start the tbus daemon if it is installed but not running. `tbus` binary absence makes the shell command exit non-zero; the mod then hides the footer instead of surfacing an error.
- Only local terminals participate in tbus matching; terminal addresses containing `/` (remote machines) are ignored. The footer is also hidden when the focused terminal is not a live tbus Agent or when that Agent has no owned/assigned tasks.
- `git --no-optional-locks status` is required. Without the flag, Herdr's git process can create `.git/index.lock` when the project being viewed is the same repository that contains the mod, which blocks other git commands and causes the sidebar to look like it is twitching.
- `git status --porcelain=v2` must be supported. Parse failures leave the previous branch/status in place.
- The mod folder name is part of every icon path (`mods/multi-repo-sidebar/icons/...`). Renaming the folder requires changing both `Icon()`/`ProgramIcon` in `lib/ui.js` and `icon()` in `lib/files-panel.js`.
- `place: "none"` means the mod draws nothing until a layout block points at it. The shipped layout is the entry point; installing only `mods/multi-repo-sidebar` leaves Settings unchanged and gives the person no place to switch.
- The settings panel is the same mod under `props().panel === "settings"`; that copy must render no tree and start no git timers. Keep the `shared` key shape stable, or old `shared.json` values will silently reset.
- There is no aggregate status in the requirement view and no repository/sub-agent fold there; only requirement collapse exists. The agents view has its own group and sub-agent folds.
- `shared("multi-repo.view")` and `shared("agents.sort")` are shared state: every sidebar copy follows the same view. `agents.sort` is the built-in agents mod's key, so both lists stay in step. `multi-repo.agents.changed` is intentionally a separate localStorage key, so the built-in mod's timestamps are not overwritten.
- Only `state: "live"` terminals are shown. Finished sub-agents disappear; the branch cache is in memory and disappears on reload.
- The workspace repository line follows the first live top-level terminal, not `space.folder`, unless all live terminals are in `home()`. A space whose agent moved to another repository will show the moved repository.
- A child sub-agent with no pane cannot be focused like a pane; `terminal.peek` opens its peek window instead.
- `watchFolder` is capped at 64 roots. Remote repositories rely on the 15s TTL instead of local folder watching.
- The preview uses test agents created with `hc run`; they are not part of the build.

- **The preview also runs programs and reads outside its own folder.** It calls read-only `git` commands in the focused folder's repository (all starting with `--no-optional-locks`), watches the repository root with `watchFolder`, opens web links with the system `open` / `xdg-open` / `cmd` (only `http`, `https`, `mailto`; links leaving the repository are ignored), and runs `mmdc` after an explicit click on `渲染` when `mmdc` is installed. Rendered diagrams stay in `cache/better-files-preview-mermaid/` under Herdr's config folder until removed by hand.
- The preview keeps the existing `shared("better-files-preview.base")` and `shared("better-files-preview.mmdc")` keys and `cache/better-files-preview-mermaid/` directory so earlier configuration and renders survive the merge; only the external mod name changed.
- The merged mod routes on props: `tab: "files" | "changes"` or `panel: "base" | "diagram"` go to `lib/files-panel.js`; everything else (including sidebar overlays `settings`, `sort`, `actions`) goes to `lib/sidebar.js`. Keep the two prop sets disjoint.
- `sync.sh` migrates any layout that still points at `better-files-preview` to the merged `multi-repo-sidebar` blocks, removes the legacy `better-files-preview` mod folder and its cache, and preserves unrelated custom side-panel mods.

## Done when

1. `herdr-app check mods/multi-repo-sidebar` prints `check passed`.
2. Installing the share puts a card named `Multi-Repo-Sidebar` with Herdr's default thumbnail under `Settings → Look → Layout`; switching to it shows requirement rows, a workspace repository line, a branch line, and top-level agents.
3. A repository with more than one live child agent shows one dim repository label and one agent row per child; a child sub-agent under an agent has a tree rail and opens a peek window when clicked.
4. Each repository name shows git state right after it; the branch line below shows only the branch and never repeats the status. Toggling `Git 状态` off hides every status but keeps branch lines; toggling `仓库分支名` off hides every branch line but keeps status.
5. Clicking the active requirement row collapses and expands the workspace; clicking an inactive one selects it. Narrowing the sidebar below 160px shows the rail and hides the tbus footer. The settings panel's `在 Herdr 设置中切换布局` row closes it and opens `Settings → Look`.
6. With tbus installed and the focused terminal mapped to a tbus Agent that owns or is assigned a task, the board shows that task's requirement/parent tree at the bottom 45%, direct tasks use `foreground`, context tasks use `muted`, and clicking a task focuses the assignee's live terminal. Without tbus or without related tasks, the board does not render at all. Toggling `tbus 任务` off hides it immediately.
7. Tasks with `after` prerequisites show `← j26` / `← N 项`; unmet prerequisites use `working` color, fulfilled ones use `dim`, tooltip lists prerequisite states, clicking the marker reveals/focuses the prerequisite, and siblings are topologically ordered.
8. The right panel's `Files` button shows the focused folder tree from the same mod, and `Changes` shows the branch change tree against its base. Markdown preview, relative links, base picker and Diff work; clicking a mermaid block's `渲染` generates and shows the SVG.
9. The `Agents` tab lists agents with program icons, status, relative time and sub-agent folds; the sort button switches between requirement groups and priority sections; pinning and narrow-rail rows both work.
10. `herdr-app status` reports `errors: []` after switching layouts.
