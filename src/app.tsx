type User = { id: string; name: string };
type Session = { currentUser: User; users: User[] };
type Task = {
  id: string;
  title: string;
  description: string;
  status: "未着手" | "進行中" | "完了";
  assigneeId: string;
  viewerIds: string[];
};

async function getJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init);
  if (!response.ok) throw new Error("データを読み込めませんでした。");
  return response.json() as Promise<T>;
}

function fetchTasks(keyword: string): Promise<{ tasks: Task[] }> {
  const query = keyword ? `?q=${encodeURIComponent(keyword)}` : "";
  return getJson<{ tasks: Task[] }>(`/api/tasks${query}`);
}

function App() {
  const [session, setSession] = React.useState<Session>();
  const [tasks, setTasks] = React.useState<Task[]>([]);
  const [error, setError] = React.useState("");
  const [pending, setPending] = React.useState(true);
  const [keywordInput, setKeywordInput] = React.useState("");
  // 最後に検索を実行したキーワード。入力しただけの語は含まない
  const [keyword, setKeyword] = React.useState("");

  React.useEffect(() => {
    Promise.all([getJson<Session>("/api/session"), fetchTasks("")])
      .then(([session, result]) => { setSession(session); setTasks(result.tasks); })
      .catch((error: Error) => setError(error.message))
      .finally(() => setPending(false));
  }, []);

  async function switchUser(userId: string) {
    setError("");
    setPending(true);
    try {
      const next = await getJson<Session>(`/api/session?user=${encodeURIComponent(userId)}`, { method: "POST" });
      const result = await fetchTasks(keyword);
      setSession(next);
      setTasks(result.tasks);
    } catch (error) {
      setError(error instanceof Error ? error.message : "切り替えに失敗しました。");
    } finally {
      setPending(false);
    }
  }

  async function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = keywordInput.trim();
    setError("");
    setPending(true);
    try {
      const result = await fetchTasks(next);
      setKeyword(next);
      setTasks(result.tasks);
    } catch (error) {
      setError(error instanceof Error ? error.message : "検索に失敗しました。");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="container">
      <header className="page-header">
        <div><p className="eyebrow">チームの作業一覧</p><h1>タスク管理</h1></div>
        {session && <label className="user-select">デモ利用者
          <select value={session.currentUser.id} disabled={pending} onChange={event => void switchUser(event.target.value)}>
            {session.users.map(user => <option value={user.id} key={user.id}>{user.name}</option>)}
          </select>
        </label>}
      </header>
      {error && <p className="error" role="alert">{error}</p>}
      <form className="search" role="search" onSubmit={event => void search(event)}>
        <label htmlFor="keyword">キーワード</label>
        <input id="keyword" type="search" value={keywordInput} placeholder="タイトル・説明文を検索" onChange={event => setKeywordInput(event.target.value)} />
        <button type="submit" disabled={pending}>検索</button>
      </form>
      <section aria-label="タスク一覧" aria-busy={pending}>
        <div className="list-header"><h2>タスク一覧</h2><span>{pending ? "読み込み中…" : `${tasks.length}件`}</span></div>
        <div className="table-scroll">
          <table>
            <thead><tr><th scope="col">ID</th><th scope="col">タスク</th><th scope="col">ステータス</th><th scope="col">担当者</th></tr></thead>
            <tbody>{tasks.map(task => (
              <tr key={task.id}>
                <td className="task-id">{task.id}</td>
                <td><strong>{task.title}</strong><div className="description">{task.description}</div></td>
                <td><span className="status" data-status={task.status}>{task.status}</span></td>
                <td>{session?.users.find(user => user.id === task.assigneeId)?.name ?? "—"}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        {!pending && tasks.length === 0 && <p className="empty">該当するタスクはありません。</p>}
      </section>
    </div>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("表示先がありません。");
// The UMD development bundle exposes the client API on its ReactDOM global.
const reactClient = ReactDOM as typeof ReactDOM & typeof import("react-dom/client");
reactClient.createRoot(root).render(<App />);
