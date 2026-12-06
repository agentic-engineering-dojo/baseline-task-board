const statuses = ["未着手", "進行中", "完了"] as const;

interface User {
  id: string;
  name: string;
}
interface Session {
  currentUser: User;
  users: User[];
}
interface Task {
  id: string;
  title: string;
  description: string;
  status: (typeof statuses)[number];
  assigneeId: string;
  viewerIds: string[];
}
interface TaskList {
  tasks: Task[];
}
// 検索フォームの条件。空文字は「すべて」（その条件で絞り込まない）
interface Conditions {
  keyword: string;
  status: Task["status"] | "";
  assignee: string;
}

const emptyConditions: Conditions = { keyword: "", status: "", assignee: "" };

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item: unknown) => typeof item === "string");
}

function isStatus(value: unknown): value is Task["status"] {
  return statuses.some((status) => status === value);
}

function isUser(value: unknown): value is User {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "name" in value &&
    typeof value.name === "string"
  );
}

function isSession(value: unknown): value is Session {
  return (
    typeof value === "object" &&
    value !== null &&
    "currentUser" in value &&
    isUser(value.currentUser) &&
    "users" in value &&
    Array.isArray(value.users) &&
    value.users.every(isUser)
  );
}

function isTask(value: unknown): value is Task {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "title" in value &&
    typeof value.title === "string" &&
    "description" in value &&
    typeof value.description === "string" &&
    "status" in value &&
    isStatus(value.status) &&
    "assigneeId" in value &&
    typeof value.assigneeId === "string" &&
    "viewerIds" in value &&
    isStringArray(value.viewerIds)
  );
}

function isTaskList(value: unknown): value is TaskList {
  return (
    typeof value === "object" &&
    value !== null &&
    "tasks" in value &&
    Array.isArray(value.tasks) &&
    value.tasks.every(isTask)
  );
}

async function getJson<T>(path: string, isValid: (value: unknown) => value is T, init?: RequestInit): Promise<T> {
  let data: unknown;
  try {
    const response = await fetch(path, init);
    data = response.ok ? await response.json() : undefined;
  } catch {
    // 通信できない・JSON でないときも、ブラウザの英語のメッセージではなく下の文言で失敗させる
    data = undefined;
  }
  if (!isValid(data)) throw new Error("データを読み込めませんでした。");
  return data;
}

function getTasks({ keyword, status, assignee }: Conditions): Promise<TaskList> {
  const query = new URLSearchParams({ keyword, status, assignee });
  return getJson(`/api/tasks?${query.toString()}`, isTaskList);
}

// 選択欄の値をステータスにする。「すべて」や想定外の値は空文字
function toStatusCondition(value: string): Conditions["status"] {
  return statuses.find((status) => status === value) ?? "";
}

