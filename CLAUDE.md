# CLAUDE.md

## 概要

チームのタスクを一覧表示する、ローカル演習用のタスク管理アプリ。架空のタスク 24 件と、切り替えられるデモ利用者 3 人が入っている（実際のアカウントや認証はない）。

- クライアント: React 18（UMD 版をグローバル変数 `React`・`ReactDOM` として読み込む。バンドラーなし）+ TypeScript（`tsc` で `src/` を `dist/` に出力）
- サーバー: Node.js の `node:http` だけで書いた ESM（`server.mjs`）。外部のフレームワークはない
- テスト: Node.js 標準の `node:test` と `node:assert/strict`
- 文言の言語: 画面の文言・エラーメッセージ・ドキュメントは日本語。**新しく追加する文言も日本語にする**。コミットメッセージは Conventional Commits の接頭辞（`feat:`・`fix:`・`refactor:`・`style:`・`docs:`・`chore:`）のあとを日本語で書く。

## 開発の進め方（必須: 仕様駆動開発 + TDD）

機能の追加・変更は、規模にかかわらず必ず次の順で進める。手順を飛ばさない。

1. **仕様**: `specs/<番号>-<機能名>.md` を `specs/_template.md` から作る（既存の仕様を変える場合はそのファイルを更新）。目的・受け入れ条件（AC1, AC2…）・対象外・検証方法を書く。受け入れ条件には、正常な操作だけでなく、入力が空・不正・範囲外のときと、利用者や権限が判定できないときの振る舞いも含める。書いたらユーザーに確認を取り、合意してから次へ進む。
   - 番号は 3 桁の連番（`001`, `002`, …）、機能名は英小文字のケバブケース（例: `specs/001-keyword-search.md`）。
   - 受け入れ条件は、具体的な値（件数、ID、表示される文言）で書けるときは値で書く。ほかの仕様に関係する場合は `[003](003-xxx.md) の AC4` のようにリンクで参照する。
2. **Red**: 受け入れ条件ごとにテストを書く。テスト名は「AC1: …」のように条件の番号から始める。テストを実行し、新しいテストが期待どおりの理由で失敗することを確認する。新しい仕様のテストは、仕様と同じ番号と名前の `test/<番号>-<機能名>.test.mjs` に置き、全体を `describe("<番号> <機能名>", …)` で包む（仕様とテストの対応をファイル名と出力から分かるようにするため）。
3. **Green**: テストを通す最小限の実装をする。テストが全件成功するまで次へ進まない。
4. **Refactor**: テストが通ったまま整理する。少なくとも次を確認する。
   - 同じ値や規則を新たに二重に定義していないか（「設計の決まり」を参照）
   - この CLAUDE.md の「構成」と README の記述が、実装と合っているか（API の応答の形、ファイルの役割など）
   - 利用者や権限が判定できないときに、最小の権限になっているか
   - 追加したものを「設計の決まり」の並び順の位置に置いたか

   最後にテスト・ビルド・リントがすべて成功することを確認する。

- 実装中に仕様の不足や誤りに気づいたら、コードより先に仕様を直し、ユーザーに伝える。
- 自動テストできるロジックは、副作用のない純粋関数として ESM の `.mjs` モジュール（`data.mjs` のように import しても何も起きないもの）に置き、テストから import する。副作用のあるモジュール、たとえば import すると listen する `server.mjs` は、テストから直接 import しない。ロジックが `server.mjs` の中にある場合は、まず純粋関数として別の `.mjs` に切り出す。
  - 注意: クライアント（`src/app.tsx`）は ES モジュールではなく `<script defer>` で読み込まれるため、`src/` に `export` を持つファイルを足すと `dist/app.js` に `import` 文が出力されて画面が動かなくなる。クライアントのロジックを切り出してテストするには配信方法の変更（`<script type="module">` と配信ファイルの追加）が必要（直すには仕様が必要）。
