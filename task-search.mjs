// タスクのキーワード検索と絞り込み（specs/001-keyword-search.md・specs/002-status-assignee-filter.md）。
// 副作用のない純粋関数だけを置く。
import { states } from "./data.mjs";

const maxKeywordLength = 100;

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
