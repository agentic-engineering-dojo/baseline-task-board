// 全角英数字を半角にそろえ（NFKC）、大文字・小文字を区別しないよう小文字にする
const normalize = text => text.normalize("NFKC").toLowerCase();

/**
 * タイトルと説明文をキーワードで検索する。
 * 空白（半角・全角）で区切った語はすべて含むものだけを返す（AND 検索）。
 * キーワードが空なら全タスクを返す。
 */
export function searchTasks(tasks, keyword) {
  const words = normalize(keyword ?? "").split(/\s+/).filter(Boolean);
  if (words.length === 0) return tasks;
  return tasks.filter(task => {
    const text = normalize(`${task.title}\n${task.description}`);
    return words.every(word => text.includes(word));
  });
}
