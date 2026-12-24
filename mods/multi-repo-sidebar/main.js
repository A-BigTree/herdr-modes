import { View, div } from "gpui-kit";
import { props } from "herdr";
import SidebarView from "./lib/sidebar.js";
import FilesPanel from "./lib/files-panel.js";

const PREVIEW_TABS = new Set(["files", "changes"]);
const PREVIEW_PANELS = new Set(["base", "diagram"]);

function isPreview(pr) {
  return PREVIEW_TABS.has(pr?.tab) || PREVIEW_PANELS.has(pr?.panel);
}

export default class MultiRepoMod extends View {
  init(p, cx) {
    const pr = props() ?? p ?? {};
    this.role = isPreview(pr) ? new FilesPanel() : new SidebarView();
    this.role.init?.(pr, cx);
  }

  render(cx) {
    if (!this.role) return div().child("multi-repo-sidebar: no view");
    return this.role.render(cx);
  }
}
