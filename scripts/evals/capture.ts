/** Entry points opt in. Importing a scorer as a library never starts a run.
 * Persist before sending. Capture must never change a command's stdout or exit status. */
import { mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { byEntry, byId, fixtureCommands, lineageBuild, lineageVariant, type Suite } from "./catalog";
import { bundle, definition, empty, inSandbox, newKey, revision, root, workflowReference, type Bundle, type Run } from "./model";
import { project, obj, safe } from "./score";
import { available, isEvidenceSet, researchLimit } from "../eval-agent-ablation/conditions";
import { defaultModel, modelLabel } from "../eval-agent-ablation/models";
import { connection, queue, rpc, save } from "./store";

export function writeReceipt(dir: string, receipt: Bundle) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const file = join(dir, receipt.run.key + ".json");
  const temp = file + "." + process.pid + ".tmp";
  writeFileSync(temp, JSON.stringify({ pid: process.pid, ...receipt }), { mode: 0o600 });
  renameSync(temp, file);
  return file;
}

export function settings(suite: Suite, args = process.argv.slice(2)) {
  const arg = (key: string) => args.includes(key) ? args[args.indexOf(key) + 1] : args.find(a => a.startsWith(key + "="))?.slice(key.length + 1);
  if (suite.id === "agent-ablation") {
    const set = arg("--set") ?? "core";
    if (set === "question" || set === "question-reserve") {
      const sample = args.includes("--limit") || arg("--limit") || arg("--case") || arg("--arms");
      return { mode: "One question · blind selection" + (set === "question-reserve" ? " · reserve" : "") + (sample ? " · sample" : ""),
        variant: modelLabel(arg("--model") ?? defaultModel) };
    }
    if (set === "reversal" && arg("--from-run")) return { mode: "Decision reversal · frozen controls · sample", variant: modelLabel(arg("--model") ?? defaultModel) };
    const decisions = set === "decisions";
    if (decisions && arg("--from-run")) return { mode: "Decision scenarios · regrade" };
    const armNames = new Set(arg("--arms")?.split(",").map(a => a === "guided-graph" ? "full-graph" : a));
    const partial = !!(args.includes("--limit") || arg("--limit") || arg("--case") || process.env.ONCO_EVAL_SAMPLE === "1" ||
      (armNames.size && !available(set).every(arm => armNames.has(arm))));
    const name = set === "reversal" ? "Decision reversal" : set === "complex" ? "Complex patient charts · 16 cases" : set === "holdout" ? "Complex holdout charts · 7 cases" : set === "charts" ? "Patient charts" : set === "pathways" ? "Care pathways" : set === "judgment" ? "Clinical judgment · 14 cases" : set === "plans" ? "Combined decisions" : set === "transfer" ? "New studies" : set === "briefs" ? "Decision briefs" :
      set === "research" ? "Open research · " + (args.includes("--unlimited") ? "unlimited" : researchLimit + " lookups") :
      set === "evidence" ? "Evidence challenge" : decisions ? "Decision scenarios" : "Original benchmark";
    return { mode: name + (args.includes("--session-graph") ? " · session graph · early draft · patient questions" : "") + (partial ? " · sample" : ""), variant: modelLabel(arg("--model") ?? defaultModel) };
  }
  const mode = ["strict", "check", "strict-all-fields", "bounds", "preflight", "verify-gold", "no-supplement"]
    .filter(k => args.includes("--" + k)).join(", ");
  const filter = process.env.ONCO_EVAL_SAMPLE === "1" || arg("--case") || arg("--only") || arg("--tool") || (suite.id === "mobile-audit" && process.env.ONLY) ||
    (suite.id.startsWith("perf-") && args.some(x => x.startsWith("/"))) || args.includes("--themes") ||
    args.includes("--pages") || args.includes("--trials-only") || args.includes("--drugs-only") || args.includes("--recheck-broken") ||
    (["institution-coverage", "universe-coverage"].includes(suite.id) && args.some(x => !x.startsWith("--"))) ||
    ["--langs", "--kinds", "--top", "--html"].some(flag => args.includes(flag));
  const paper = arg("--paper");
  const variant = paper && /^\d+$/.test(paper) ? "PMID " + paper : arg("--slice") ? safe(arg("--slice")) :
    suite.id === "check-results" && args.length ? "Selected batches" :
    args.includes("--coverage") ? "Coverage" : args.includes("--candidates") ? "Candidates" :
    args.includes("--scores-json") ? "Paper scores" : arg("--top-backfill") ? "Top papers" : filter ? "Selected checks" : arg("--limit") ? "Limited sample" :
    arg("--pmid") ? "Selected papers" : undefined;
  const custom = !!(arg("--probes") || arg("--gold") || arg("--jats-dir") || arg("--ledger") || arg("--thresholds"));
  return { mode: mode || undefined, variant: custom ? "Custom inputs" : variant };
}

function writer() {
  try {
    const config = connection();
    if (config) return rpc(config, 6000);
  } catch { console.error("Invalid eval writer configuration. Keeping the receipt locally."); }
}

