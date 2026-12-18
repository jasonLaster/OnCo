/** npx tsx scripts/reasoning/eval-v10.ts [--json] [--strict]
 * v10 strict checks the declared baseline, including stale declarations.
 * A declared open gap still scores zero in both modes.
 */
import { recordEval } from "../evals/capture";
import { loadEvalV10Inputs, runEvalV10 } from "../../src/lib/reasoning/eval-v10-clinical-rigor";

async function main() {
  const loading = performance.now();
  const { g } = await loadEvalV10Inputs();
  const start = performance.now();
  const loadMs = Math.round(start - loading);
  const report = await runEvalV10(g);
  const ms = Math.round(performance.now() - start);
  const failedGate = report.unexpectedFailures || (process.argv.includes("--strict") && report.staleGaps);
  recordEval({ ...report, runtimeMs: ms }, !failedGate);
  if (process.argv.includes("--json")) {
    console.log(JSON.stringify(report, null, 2));
    console.error(`Eval v10: ${ms} ms after graph and HTTP input load (${loadMs} ms)`);
  } else {
    console.log("OnCo Eval v10 — clinical rigor frontier");
    for (const t of report.tracks) {
      console.log(`Track ${t.track}  ${t.passed}/${t.total} probes`);
      for (const p of report.probes.filter(p => p.track === t.track)) {
        const missing = p.observations.filter(o => !o.pass);
        const status = p.pass ? p.knownGap ? "STALE" : "PASS" : p.knownGap ? "GAP" : "FAIL";
        console.log(`  ${status.padEnd(5)} ${p.id.padEnd(42)} ${p.observations.length - missing.length}/${p.observations.length} observations`);
        if (p.knownGap) console.log("       " + p.knownGap);
        if (p.track === "E") {
          const routes = p.observations.filter(o => o.name.startsWith("/"));
          console.log(`       ${routes.filter(o => o.pass).length}/${routes.length} live routes within ceiling`);
        }
        if (["v10-phase3-envelope-coverage", "v10-residual-gaps-strict", "v10-page-weight-ratchet"].includes(p.id)) {
          console.log("       " + p.observations.map(o => o.name).join(", "));
        } else if (missing.length) {
          console.log("       Missing:", missing.slice(0, 6).map(o => o.name).join(", "),
            missing.length > 6 ? `(+${missing.length - 6} more in --json)` : "");
        }
      }
    }
    console.log(`${report.passed}/${report.total} probes (${report.compositePct.toFixed(1)}%), ${report.knownGaps} known gaps, ${report.unexpectedFailures} unexpected failures, ${report.staleGaps} stale gaps, ${ms} ms after graph and HTTP input load (${loadMs} ms)`);
  }
  if (failedGate) process.exitCode = 1;
}

main().catch(error => { console.error(error); process.exitCode = 1; });