- 画面を変えるときは、次の「Figma のデザインがある場合」に従う。
- 自動テストできない振る舞い（UI、ブラウザの URL など）は、仕様の「検証方法」に手動確認の手順を書き、確認した結果をユーザーに報告する。
- 仕様・テストなしで変更してよいのは、ドキュメントと見た目だけの CSS 変更に限る。
- 振る舞いを変えないリファクタも仕様なしで行ってよい。ただし、既存のテストの期待値を変えずにテスト・ビルド・リントを成功させる。テストで守られていない部分（UI など）を変えた場合は、関係する既存の仕様の「検証方法」の手動確認も行い、結果をユーザーに報告する。文言・URL・API の応答・見た目など、振る舞いの変更が混ざる場合は、その部分を切り出して通常の手順で進める。コミットは `refactor:` で始め、振る舞いの変更とは分ける。

### Figma のデザインがある場合

画面（`src/app.tsx` の JSX・`styles.css`・`index.html`）を変える機能では、Figma のデザインを見た目の基準にする。

- **仕様を書くとき**: Figma のデザインがあるかをユーザーに確かめ、仕様の「デザイン」にフレームの URL（node-id つき）を書く。ないときは「なし」と書く。
- **接続**: Figma 公式のリモート MCP サーバー（`https://mcp.figma.com/mcp`）を `.mcp.json` に設定してある。認証は各自が Claude Code の `/mcp` → `figma` → Authenticate から OAuth で行う（トークンはリポジトリに書かない）。Starter プランや View・Collab の席はツールの呼び出しが月 20 回までなので、小さいフレームを選んで必要なときだけ読む。
- **デザインの読み方**: Figma の MCP サーバーが使えるならそれでフレームを読む（デザインの値・スクリーンショット・変数）。フレームは Figma で「選択範囲へのリンクをコピー」した URL（node-id つき）で渡す。使えない・アクセスできないときは、推測で作らずに、ユーザーにスクリーンショットと必要な値（色・余白・文字の大きさ）を頼む。
- **見た目の決まりの優先順位**: 仕様の受け入れ条件 ＞ Figma のデザイン ＞ 既存の `styles.css`。デザインと受け入れ条件が食い違う、またはデザインにない状態（読み込み中・0 件・エラー・権限がない）があるときは、実装の前にユーザーに確認し、決まったことを仕様に書く。
- **このプロジェクトの書き方に合わせる**: Figma から生成されたコード（Tailwind・別のフレームワーク・絶対配置など）をそのまま貼らない。スタイルは `styles.css` に素の CSS で書き、既存のクラス名と色・余白の値を再利用する（デザインの値が既存の値とわずかに違うだけなら、既存の値に合わせてよいかユーザーに確認する）。新しい依存パッケージやフォントは、ユーザーの合意なしに足さない。
- **アクセシビリティは保つ**: デザインにない場合も、`label`・`aria-*`・`role="alert"`・見出しの階層・キーボード操作など、今の画面が持っている配慮を落とさない。
- **確認**: 仕様の「検証方法」に、Figma のフレームとブラウザの画面を並べて比べる手動確認（幅は Figma のフレームの幅と、狭い画面の 2 つ以上）を書く。確認の結果と、意図して変えたところをユーザーに報告する。
- デザインがない画面の変更は、既存の `styles.css` の色・余白・部品の見た目に合わせる。

## コマンド

Node.js 20 以上（`package.json` の `engines`）。npm を使う。

```sh
npm ci                                              # インストール
npm start                                           # ビルドしてから起動（http://127.0.0.1:3000、停止は Ctrl+C）
npm run build                                       # 型チェックとビルド（src/ → dist/）
npm test                                            # テストを全件実行
node --test test/data.test.mjs                      # 1 ファイルだけ実行
npm test -- --test-name-pattern="AC1"               # テスト名で絞って実行（正規表現。ほかはスキップと表示される）
npm run lint                                        # ESLint でリント
npm run format                                      # すべてのファイルを Prettier で整形
npm run format:check                                # 整形されているかを確認（変更しない）
```

