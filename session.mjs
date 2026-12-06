// デモ利用者の判定（specs/005-viewer-permission.md）。副作用のない純粋関数だけを置く。
// 利用者が判定できないときは null を返す（users の先頭などを既定の利用者にしない）。

// Cookie の demo-user の値（利用者 ID の形式は英小文字）
const demoUserCookie = /(?:^|;\s*)demo-user=([a-z]+)(?:;|$)/;

export function findUser(users, id) {
  return users.find((user) => user.id === id) ?? null;
}

export function findCurrentUser(users, cookieHeader) {
  const match = demoUserCookie.exec(cookieHeader ?? "");
  return match ? findUser(users, match[1]) : null;
}
