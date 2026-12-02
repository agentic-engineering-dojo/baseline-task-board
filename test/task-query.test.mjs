import { test } from "node:test";
import assert from "node:assert/strict";
import { tasks } from "../server/data.mjs";
import { searchTasks } from "../server/task-query.mjs";

const ids = (keyword) => searchTasks(tasks, keyword).map((task) => task.id);
const allIds = tasks.map((task) => task.id);

test("AC1: キーワードが空なら全タスクを元の順序で返す", () => {
  assert.deepEqual(ids(undefined), allIds);
  assert.deepEqual(ids(null), allIds);
  assert.deepEqual(ids(""), allIds);
  assert.deepEqual(ids("  　 "), allIds);
});

test("AC2: タイトルの一部に一致するタスクを返す", () => {
  assert.deepEqual(ids("請求"), ["T-002", "T-016"]);
});

test("AC3: 説明文の一部にだけ一致するタスクも返す", () => {
  assert.deepEqual(ids("サンプルデータ"), ["T-016"]);
});

test("AC4: 英字の大文字・小文字、全角・半角を区別しない", () => {
  assert.deepEqual(ids("csv"), ["T-005"]);
  assert.deepEqual(ids("ＣＳＶ"), ["T-005"]);
  assert.deepEqual(ids("ｃｓｖ"), ["T-005"]);
});

test("AC5: 空白（半角・全角）で区切った語をすべて含むタスクだけを返す", () => {
  assert.deepEqual(ids("検索 確認"), ["T-001", "T-006", "T-018"]);
  assert.deepEqual(ids("検索　確認"), ["T-001", "T-006", "T-018"]);
  assert.deepEqual(ids("検索  　確認"), ["T-001", "T-006", "T-018"]);
});

test("AC6: キーワードの前後の空白は無視する", () => {
  assert.deepEqual(ids("  請求　"), ["T-002", "T-016"]);
});

test("AC7: 一致するタスクがなければ空の配列を返す", () => {
  assert.deepEqual(ids("該当なしXYZ"), []);
});
