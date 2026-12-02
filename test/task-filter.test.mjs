import { test } from "node:test";
import assert from "node:assert/strict";
import { tasks } from "../server/data.mjs";
import { filterTasks, searchTasks } from "../server/task-query.mjs";

const ids = (conditions) => filterTasks(tasks, conditions).map((task) => task.id);
const allIds = tasks.map((task) => task.id);

test("AC1: ステータスも担当者も指定しなければ全タスクを元の順序で返す", () => {
  assert.deepEqual(ids({}), allIds);
  assert.deepEqual(ids({ status: null, assigneeId: null }), allIds);
  assert.deepEqual(ids({ status: "", assigneeId: "" }), allIds);
});

test("AC2: 指定したステータスのタスクだけを返す", () => {
  assert.deepEqual(ids({ status: "完了" }), ["T-003", "T-006", "T-009", "T-012", "T-015", "T-018", "T-021", "T-024"]);
});

test("AC3: 指定した担当者のタスクだけを返す", () => {
  assert.deepEqual(ids({ assigneeId: "aki" }), [
    "T-001",
    "T-002",
    "T-007",
    "T-008",
    "T-013",
    "T-014",
    "T-019",
    "T-020"
  ]);
});

test("AC4: ステータスと担当者の両方に合うタスクだけを返す", () => {
  assert.deepEqual(ids({ status: "未着手", assigneeId: "aki" }), ["T-001", "T-007", "T-013", "T-019"]);
});

test("AC5: 存在しないステータスや利用者IDを指定すると空の配列を返す", () => {
  assert.deepEqual(ids({ status: "保留" }), []);
  assert.deepEqual(ids({ assigneeId: "nobody" }), []);
});

test("AC6: 組み合わせに合うタスクがなければ空の配列を返す", () => {
  assert.deepEqual(ids({ status: "未着手", assigneeId: "mai" }), []);
});

test("AC7: キーワードと組み合わせるとすべての条件に合うタスクだけを返す", () => {
  const result = filterTasks(searchTasks(tasks, "請求"), { status: "未着手" });
  assert.deepEqual(
    result.map((task) => task.id),
    ["T-016"]
  );
});
