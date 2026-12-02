## 概要

React 18 + TypeScript のクライアントと、依存パッケージのない Node.js HTTP サーバーで作った学習用（ベースライン計測用）のタスク管理アプリ。架空のタスク24件と、切り替え可能なデモ利用者3人入り。実際の認証はなし。画面の文言とサーバーのエラーメッセージはすべて日本語なので、新しく追加する文言も日本語にする。

README に記載された、このリポジトリの課題（120分）:

1. タスクのキーワード検索
2. ステータスと担当者による絞り込み
3. ページネーション
4. URLによる検索条件の維持
5. 現在のデモ利用者がアクセス権を持つタスクだけを表示

## 開発の進め方（必須: 仕様駆動開発 + TDD）

機能の追加・変更は、規模にかかわらず必ず次の順で進める。手順を飛ばさない。

1. **仕様**: `specs/<番号>-<機能名>.md` を `specs/_template.md` から作る（既存の仕様を変える場合はそのファイルを更新）。目的・受け入れ条件（AC1, AC2…）・対象外・検証方法を書く。受け入れ条件には、正常な操作だけでなく、入力が空・不正・範囲外のときと、利用者や権限が判定できないときの振る舞いも含める。書いたらユーザーに確認を取り、合意してから次へ進む。
2. **Red**: 受け入れ条件ごとにテストを書く。テスト名は「AC1: …」のように条件の番号から始める。`npm test` を実行し、新しいテストが期待どおりの理由で失敗することを確認する。新しい仕様のテストは、仕様と同じ番号と名前の `test/<番号>-<機能名>.test.mjs` に置き、全体を `describe("<番号> <機能名>", …)` で包む（仕様とテストの対応をファイル名と出力から分かるようにするため。001〜005 のテストは古いファイル名のまま）。
3. **Green**: テストを通す最小限の実装をする。`npm test` が全件成功するまで次へ進まない。
4. **Refactor**: テストが通ったまま整理する。少なくとも次を確認する。
   - 同じ値や規則（ステータス・ロールの値、1ページの件数、クエリ名、入力の判定の正規表現など）を新たに二重に定義していないか（「設計の決まり」を参照）
   - CLAUDE.md の「構成」と README の記述が、実装と合っているか（API の応答の形、ファイルの役割など）
   - 利用者や権限が判定できないときに、最小の権限になっているか
   - `src/app.tsx` では、追加したものを「設計の決まり」の並び順の位置に置いたか

   最後に `npm test`・`npm run build`・`npm run lint` がすべて成功することを確認する。

- 実装中に仕様の不足や誤りに気づいたら、コードより先に仕様を直し、ユーザーに伝える。
- 自動テストできるロジック（検索・絞り込み・ページネーション・閲覧権限）は `server/` の `.mjs` に純粋関数として置き、テストから import する。`server.mjs` は import すると listen するので、テストから直接 import しない。
- `src/app.tsx` は通常のスクリプトとして読み込まれ export できないため、テストから import できない。クライアントだけの振る舞い（URL による条件の維持など）は、仕様の「検証方法」に手動確認の手順を書き、ブラウザで確認した結果をユーザーに報告する。
- 仕様・テストなしで変更してよいのは、ドキュメントと見た目だけの CSS 変更に限る。
- 振る舞いを変えないリファクタも仕様なしで行ってよい。ただし、既存のテストの期待値を変えずに `npm test`・`npm run build`・`npm run lint` を成功させる。`src/app.tsx` を変えた場合は、関係する既存の仕様の「検証方法」の手動確認も行い、結果をユーザーに報告する。文言・URL・API の応答・見た目など、振る舞いの変更が混ざる場合は、その部分を切り出して通常の手順で進める。コミットは `refactor:` で始め、振る舞いの変更とは分ける。

## コマンド

Node.js 20 以上が必要。

