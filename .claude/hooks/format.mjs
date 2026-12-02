// Claude Code の PostToolUse フック: Edit/Write で変更したファイルを Prettier で整形する
import { execFileSync } from "node:child_process";

let input = "";
for await (const chunk of process.stdin) input += chunk;
const filePath = JSON.parse(input).tool_input?.file_path;
if (filePath) {
  try {
    execFileSync("npx", ["--no-install", "prettier", "--write", "--ignore-unknown", filePath], { stdio: "ignore" });
  } catch {
    // 整形に失敗しても Claude の作業は止めない
  }
}
