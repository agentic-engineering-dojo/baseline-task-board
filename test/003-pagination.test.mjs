import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { tasks, users } from "../data.mjs";
import { listTaskPage, listTasks } from "../task-search.mjs";

function pageOf(result) {
  assert.equal(result.status, 200);
  return { ...result.body, ids: result.body.tasks.map(({ id }) => id) };
}

describe("003 pagination", () => {
  it("AC1: 応答は tasks・total・page・pageSize・totalPages を持ち、pageSize は 5", () => {
    const result = listTaskPage(tasks, users, { page: "1" });
    assert.equal(result.status, 200);
    assert.deepEqual(Object.keys(result.body).sort(), ["page", "pageSize", "tasks", "total", "totalPages"]);
    assert.equal(result.body.pageSize, 5);
  });

  it("AC2: 条件なしの 1 ページ目は T-001〜T-005、total は 24、totalPages は 5", () => {
    const { ids, total, page, totalPages } = pageOf(listTaskPage(tasks, users, { page: "1" }));
    assert.deepEqual(ids, ["T-001", "T-002", "T-003", "T-004", "T-005"]);
    assert.equal(total, 24);
    assert.equal(page, 1);
    assert.equal(totalPages, 5);
  });

  it("AC3: 条件なしの 5 ページ目（最後）は T-021〜T-024 の 4 件", () => {
    const { ids, page } = pageOf(listTaskPage(tasks, users, { page: "5" }));
    assert.deepEqual(ids, ["T-021", "T-022", "T-023", "T-024"]);
    assert.equal(page, 5);
  });

  it("AC4: 検索・絞り込みの後の一覧を分ける", () => {
    const done = pageOf(listTaskPage(tasks, users, { status: "完了", page: "2" }));
    assert.deepEqual(done.ids, ["T-018", "T-021", "T-024"]);
    assert.equal(done.total, 8);
    assert.equal(done.totalPages, 2);
    const searched = pageOf(listTaskPage(tasks, users, { keyword: "検索", status: "完了", page: "1" }));
    assert.deepEqual(searched.ids, ["T-006", "T-018"]);
    assert.equal(searched.total, 2);
    assert.equal(searched.totalPages, 1);
  });

  it("AC5: page がない・空文字のときは 1 ページ目を返す", () => {
    for (const query of [{}, { page: null }, { page: undefined }, { page: "" }]) {
      const { ids, page } = pageOf(listTaskPage(tasks, users, query));
      assert.equal(page, 1, JSON.stringify(query));
      assert.deepEqual(ids, ["T-001", "T-002", "T-003", "T-004", "T-005"]);
    }
  });

  it("AC6: page が totalPages より大きいときは最後のページを返す", () => {
    for (const requested of ["6", "99999999999999999999"]) {
      const { ids, page } = pageOf(listTaskPage(tasks, users, { page: requested }));
      assert.equal(page, 5, requested);
      assert.deepEqual(ids, ["T-021", "T-022", "T-023", "T-024"]);
    }
  });

  it("AC7: 結果が 0 件のときは page 1・totalPages 1 の空の一覧を返す", () => {
    assert.deepEqual(listTaskPage(tasks, users, { keyword: "存在しない語", page: "3" }), {
      status: 200,
      body: { tasks: [], total: 0, page: 1, pageSize: 5, totalPages: 1 },
    });
  });

  it("AC8: page が 1 以上の整数でなければ 400、ほかの条件の後に判定する", () => {
    const invalidPage = { status: 400, body: { message: "ページの指定が正しくありません。" } };
    for (const page of ["0", "-1", "1.5", "abc", "01", " 2"]) {
      assert.deepEqual(listTaskPage(tasks, users, { page }), invalidPage, page);
    }
    assert.deepEqual(listTaskPage(tasks, users, { keyword: "あ".repeat(101), page: "0" }), {
      status: 400,
      body: { message: "キーワードは100文字以内で入力してください。" },
    });
    assert.deepEqual(listTaskPage(tasks, users, { status: "done", page: "0" }), {
      status: 400,
      body: { message: "ステータスの指定が正しくありません。" },
    });
    assert.deepEqual(listTaskPage(tasks, users, { assignee: "bob", page: "0" }), {
      status: 400,
      body: { message: "担当者の指定が正しくありません。" },
    });
  });

  it("AC9: 全ページをつなげると、ページ分けの前の一覧（listTasks の結果）と同じ並びになる", () => {
    for (const query of [{}, { status: "完了" }, { assignee: "mai" }, { keyword: "検索" }]) {
      const expected = listTasks(tasks, users, query).body.tasks.map(({ id }) => id);
      const first = pageOf(listTaskPage(tasks, users, { ...query, page: "1" }));
      assert.equal(first.total, expected.length, JSON.stringify(query));
      const ids = [];
      for (let page = 1; page <= first.totalPages; page += 1) {
        ids.push(...pageOf(listTaskPage(tasks, users, { ...query, page: String(page) })).ids);
      }
      assert.deepEqual(ids, expected, JSON.stringify(query));
    }
  });

  it("AC10: ページ分けの結果は渡された一覧に含まれるタスクだけからなる", () => {
    const visible = tasks.filter(({ viewerIds }) => viewerIds.includes("mai"));
    const visibleIds = new Set(visible.map(({ id }) => id));
    const first = pageOf(listTaskPage(visible, users, { page: "1" }));
    assert.equal(first.total, visible.length);
    for (let page = 1; page <= first.totalPages; page += 1) {
      for (const id of pageOf(listTaskPage(visible, users, { page: String(page) })).ids) {
        assert.ok(visibleIds.has(id), `${String(page)}: ${id}`);
      }
    }
  });
});
