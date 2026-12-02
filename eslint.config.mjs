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
  {
    files: ["src/**/*.{ts,tsx}"],
    extends: [reactHooks.configs.flat.recommended],
    languageOptions: {
      globals: { ...globals.browser, React: "readonly", ReactDOM: "readonly" }
    }
  }
);
