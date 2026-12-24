import { test } from "node:test";
import assert from "node:assert/strict";
import {
  agentForTerminal,
  dependencyLabel,
  dependencyPending,
  isOpenTask,
  parseTbusJson,
  selectTbusTrees,
  taskStateLabel,
} from "../mods/multi-repo-sidebar/lib/tbus.js";

const task = (id, fields = {}) => ({
  id,
  title: `任务 ${id}`,
  summary: "",
  state: "ready",
  parent: null,
  after: [],
  owner: null,
  assignee: null,
  attempt: 1,
  delivered: false,
  delivery_error: null,
  ended: false,
  collected: false,
  type: "task",
  requirement: null,
  scheduler: null,
  create_time: 1,
  update_time: 1,
  ended_time: null,
  notes: 0,
  ...fields,
});

test("tbus json parsing is defensive", () => {
  assert.deepEqual(parseTbusJson({ code: 0, stdout: '[{"id":"j1"}]\n' }), [{ id: "j1" }]);
  assert.equal(parseTbusJson({ code: 1, stdout: "[]" }), null);
  assert.equal(parseTbusJson({ code: 0, stdout: '{"id":"j1"}' }), null);
  assert.equal(parseTbusJson({ code: 0, stdout: "not json" }), null);
  assert.equal(parseTbusJson(null), null);
});

test("a terminal maps to the live tbus agent with the smallest id", () => {
  const agents = [
    { id: "r9", runtime_id: "t8q", state: "gone" },
    { id: "r10", runtime_id: "t8q", state: "idle" },
    { id: "r2", runtime_id: "t8q", state: "idle" },
    { id: "r3", runtime_id: "t9a", state: "idle" },
  ];
  assert.equal(agentForTerminal(agents, "t8q")?.id, "r2");
  assert.equal(agentForTerminal(agents, "t9a")?.id, "r3");
  assert.equal(agentForTerminal(agents, "t0"), null);
  assert.equal(agentForTerminal(agents, "vps/t8q"), null);
  assert.equal(agentForTerminal(agents, null), null);
  assert.equal(agentForTerminal(null, "t8q"), null);
});

test("an agent with no owned or assigned tasks has no trees", () => {
  const tasks = [
    task("j1", { type: "req", requirement: "j1", state: "running", owner: "r1" }),
    task("j2", { parent: "j1", requirement: "j1", state: "running", assignee: "r3" }),
  ];
  assert.deepEqual(selectTbusTrees(tasks, "r2"), []);
  assert.deepEqual(selectTbusTrees(tasks, null), []);
  assert.deepEqual(selectTbusTrees(null, "r2"), []);
});

test("a direct task pulls in its whole requirement tree", () => {
  const tasks = [
    task("j1", { type: "req", requirement: "j1", title: "需求", state: "running", owner: "r1", update_time: 10 }),
    task("j2", { parent: "j1", requirement: "j1", owner: "r2", assignee: "r3", state: "running", update_time: 30 }),
    task("j3", { parent: "j1", requirement: "j1", assignee: "r4", state: "done", ended: true, update_time: 20 }),
    task("j4", { parent: "j3", requirement: "j1", state: "done", ended: true, update_time: 25 }),
    task("j5", { type: "req", requirement: "j5", title: "无关需求", state: "running", update_time: 99 }),
    task("j6", { parent: "j5", requirement: "j5", assignee: "r4", state: "running", update_time: 99 }),
  ];
  const trees = selectTbusTrees(tasks, "r2");
  assert.equal(trees.length, 1);
  assert.equal(trees[0].id, "j1");
  assert.equal(trees[0].task.type, "req");
  assert.equal(trees[0].direct, false);
  assert.equal(trees[0].total, 3);
  assert.equal(trees[0].done, 2);
  assert.deepEqual(trees[0].children.map((node) => node.id), ["j2", "j3"]);
  assert.equal(trees[0].children[0].direct, true);
  assert.equal(trees[0].children[1].direct, false);
  assert.deepEqual(trees[0].children[1].children.map((node) => node.id), ["j4"]);
});

test("an assigned task pulls in its root task and sibling subtrees", () => {
  const tasks = [
    task("j5", { title: "根任务", state: "running", update_time: 5 }),
    task("j6", { parent: "j5", state: "running", assignee: "r2", update_time: 6 }),
    task("j7", { parent: "j5", state: "ready", update_time: 7 }),
    task("j8", { parent: "j6", state: "blocked", update_time: 8 }),
  ];
  const trees = selectTbusTrees(tasks, "r2");
  assert.equal(trees.length, 1);
  assert.equal(trees[0].id, "j5");
  assert.equal(trees[0].total, 3);
  assert.equal(trees[0].children[0].id, "j6");
  assert.equal(trees[0].children[0].direct, true);
  assert.equal(trees[0].children[0].children[0].id, "j8");
  assert.equal(trees[0].children[1].id, "j7");
  assert.equal(trees[0].children[1].direct, false);
});

