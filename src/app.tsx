interface User {
  id: string;
  name: string;
  role: Role;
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

type Role = "admin" | "member";
const roleNames: Record<Role, string> = { admin: "管理者", member: "メンバー" };

// 文字列などをロールに変換する。該当しなければ undefined
function toRole(value: unknown): Role | undefined {
  return value === "admin" || value === "member" ? value : undefined;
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
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["name"] === "string" &&
    toRole(value["role"]) !== undefined
  );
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

// GET /api/tasks の応答。tasks は page ページ目の分だけで、total は条件に合う全件数
interface TaskList {
  tasks: Task[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}
const emptyList: TaskList = { tasks: [], total: 0, page: 1, perPage: 10, totalPages: 1 };

function isTaskList(value: unknown): value is TaskList {
  return (
    isRecord(value) &&
    Array.isArray(value["tasks"]) &&
    value["tasks"].every(isTask) &&
    typeof value["total"] === "number" &&
    typeof value["page"] === "number" &&
    typeof value["perPage"] === "number" &&
    typeof value["totalPages"] === "number"
  );
}

async function getJson<T>(path: string, isExpected: (value: unknown) => value is T, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init);
  if (!response.ok) throw new Error("データを読み込めませんでした。");
  const data: unknown = await response.json();
  if (!isExpected(data)) throw new Error("サーバーの応答の形式が正しくありません。");
  return data;
}

// 一覧に適用中の条件と表示中のページ。空文字は「指定なし」
interface Conditions {
  keyword: string;
  status: Status | "";
  assigneeId: string;
  page: number;
}
const noConditions: Conditions = { keyword: "", status: "", assigneeId: "", page: 1 };

// 条件をクエリ文字列（先頭の ? 付き。条件がなければ空文字）にする。API と画面の URL で同じ形を使う
function toQuery({ keyword, status, assigneeId, page }: Conditions): string {
  const params = new URLSearchParams();
  if (keyword) params.set("q", keyword);
  if (status) params.set("status", status);
  if (assigneeId) params.set("assignee", assigneeId);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `?${query}` : "";
}

// 画面の URL のクエリから条件を読む。存在しないステータス・担当者は「指定なし」、不正なページは1ページ目にする
function conditionsFromQuery(search: string, users: User[]): Conditions {
  const params = new URLSearchParams(search);
  const assigneeId = params.get("assignee") ?? "";
  const page = params.get("page") ?? "";
  return {
    keyword: (params.get("q") ?? "").trim(),
    status: toStatus(params.get("status")) ?? "",
    assigneeId: users.some((user) => user.id === assigneeId) ? assigneeId : "",
    page: /^\d+$/.test(page) ? Math.max(Number(page), 1) : 1
  };
}

// 画面の URL を条件に合わせる。履歴は増やさない
function replaceUrl(conditions: Conditions) {
  history.replaceState(null, "", `${location.pathname}${toQuery(conditions)}`);
}

function fetchTasks(conditions: Conditions): Promise<TaskList> {
  return getJson(`/api/tasks${toQuery(conditions)}`, isTaskList);
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

// 表示中の範囲（例: 24件中 11〜20件）
function formatRange(list: TaskList): string {
  if (list.total === 0) return "0件";
  const first = (list.page - 1) * list.perPage + 1;
  const last = first + list.tasks.length - 1;
  return `${String(list.total)}件中 ${String(first)}〜${String(last)}件`;
}

const noUsers: User[] = [];

interface UserSelectProps {
  session: Session;
  disabled: boolean;
  onChange: (userId: string) => void;
}

function UserSelect({ session, disabled, onChange }: UserSelectProps) {
  return (
    <label className="user-select">
      デモ利用者
      <select
        value={session.currentUser.id}
        disabled={disabled}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      >
        {session.users.map((user) => (
          <option value={user.id} key={user.id}>
            {`${user.name}（${roleNames[user.role]}）`}
          </option>
        ))}
      </select>
    </label>
  );
}

interface SearchFormProps {
  keywordInput: string;
  status: Status | "";
  assigneeId: string;
  users: User[];
  disabled: boolean;
  onKeywordInputChange: (value: string) => void;
  onSearch: () => void;
  onStatusChange: (status: Status | "") => void;
  onAssigneeChange: (assigneeId: string) => void;
}

function SearchForm(props: SearchFormProps) {
  return (
    <form
      className="search"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        props.onSearch();
      }}
    >
      <label htmlFor="keyword">キーワード</label>
      <input
        id="keyword"
        type="search"
        value={props.keywordInput}
        placeholder="タイトル・説明文を検索"
        onChange={(event) => {
          props.onKeywordInputChange(event.target.value);
        }}
      />
      <button type="submit" disabled={props.disabled}>
        検索
      </button>
      <label htmlFor="status">ステータス</label>
      <select
        id="status"
        value={props.status}
        disabled={props.disabled}
        onChange={(event) => {
          props.onStatusChange(toStatus(event.target.value) ?? "");
        }}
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
        value={props.assigneeId}
        disabled={props.disabled}
        onChange={(event) => {
          props.onAssigneeChange(event.target.value);
        }}
      >
        <option value="">すべて</option>
        {props.users.map((user) => (
          <option value={user.id} key={user.id}>
            {user.name}
          </option>
        ))}
      </select>
    </form>
  );
}

