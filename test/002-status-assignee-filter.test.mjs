import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { tasks, users } from "../data.mjs";
import { listTasks } from "../task-search.mjs";

function idsOf(result) {
  assert.equal(result.status, 200);
  return result.body.tasks.map(({ id }) => id);
}

describe("002 status-assignee-filter", () => {
  it("AC1: status=完了 で 8 件を ID の昇順で返す", () => {
    assert.deepEqual(idsOf(listTasks(tasks, users, { status: "完了" })), [
      "T-003",
      "T-006",
      "T-009",
      "T-012",
      "T-015",
      "T-018",
      "T-021",
      "T-024",
    ]);
  });

  it("AC2: assignee=mai で担当者が前田の 8 件を返す", () => {
    assert.deepEqual(idsOf(listTasks(tasks, users, { assignee: "mai" })), [
      "T-005",
      "T-006",
      "T-011",
      "T-012",
      "T-017",
      "T-018",
      "T-023",
      "T-024",
    ]);
  });

  it("AC3: status=完了 と assignee=mai を AND で組み合わせて 4 件を返す", () => {
    assert.deepEqual(idsOf(listTasks(tasks, users, { status: "完了", assignee: "mai" })), [
      "T-006",
      "T-012",
      "T-018",
      "T-024",
    ]);
  });

  it("AC4: キーワードとも AND で組み合わせる", () => {
    assert.deepEqual(idsOf(listTasks(tasks, users, { keyword: "検索", status: "完了" })), ["T-006", "T-018"]);
    assert.deepEqual(idsOf(listTasks(tasks, users, { keyword: "検索", assignee: "aki" })), ["T-001"]);
  });

  it("AC5: 条件をすべて満たすタスクがないときは 200 で空の配列を返す", () => {
    assert.deepEqual(listTasks(tasks, users, { status: "完了", assignee: "aki" }), {
      status: 200,
      body: { tasks: [] },
    });
  });

  it("AC6: status・assignee がない・空文字のときはその条件で絞り込まない", () => {
    const allIds = tasks.map(({ id }) => id);
    assert.equal(allIds.length, 24);
    assert.deepEqual(idsOf(listTasks(tasks, users, {})), allIds);
    assert.deepEqual(idsOf(listTasks(tasks, users, { keyword: null, status: null, assignee: null })), allIds);
    assert.deepEqual(idsOf(listTasks(tasks, users, { keyword: "", status: "", assignee: "" })), allIds);
    assert.equal(idsOf(listTasks(tasks, users, { status: "", assignee: "mai" })).length, 8);
    assert.equal(idsOf(listTasks(tasks, users, { status: "完了", assignee: "" })).length, 8);
  });

  it("AC7: status が 3 つの値のどれでもなければ 400", () => {
    const invalid = { status: 400, body: { message: "ステータスの指定が正しくありません。" } };
    for (const status of ["すべて", "done", "完了 "]) {
      assert.deepEqual(listTasks(tasks, users, { status }), invalid, status);
    }
  });

  it("AC8: assignee が利用者の ID のどれでもなければ 400", () => {
    const invalid = { status: 400, body: { message: "担当者の指定が正しくありません。" } };
    for (const assignee of ["bob", "AKI"]) {
      assert.deepEqual(listTasks(tasks, users, { assignee }), invalid, assignee);
    }
  });

  it("AC9: 複数の条件が不正なときは キーワード → ステータス → 担当者 の順で最初のエラーだけを返す", () => {
    assert.deepEqual(listTasks(tasks, users, { keyword: "あ".repeat(101), status: "done", assignee: "bob" }), {
      status: 400,
      body: { message: "キーワードは100文字以内で入力してください。" },
    });
    assert.deepEqual(listTasks(tasks, users, { status: "done", assignee: "bob" }), {
      status: 400,
      body: { message: "ステータスの指定が正しくありません。" },
    });
  });

  it("AC10: 結果は渡された一覧に含まれるタスクだけからなる", () => {
    const visible = tasks.filter(({ viewerIds }) => viewerIds.includes("mai"));
    const visibleIds = new Set(visible.map(({ id }) => id));
    for (const query of [{ status: "完了" }, { assignee: "aki" }, { keyword: "検索", status: "完了" }, {}]) {
      for (const id of idsOf(listTasks(visible, users, query))) {
        assert.ok(visibleIds.has(id), `${JSON.stringify(query)}: ${id}`);
      }
    }
    assert.deepEqual(idsOf(listTasks([], users, { status: "完了" })), []);
  });
});
