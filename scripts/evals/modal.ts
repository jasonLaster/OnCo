/** Keep credentials on the host. The existing runner handles snapshots, limits, cost and exit codes. */
import { spawn } from "node:child_process";
import { join } from "node:path";
import { homedir } from "node:os";
import type { FileCheck } from "./checks";
import { connection, rpc, save, saveChecks } from "./store";
import { root } from "./model";
import { readTrace } from "./traces";

async function main() {
  const args = process.argv.slice(2);
  const runner = process.env.ONCO_MODAL_RUNNER || join(homedir(), ".claude/skills/onco-modal-runner/scripts/onco_modal.py");
  const child = spawn("uv", ["run", "--script", runner, "run", "--worktree", root, "--pull", ".eval-runs", ...args],
    { cwd: root, stdio: ["inherit", "pipe", "inherit"] });
  let output = "";
  child.stdout.setEncoding("utf8").on("data", s => {
    process.stdout.write(s);
    if (!/^trace: .+\n/m.test(output) && output.length < 65536) output += s;
  });
  const exit = await new Promise<number>((resolve, reject) => {
    child.on("error", reject);
    child.on("close", code => resolve(code ?? 1));
  });
  process.exitCode = exit;
  const path = output.match(/^trace: (.+)$/m)?.[1]?.trim();
  if (!path || args.includes("--dry-run")) return;
  const checks: FileCheck[] = [];
  const runs = readTrace(path, "", checks);
  if (!runs.length && !checks.length) return;
  const config = connection();
  if (!config) { console.error("Eval receipts saved in the trace. Configure the writer and run npm run evals:sync."); return; }
  try {
    const send = rpc(config);
    if (runs.length) console.log("Convex evaluations", await save(send, runs));
    if (checks.length) console.log("Convex test history", await saveChecks(send, checks));
  }
  catch { console.error("Eval receipts saved in the trace. Retry with npm run evals:sync."); }
}
main().catch(e => { console.error(e.message); process.exitCode = 1; });