- `npm test` は `node --test` で、`test/` の中の `.js`・`.mjs`・`.cjs` をすべてテストとして実行する。**`test/` にテスト以外の補助ファイルを置かない**（補助が必要ならテストファイルの中に書く）。
- 既存のテスト `test/data.test.mjs` は仕様に属さない土台のテスト（架空データの整合性）なので、古いファイル名のまま。新しいテストは `test/<番号>-<機能名>.test.mjs` にする。
- サーバーのコードを変えたら、Ctrl+C で止めて `npm start` で再起動する（自動では再読み込みされない）。

## フォーマッターとリンター

- **Prettier**（`.prettierrc.json`）: `printWidth: 120`、ほかは既定値（ダブルクォート・セミコロンあり）。`.prettierignore` で `dist/`・`node_modules/`・`package-lock.json`・Markdown（`*.md`）を対象外にしている。
- 自動整形: VS Code では保存時に（`.vscode/settings.json`。拡張機能 Prettier が必要）、Claude Code では `Edit`・`Write` のたびにフック（`.claude/settings.json` → `.claude/hooks/format.mjs`）で整形される。
- **ESLint**（`eslint.config.mjs`、フラットコンフィグ）: すべての JS に `@eslint/js` の推奨ルール。`*.mjs` は Node.js のグローバル変数で、型情報なし。`src/**/*.{ts,tsx}` は typescript-eslint の `strictTypeChecked`・`stylisticTypeChecked`（型情報つき）と `eslint-plugin-react-hooks` の推奨ルールに加えて、`consistent-type-assertions` を `assertionStyle: "never"` にしている。
- 変更後はテスト・ビルドに加えてリントと整形チェックも成功させる。ルールを `eslint-disable` のコメントや設定の変更で無効にしない。

## TypeScript の書き方

型チェックとリントで強制しているもの。

- エラーは `unknown` で受け、`error instanceof Error ? error.message : "<既定のメッセージ>"` で判定する（`catch` のコールバックの引数も `unknown`）。
- 型アサーション（`as`）を使わない（`as const` は可）。API の応答など外から来た値は `unknown` で受け、型ガード（`value is T`）で確かめてから使う（`getJson` は型ガードを引数に取る）。非 null アサーション（`!`）も使わない。
- 型定義が実行時と合わないときは `as` ではなく `.d.ts` で補う（例: `src/react-dom-client.d.ts`）。`.d.ts` は出力されないので、`dist/app.js` に `import` 文は出ない。
- オブジェクトの型は `interface`、ユニオンや派生型は `type`。
- void を返すアロー関数は `{}` で囲む。Promise を返す関数を投げっぱなしで呼ぶときは `void` を付ける。
- テンプレート文字列に入れる数値は `String(…)` で変換する。
- 型チェック（`tsconfig.json`）は `strict` に加えて `noUncheckedIndexedAccess`・`exactOptionalPropertyTypes`・`noImplicitReturns`・`noFallthroughCasesInSwitch`・`noImplicitOverride`・`noUnusedLocals`・`noUnusedParameters`・`noPropertyAccessFromIndexSignature`・`noEmitOnError` を有効にしている。
  - 配列の添字アクセス（`items[0]` など）は `undefined` になりうるものとして扱い、確かめてから使う。
  - 省略できるプロパティに `undefined` を明示的に入れない（入れるなら型に `| undefined` を書く）。
  - インデックスシグネチャの型のプロパティは `obj["key"]` で読む。

## 構成

