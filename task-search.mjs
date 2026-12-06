// タスクのキーワード検索（specs/001-keyword-search.md）。副作用のない純粋関数だけを置く。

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
