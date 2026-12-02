import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig(
  { ignores: ["dist/", "node_modules/"] },
  js.configs.recommended,
  tseslint.configs.recommended,

  // サーバー・データ・テスト・設定ファイル（Node.js）
  {
    files: ["**/*.mjs"],
    languageOptions: { globals: globals.node }
  },

  // クライアント（ブラウザ。React/ReactDOM は UMD のグローバル）
  // 型情報を使う厳格なルール（strictTypeChecked）と書き方の統一ルール（stylisticTypeChecked）を適用する
  {
    files: ["src/**/*.{ts,tsx}"],
    extends: [
      reactHooks.configs.flat.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked
    ],
    languageOptions: {
      globals: { ...globals.browser, React: "readonly", ReactDOM: "readonly" },
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname }
    },
    rules: {
      // 型アサーション（as）を禁止する。外から来た値は unknown で受け、型ガードで確かめる（as const は可）
      "@typescript-eslint/consistent-type-assertions": ["error", { assertionStyle: "never" }]
    }
  }
);