```sh
npm ci        # インストール
npm start     # tsc でビルド（src/ → dist/）してから http://127.0.0.1:3000 でサーバーを起動
npm run build # 型チェックとコンパイルのみ
PORT=4000 npm start  # 別のポートで起動
npm test      # node:test で test/ 以下を全件実行
node --test test/data.test.mjs              # 1ファイルだけ実行
node --test --test-name-pattern="AC1"       # テスト名で絞って実行
npm run format        # Prettier で全ファイルを整形
npm run format:check  # 整形漏れの確認のみ
npm run lint          # ESLint で全ファイルをチェック
```

フォーマッターは Prettier（設定は `.prettierrc.json`: 行幅120・末尾カンマなし。Markdown は `.prettierignore` で対象外）。VS Code では保存時に、Claude Code では `.claude/settings.json` の PostToolUse フック（`.claude/hooks/format.mjs`）で編集したファイルが自動で整形される。リンターは ESLint（設定は `eslint.config.mjs`: JS/TypeScript の推奨ルール、`src/` には React Hooks のルールと typescript-eslint の `strictTypeChecked`・`stylisticTypeChecked`）。変更後は `npm test`・`npm run build` に加えて `npm run lint` も成功させる。ルールを `eslint-disable` や設定の変更で無効にしない。

### TypeScript の書き方（`src/`）

`tsconfig.json` は `strict` に加えて `noUncheckedIndexedAccess`・`exactOptionalPropertyTypes`・`noUnusedLocals` などを有効にしている。lint と型チェックで強制されるおもなルール:

- **エラーは `unknown` で受ける**: `catch (error)` も `.catch((error: unknown) => …)` も、`error instanceof Error ? error.message : "（日本語の既定メッセージ）"` で判定する。`(error: Error)` と型を決めつけない（Error 以外で reject されると `message` が `undefined` になる）。
- **型アサーション（`as`）は使わない**（`as const` は可。ESLint の `consistent-type-assertions` で禁止）。サーバーの応答など外から来た値は `unknown` で受け、`isSession` のような型ガード（`value is T` を返す関数）で形を確かめてから使う。`getJson(path, isSession)` のように型ガードを渡す。文字列を合併型に絞るときは `toStatus` のように候補から探す関数を使う。非 null アサーション（`!`）も使わない。
- **型定義が実行時と合わないとき**は `as` ではなく `.d.ts` で型を補う（例: `src/react-dom-umd.d.ts` は UMD 版の `ReactDOM.createRoot` の型を追加している。`.d.ts` は出力されないので `staticFiles` と `index.html` への追加は不要）。
- **オブジェクトの型は `interface`** で定義する。`type` はユニオンや `Task["status"]` のような派生型に使う。
- **void を返すアロー関数は `{}` で囲む**: `() => { setPending(false); }`。Promise を返す関数をイベントハンドラーで呼ぶときは `void` を付ける。
- **テンプレート文字列に入れる数値などは `String(…)` で明示的に変換する**。
- **配列の添字アクセスは `undefined` になりうる**ものとして扱い、確認してから使う。ウォッチモード、バンドラーはなし。テストは Node 標準の `node:test` と `node:assert/strict` で `test/*.test.mjs` に書く（依存パッケージは追加しない）。`test/` 以下の `.mjs` はすべてテストとして実行されるので、補助ファイルは置かない。変更後は Ctrl+C でサーバーを止め、もう一度 `npm start` を実行する。`tsc` は `noEmitOnError` が有効なので、型エラーがあると `dist/app.js` は更新されず、ブラウザには古いコードが表示されたままになる。

## 構成

- **`server/server.mjs`** — 127.0.0.1 で待ち受ける `node:http` のサーバー。決められた静的ファイル（`staticFiles` の Map）と、次の3つの API を提供。
  - `GET /api/session` → `{ currentUser, users }`（利用者は `{ id, name, role }`）
  - `POST /api/session?user=<id>` → HttpOnly の `demo-user` Cookie を設定
  - `GET /api/tasks?q=&status=&assignee=&page=` → `{ tasks, total, page, perPage, totalPages }`。現在の利用者が閲覧できるタスクだけを対象に、`server/task-query.mjs` の `queryTasks` で検索・絞り込み・ページ分けする
  - `currentUser(request)` は `demo-user` Cookie から利用者を決め、該当がなければ `users[0]` を使う。新しいルートや静的ファイルはここに明示的に追加する。それ以外のパスは JSON の 404 を返す。注意: 既定の `users[0]`（秋山）は管理者なので、Cookie がない・不正なときは全件が見える（「設計の決まり」の最小の権限に反する既知の問題。直すには仕様が必要）。
