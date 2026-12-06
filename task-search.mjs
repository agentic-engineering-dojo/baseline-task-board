// タスクのキーワード検索と絞り込み（specs/001-keyword-search.md・specs/002-status-assignee-filter.md）。
// 副作用のない純粋関数だけを置く。
import { states } from "./data.mjs";

const maxKeywordLength = 100;
const pageSize = 5;

function includesWord(task, word) {
  return task.title.toLowerCase().includes(word) || task.description.toLowerCase().includes(word);
}

// GET /api/tasks の keyword で一覧を絞り込み、応答のステータスコードと本文を返す。
// keyword は URLSearchParams#get の値（ないときは null）。前後の空白を除き、空白で区切った語を AND で検索する。
export function searchTasks(tasks, keyword) {
  const trimmed = (keyword ?? "").trim();
  if ([...trimmed].length > maxKeywordLength) {
    return { status: 400, body: { message: `キーワードは${String(maxKeywordLength)}文字以内で入力してください。` } };
  }
  const words = trimmed
    .split(/\s+/)
    .filter((word) => word !== "")
    .map((word) => word.toLowerCase());
  return { status: 200, body: { tasks: tasks.filter((task) => words.every((word) => includesWord(task, word))) } };
}

// GET /api/tasks の keyword・status・assignee で一覧を絞り込む（specs/002-status-assignee-filter.md）。
// 各値は URLSearchParams#get の値（ないときは null）。空のときはその条件で絞り込まない。
// 不正な値は キーワード → ステータス → 担当者 の順に判定し、最初のエラーだけを返す。
export function listTasks(tasks, users, { keyword, status, assignee }) {
  const searched = searchTasks(tasks, keyword);
  if (searched.status !== 200) return searched;
  if (status && !states.includes(status)) {
    return { status: 400, body: { message: "ステータスの指定が正しくありません。" } };
  }
  if (assignee && !users.some(({ id }) => id === assignee)) {
    return { status: 400, body: { message: "担当者の指定が正しくありません。" } };
  }
  const matches = (task) => (!status || task.status === status) && (!assignee || task.assigneeId === assignee);
  return { status: 200, body: { tasks: searched.body.tasks.filter(matches) } };
}

// GET /api/tasks の条件とページ番号で、1 ページ分の一覧を返す（specs/003-pagination.md）。
// page は URLSearchParams#get の値。ない・空なら 1 ページ目、ページの数より大きければ最後のページ。
// 不正な値は listTasks の判定（キーワード → ステータス → 担当者）の後に判定する。
export function listTaskPage(tasks, users, { page, ...conditions }) {
  const listed = listTasks(tasks, users, conditions);
  if (listed.status !== 200) return listed;
  if (page && !/^[1-9][0-9]*$/.test(page)) {
    return { status: 400, body: { message: "ページの指定が正しくありません。" } };
  }
  const all = listed.body.tasks;
  const totalPages = Math.max(1, Math.ceil(all.length / pageSize));
  // 桁の多い番号は Number で精度が落ちるが、ページの数より大きいことは変わらないので最後のページになる
  const current = page ? Math.min(Number(page), totalPages) : 1;
  const pageTasks = all.slice((current - 1) * pageSize, current * pageSize);
  return { status: 200, body: { tasks: pageTasks, total: all.length, page: current, pageSize, totalPages } };
}

// 利用者が閲覧できるタスク（viewerIds に利用者の ID を含むもの）だけで 1 ページ分の一覧を返す（specs/005-viewer-permission.md）。
// user は session.mjs の findCurrentUser の値。null（判定できない）なら何も返さず 401 にし、ほかの条件より先に判定する。
export function listVisibleTaskPage(tasks, users, user, query) {
  if (!user) return { status: 401, body: { message: "利用者を選択してください。" } };
  const visible = tasks.filter(({ viewerIds }) => viewerIds.includes(user.id));
  return listTaskPage(visible, users, query);
}