function App() {
  const [session, setSession] = React.useState<Session>();
  // 一覧を一度も読み込めていないあいだは undefined（0 件の空状態と区別するため）
  const [tasks, setTasks] = React.useState<Task[]>();
  // 入力中の条件と、最後に検索した条件（利用者を切り替えたときに使う）
  const [conditions, setConditions] = React.useState(emptyConditions);
  const [searchedConditions, setSearchedConditions] = React.useState(emptyConditions);
  const [error, setError] = React.useState("");
  const [pending, setPending] = React.useState(true);

  React.useEffect(() => {
    Promise.all([getJson("/api/session", isSession), getTasks(emptyConditions)])
      .then(([session, result]) => {
        setSession(session);
        setTasks(result.tasks);
      })
      .catch((error: unknown) => {
        setError(error instanceof Error ? error.message : "データを読み込めませんでした。");
      })
      .finally(() => {
        setPending(false);
      });
  }, []);

  async function switchUser(userId: string) {
    setError("");
    setPending(true);
    try {
      const next = await getJson(`/api/session?user=${encodeURIComponent(userId)}`, isSession, { method: "POST" });
      const result = await getTasks(searchedConditions);
      setSession(next);
      setTasks(result.tasks);
    } catch (error) {
      setError(error instanceof Error ? error.message : "切り替えに失敗しました。");
    } finally {
      setPending(false);
    }
  }

  async function search(nextConditions: Conditions) {
    setError("");
    setPending(true);
    try {
      const result = await getTasks(nextConditions);
      setTasks(result.tasks);
      setSearchedConditions(nextConditions);
    } catch (error) {
      setError(error instanceof Error ? error.message : "データを読み込めませんでした。");
    } finally {
      setPending(false);
    }
  }

  function clearSearch() {
    setConditions(emptyConditions);
    void search(emptyConditions);
  }

  return (
    <div className="container">
      <header className="page-header">
        <div>
          <p className="eyebrow">チームの作業一覧</p>
          <h1>タスク管理</h1>
        </div>
        {session && (
          <label className="user-select">
            デモ利用者
            <select
              value={session.currentUser.id}
              disabled={pending}
              onChange={(event) => void switchUser(event.target.value)}
            >
              {session.users.map((user) => (
                <option value={user.id} key={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </header>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <form
        className="filter-panel"
        role="search"
        aria-label="タスクの検索"
        onSubmit={(event) => {
          event.preventDefault();
          void search(conditions);
        }}
      >
        <label className="filter-field">
          キーワード
          <input
            type="search"
            value={conditions.keyword}
            placeholder="タスク名・説明で検索"
            maxLength={100}
            onChange={(event) => {
              setConditions({ ...conditions, keyword: event.target.value });
            }}
          />
        </label>
        <label className="filter-field">
          ステータス
          <select
            value={conditions.status}
            onChange={(event) => {
              setConditions({ ...conditions, status: toStatusCondition(event.target.value) });
            }}
          >
            <option value="">すべて</option>
            {statuses.map((status) => (
              <option value={status} key={status}>
                {status}
              </option>
            ))}
          </select>
        </label>
        <label className="filter-field">
          担当者
          <select
            value={conditions.assignee}
            onChange={(event) => {
              setConditions({ ...conditions, assignee: event.target.value });
            }}
          >
            <option value="">すべて</option>
            {session?.users.map((user) => (
              <option value={user.id} key={user.id}>
                {user.name}
              </option>
            ))}
          </select>
        </label>
        <div className="filter-actions">
          <button type="submit" className="button button-primary" disabled={pending}>
            検索
          </button>
          <button type="button" className="button" disabled={pending} onClick={clearSearch}>
            クリア
          </button>
        </div>
      </form>
      <section aria-label="タスク一覧" aria-busy={pending}>
        <div className="list-header">
          <h2>タスク一覧</h2>
          <span>{pending ? "読み込み中…" : `${String(tasks?.length ?? 0)}件`}</span>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">タスク</th>
                <th scope="col">ステータス</th>
                <th scope="col">担当者</th>
              </tr>
            </thead>
            <tbody>
              {tasks?.map((task) => (
                <tr key={task.id}>
                  <td className="task-id">{task.id}</td>
                  <td>
                    <strong>{task.title}</strong>
                    <div className="description">{task.description}</div>
                  </td>
                  <td>
                    <span className="status" data-status={task.status}>
                      {task.status}
                    </span>
                  </td>
                  <td>{session?.users.find((user) => user.id === task.assigneeId)?.name ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!pending && tasks?.length === 0 && (
          <div className="empty-state">
            <p className="empty-title">条件に一致するタスクがありません</p>
            <p className="empty-description">キーワードや絞り込み条件を変更してください。</p>
            <button type="button" className="button" onClick={clearSearch}>
              条件をクリア
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("表示先がありません。");
// UMD 版の ReactDOM グローバルは createRoot も持つ（型は src/react-dom-client.d.ts で補う）
ReactDOM.createRoot(root).render(<App />);
