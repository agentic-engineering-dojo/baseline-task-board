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
  const response = await fetch(path, init);
  const data: unknown = response.ok ? await response.json() : undefined;
  if (!isValid(data)) throw new Error("データを読み込めませんでした。");
  return data;
}

function App() {
  const [session, setSession] = React.useState<Session>();
  const [tasks, setTasks] = React.useState<Task[]>([]);
  const [error, setError] = React.useState("");
  const [pending, setPending] = React.useState(true);

  React.useEffect(() => {
    Promise.all([getJson("/api/session", isSession), getJson("/api/tasks", isTaskList)])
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
      const result = await getJson("/api/tasks", isTaskList);
      setSession(next);
      setTasks(result.tasks);
    } catch (error) {
      setError(error instanceof Error ? error.message : "切り替えに失敗しました。");
    } finally {
      setPending(false);
    }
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
      </section>
    </div>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("表示先がありません。");
// UMD 版の ReactDOM グローバルは createRoot も持つ（型は src/react-dom-client.d.ts で補う）
ReactDOM.createRoot(root).render(<App />);
