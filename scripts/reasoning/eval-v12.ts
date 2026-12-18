/** npx tsx scripts/reasoning/eval-v12.ts [--strict] [--json] [--verbose] */
import { recordEval } from "../evals/capture";
import { argumentGraph } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import { loadEvalV12Audits, runEvalV12 } from "@/lib/reasoning/eval-v12-end-state";

async function main() {
  const flag = (name: string) => process.argv.includes(name);
  const loading = performance.now();
  const g = argumentGraph();
  graph();
  const auditing = performance.now();
  // The extraction-yield audit and the specialty benchmark are inputs that probe 15 ratchets, loaded with the graphs.
  const audits = loadEvalV12Audits();
  const start = performance.now();
  const timingsMs: Record<string, number> = {};
  const report = await runEvalV12(g, { audits, time: (label, ms) => { timingsMs[label] = Math.round(ms); } });
  const runtimeMs = Math.round(performance.now() - start);
  const graphLoadMs = Math.round(auditing - loading), auditLoadMs = Math.round(start - auditing);

  const failedGate = report.unexpectedFailures || (flag("--strict") && report.staleGaps);
  recordEval({ ...report, runtimeMs, graphLoadMs, auditLoadMs, timingsMs }, !failedGate);
  if (flag("--json")) {
    console.log(JSON.stringify({ ...report, runtimeMs, graphLoadMs, auditLoadMs, timingsMs }, null, 2));
  } else {
    console.log("OnCo Eval v12 — end-state architecture and full-text rigor");
    for (const t of report.tracks) {
      console.log(`Track ${t.track}  ${t.passed}/${t.total} (${t.passPct.toFixed(2)}%)`);
      for (const p of report.probes.filter(p => p.track === t.track)) {
        const status = !p.controlsPass ? "ALARM" : p.knownGap ? p.pass ? "STALE" : "GAP" : p.pass ? "PASS" : "FAIL";
        console.log(`  ${status.padEnd(5)} ${p.id}  [${p.fixture}]  ${timingsMs[p.id] ?? 0} ms`);
        for (const o of p.observations) {
          if (o.pass && !flag("--verbose")) continue;
          console.log(`        ${o.pass ? "ok  " : "FAIL"} ${o.kind.padEnd(7)} ${o.name}\n               ${o.detail}`);
        }
        if (p.knownGap) console.log("        Known gap: " + p.knownGap);
      }
    }
    const r = report;
    console.log(`${r.observationsPassed}/${r.observations} observations hold, ${r.controlsPassed}/${r.total} probes with every control clean, ${r.falseAlarms} false alarms`);
    console.log(`${r.passed}/${r.total} passed, ${r.knownGaps} known gaps, ${r.unexpectedFailures} unexpected failures, ${r.staleGaps} stale gaps, `
      + `${runtimeMs} ms after the load (graphs ${graphLoadMs} ms, yield audit and specialty benchmark ${auditLoadMs} ms)`);
    if (flag("--verbose")) console.log("Timings (ms): " + JSON.stringify(timingsMs));
  }

  if (failedGate) process.exitCode = 1;
}

void main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
