#!/usr/bin/env bash
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
app_home="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
mod_name="multi-repo-sidebar"
layout_name="Multi-Repo-Sidebar"
source="$here/mods/$mod_name"
target="$app_home/mods/$mod_name"

mkdir -p "$app_home/mods"
rm -rf "$target"
mkdir -p "$target"
cp -R "$source"/. "$target"/

herdr-app check "$target"

if [[ -d "$app_home/layouts" ]]; then
  LAYOUT_DIR="$app_home/layouts" node <<'NODE'
const fs = require("fs");
const path = require("path");
const dir = process.env.LAYOUT_DIR;
function migrate(node) {
  if (!node || typeof node !== "object") return false;
  let changed = false;
  if (node.content?.mod === "better-files-preview") {
    const tab = node.content.props?.tab ?? (node.id === "changes" ? "changes" : "files");
    node.content = { mod: "multi-repo-sidebar", props: { tab } };
    changed = true;
  }
  for (const child of node.children ?? []) if (migrate(child)) changed = true;
  return changed;
}
for (const file of fs.readdirSync(dir).filter((name) => name.endsWith(".json"))) {
  const full = path.join(dir, file);
  try {
    const layout = JSON.parse(fs.readFileSync(full, "utf8"));
    if (!migrate(layout)) continue;
    fs.writeFileSync(full, JSON.stringify(layout, null, 2) + "\n");
    console.log(`Migrated layout '${file}' from better-files-preview to multi-repo-sidebar`);
  } catch {}
}
NODE
fi

mkdir -p "$app_home/layouts"
layout_target="$app_home/layouts/$layout_name.json"
layout_tmp="$layout_target.tmp"
LAYOUT_SOURCE="$here/layouts/$layout_name.json" \
LAYOUT_EXISTING="$layout_target" \
LAYOUT_TMP="$layout_tmp" \
node <<'NODE'
const fs = require("fs");
const layout = JSON.parse(fs.readFileSync(process.env.LAYOUT_SOURCE, "utf8"));
function findPanel(node) {
  if (!node || typeof node !== "object") return null;
  if (node.id === "panel-body") return node;
  for (const child of node.children ?? []) {
    const found = findPanel(child);
    if (found) return found;
  }
  return null;
}
const shipped = findPanel(layout);
if (shipped?.children) {
  let existing = null;
  try {
    existing = findPanel(JSON.parse(fs.readFileSync(process.env.LAYOUT_EXISTING, "utf8")));
  } catch {}
  const custom = new Map();
  for (const block of existing?.children ?? []) {
    const mod = block?.content?.mod;
    if (
      mod &&
      mod !== "files" &&
      mod !== "changes" &&
      mod !== "better-files-preview" &&
      mod !== "multi-repo-sidebar"
    ) {
      custom.set(block.id, block.content);
    }
  }
  shipped.children = shipped.children.map((block) =>
    custom.has(block.id) ? { ...block, content: custom.get(block.id) } : block,
  );
}
fs.writeFileSync(process.env.LAYOUT_TMP, JSON.stringify(layout, null, 2) + "\n");
NODE
mv "$layout_tmp" "$layout_target"

if [[ -d "$app_home/mods/better-files-preview" ]]; then
  rm -rf "$app_home/mods/better-files-preview"
  echo "Removed legacy better-files-preview mod"
fi
rm -rf "$app_home/cache/better-files-preview"

echo "Installed $mod_name in $target"
echo "Installed layout '$layout_name' (settings card: $layout_name)"
echo
echo "Switch in Herdr: Settings > Look > Layout > $layout_name"
echo "Or run: herdr-app do layout.switch '{\"name\":\"$layout_name\"}'"

if [[ "${1:-}" == "--use" || "${1:-}" == "--with-layout" ]]; then
  herdr-app do layout.switch "{\"name\":\"$layout_name\"}"
  echo "Switched to layout '$layout_name'"
fi
