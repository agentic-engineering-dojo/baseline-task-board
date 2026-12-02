import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { tasks, users } from "./data.mjs";
import { filterTasks, paginateTasks, searchTasks } from "./task-query.mjs";

const staticFiles = new Map([
  ["/", ["./index.html", "text/html; charset=utf-8"]],
  ["/styles.css", ["./styles.css", "text/css; charset=utf-8"]],
  ["/app.js", ["./dist/app.js", "text/javascript; charset=utf-8"]],
  ["/vendor/react.js", ["./node_modules/react/umd/react.development.js", "text/javascript; charset=utf-8"]],
  ["/vendor/react-dom.js", ["./node_modules/react-dom/umd/react-dom.development.js", "text/javascript; charset=utf-8"]]
]);

function json(response, status, data) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  response.end(JSON.stringify(data));
}

function currentUser(request) {
  const match = /(?:^|;\s*)demo-user=([a-z]+)(?:;|$)/.exec(request.headers.cookie ?? "");
  return users.find(({ id }) => match?.[1] === id) ?? users[0];
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", "http://localhost");
  if (request.method === "GET" && url.pathname === "/api/session") {
    return json(response, 200, { currentUser: currentUser(request), users });
  }
  if (request.method === "POST" && url.pathname === "/api/session") {
    const user = users.find(({ id }) => id === url.searchParams.get("user"));
    if (!user) return json(response, 400, { message: "利用者を選択してください。" });
    response.setHeader("Set-Cookie", `demo-user=${user.id}; HttpOnly; SameSite=Strict; Path=/`);
    return json(response, 200, { currentUser: user, users });
  }
  if (request.method === "GET" && url.pathname === "/api/tasks") {
    const found = searchTasks(tasks, url.searchParams.get("q"));
    const filtered = filterTasks(found, {
      status: url.searchParams.get("status"),
      assigneeId: url.searchParams.get("assignee")
    });
    return json(response, 200, paginateTasks(filtered, url.searchParams.get("page")));
  }
  const file = request.method === "GET" && staticFiles.get(url.pathname);
  if (!file) return json(response, 404, { message: "ページが見つかりません。" });
  try {
    const [path, contentType] = file;
    const bytes = await readFile(new URL(path, import.meta.url));
    response.writeHead(200, { "Content-Type": contentType });
    response.end(bytes);
  } catch {
    return json(response, 500, { message: "ファイルを読み込めませんでした。npm start で再起動してください。" });
  }
});

const port = Number(process.env.PORT ?? 3000);
server.listen(port, "127.0.0.1", () => {
  console.log(`タスク管理: http://127.0.0.1:${server.address().port}`);
});
