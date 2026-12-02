import { test } from "node:test";
import assert from "node:assert/strict";
import { tasks } from "../server/data.mjs";
import { filterTasks, paginateTasks } from "../server/task-query.mjs";

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => `T-${String(from + i).padStart(3, "0")}`);
const ids = (result) => result.tasks.map((task) => task.id);

test("AC1: 1ページ目を指定すると最初の10件と件数・ページの情報を返す", () => {
  const result = paginateTasks(tasks, "1");
  assert.deepEqual(ids(result), range(1, 10));
  assert.equal(result.total, 24);
  assert.equal(result.page, 1);
  assert.equal(result.perPage, 10);
  assert.equal(result.totalPages, 3);
});

test("AC2: 2ページ目・3ページ目を指定するとそのページの分を返す", () => {
  assert.deepEqual(ids(paginateTasks(tasks, "2")), range(11, 20));
  const last = paginateTasks(tasks, "3");
  assert.deepEqual(ids(last), range(21, 24));
  assert.equal(last.page, 3);
});

test("AC3: ページ番号が未指定・不正なら1ページ目を返す", () => {
  for (const page of [undefined, null, "", "abc", "0", "-1", "1.5"]) {
    const result = paginateTasks(tasks, page);
    assert.equal(result.page, 1, `page=${String(page)}`);
    assert.deepEqual(ids(result), range(1, 10), `page=${String(page)}`);
  }
});

test("AC4: 最後のページより大きい番号なら最後のページを返す", () => {
  for (const page of ["4", "99"]) {
    const result = paginateTasks(tasks, page);
    assert.equal(result.page, 3, `page=${page}`);
    assert.deepEqual(ids(result), range(21, 24), `page=${page}`);
  }
});

test("AC5: 0件なら空の一覧と total 0・page 1・totalPages 1 を返す", () => {
  const result = paginateTasks([], "2");
  assert.deepEqual(result.tasks, []);
  assert.equal(result.total, 0);
  assert.equal(result.page, 1);
  assert.equal(result.totalPages, 1);
});

test("AC6: 絞り込み後の一覧に対してページを分ける", () => {
  const done = filterTasks(tasks, { status: "完了" });
  const result = paginateTasks(done, "2");
  assert.equal(result.total, 8);
  assert.equal(result.totalPages, 1);
  assert.equal(result.page, 1);
  assert.deepEqual(ids(result), ["T-003", "T-006", "T-009", "T-012", "T-015", "T-018", "T-021", "T-024"]);
});