- `index.html`: 画面の枠。`/vendor/react.js`・`/vendor/react-dom.js`（UMD 版）と `/app.js` を `<script defer>` で読み込む。
- `src/app.tsx`: 一覧画面のすべて。ES モジュールではない（import・export を書かない。`React`・`ReactDOM` はグローバル変数）。
  - ステータス値 `statuses`、型 `User`・`Session`・`Task`・`TaskPage`（`GET /api/tasks` の 1 ページ分の応答）と型ガード `isSession`・`isTaskPage` など、API 呼び出し `getJson`（応答を型ガードで確かめ、エラーの応答・通信できない・形が合わないときは、どれも「データを読み込めませんでした。」で失敗する）と `getTasks`（`TaskQuery` を `keyword`・`status`・`assignee`・`page` にして一覧を取る）と `getTasksForUrl`（URL の条件で一覧を取り、条件付きの URL で失敗したら条件なしで読み直して `urlWasInvalid` を返す）、選択欄の値の変換 `toStatusCondition`・`toConditions`、URL の読み書き `readTaskQuery`・`listUrl`・`updateUrl`、ページ送りの「1–5 / 24件」を作る `pageRangeLabel`、ルートの部品 `App`（デモ利用者の切り替え `switchUser`、利用者が決まっていないときの案内「デモ利用者を選択してください。」、検索 `search`・`clearSearch` と検索フォーム（キーワード・ステータス・担当者）、ページ送り `goToPage`、タスクの表、0 件の空状態）、`#root` への描画。
  - `Conditions` は `{ keyword, status, assignee }`。空文字は「すべて」（その条件で絞り込まない）で、初期値は `emptyConditions`。
  - `TaskQuery` は API に送る `{ keyword, status, assignee, page }`（すべて文字列）。URL から読んだ値は不正なこともあるので、画面で判定せずにそのまま送り、判定はサーバーに任せる（[specs/004-url-state.md](specs/004-url-state.md) の AC6）。
  - 利用者（[specs/005-viewer-permission.md](specs/005-viewer-permission.md)）: `Session` の `currentUser` は、利用者が判定できない（まだ選んでいない）とき `null`。そのあいだは選択欄に「選択してください」を出し、検索フォームと一覧を出さず、`GET /api/tasks` も呼ばない。最初の表示はセッションを取ってから、利用者がいるときだけ一覧を取る。
  - URL と履歴（[specs/004-url-state.md](specs/004-url-state.md)）: 最初の表示・「戻る」「進む」（`popstate`）・利用者が決まっていない状態から利用者を選んだときは、`showUrl`（`useCallback`）で URL の条件とページを表示し、フォームもその条件にする。検索・クリア・ページの移動が成功したら `history.pushState` で履歴を足し、URL のページ番号の補正・利用者の切り替え・不正な URL のときは `history.replaceState` で置き換える（どちらも URL が変わるときだけ）。
  - `App` は入力中の条件 `conditions` と、最後に検索した条件 `searchedConditions` を分けて持つ（利用者を切り替えたとき・ページを移るときは `searchedConditions` で取り直す）。表示中の 1 ページ分の応答 `taskPage` は、一度も読み込めていないあいだ `undefined`（0 件の空状態と区別するため）。検索・クリアは 1 ページ目から、利用者の切り替えは今のページのまま取り直す。
- `src/react-dom-client.d.ts`: UMD 版の `ReactDOM` グローバルにある `createRoot` の型を補う宣言。
- `dist/app.js`: `npm run build` の出力。Git の管理外。`server.mjs` が `/app.js` として配信する。
- `server.mjs`: API・デモ利用者の切り替え・静的ファイルの配信。import すると 127.0.0.1 の `PORT`（既定 3000）で listen する。
  - `staticFiles`（配信するパスとファイルの表。`node_modules` の React の UMD 版もここから配信する）、`json`（JSON 応答を返す補助関数）。利用者の判定とタスクの一覧は `session.mjs`・`task-search.mjs` の関数を呼んで返すだけ。
- `data.mjs`: 架空データ。`users`（3 人）と `tasks`（24 件。`id`・`title`・`description`・`status`・`assigneeId`・`viewerIds`）と、ステータス値の一覧 `states` を export する。副作用がないのでテストから import できる。
- `session.mjs`: デモ利用者の判定（[specs/005-viewer-permission.md](specs/005-viewer-permission.md)）。副作用のない純粋関数。
  - `findUser(users, id)`: ID が一致する利用者、なければ `null`（`POST /api/session`）。
  - `findCurrentUser(users, cookieHeader)`: Cookie `demo-user` の利用者、判定できなければ `null`（`users[0]` などを既定にしない）。
