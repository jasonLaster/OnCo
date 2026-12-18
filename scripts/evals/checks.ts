/** Test-file outcomes are useful evidence that a suite ran. They cannot recover a product score.
 * Keep assertion titles, stdout, failure messages, stack traces and command lines out of receipts. */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { suites } from "./catalog";
import { digest } from "./model";

export type FileCheck = {
  key: string; suite: string; file: string; at: string; source: "modal" | "command" | "github"; workflow?: string;
  status: "passed" | "failed" | "skipped"; total: number; failed: number; skipped: number;
  durationMs?: number; commit?: string; dirty?: boolean; jobTime?: boolean; trace?: string;
};

// The Ask integration file covers several measurements. Its assertion result belongs
// to the full benchmark once, not to every metric reported from the same module.
export const testOwners = new Map(suites.flatMap(s =>
  s.files.filter(f => f.endsWith(".test.ts")).map(file => [file, s.id] as const)));

export function queuedChecks(dir: string) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter(f => /^test-[0-9a-f]{64}\.json$/.test(f)).sort().map(f => {
    const path = join(dir, f);
    const check: FileCheck = JSON.parse(readFileSync(path, "utf8"));
    if (f !== "test-" + check.key + ".json" || testOwners.get(check.file) !== check.suite) throw Error("Invalid test receipt");
    return { check, path };
  });
}

type Job = { id: string; name: string; at: string; commit?: string; dirty?: boolean };
type JsonReport = { testResults?: { name: string; status: string; startTime?: number; endTime?: number;
  assertionResults: { status: string }[] }[] };

export function parseChecks(log: string, job: Job, json?: JsonReport, native = new Set<string>()) {
  const checks: FileCheck[] = [];
  const ordinal = new Map<string, number>();
  const add = (file: string, status: string, total: number, failed: number, skipped: number, ms?: number, start?: number) => {
    const suite = testOwners.get(file);
    if (!suite || native.has(file)) return;
    const n = ordinal.get(file) ?? 0;
    ordinal.set(file, n + 1);
    const key = digest(["test", job.id, job.name, file, n].join("\n"));
    const precise = start && Number.isFinite(start) && start > 0;
    checks.push({
      key, suite, file, at: precise ? new Date(start).toISOString() : job.at,
      jobTime: precise ? undefined : true, commit: job.commit, dirty: job.dirty,
      source: "modal", trace: digest(job.id).slice(0, 12),
      status: status === "failed" || failed ? "failed" : skipped === total || status === "skipped" ? "skipped" : "passed",
      total, failed, skipped, durationMs: ms !== undefined && ms >= 0 ? Math.round(ms) : undefined,
    });
  };
  const structured = new Set<string>();
  for (const row of json?.testResults ?? []) {
    const file = row.name.replace(/^\/repo\//, "");
    if (!testOwners.has(file) || !Array.isArray(row.assertionResults)) continue;
    const statuses = row.assertionResults.map(a => a.status);
    const ms = row.endTime && row.startTime ? row.endTime - row.startTime : undefined;
    add(file, row.status, statuses.length, statuses.filter(s => s === "failed").length,
      statuses.filter(s => ["pending", "skipped", "todo", "disabled"].includes(s)).length, ms, row.startTime);
    structured.add(file);
  }
  if (!log.includes(".test.ts")) return checks;
  const plain = log.replace(/\u001b\[[\d;]*m/g, "");
  // Require the terminal line and a time. A scheduled file or a stack frame is not a test result.
  for (const match of plain.matchAll(/^[ \t]*([✓❯×↓])[ \t]+(\S+\.test\.ts) \((\d+) tests?(?: \| (\d+) failed)?(?: \| (\d+) skipped)?\) (\d+)ms[ \t]*$/gm)) {
    const [, glyph, file, total, failed, skipped, ms] = match;
    if (structured.has(file)) continue;
    add(file, glyph === "✓" ? "passed" : glyph === "↓" ? "skipped" : "failed",
      Number(total), Number(failed ?? 0), Number(skipped ?? 0), Number(ms));
  }
  return checks;
}
