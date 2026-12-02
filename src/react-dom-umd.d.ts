// UMD 版の react-dom はグローバルの ReactDOM に createRoot などのクライアント API も載せている。
// 型定義では react-dom/client にしかないため、ここで react-dom の型に追加する（型だけでコードは出力されない）。
import type * as Client from "react-dom/client";

declare module "react-dom" {
  export const createRoot: typeof Client.createRoot;
  export const hydrateRoot: typeof Client.hydrateRoot;
}
