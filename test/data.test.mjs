import { test } from "node:test";
import assert from "node:assert/strict";
import { tasks, users } from "../server/data.mjs";

test("架空データ: タスク24件、ID重複なし", () => {
  assert.equal(tasks.length, 24);
  assert.equal(new Set(tasks.map((task) => task.id)).size, tasks.length);
});

test("架空データ: 担当者と閲覧者は実在するデモ利用者", () => {
  const userIds = new Set(users.map((user) => user.id));
  for (const task of tasks) {
    assert.ok(userIds.has(task.assigneeId), task.id);
    for (const viewerId of task.viewerIds) assert.ok(userIds.has(viewerId), task.id);
  }
});

test("AC1: デモ利用者のロールは秋山が管理者、蓮見と前田がメンバー", () => {
  assert.deepEqual(
    users.map(({ id, role }) => [id, role]),
    [
      ["aki", "admin"],
      ["ren", "member"],
      ["mai", "member"]
    ]
  );
});
