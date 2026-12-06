## ESLint を 10 に更新する

記録日: 2026-12-06

### 背景

- ESLint の最新は 10 系（10.16.0）だが、ESLint 10 は Node.js `^20.19.0 || ^22.13.0 || >=24` が必要。導入時の開発環境は Node.js 20.17.0 で動かないため、`eslint`・`@eslint/js` を 9.39.5 に固定した。
- 9 系はいずれサポートが終わるので、実行環境を上げたら 10 系へ移る。
- `typescript-eslint` 8.74.0 と `eslint-plugin-react-hooks` 7.1.1 は ESLint 10 にも対応している（peerDependencies で確認）。

### 手順

1. Node.js を 20.19 以上（できれば 22 LTS 以上）に上げる。
2. `package.json` の `engines.node` を ESLint 10 の条件に合わせて更新し、CLAUDE.md の「コマンド」の Node.js のバージョンも直す。
3. `npm install --save-dev --save-exact eslint@10 @eslint/js@10` で入れ直す（バージョンは固定する）。
4. ESLint 10 の移行ガイドを読み、`eslint.config.mjs` で変更が必要なところを直す。
5. 新しく出た指摘は、ルールを無効にせずコードを直す。

### 完了条件

- `npm run lint`・`npm run build`・`npm test`・`npm run format:check` がすべて成功する。
