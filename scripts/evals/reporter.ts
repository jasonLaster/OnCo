/** Single lightweight observer for the whole test run. Never serialise a Vitest task. */
import { mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Reporter } from "vitest/node";
import { testOwners, type FileCheck } from "./checks";
import { inSandbox, newKey, revision, root, workflowReference } from "./model";
import { connection, queue, rpc, saveChecks } from "./store";

export function evalReporter(): Reporter {
  const started = new Map<string, string>();
  const pending = new Map<string, FileCheck>();
  let head: ReturnType<typeof revision> | undefined;
  return {
    onTestModuleStart(mod) {
      if (testOwners.has(mod.relativeModuleId)) started.set(mod.relativeModuleId, new Date().toISOString());
    },
    onTestModuleEnd(mod) {
      const file = mod.relativeModuleId;
      const suite = testOwners.get(file);
      const status = mod.state();
      if (!suite || status === "pending" || status === "queued") return;
      try {
        const modal = inSandbox();
        const dir = modal ? join(root, ".eval-runs") : queue;
        const tests = Array.from(mod.children.allTests(), test => test.result().state);
        const repo = modal ? undefined : (head ??= revision());
        // Only CI jobs run the file reporter. The other workflows run standalone audits.
        const workflow = workflowReference(repo?.commit, "test");
        const check: FileCheck = {
          key: newKey(), suite, file, at: started.get(file) ?? new Date().toISOString(),
          source: modal ? "modal" : workflow ? "github" : "command", workflow, ...repo, status,
          total: tests.length, failed: tests.filter(s => s === "failed").length,
          skipped: tests.filter(s => s === "skipped").length, durationMs: Math.round(mod.diagnostic().duration),
        };
        mkdirSync(dir, { recursive: true, mode: 0o700 });
        const path = join(dir, "test-" + check.key + ".json");
        writeFileSync(path + ".tmp", JSON.stringify(check), { mode: 0o600 });
        renameSync(path + ".tmp", path);
        if (!modal) pending.set(path, check);
      } catch { console.error("Could not save an evaluation test receipt."); }
    },
    async onTestRunEnd() {
      if (!pending.size) return;
      try {
        const config = connection();
        if (!config) return;
        await saveChecks(rpc(config, 6000), Array.from(pending.values()));
        for (const file of pending.keys()) rmSync(file, { force: true });
      } catch { console.error("Test receipts pending. Retry with npm run evals:sync."); }
      finally { pending.clear(); }
    },
  };
}
