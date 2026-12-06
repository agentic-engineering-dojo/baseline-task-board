import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { tasks, users } from "../data.mjs";

describe("data.mjs の架空データ", () => {
  it("タスクは24件で、ID は重複しない", () => {
    assert.equal(tasks.length, 24);
    assert.equal(new Set(tasks.map(({ id }) => id)).size, 24);
  });

  it("ステータスは 未着手・進行中・完了 のいずれか", () => {
    for (const task of tasks) assert.ok(["未着手", "進行中", "完了"].includes(task.status), task.id);
  });

  it("担当者と閲覧者の ID は users に存在する", () => {
    const userIds = new Set(users.map(({ id }) => id));
    for (const task of tasks) {
      assert.ok(userIds.has(task.assigneeId), task.id);
      for (const viewerId of task.viewerIds) assert.ok(userIds.has(viewerId), task.id);
    }
  });
});
