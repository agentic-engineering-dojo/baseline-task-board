const statuses = ["未着手", "進行中", "完了"] as const;

interface User {
  id: string;
  name: string;
}
interface Session {
  // 利用者が判定できない（まだ選んでいない）ときは null
  currentUser: User | null;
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
// GET /api/tasks の応答（1 ページ分）。total はページ分けの前の件数
interface TaskPage {
  tasks: Task[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
// 検索フォームの条件。空文字は「すべて」（その条件で絞り込まない）
interface Conditions {
  keyword: string;
  status: Task["status"] | "";
  assignee: string;
}

// GET /api/tasks に送る条件とページ番号。URL から読んだ値は不正なこともあるので文字列のまま送り、判定はサーバーに任せる
interface TaskQuery {
  keyword: string;
  status: string;
  assignee: string;
  page: string;
}
// URL から読み込んだ一覧の状態。urlWasInvalid は URL の条件が不正で、条件なしで読み直したこと
interface UrlListState {
  conditions: Conditions;
  taskPage: TaskPage;
  urlWasInvalid: boolean;
}

const emptyConditions: Conditions = { keyword: "", status: "", assignee: "" };
const emptyQuery: TaskQuery = { ...emptyConditions, page: "" };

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
    (value.currentUser === null || isUser(value.currentUser)) &&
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

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function isTaskPage(value: unknown): value is TaskPage {
  return (
    typeof value === "object" &&
    value !== null &&
    "tasks" in value &&
    Array.isArray(value.tasks) &&
    value.tasks.every(isTask) &&
    "total" in value &&
    isNonNegativeInteger(value.total) &&
    "page" in value &&
    isNonNegativeInteger(value.page) &&
    "pageSize" in value &&
    isNonNegativeInteger(value.pageSize) &&
    "totalPages" in value &&
    isNonNegativeInteger(value.totalPages)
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

function getTasks({ keyword, status, assignee, page }: TaskQuery): Promise<TaskPage> {
  const query = new URLSearchParams({ keyword, status, assignee, page });
  return getJson(`/api/tasks?${query.toString()}`, isTaskPage);
}

// URL の条件とページで一覧を取る。条件付きの URL で失敗したら、条件なしで読み直す（判定はサーバーに任せる）
async function getTasksForUrl(search: string): Promise<UrlListState> {
  const query = readTaskQuery(search);
  try {
    return { conditions: toConditions(query), taskPage: await getTasks(query), urlWasInvalid: false };
  } catch (error) {
    if (Object.values(query).every((value) => value === "")) throw error;
    return { conditions: emptyConditions, taskPage: await getTasks(emptyQuery), urlWasInvalid: true };
  }
}

// 選択欄の値をステータスにする。「すべて」や想定外の値は空文字
function toStatusCondition(value: string): Conditions["status"] {
  return statuses.find((status) => status === value) ?? "";
}

function toConditions({ keyword, status, assignee }: TaskQuery): Conditions {
  return { keyword, status: toStatusCondition(status), assignee };
}

// URL の「?…」から条件とページを読む。ないものは空文字、同じ名前が複数あれば最初の値
function readTaskQuery(search: string): TaskQuery {
  const params = new URLSearchParams(search);
  return {
    keyword: params.get("keyword") ?? "",
    status: params.get("status") ?? "",
    assignee: params.get("assignee") ?? "",
    page: params.get("page") ?? "",
  };
}

// 条件とページから一覧の URL を作る。空の条件と 1 ページ目の page は書かない
function listUrl({ keyword, status, assignee }: Conditions, page: number): string {
  const params = new URLSearchParams();
  if (keyword) params.set("keyword", keyword);
  if (status) params.set("status", status);
  if (assignee) params.set("assignee", assignee);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/?${query}` : "/";
}

// 今の URL と違うときだけ書き換える。push なら履歴を 1 つ足し、そうでなければ今の履歴を置き換える
function updateUrl(url: string, push: boolean) {
  if (url === `${window.location.pathname}${window.location.search}`) return;
  if (push) window.history.pushState(null, "", url);
  else window.history.replaceState(null, "", url);
}

// ページ送りの左の「1–5 / 24件」
function pageRangeLabel({ tasks, total, page, pageSize }: TaskPage): string {
  const first = (page - 1) * pageSize + 1;
  return `${String(first)}–${String(first + tasks.length - 1)} / ${String(total)}件`;
}

function App() {
  const [session, setSession] = React.useState<Session>();
  // 一覧を一度も読み込めていないあいだは undefined（0 件の空状態と区別するため）
  const [taskPage, setTaskPage] = React.useState<TaskPage>();
  // 入力中の条件と、最後に検索した条件（利用者を切り替えたときに使う）
  const [conditions, setConditions] = React.useState(emptyConditions);
  const [searchedConditions, setSearchedConditions] = React.useState(emptyConditions);
  const [error, setError] = React.useState("");
  const [pending, setPending] = React.useState(true);

  // 今の URL の条件とページで一覧を表示し、フォームもその条件にする。URL はそのページ番号に置き換える（履歴は増やさない）
  // 最初の表示・「戻る」「進む」・利用者が決まっていない状態から利用者を選んだときに使う
  const showUrl = React.useCallback(async () => {
    const { conditions, taskPage, urlWasInvalid } = await getTasksForUrl(window.location.search);
    setConditions(conditions);
    setSearchedConditions(conditions);
    setTaskPage(taskPage);
    updateUrl(listUrl(conditions, taskPage.page), false);
    if (urlWasInvalid) setError("URL の検索条件が正しくないため、条件をクリアして表示しました。");
  }, []);

  React.useEffect(() => {
    function handleError(error: unknown) {
      setError(error instanceof Error ? error.message : "データを読み込めませんでした。");
    }

    // 利用者が決まっていないときは一覧を取らない（URL はそのまま残し、利用者を選んだあとに使う）
    async function showInitial() {
      const session = await getJson("/api/session", isSession);
      setSession(session);
      if (session.currentUser) await showUrl();
    }

    showInitial()
      .catch(handleError)
      .finally(() => {
        setPending(false);
      });

    // ブラウザの「戻る」「進む」
    function handlePopState() {
      setError("");
      setPending(true);
      showUrl()
        .catch(handleError)
        .finally(() => {
          setPending(false);
        });
    }
    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [showUrl]);

  async function switchUser(userId: string) {
    setError("");
    setPending(true);
    try {
      const next = await getJson(`/api/session?user=${encodeURIComponent(userId)}`, isSession, { method: "POST" });
      setSession(next);
      if (!taskPage) {
        // 一覧をまだ表示していない（利用者が決まっていなかった）ときは、URL の条件とページで表示する
        await showUrl();
        return;
      }
      // 今のページのまま取り直す（ページが減っていれば、サーバーが最後のページを返す）
      const result = await getTasks({ ...searchedConditions, page: String(taskPage.page) });
      setTaskPage(result);
      updateUrl(listUrl(searchedConditions, result.page), false);
    } catch (error) {
      setError(error instanceof Error ? error.message : "切り替えに失敗しました。");
    } finally {
      setPending(false);
    }
  }

  // 条件を変えて検索するときは 1 ページ目から。ページを移るときは最後に検索した条件のまま
  async function search(nextConditions: Conditions, page = 1) {
    setError("");
    setPending(true);
    try {
      const result = await getTasks({ ...nextConditions, page: String(page) });
      setTaskPage(result);
      setSearchedConditions(nextConditions);
      updateUrl(listUrl(nextConditions, result.page), true);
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

  function goToPage(page: number) {
    void search(searchedConditions, page);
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
              value={session.currentUser?.id ?? ""}
              disabled={pending}
              onChange={(event) => void switchUser(event.target.value)}
            >
              {!session.currentUser && (
                <option value="" disabled>
                  選択してください
                </option>
              )}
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
      {session && !session.currentUser ? (
        // 利用者が決まっていないときは、検索フォームと一覧を出さない（何も見せない）
        <section aria-label="タスク一覧">
          <div className="list-header">
            <h2>タスク一覧</h2>
          </div>
          <div className="empty-state">
            <p className="empty-title">デモ利用者を選択してください。</p>
          </div>
        </section>
      ) : (
        <>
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
              <span>{pending ? "読み込み中…" : `${String(taskPage?.total ?? 0)}件`}</span>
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
                  {taskPage?.tasks.map((task) => (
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
            {taskPage && taskPage.total > 0 && (
              <nav className="pagination" aria-label="ページ送り">
                <span className="page-range">{pageRangeLabel(taskPage)}</span>
                <button
                  type="button"
                  className="page-step"
                  disabled={pending || taskPage.page <= 1}
                  onClick={() => {
                    goToPage(taskPage.page - 1);
                  }}
                >
                  前へ
                </button>
                {Array.from({ length: taskPage.totalPages }, (_, index) => index + 1).map((page) => (
                  <button
                    type="button"
                    className="page-number"
                    key={page}
                    aria-current={page === taskPage.page ? "page" : undefined}
                    disabled={pending}
                    onClick={() => {
                      goToPage(page);
                    }}
                  >
                    {page}
                  </button>
                ))}
                <button
                  type="button"
                  className="page-step"
                  disabled={pending || taskPage.page >= taskPage.totalPages}
                  onClick={() => {
                    goToPage(taskPage.page + 1);
                  }}
                >
                  次へ
                </button>
              </nav>
            )}
            {!pending && taskPage?.total === 0 && (
              <div className="empty-state">
                <p className="empty-title">条件に一致するタスクがありません</p>
                <p className="empty-description">キーワードや絞り込み条件を変更してください。</p>
                <button type="button" className="button" onClick={clearSearch}>
                  条件をクリア
                </button>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("表示先がありません。");
// UMD 版の ReactDOM グローバルは createRoot も持つ（型は src/react-dom-client.d.ts で補う）
ReactDOM.createRoot(root).render(<App />);
