// 全角英数字を半角にそろえ（NFKC）、大文字・小文字を区別しないよう小文字にする
const normalize = (text) => text.normalize("NFKC").toLowerCase();

/**
 * タイトルと説明文をキーワードで検索する。
 * 空白（半角・全角）で区切った語はすべて含むものだけを返す（AND 検索）。
 * キーワードが空なら全タスクを返す。
 */
export function searchTasks(tasks, keyword) {
  const words = normalize(keyword ?? "")
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return tasks;
  return tasks.filter((task) => {
    const text = normalize(`${task.title}\n${task.description}`);
    return words.every((word) => text.includes(word));
  });
}

/**
 * ステータスと担当者（利用者ID）で絞り込む。
 * 未指定（undefined・null・空文字）の条件は絞り込みに使わない。
 */
export function filterTasks(tasks, { status, assigneeId } = {}) {
  return tasks.filter((task) => (!status || task.status === status) && (!assigneeId || task.assigneeId === assigneeId));
}

export const PER_PAGE = 10;

/**
 * 一覧をページに分け、指定したページの分を返す。
 * page は URL の値（文字列）を想定。1以上の整数でなければ1ページ目、最後のページより大きければ最後のページにする。
 * 0件でも totalPages は 1 とする。
 */
export function paginateTasks(tasks, page, perPage = PER_PAGE) {
  const total = tasks.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const requested = /^\d+$/.test(String(page ?? "")) ? Number(page) : 1;
  const current = Math.min(Math.max(requested, 1), totalPages);
  const start = (current - 1) * perPage;
  return { tasks: tasks.slice(start, start + perPage), total, page: current, perPage, totalPages };
}