- `task-search.mjs`: キーワード検索と絞り込み（[specs/001-keyword-search.md](specs/001-keyword-search.md)・[specs/002-status-assignee-filter.md](specs/002-status-assignee-filter.md)）。どちらも `GET /api/tasks` の応答のステータスコードと本文 `{ status, body }` を返す純粋関数。
  - `searchTasks(tasks, keyword)`: キーワードだけの判定。
  - `listTasks(tasks, users, { keyword, status, assignee })`: `searchTasks` のあとでステータス（`data.mjs` の `states`）と担当者（引数の `users` の ID）を判定する（ページ分けの前の一覧）。
  - `listTaskPage(tasks, users, { keyword, status, assignee, page })`: `listTasks` の結果を 1 ページ `pageSize`（5）件ずつに分け、1 ページ分を返す（[specs/003-pagination.md](specs/003-pagination.md)）。
  - `listVisibleTaskPage(tasks, users, user, query)`: 利用者が `null` なら 401、そうでなければ利用者が閲覧できるタスク（`viewerIds` に利用者の ID を含むもの）だけで `listTaskPage` を返す（[specs/005-viewer-permission.md](specs/005-viewer-permission.md)）。`server.mjs` はこれを呼んで返すだけ。
- `styles.css`: 画面のスタイル。ステータスの色を `[data-status="…"]` で切り替える。
- `specs/`: 仕様。`specs/_template.md` から作る。
- `test/`: テスト（`node:test`）。
- `.mcp.json`: Claude Code の MCP サーバーの設定（Figma）。秘密情報は書かない。

### API

| メソッドとパス | 応答（200） | エラー |
| --- | --- | --- |
| `GET /api/session` | `{ currentUser: User \| null, users: User[] }`。`currentUser` は Cookie `demo-user` の利用者。Cookie がない・利用者の ID でないときは `null` | なし |
| `POST /api/session?user=<利用者ID>` | `{ currentUser: User, users: User[] }`。Cookie `demo-user=<ID>`（HttpOnly・SameSite=Strict）を設定する | 400 `{ message: "利用者を選択してください。" }` |
| `GET /api/tasks?keyword=<キーワード>&status=<ステータス>&assignee=<利用者ID>&page=<ページ番号>` | `{ tasks: Task[], total, page, pageSize, totalPages }`。Cookie `demo-user` の利用者が閲覧できるタスク（`viewerIds` に利用者の ID を含むもの）だけを対象にする。3 つの条件を AND で組み合わせる。`keyword` は前後の空白を除き、空白で区切った語をすべてタスク名か説明に含むタスク（英字の大小は区別しない）。`status` はステータスが一致、`assignee` は担当者が一致するタスク。ない・空の条件では絞り込まない。その結果を 1 ページ `pageSize`（5）件に分け、`page` のページの分を `tasks` に入れる（`total` は分ける前の件数。`page` がない・空なら 1、`totalPages` より大きければ最後のページ。0 件なら `page`・`totalPages` は 1） | 401 `{ message: "利用者を選択してください。" }`（利用者が判定できない。ほかの条件より先に判定する）。400（キーワード → ステータス → 担当者 → ページの順に判定し、最初の 1 つ）: `{ message: "キーワードは100文字以内で入力してください。" }`（前後の空白を除いて 101 文字以上）、`{ message: "ステータスの指定が正しくありません。" }`（3 つの値以外）、`{ message: "担当者の指定が正しくありません。" }`（利用者の ID 以外）、`{ message: "ページの指定が正しくありません。" }`（1 以上の整数でない） |
| 上記以外の GET（静的ファイル） | ファイルの中身 | 404 `{ message: "ページが見つかりません。" }`、500 `{ message: "ファイルを読み込めませんでした。npm start で再起動してください。" }` |

