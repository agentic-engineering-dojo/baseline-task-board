# TODO

## Node.js を上げて ESLint 10 に更新する

記録日: 2026-12-02

### 背景

- いま入っている ESLint 9.39.5 はサポートが終了している（`npm install` 時に deprecated の警告が出る）。
- 最新の ESLint 10 は Node.js `^20.19.0 || ^22.13.0 || >=24` が必要。記録時点の環境は v20.17.0 のため 9 のままにしている（依存の `eslint-visitor-keys` でも EBADENGINE の警告が出る）。
- `eslint.config.mjs` はフラットコンフィグで書いてあり、9 と 10 で書き方は同じ。

### 手順

1. Node.js を 22（`>=22.13`）か 24 に上げる。
2. `npm i -D --save-exact eslint@10 @eslint/js@10` を実行する。
3. `package.json` の `engines.node`（いまは `>=20`）を新しい下限に変える。
4. `CLAUDE.md` の「Node.js 20 以上が必要」を同じ下限に直す。

### 完了条件

- `npm run lint`・`npm test`・`npm run build`・`npm run format:check` がすべて成功する。
- `npm ci` で EBADENGINE と deprecated の警告が出ない。
