/**
 * npx tsx scripts/reasoning/eval-v7.ts [--verbose | --json] [--strict]
 *
 * Eval v7: preference, jurisdiction and proof (src/lib/reasoning/eval-v7.ts). Three deterministic tracks, no model as
 * judge. A check that needs a piece of the corpus not yet written fails and is listed as a known gap: it counts against
 * the score, as headroom. --strict exits nonzero on any failure that is not a known gap.
 */
import { recordEval } from "../evals/capture";
import { readFileSync } from "node:fs";
import { argumentGraph } from "../../src/data/reasoning";
import { runEvalV7 } from "../../src/lib/reasoning/eval-v7";
import { LEDGER_PATH, checkLedger } from "./verify-spans";

const g = argumentGraph();
const report = runEvalV7(g, { ledger: () => checkLedger(g, JSON.parse(readFileSync(LEDGER_PATH, "utf8"))) });
const failed = report.checks.filter(c => !c.pass);
const failedGate = report.unexpectedFailures > 0;
recordEval(report, process.argv.includes("--strict") ? !failedGate : undefined);
if (process.argv.includes("--json")) {
  console.log(JSON.stringify(report, null, 2));
} else {
  const verbose = process.argv.includes("--verbose");
  console.log("OnCo Eval v7 — preference, jurisdiction and proof, deterministic");
  console.log("");
  console.log("Track          Passed   Gaps   Score");
  for (const t of report.tracks) console.log(t.track.padEnd(14), `${t.passed}/${t.total}`.padEnd(8), String(t.knownGaps).padEnd(6), `${t.pct.toFixed(1)}%`);
  console.log("");
  const scenarios = [...new Set(report.checks.map(c => `${c.track}\u0000${c.scenario}`))].map(k => k.split("\u0000") as [string, string]);
  console.log("Scenario                                   Track          Passed");
  for (const [track, scenario] of scenarios) {
    const sub = report.checks.filter(c => c.track === track && c.scenario === scenario);
    console.log(scenario.padEnd(42), track.padEnd(14), `${sub.filter(c => c.pass).length}/${sub.length}`);
  }
  console.log("");
  const passed = report.checks.length - failed.length;
  console.log(`COMPOSITE ${report.compositePct.toFixed(1)}% (mean of tracks); ${passed}/${report.checks.length} checks; ${failed.filter(c => c.knownGap).length} known gaps; ${report.unexpectedFailures} unexpected failures; ${report.elapsedMs} ms`);
  for (const c of failed) console.log(`  ${c.knownGap ? "GAP " : "FAIL"} [${c.track}] ${c.scenario} — ${c.name}: ${c.detail}${c.knownGap ? ` (${c.knownGap})` : ""}`);
  if (verbose) for (const c of report.checks.filter(x => x.pass)) console.log(`  ok   [${c.track}] ${c.scenario} — ${c.name}: ${c.detail}`);
}
if (process.argv.includes("--strict") && failedGate) process.exitCode = 1;
