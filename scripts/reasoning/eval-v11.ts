/** npx tsx scripts/reasoning/eval-v11.ts [--strict] [--json] */
import { recordEval } from "../evals/capture";
import { argumentGraph } from "@/data/reasoning";
import { runEvalV11 } from "@/lib/reasoning/eval-v11-source-fidelity";

const loading = performance.now();
const g = argumentGraph();
const start = performance.now();
const report = runEvalV11(g);
const runtimeMs = Math.round(performance.now() - start);
const graphLoadMs = Math.round(start - loading);

const failedGate = report.unexpectedFailures || (process.argv.includes("--strict") && report.staleGaps);
recordEval({ ...report, runtimeMs, graphLoadMs }, !failedGate);
if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ ...report, runtimeMs, graphLoadMs }, null, 2));
} else {
  console.log("OnCo Eval v11 — source fidelity");
  for (const t of report.tracks) {
    console.log(`Track ${t.track}  ${t.passed}/${t.total} (${t.passPct.toFixed(2)}%)`);
    for (const p of report.probes.filter(p => p.track === t.track)) {
      const status = !p.control.pass ? "ALARM" : p.knownGap ? p.pass ? "STALE" : "GAP" : p.pass ? "PASS" : "FAIL";
      console.log(`  ${status.padEnd(5)} ${p.id}  [${p.fixture}]`);
      if (!p.pass) console.log(`        Control: ${p.control.detail}\n        Mutation: ${p.mutation.detail}`);
      if (p.knownGap) console.log("        " + p.knownGap);
    }
  }
  const r = report;
  console.log(`Caught ${r.mutationsCaught}/${r.total} mutations (${r.mutationCatchPct.toFixed(2)}%), ` +
    `${r.controlsPassed}/${r.total} clean controls, ${r.falseAlarms}/${r.total} false alarms (${r.falseAlarmPct.toFixed(2)}%)`);
  console.log(`${r.passed}/${r.total} passed, ${r.knownGaps} known gaps, ${r.unexpectedFailures} unexpected failures, ` +
    `${r.staleGaps} stale gaps, ${runtimeMs} ms after graph load (${graphLoadMs} ms)`);
}

if (failedGate) process.exitCode = 1;