- **`server/data.mjs`** — メモリ上の架空データ。タスクは決まった規則で生成され、`status`・`assigneeId`・`viewerIds` はインデックスに応じて順番に割り当てられる。`viewerIds` が閲覧リストで、利用者の `role` が `admin` ならすべて、`member` なら `viewerIds` に含まれるタスクだけを閲覧できる（判定は `server/task-query.mjs` の `visibleTasks`）。クライアントは `/api/tasks` が返したものをすべて受け取るので、アクセス制御はサーバー側で行う。
- **`src/app.tsx`** — クライアントのすべて（`App` と、`UserSelect`・`SearchForm`・`TaskTable`・`Pagination` の部品）。`tsc` で `dist/app.js` にコンパイルされる。
- **`index.html`** — `node_modules` 内の React/ReactDOM の **UMD 開発版**（`/vendor/*.js` として配信）を読み込んだあと、`/app.js` を通常の（モジュールではない）スクリプトとして読み込む。

### 設計の決まり

- **最小の権限を既定にする**: 利用者・ロール・閲覧権限が判定できないときは、何も返さない・何もさせない。既定の利用者や配列の先頭の要素に頼って権限を決めない。
- **同じ値や規則を二重に定義しない**: サーバー（JS）とクライアント（TS）はコードを共有できないため、次の値は現状どちらにも書かれている。変えるときは両方を直し、新しい値はこの一覧を増やさないように置き場所を考える。いずれ API の型を `src/api.d.ts` にまとめ、`server/*.mjs` から JSDoc の `import("../src/api")` で参照して型チェックする予定。
  - ステータス（`server/data.mjs` の `states` ／ `src/app.tsx` の `statuses`）
  - ロール（`server/data.mjs` の `users` ／ `src/app.tsx` の `Role`・`toRole`）
  - 1ページの件数（`server/task-query.mjs` の `PER_PAGE` ／ `src/app.tsx` の `emptyList`）
  - クエリ名 `q`・`status`・`assignee`・`page`（`server/server.mjs` ／ `src/app.tsx` の `toQuery`・`conditionsFromQuery`）
  - ページ番号の判定 `/^\d+$/`（`server/task-query.mjs` の `paginateTasks` ／ `src/app.tsx` の `conditionsFromQuery`）
  - API の応答の形（`server/server.mjs` ／ `src/app.tsx` の型と型ガード）
- **サーバーのエラー応答は `{ message }`（日本語）で返す**。注意: 今のクライアントの `getJson` はこの `message` を使わず、決まったメッセージを表示する（直すには仕様が必要）。
- **`src/app.tsx` の並び順**: 型と型ガード → API の呼び出し（`getJson`・`fetchTasks`）→ 条件と URL（`toQuery`・`conditionsFromQuery`・`replaceUrl`）→ 表示用の関数（`errorMessage`・`formatRange`）→ 部品 → `App` → 描画。追加するものは該当する位置に置く。ファイルは分けない（通常のスクリプトとして読み込むため、名前の衝突や読み込み順への依存が起きる）。

### クライアントのビルドに関する制約

バンドラーはなし。`app.tsx` はグローバルの `React`/`ReactDOM` を使い（`allowUmdGlobalAccess`）、通常のスクリプトとして読み込まれる。そのため `src/` に実行時の `import`/`export` 文や、実行時に使う npm パッケージを追加しない。ブラウザで解決できず動かなくなる。型だけの import（例: `typeof import("react-dom/client")`）はコンパイル時に消えるので問題なし。クライアントのファイルを増やす場合は、それぞれを `dist/` に出力し、`server/server.mjs` の `staticFiles` と `index.html` の両方に追加する。
