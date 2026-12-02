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
