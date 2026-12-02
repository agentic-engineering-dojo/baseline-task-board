import { test } from "node:test";
import assert from "node:assert/strict";
import { tasks, users } from "../server/data.mjs";
// 未実装の関数があっても AC ごとに失敗が分かるよう、名前空間で import する
import * as query from "../server/task-query.mjs";

const user = (id) => users.find((u) => u.id === id);
const ids = (list) => list.map((task) => task.id);

test("AC2: 管理者には閲覧リストに関係なくすべてのタスクを返す", () => {
  assert.deepEqual(ids(query.visibleTasks(tasks, user("aki"))), ids(tasks));
});

test("AC3: メンバーには閲覧リストに自分の ID を含むタスクだけを返す", () => {
  const ren = query.visibleTasks(tasks, user("ren"));
  assert.equal(ren.length, 12);
  assert.ok(ren.every((task) => task.viewerIds.includes("ren")));
  const mai = query.visibleTasks(tasks, user("mai"));
  assert.equal(mai.length, 18);
  assert.ok(mai.every((task) => task.viewerIds.includes("mai")));
});

test("AC4: メンバーが担当者でも、閲覧リストになければ返さない", () => {
  const visible = ids(query.visibleTasks(tasks, user("mai")));
  assert.ok(!visible.includes("T-006"));
  assert.ok(!visible.includes("T-018"));
});

test("AC5: 閲覧できないタスクは件数にも含めない", () => {
  const mai = query.queryTasks(tasks, { viewer: user("mai") });
  assert.equal(mai.total, 18);
  assert.equal(mai.totalPages, 2);
  assert.equal(mai.tasks.length, 10);
  const ren = query.queryTasks(tasks, { viewer: user("ren"), page: "2" });
  assert.equal(ren.total, 12);
  assert.equal(ren.totalPages, 2);
  assert.equal(ren.tasks.length, 2);
});

test("AC6: 検索と絞り込みは閲覧できるタスクの中だけで行う", () => {
  const search = (id) => ids(query.queryTasks(tasks, { viewer: user(id), keyword: "請求" }).tasks);
  assert.deepEqual(search("aki"), ["T-002", "T-016"]);
  assert.deepEqual(search("mai"), ["T-016"]);
  assert.deepEqual(search("ren"), []);
  assert.equal(query.queryTasks(tasks, { viewer: user("mai"), status: "未着手" }).total, 6);
  assert.equal(query.queryTasks(tasks, { viewer: user("ren"), assigneeId: "ren" }).total, 4);
});

test("AC7: 利用者が不明、またはロールが管理者・メンバー以外ならどのタスクも返さない", () => {
  assert.deepEqual(query.visibleTasks(tasks, undefined), []);
  assert.deepEqual(query.visibleTasks(tasks, { id: "aki", name: "秋山", role: "guest" }), []);
  assert.equal(query.queryTasks(tasks, { viewer: undefined }).total, 0);
});
