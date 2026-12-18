/** npx tsx scripts/reasoning/eval-v8.ts [--json] [--strict]
 * Strict mode requires every clinical probe to pass, including declared gaps.
 */
import { recordEval } from "../evals/capture";
import { runEvalV8 } from "../../src/lib/reasoning/eval-v8-clinical-blindspots";

const report = runEvalV8();
const failedGate = report.unexpectedFailures || (process.argv.includes("--strict") && report.passed !== report.total);
recordEval(report, !failedGate);
if (process.argv.includes("--json")) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log("OnCo Eval v8 — clinical blind spots");
  for (const t of report.tracks) {
    console.log(`Track ${t.track}  ${t.passed}/${t.total} probes`);
    for (const p of report.probes.filter(p => p.track === t.track)) {
      const missing = p.observations.filter(o => !o.pass);
      const status = p.pass ? "PASS" : p.knownGap ? "GAP" : "FAIL";
      console.log(`  ${status.padEnd(4)} ${p.id.padEnd(40)} ${p.observations.length - missing.length}/${p.observations.length} observations`);
      if (missing.length) console.log("       Missing:", missing.map(o => o.name).join(", "));
    }
  }
  console.log(`${report.passed}/${report.total} probes (${report.compositePct.toFixed(1)}%), ${report.knownGaps} known gaps, ${report.unexpectedFailures} unexpected failures`);
}
if (failedGate) process.exitCode = 1;
