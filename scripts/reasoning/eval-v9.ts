/** npx tsx scripts/reasoning/eval-v9.ts [--json] [--strict]
 * Strict mode additionally requires every declared clinical gap to close.
 */
import { recordEval } from "../evals/capture";
import { runEvalV9 } from "../../src/lib/reasoning/eval-v9-clinical-frontier";

const report = runEvalV9();
const failedGate = report.unexpectedFailures || report.staleGaps || (process.argv.includes("--strict") && report.knownGaps);
recordEval(report, !failedGate);
if (process.argv.includes("--json")) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log("OnCo Eval v9 — clinical frontier");
  for (const t of report.tracks) {
    console.log(`Track ${t.track}  ${t.passed}/${t.total} probes`);
    for (const p of report.probes.filter(p => p.track === t.track)) {
      const missing = p.observations.filter(o => !o.pass);
      const status = p.pass ? p.knownGap ? "STALE" : "PASS" : p.knownGap ? "GAP" : "FAIL";
      console.log(`  ${status.padEnd(5)} ${p.id.padEnd(42)} ${p.observations.length - missing.length}/${p.observations.length} observations`);
      if (p.knownGap) console.log("       " + p.knownGap);
      if (missing.length) console.log("       Missing:", missing.map(o => o.name).join(", "));
    }
  }
  console.log(`${report.passed}/${report.total} probes (${report.compositePct.toFixed(1)}%), ${report.knownGaps} known gaps, ${report.unexpectedFailures} unexpected failures, ${report.staleGaps} stale gaps`);
}
if (failedGate) process.exitCode = 1;