- `User` は `{ id, name }`、`Task` は `data.mjs` の `tasks` の要素の形。

## 設計の決まり

- **最小の権限を既定にする**: 利用者・ロール・閲覧権限が判定できないときは、何も返さない・何もさせない。既定の利用者や配列の先頭の要素（`users[0]` など）に頼って権限を決めない。
  - 例: 利用者が判定できないとき、`GET /api/session` は `currentUser: null`、`GET /api/tasks` は 401 を返し、画面は一覧を出さない（[specs/005-viewer-permission.md](specs/005-viewer-permission.md)）。
- **同じ値や規則を二重に定義しない**: 今どうしても二か所以上に書かれている値は次のとおり。変えるときはすべてを直し、新しい値はこの一覧を増やさないように置き場所を考える（クライアントはバンドラーがなくサーバーの `.mjs` を import できないため、今は一本化の予定はない）。
  - ステータス値「未着手・進行中・完了」（`data.mjs` の `states`。サーバーの判定 `task-search.mjs` もこれを import する ／ `src/app.tsx` の `statuses`。型・型ガード・選択欄の選択肢もこれから作る ／ `styles.css` の `.status[data-status="…"]`）
  - 利用者とタスクの形（`data.mjs` の `users`・`tasks` ／ `src/app.tsx` の `User`・`Task` とその型ガード `isUser`・`isTask`）
  - API の応答の形 `{ currentUser, users }`・`{ tasks, total, page, pageSize, totalPages }`（`server.mjs` のルーティングと `task-search.mjs` の `listTaskPage` ／ `src/app.tsx` の `Session`・`TaskPage` とその型ガード `isSession`・`isTaskPage`）。1 ページの件数 5 はサーバーの `pageSize` だけに書き、画面は応答の `pageSize` を使う
  - API のパス `/api/session`・`/api/tasks` とクエリ名 `user`（`server.mjs` のルーティング ／ `src/app.tsx` の `App` と `switchUser`）
  - 利用者 ID の形式（`session.mjs` の `demoUserCookie` の正規表現 `[a-z]+` ／ `data.mjs` の `users` の `id`）
  - 検索・絞り込み・ページ分けのクエリ名 `keyword`・`status`・`assignee`・`page`（`server.mjs` の `GET /api/tasks` ／ `src/app.tsx` の `TaskQuery` と `getTasks`、画面の URL を読み書きする `readTaskQuery`・`listUrl`。画面の URL のパラメータ名は API と同じにしている）
  - キーワードの最大文字数 100（`task-search.mjs` の `maxKeywordLength` ／ `src/app.tsx` の入力欄の `maxLength`）
- **エラー応答の形**: サーバーは `{ message }`（日本語の文。利用者にそのまま見せられるもの）と適切なステータスコードで返す。
  - 注意: クライアントの `getJson` は応答の `message` を読まず、失敗するといつも「データを読み込めませんでした。」を表示する（直すには仕様が必要）。
- **ファイルの中の並び順**: 追加するものは該当する位置に置く。
  - `src/app.tsx`: 定数と型 → 型ガード → API の呼び出し → ルートの部品 `App`（state → `useCallback` で作る処理 → effect → イベントの処理 → JSX）→ `#root` への描画。表示用の関数や小さな部品を足すときは、API の呼び出しと `App` の間に置く。ファイルを分けないのは、ES モジュールにすると配信方法の変更が必要になるため（「開発の進め方」の注意を参照）。
  - `server.mjs`: import → 静的ファイルの表 → 補助関数 → ルーティング（`createServer` の中。API → 静的ファイルの順）→ listen。
  - `data.mjs`: 利用者 → 元データ → 定数 → タスクの生成。
  - `task-search.mjs`・`session.mjs`: import → 定数 → 補助関数 → export する関数（仕様の番号順）。
  - `styles.css`: 既存の部品 → 機能ごとのまとまり（`/* … */` のコメントで仕様を示す。例: 検索フォームと空状態）。
