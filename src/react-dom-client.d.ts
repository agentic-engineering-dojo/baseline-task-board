// UMD 版の ReactDOM グローバルには react-dom/client の createRoot も入っているが、@types/react-dom の型にはないので補う
import type { createRoot as clientCreateRoot } from "react-dom/client";

declare module "react-dom" {
  export const createRoot: typeof clientCreateRoot;
}
