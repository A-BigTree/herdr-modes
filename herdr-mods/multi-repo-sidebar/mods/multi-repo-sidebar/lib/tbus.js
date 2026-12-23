import { normalizeId } from "./model.js";

const ENDED_STATES = new Set(["done", "failed", "lost", "cancelled"]);

const TASK_STATE_LABELS = {
  waiting: "等待",
  ready: "就绪",
  queued: "排队",
  running: "进行中",
  blocked: "阻塞",
  done: "完成",
  failed: "失败",
  lost: "丢失",
  cancelled: "已取消",
};

function numberAfterPrefix(id, prefix) {
  const match = new RegExp(`^${prefix}(\\d+)$`).exec(String(id ?? ""));
  return match ? Number(match[1]) : Number.MAX_SAFE_INTEGER;
}

const taskNumber = (id) => numberAfterPrefix(id, "j");
const agentNumber = (id) => numberAfterPrefix(id, "r");

function compareIds(a, b, number) {
  return number(a) - number(b) || String(a).localeCompare(String(b));
}

export function parseTbusJson(result) {
  if (!result || result.code !== 0) return null;
  try {
    const value = JSON.parse(String(result.stdout ?? ""));
    return Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

export function isOpenTask(state) {
  return !ENDED_STATES.has(state);
}

export function taskStateLabel(state) {
  return TASK_STATE_LABELS[state] ?? String(state ?? "");
}

export function agentForTerminal(agents, terminalAddress) {
  const raw = String(terminalAddress ?? "");
  if (!raw || raw.includes("/") || !Array.isArray(agents)) return null;
  const local = normalizeId(raw);
  if (!local) return null;
  const matched = agents.filter(
    (agent) =>
      agent &&
      agent.state !== "gone" &&
      agent.runtime_id != null &&
      !String(agent.runtime_id).includes("/") &&
      normalizeId(agent.runtime_id) === local,
  );
  matched.sort((a, b) => compareIds(a.id, b.id, agentNumber));
  return matched[0] ?? null;
}

export function selectTbusTrees(tasks, agentId) {
  if (!agentId || !Array.isArray(tasks)) return [];
  const byId = new Map();
  for (const task of tasks) if (task?.id) byId.set(task.id, task);
  if (!byId.size) return [];

  const children = new Map();
  for (const task of byId.values()) {
    if (!task.parent || task.parent === task.id || !byId.has(task.parent)) continue;
    if (!children.has(task.parent)) children.set(task.parent, []);
    children.get(task.parent).push(task.id);
  }
  for (const list of children.values()) list.sort((a, b) => compareIds(a, b, taskNumber));

  const direct = new Set();
  for (const task of byId.values()) {
    if (task.owner === agentId || task.assignee === agentId) direct.add(task.id);
  }
  if (!direct.size) return [];

  const rootIds = new Set();
  for (const id of direct) {
    const task = byId.get(id);
    const requirement = task.requirement ? byId.get(task.requirement) : null;
    if (requirement) {
      rootIds.add(requirement.id);
      continue;
    }
    let cursor = task;
    const seen = new Set([cursor.id]);
    while (cursor.parent && byId.has(cursor.parent)) {
      const parent = byId.get(cursor.parent);
      if (seen.has(parent.id)) break;
      seen.add(parent.id);
      cursor = parent;
    }
    rootIds.add(cursor.id);
  }

  const build = (id, path) => {
    const task = byId.get(id);
    if (!task || path.has(id)) return null;
    const nextPath = new Set(path);
    nextPath.add(id);
    const node = { id, task, direct: direct.has(id), done: 0, total: 0, children: [] };
    for (const childId of children.get(id) ?? []) {
      const child = build(childId, nextPath);
      if (!child) continue;
      node.children.push(child);
      node.total += 1 + child.total;
      node.done += (child.task.state === "done" ? 1 : 0) + child.done;
    }
    return node;
  };

  return [...rootIds]
    .map((id) => build(id, new Set()))
    .filter(Boolean)
    .sort((a, b) => {
      const open = Number(isOpenTask(b.task.state)) - Number(isOpenTask(a.task.state));
      if (open) return open;
      const updated = Number(b.task.update_time ?? 0) - Number(a.task.update_time ?? 0);
      if (updated) return updated;
      return compareIds(a.id, b.id, taskNumber);
    });
}
