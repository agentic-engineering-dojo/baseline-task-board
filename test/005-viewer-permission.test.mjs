import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { tasks, users } from "../data.mjs";
import { findCurrentUser, findUser } from "../session.mjs";
import { listVisibleTaskPage } from "../task-search.mjs";

// Cookie から利用者を決めて、その利用者の一覧を取る（server.mjs の GET /api/tasks と同じ組み立て）
function listFor(cookie, query) {
  return listVisibleTaskPage(tasks, users, findCurrentUser(users, cookie), query);
}

function pageOf(result) {
  assert.equal(result.status, 200);
  return { ...result.body, ids: result.body.tasks.map(({ id }) => id) };
}

// すべてのページの ID をつなげる
function allIdsFor(cookie, query = {}) {
  const first = pageOf(listFor(cookie, { ...query, page: "1" }));
  const ids = [];
  for (let page = 1; page <= first.totalPages; page += 1) {
    ids.push(...pageOf(listFor(cookie, { ...query, page: String(page) })).ids);
  }
  return ids;
}

const unknownUserCookies = [undefined, "", "demo-user=", "demo-user=bob", "demo-user=AKI", "theme=dark"];

describe("005 viewer-permission", () => {
  it("AC1: 秋山の 1 ページ目は total 12・totalPages 3 で T-001・T-002・T-005・T-006・T-009", () => {
    const { ids, total, totalPages } = pageOf(listFor("demo-user=aki", { page: "1" }));
    assert.deepEqual(ids, ["T-001", "T-002", "T-005", "T-006", "T-009"]);
    assert.equal(total, 12);
    assert.equal(totalPages, 3);
    assert.deepEqual(allIdsFor("demo-user=aki"), [
      "T-001",
      "T-002",
      "T-005",
      "T-006",
      "T-009",
      "T-010",
      "T-013",
      "T-014",
      "T-017",
      "T-018",
      "T-021",
      "T-022",
    ]);
  });

  it("AC2: 蓮見は 12 件、前田は 18 件（4 ページ）を閲覧できる", () => {
    assert.deepEqual(allIdsFor("demo-user=ren"), [
      "T-001",
      "T-003",
      "T-005",
      "T-007",
      "T-009",
      "T-011",
      "T-013",
      "T-015",
      "T-017",
      "T-019",
      "T-021",
      "T-023",
    ]);
    const mai = pageOf(listFor("demo-user=mai", { page: "1" }));
    assert.equal(mai.total, 18);
    assert.equal(mai.totalPages, 4);
  });

  it("AC3: 検索・絞り込み・ページ分けは閲覧できるタスクだけを対象にする", () => {
    assert.deepEqual(allIdsFor("demo-user=aki", { keyword: "検索", status: "完了" }), ["T-006", "T-018"]);
    assert.deepEqual(allIdsFor("demo-user=ren", { keyword: "検索", status: "完了" }), []);
    assert.deepEqual(allIdsFor("demo-user=aki", { assignee: "ren" }), ["T-009", "T-010", "T-021", "T-022"]);
  });

  it("AC4: 利用者が判定できないときは 401 で、ほかの条件より先に判定する", () => {
    const unauthorized = { status: 401, body: { message: "利用者を選択してください。" } };
    for (const cookie of unknownUserCookies) {
      assert.deepEqual(listFor(cookie, { page: "1" }), unauthorized, String(cookie));
    }
    assert.deepEqual(listFor(undefined, { keyword: "あ".repeat(101), status: "done", page: "0" }), unauthorized);
    assert.deepEqual(listVisibleTaskPage(tasks, users, null, {}), unauthorized);
  });

  it("AC5: Cookie から利用者を決め、判定できないときは null（users の先頭を既定にしない）", () => {
    assert.deepEqual(findCurrentUser(users, "demo-user=ren"), { id: "ren", name: "蓮見" });
    assert.deepEqual(findCurrentUser(users, "theme=dark; demo-user=mai; lang=ja"), { id: "mai", name: "前田" });
    for (const cookie of unknownUserCookies) {
      assert.equal(findCurrentUser(users, cookie), null, String(cookie));
    }
  });

  it("AC6: 利用者の切り替えは利用者の ID だけを受け付ける", () => {
    assert.deepEqual(findUser(users, "ren"), { id: "ren", name: "蓮見" });
    for (const id of ["bob", "AKI", "", null, undefined]) {
      assert.equal(findUser(users, id), null, String(id));
    }
  });
});
