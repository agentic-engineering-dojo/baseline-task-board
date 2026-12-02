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
  status: "未着手" | "進行中" | "完了";
  assigneeId: string;
  viewerIds: string[];
}

type Status = Task["status"];
const statuses: Status[] = ["未着手", "進行中", "完了"];

// 文字列などをステータスに変換する。該当しなければ undefined
function toStatus(value: unknown): Status | undefined {
  return statuses.find((status) => status === value);
}

// サーバーの応答は unknown として受け取り、型ガードで形を確かめてから使う
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isUser(value: unknown): value is User {
  return isRecord(value) && typeof value["id"] === "string" && typeof value["name"] === "string";
}

function isSession(value: unknown): value is Session {
  return (
    isRecord(value) && isUser(value["currentUser"]) && Array.isArray(value["users"]) && value["users"].every(isUser)
  );
}

function isTask(value: unknown): value is Task {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["title"] === "string" &&
    typeof value["description"] === "string" &&
    toStatus(value["status"]) !== undefined &&
    typeof value["assigneeId"] === "string" &&
    Array.isArray(value["viewerIds"]) &&
    value["viewerIds"].every((id) => typeof id === "string")
  );
}

interface TaskList {
  tasks: Task[];
}

function isTaskList(value: unknown): value is TaskList {
  return isRecord(value) && Array.isArray(value["tasks"]) && value["tasks"].every(isTask);
}

async function getJson<T>(path: string, isExpected: (value: unknown) => value is T, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init);
  if (!response.ok) throw new Error("データを読み込めませんでした。");
  const data: unknown = await response.json();
  if (!isExpected(data)) throw new Error("サーバーの応答の形式が正しくありません。");
  return data;
}

// 一覧に適用中の条件。空文字は「指定なし」
interface Conditions {
  keyword: string;
  status: Status | "";
  assigneeId: string;
}
const noConditions: Conditions = { keyword: "", status: "", assigneeId: "" };

function fetchTasks({ keyword, status, assigneeId }: Conditions): Promise<TaskList> {
  const params = new URLSearchParams();
  if (keyword) params.set("q", keyword);
  if (status) params.set("status", status);
  if (assigneeId) params.set("assignee", assigneeId);
  const query = params.toString();
  return getJson(`/api/tasks${query ? `?${query}` : ""}`, isTaskList);
}

function App() {
  const [session, setSession] = React.useState<Session>();
  const [tasks, setTasks] = React.useState<Task[]>([]);
  const [error, setError] = React.useState("");
  const [pending, setPending] = React.useState(true);
  const [keywordInput, setKeywordInput] = React.useState("");
  // keyword は最後に検索を実行したキーワード。入力しただけの語は含まない
  const [conditions, setConditions] = React.useState<Conditions>(noConditions);

  React.useEffect(() => {
    Promise.all([getJson("/api/session", isSession), fetchTasks(noConditions)])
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
      const result = await fetchTasks(conditions);
      setSession(next);
      setTasks(result.tasks);
    } catch (error) {
      setError(error instanceof Error ? error.message : "切り替えに失敗しました。");
    } finally {
      setPending(false);
    }
  }

  async function applyConditions(next: Conditions) {
    setError("");
    setPending(true);
    try {
      const result = await fetchTasks(next);
      setConditions(next);
      setTasks(result.tasks);
    } catch (error) {
      setError(error instanceof Error ? error.message : "検索に失敗しました。");
    } finally {
      setPending(false);
    }
  }

  function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void applyConditions({ ...conditions, keyword: keywordInput.trim() });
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
      <form className="search" role="search" onSubmit={search}>
        <label htmlFor="keyword">キーワード</label>
        <input
          id="keyword"
          type="search"
          value={keywordInput}
          placeholder="タイトル・説明文を検索"
          onChange={(event) => {
            setKeywordInput(event.target.value);
          }}
        />
        <button type="submit" disabled={pending}>
          検索
        </button>
        <label htmlFor="status">ステータス</label>
        <select
          id="status"
          value={conditions.status}
          disabled={pending}
          onChange={(event) => void applyConditions({ ...conditions, status: toStatus(event.target.value) ?? "" })}
        >
          <option value="">すべて</option>
          {statuses.map((status) => (
            <option value={status} key={status}>
              {status}
            </option>
          ))}
        </select>
        <label htmlFor="assignee">担当者</label>
        <select
          id="assignee"
          value={conditions.assigneeId}
          disabled={pending}
          onChange={(event) => void applyConditions({ ...conditions, assigneeId: event.target.value })}
        >
          <option value="">すべて</option>
          {session?.users.map((user) => (
            <option value={user.id} key={user.id}>
              {user.name}
            </option>
          ))}
        </select>
      </form>
      <section aria-label="タスク一覧" aria-busy={pending}>
        <div className="list-header">
          <h2>タスク一覧</h2>
          <span>{pending ? "読み込み中…" : `${String(tasks.length)}件`}</span>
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
              {tasks.map((task) => (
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
        {!pending && tasks.length === 0 && <p className="empty">該当するタスクはありません。</p>}
      </section>
    </div>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("表示先がありません。");
ReactDOM.createRoot(root).render(<App />);