function begin(suite: Suite, options: { mode?: string; variant?: string }) {
  const modal = inSandbox();
  const dir = modal ? join(root, ".eval-runs") : queue;
  const at = new Date().toISOString();
  const head = modal ? undefined : revision();
  const reference = workflowReference(head?.commit, "run");
  const base: Omit<Run, "status" | "cases" | "misses" | "metrics"> = {
    key: newKey(), suite: suite.id, source: modal ? "modal" : reference ? "github" : "command", at,
    ...head, reference, ...options,
  };
  const custom = options.variant === "Custom inputs";
  const input = custom ? undefined : definition(suite).blob;
  const start = bundle({ ...base, status: "running" }, empty(), undefined, input);
  const path = writeReceipt(dir, start);
  let report: unknown, gate: boolean | undefined;
  const send = !modal && writer();
  const pending = send ? save(send, [start]).catch(() => null) : null;
  let finished = false;

  const record = (data: unknown, passed?: boolean) => {
    report = data;
    gate = passed;
    if (suite.id === "ask-retrieval-diag" && obj(data).excluded) base.variant = "Index exclusion";
    if (suite.id === "reasoning") base.variant = safe(obj(data).version);
    if (suite.id === "efficiency" && !custom) base.variant = safe(obj(obj(data).check).wave);
    if (suite.id === "agent-ablation" && isEvidenceSet(obj(data).set)) {
      const results = obj(data).results;
      const versions = Array.isArray(results) ? results.map(x => {
        const ids = obj(x).modelIds;
        return Array.isArray(ids) && ids.length === 1 ? String(ids[0]) : "";
      }) : [];
      const name = base.variant;
      const m = /^claude-(opus|sonnet|haiku)-(\d+)-(\d+)(?:\[1m\])?$/.exec(versions[0] ?? "");
      if (m && modelLabel(m[1]) === name && versions.every(v => v === versions[0]))
        base.variant = name + " · " + m[2] + "." + m[3];
    }
    if (suite.id === "agent-ablation" && base.mode === "Decision reversal · frozen controls · sample") {
      const key = obj(data).replayOf;
      if (typeof key === "string" && /^[a-f0-9]{64}$/.test(key)) base.reference = "Continued " + key;
    }
    if (suite.id === "agent-ablation" && base.mode === "Decision scenarios · regrade") {
      const replay = obj(data);
      base.variant = modelLabel(String(replay.model));
      if (typeof replay.replayOf === "string" && /^[a-f0-9]{64}$/.test(replay.replayOf)) base.reference = "Regraded " + replay.replayOf;
      // Require a common originating checkout as well as a common grader revision when pairing.
      base.mode += " · " + String(replay.revision).slice(0, 12) + " · " + String(replay.originalInputs).slice(0, 12);
    }
    if (suite.id === "benchmark-score") {
      base.variant = safe(obj(obj(data).summary).system);
      const replay = safe(obj(data).replayOf);
      if (replay && /^[a-f0-9]{64}$/.test(replay)) base.reference = "Regraded " + replay;
    }
  };

  // exit handlers can only write synchronously. An interrupted upload is retried from the
  // same file and key. A complete report remains a measurement even when the gate failed.
  function finish(exit?: number) {
    if (finished) return;
    // An invocation failure before any answer (e.g. quota exhaustion) is
    // infrastructure telemetry, not a clinical miss. Keep the original report.
    const rows = obj(report).results;
    const failed = report === undefined || (suite.id === "agent-ablation" && Array.isArray(rows) &&
      rows.length > 0 && rows.every(row => obj(row).error && !obj(row).result));
    const score = failed ? empty() : project(suite.id, report);
    if (gate !== undefined) score.gate = gate;
    if (custom) score.cases = [];
    const result = bundle({ ...base, status: failed ? "error" : "complete",
      exit, durationMs: Date.now() - Date.parse(at) }, score, suite.restricted || custom ? score : report, input);
    writeReceipt(dir, result);
    finished = true;
    return result;
  }
  async function flush(exit?: number) {
    try {
      const result = finish(exit);
      if (send && result) {
        await pending;
        await save(send, [result]);
        rmSync(path, { force: true });
      }
    } catch { console.error("Eval upload pending. Retry with npm run evals:sync."); }
  }
  return { record, finish, flush, key: base.key };
}

function start(suite: Suite, options: { mode?: string; variant?: string }) {
  try { return begin(suite, options); }
  catch { console.error("Could not start the eval receipt. Check the input files and eval directory."); }
}

// Used by integration measurements that run inside a longer process. Its exit code belongs
// to the enclosing command. Only explicit evaluator gates are meaningful here.
export function startMeasurement(id: string, mode: string, variant?: string) {
  const suite = byId.get(id);
  const recorder = suite && start(suite, { mode, variant });
  return async (report?: unknown, passed?: boolean) => {
    recorder?.record(report, passed);
    await recorder?.flush();
  };
}

function command() {
  const path = process.argv[1];
  if (!path) return;
  const entry = relative(root, resolve(path));
  const build = entry === lineageBuild;
  const suite = build ? byId.get("trace-lineage") : byEntry.get(entry);
  if (!suite || (suite.id === "link-sense-audit" && process.argv.includes("--write-floor")) ||
    (suite.id === "trace-lineage" && !build && !process.argv.includes("--audit"))) return;
  // Keep the test-file outcome without treating injected errors as product scores.
  if (process.env.VITEST && fixtureCommands.has(suite.id)) return;
  if (suite.id === "i18n-coverage" && process.argv.includes("--missing")) return;
  const run = start(suite, build ? { variant: lineageVariant } : settings(suite));
  if (!run) return;
  process.once("beforeExit", code => void run.flush(code));
  process.once("exit", code => {
    try { run.finish(code); } catch { console.error("Could not finish the eval receipt."); }
  });
  return run;
}
const capture = command();
export const runKey = capture?.key;
export function recordEval(data: unknown, passed?: boolean) { capture?.record(data, passed); }
