import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { tasks } from "../data.mjs";
import { searchTasks } from "../task-search.mjs";

// 全角の空白（U+3000）。文字そのものはリントで禁止されているので、コードから作る
const fullWidthSpace = String.fromCharCode(0x3000);

function idsOf(result) {
  assert.equal(result.status, 200);
  return result.body.tasks.map(({ id }) => id);
}

describe("001 keyword-search", () => {
  it("AC1: 「検索」でタスク名に一致する T-001・T-006・T-018 を ID の昇順で返す", () => {
    assert.deepEqual(idsOf(searchTasks(tasks, "検索")), ["T-001", "T-006", "T-018"]);
  });

  it("AC2: 「キーボード」で説明だけに一致する T-023 を返す", () => {
    assert.deepEqual(idsOf(searchTasks(tasks, "キーボード")), ["T-023"]);
  });

  it("AC3: 英字の大文字・小文字を区別せず、「csv」で T-005 を返す", () => {
    assert.deepEqual(idsOf(searchTasks(tasks, "csv")), ["T-005"]);
  });

  it("AC4: 前後の半角・全角の空白を除いて判定する", () => {
    assert.deepEqual(idsOf(searchTasks(tasks, `${fullWidthSpace}検索 `)), ["T-001", "T-006", "T-018"]);
  });

  it("AC5: 空白で区切った複数の語を AND で検索する", () => {
    assert.deepEqual(idsOf(searchTasks(tasks, "検索 結果")), ["T-006"]);
    assert.deepEqual(idsOf(searchTasks(tasks, `検索${fullWidthSpace}条件`)), ["T-018"]);
    assert.deepEqual(idsOf(searchTasks(tasks, `検索 ${fullWidthSpace} 結果`)), ["T-006"]);
    assert.deepEqual(idsOf(searchTasks(tasks, "検索 確認")), ["T-001", "T-006", "T-018"]);
    assert.deepEqual(idsOf(searchTasks(tasks, "検索 csv")), []);
  });

  it("AC6: 1 つの語がタスク名と説明にまたがって一致しない", () => {
    assert.deepEqual(idsOf(searchTasks(tasks, "理社")), []);
  });

  it("AC7: キーワードがない・空文字・空白だけのときは全件を返す", () => {
    const allIds = tasks.map(({ id }) => id);
    assert.equal(allIds.length, 24);
    for (const keyword of [null, undefined, "", "   ", `${fullWidthSpace} ${fullWidthSpace}`]) {
      assert.deepEqual(idsOf(searchTasks(tasks, keyword)), allIds, String(keyword));
    }
  });

  it("AC8: 一致するタスクがないときは 200 で空の配列を返す", () => {
    assert.deepEqual(searchTasks(tasks, "存在しない語"), { status: 200, body: { tasks: [] } });
  });

  it("AC9: 前後の空白を除いて 101 文字以上なら 400、ちょうど 100 文字なら 200", () => {
    const tooLong = { status: 400, body: { message: "キーワードは100文字以内で入力してください。" } };
    assert.deepEqual(searchTasks(tasks, "あ".repeat(101)), tooLong);
    assert.deepEqual(searchTasks(tasks, `${"あ".repeat(50)} ${"あ".repeat(50)}`), tooLong);
    assert.deepEqual(searchTasks(tasks, ` ${"あ".repeat(100)}${fullWidthSpace}`), { status: 200, body: { tasks: [] } });
  });

  it("AC10: 検索結果は渡された一覧に含まれるタスクだけからなる", () => {
    const visible = tasks.filter(({ viewerIds }) => viewerIds.includes("mai"));
    const visibleIds = new Set(visible.map(({ id }) => id));
    for (const keyword of ["検索", "確認", "", "csv"]) {
      for (const id of idsOf(searchTasks(visible, keyword))) assert.ok(visibleIds.has(id), `${keyword}: ${id}`);
    }
    assert.deepEqual(idsOf(searchTasks([], "検索")), []);
  });
});