interface TaskTableProps {
  tasks: Task[];
  users: User[];
}

function TaskTable({ tasks, users }: TaskTableProps) {
  const userNames = React.useMemo(() => new Map(users.map((user) => [user.id, user.name])), [users]);
  return (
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
              <td>{userNames.get(task.assigneeId) ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface PaginationProps {
  page: number;
  totalPages: number;
  disabled: boolean;
  onMove: (page: number) => void;
}

function Pagination({ page, totalPages, disabled, onMove }: PaginationProps) {
  return (
    <nav className="pagination" aria-label="ページ送り">
      <button
        type="button"
        disabled={disabled || page <= 1}
        onClick={() => {
          onMove(page - 1);
        }}
      >
        前へ
      </button>
      <span>{`${String(page)} / ${String(totalPages)} ページ`}</span>
      <button
        type="button"
        disabled={disabled || page >= totalPages}
        onClick={() => {
          onMove(page + 1);
        }}
      >
        次へ
      </button>
    </nav>
  );
}

function App() {
  const [session, setSession] = React.useState<Session>();
  const [list, setList] = React.useState<TaskList>(emptyList);
  const [error, setError] = React.useState("");
  const [pending, setPending] = React.useState(true);
  const [keywordInput, setKeywordInput] = React.useState("");
  // keyword は最後に検索を実行したキーワード。入力しただけの語は含まない。
  // page は show() で常に list.page とそろえる（ページ送りの表示は list、次の検索の条件は conditions を使う）
  const [conditions, setConditions] = React.useState<Conditions>(noConditions);

  // 一覧の結果を表示し、条件と URL をサーバーが実際に返したページに合わせる（範囲外のページは補正される）
  function show(next: Conditions, result: TaskList) {
    const shown = { ...next, page: result.page };
    setConditions(shown);
    setList(result);
    replaceUrl(shown);
  }

  React.useEffect(() => {
    // 担当者 ID が正しいかを利用者一覧で確かめてから、URL の条件で一覧を読み込む
    getJson("/api/session", isSession)
      .then(async (session) => {
        const initial = conditionsFromQuery(location.search, session.users);
        const result = await fetchTasks(initial);
        setSession(session);
        setKeywordInput(initial.keyword);
        show(initial, result);
      })
      .catch((error: unknown) => {
        setError(errorMessage(error, "データを読み込めませんでした。"));
      })
      .finally(() => {
        setPending(false);
      });
  }, []);

  // 読み込み中の表示とエラー表示を伴ってサーバーとのやり取りを行う
  async function run(action: () => Promise<void>, fallback: string) {
    setError("");
    setPending(true);
    try {
      await action();
    } catch (error) {
      setError(errorMessage(error, fallback));
    } finally {
      setPending(false);
    }
  }

  function switchUser(userId: string) {
    void run(async () => {
      const next = await getJson(`/api/session?user=${encodeURIComponent(userId)}`, isSession, { method: "POST" });
      const result = await fetchTasks(conditions);
      setSession(next);
      show(conditions, result);
    }, "切り替えに失敗しました。");
  }

  function applyConditions(next: Conditions) {
    void run(async () => {
      show(next, await fetchTasks(next));
    }, "検索に失敗しました。");
  }

  const users = session?.users ?? noUsers;

  return (
    <div className="container">
      <header className="page-header">
        <div>
          <p className="eyebrow">チームの作業一覧</p>
          <h1>タスク管理</h1>
        </div>
        {session && <UserSelect session={session} disabled={pending} onChange={switchUser} />}
      </header>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <SearchForm
        keywordInput={keywordInput}
        status={conditions.status}
        assigneeId={conditions.assigneeId}
        users={users}
        disabled={pending}
        onKeywordInputChange={setKeywordInput}
        onSearch={() => {
          applyConditions({ ...conditions, keyword: keywordInput.trim(), page: 1 });
        }}
        onStatusChange={(status) => {
          applyConditions({ ...conditions, status, page: 1 });
        }}
        onAssigneeChange={(assigneeId) => {
          applyConditions({ ...conditions, assigneeId, page: 1 });
        }}
      />
      <section aria-label="タスク一覧" aria-busy={pending}>
        <div className="list-header">
          <h2>タスク一覧</h2>
          <span>{pending ? "読み込み中…" : formatRange(list)}</span>
        </div>
        <TaskTable tasks={list.tasks} users={users} />
        {!pending && list.total === 0 && <p className="empty">該当するタスクはありません。</p>}
        {list.total > 0 && (
          <Pagination
            page={list.page}
            totalPages={list.totalPages}
            disabled={pending}
            onMove={(page) => {
              applyConditions({ ...conditions, page });
            }}
          />
        )}
      </section>
    </div>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("表示先がありません。");
ReactDOM.createRoot(root).render(<App />);