test("root trees are ordered open first, newest update, then numeric id", () => {
  const tasks = [
    task("j10", { type: "req", requirement: "j10", state: "done", ended: true, owner: "r2", update_time: 100 }),
    task("j2", { type: "req", requirement: "j2", state: "running", owner: "r2", update_time: 50 }),
    task("j11", { type: "req", requirement: "j11", state: "running", owner: "r2", update_time: 60 }),
    task("j12", { type: "req", requirement: "j12", state: "running", owner: "r2", update_time: 60 }),
  ];
  const trees = selectTbusTrees(tasks, "r2");
  assert.deepEqual(
    trees.map((tree) => tree.id),
    ["j11", "j12", "j2", "j10"],
  );
});

test("children sort by numeric id and cycles do not hang", () => {
  const tasks = [
    task("j1", { type: "req", requirement: "j1", state: "running", owner: "r2" }),
    task("j10", { parent: "j1", requirement: "j1", state: "ready" }),
    task("j2", { parent: "j1", requirement: "j1", state: "ready" }),
    task("j3", { parent: "j2", state: "ready" }),
  ];
  tasks.push(
    task("j20", { parent: "j21", state: "ready" }),
    task("j21", { parent: "j20", state: "ready", owner: "r2" }),
  );
  const trees = selectTbusTrees(tasks, "r2");
  assert.deepEqual(trees[0].children.map((node) => node.id), ["j2", "j10"]);
  assert.equal(trees[0].children[0].children[0].id, "j3");
  assert.ok(trees.length <= 2);
});

test("dependency labels summarize one or many prerequisites", () => {
  assert.equal(dependencyLabel([]), "");
  assert.equal(dependencyLabel(null), "");
  assert.equal(
    dependencyLabel([{ id: "j26", done: true }]),
    "← j26",
  );
  assert.equal(
    dependencyLabel([
      { id: "j26", done: true },
      { id: "j28", done: false },
    ]),
    "← 2 项",
  );
  assert.equal(dependencyPending([{ id: "j26", done: true }]), false);
  assert.equal(
    dependencyPending([
      { id: "j26", done: true },
      { id: "j28", done: false },
    ]),
    true,
  );
});

test("task dependencies resolve sibling, cross-requirement and missing prerequisites", () => {
  const tasks = [
    task("j1", { type: "req", requirement: "j1", title: "需求一", state: "running", owner: "r2" }),
    task("j2", { parent: "j1", requirement: "j1", state: "done", title: "任务 B" }),
    task("j3", {
      parent: "j1",
      requirement: "j1",
      state: "waiting",
      after: ["j2", "j6", "j9", "j2"],
    }),
    task("j5", { type: "req", requirement: "j5", title: "需求二", state: "running", owner: "r1" }),
    task("j6", { parent: "j5", requirement: "j5", title: "任务 D", state: "running" }),
  ];
  const trees = selectTbusTrees(tasks, "r2");
  const node = trees[0].children.find((child) => child.id === "j3");
  assert.deepEqual(node.deps, [
    { id: "j2", title: "任务 B", state: "done", done: true, requirement: "j1", requirementTitle: "需求一" },
    { id: "j6", title: "任务 D", state: "running", done: false, requirement: "j5", requirementTitle: "需求二" },
    {
      id: "j9",
      title: "",
      state: null,
      done: false,
      requirement: null,
      requirementTitle: null,
    },
  ]);
  assert.equal(dependencyPending(node.deps), true);
});

test("siblings are ordered so prerequisites come before dependents", () => {
  const tasks = [
    task("j1", { type: "req", requirement: "j1", state: "running", owner: "r2" }),
    task("j2", { parent: "j1", requirement: "j1", state: "waiting", after: ["j3"] }),
    task("j3", { parent: "j1", requirement: "j1", state: "done" }),
    task("j4", { parent: "j1", requirement: "j1", state: "waiting", after: ["j2"] }),
  ];
  const trees = selectTbusTrees(tasks, "r2");
  assert.deepEqual(
    trees[0].children.map((node) => node.id),
    ["j3", "j2", "j4"],
  );
  tasks.push(
    task("j20", { parent: "j1", requirement: "j1", state: "waiting", after: ["j21"] }),
    task("j21", { parent: "j1", requirement: "j1", state: "waiting", after: ["j20"] }),
  );
  const cyclic = selectTbusTrees(tasks, "r2")[0].children.map((node) => node.id);
  assert.equal(cyclic.length, 5);
  assert.ok(cyclic.indexOf("j3") < cyclic.indexOf("j2"));
  assert.ok(cyclic.indexOf("j2") < cyclic.indexOf("j4"));
});

test("task states have stable open/label helpers", () => {
  assert.equal(isOpenTask("running"), true);
  assert.equal(isOpenTask("blocked"), true);
  assert.equal(isOpenTask("done"), false);
  assert.equal(isOpenTask("failed"), false);
  assert.equal(isOpenTask("lost"), false);
  assert.equal(isOpenTask("cancelled"), false);
  assert.equal(taskStateLabel("running"), "进行中");
  assert.equal(taskStateLabel("blocked"), "阻塞");
  assert.equal(taskStateLabel("unknown"), "unknown");
});
