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
    if (mod && mod !== "files" && mod !== "changes") custom.set(block.id, block.content);
  }
  shipped.children = shipped.children.map((block) =>
    custom.has(block.id) ? { ...block, content: custom.get(block.id) } : block,
  );
}
fs.writeFileSync(process.env.LAYOUT_TMP, JSON.stringify(layout, null, 2) + "\n");
NODE
mv "$layout_tmp" "$layout_target"

echo "Installed $mod_name in $target"
echo "Installed layout '$layout_name' (settings card: $layout_name)"
echo
echo "Switch in Herdr: Settings > Look > Layout > $layout_name"
echo "Or run: herdr-app do layout.switch '{\"name\":\"$layout_name\"}'"

if [[ "${1:-}" == "--use" || "${1:-}" == "--with-layout" ]]; then
  herdr-app do layout.switch "{\"name\":\"$layout_name\"}"
  echo "Switched to layout '$layout_name'"
fi
