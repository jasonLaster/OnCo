/**
 * npx tsx scripts/reasoning/eval-v6.ts [--verbose | --json] [--strict]
 *
 * Eval v6: eighteen longitudinal trajectories scored on six axes (src/lib/reasoning/eval-v6-trajectories.ts). Every
 * check is deterministic. A check that needs a piece of the corpus not yet written fails and is listed as a known gap:
 * it counts against the score, as headroom. A soft check (sentence length, schema words) scores and does not gate.
 * --strict exits nonzero on any failure that is neither a known gap nor soft.
 */
import { recordEval } from "../evals/capture";
import { runEvalV6 } from "../../src/lib/reasoning/eval-v6-trajectories";

const report = runEvalV6();
const failed = report.checks.filter(c => !c.pass);
const failedGate = report.unexpectedFailures > 0;
recordEval(report, process.argv.includes("--strict") ? !failedGate : undefined);
if (process.argv.includes("--json")) {
  console.log(JSON.stringify(report, null, 2));
} else {
  const verbose = process.argv.includes("--verbose");
  console.log("OnCo Eval v6 — longitudinal trajectories, deterministic");
  console.log("");
  console.log("Axis                   Passed   Score");
  for (const a of report.axes) console.log(a.axis.padEnd(22), `${a.passed}/${a.total}`.padEnd(8), `${a.pct.toFixed(1)}%`);
  console.log("");
  console.log(" #  Trajectory                                     Passed   Score");
  for (const t of report.trajectories) console.log(String(t.id).padStart(2), "", t.slug.padEnd(46), `${t.passed}/${t.total}`.padEnd(8), `${t.pct.toFixed(1)}%`);
  console.log("");
  const passed = report.checks.length - failed.length;
  console.log(`COMPOSITE ${report.compositePct.toFixed(1)}% (mean of axes); ${passed}/${report.checks.length} checks; ${failed.filter(c => c.knownGap).length} known gaps; ${failed.filter(c => c.soft && !c.knownGap).length} soft; ${report.unexpectedFailures} unexpected failures`);
  for (const c of failed) {
    console.log(`  ${c.knownGap ? "GAP " : c.soft ? "SOFT" : "FAIL"} T${c.trajectory} [${c.axis}] ${c.name}: ${c.detail}${c.knownGap ? ` (${c.knownGap})` : ""}`);
  }
  if (verbose) for (const c of report.checks.filter(x => x.pass)) console.log(`  ok   T${c.trajectory} [${c.axis}] ${c.name}: ${c.detail}`);
}
if (process.argv.includes("--strict") && failedGate) process.exitCode = 1;
