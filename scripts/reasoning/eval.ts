/**
 * Run the multi-axis reasoning benchmark and print the scorecard.
 *
 *   npx tsx scripts/reasoning/eval.ts          human-readable scorecard
 *   npx tsx scripts/reasoning/eval.ts --json   machine-readable JSON
 *   npx tsx scripts/reasoning/eval.ts --strict --trace   timed integration gate
 *   npx tsx scripts/reasoning/eval.ts --only sit-lattice,pat-drug-os-safety
 */
import { recordEval } from "../evals/capture";
import { assertLocalCorpusScriptAllowed } from "../local-worker-guard";
import { parseArgs } from "node:util";

async function main() {
  const { values } = parseArgs({ options: {
    json: { type: "boolean" }, strict: { type: "boolean" },
    trace: { type: "boolean" }, only: { type: "string" },
  } });
  assertLocalCorpusScriptAllowed("tsx scripts/reasoning/eval.ts");
  const { runReasoningEval } = await import("../../src/lib/reasoning/eval");
  const report = runReasoningEval({
    only: values.only?.split(",").map(id => id.trim()),
    onProgress: values.trace ? (id, result) => {
      console.error(JSON.stringify({ id, event: result ? "finish" : "start", ...result }));
    } : undefined,
  });
  const passedGate = values.strict ? report.checks.every(c => c.passed) : undefined;
  recordEval(report, passedGate);
  if (passedGate === false) process.exitCode = 1;
  if (values.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    const s = report.summary;
    if (report.selectedChecks) console.log(`Selected checks only — ${report.selectedChecks.join(", ")}`);
    console.log(`OnCo Reasoning Eval (${report.version}) — ${s.slices} slices, ${s.claims} claims, ${s.defeaters} defeaters, ${s.inputs} inputs, ${s.decisions} decision models`);
    console.log("=".repeat(88));
    for (const a of report.axes) {
      const bar = "#".repeat(Math.round(a.pct / 5)).padEnd(20, ".");
      console.log(`  ${a.axis.padEnd(13)} [${bar}] ${String(a.pct).padStart(3)}%  (${a.passed}/${a.total})`);
    }
    console.log("-".repeat(88));
    const passed = report.checks.filter(c => c.passed).length;
    console.log(`  COMPOSITE     ${String(report.compositePct).padStart(3)}%  (${passed}/${report.checks.length} checks passed, ${s.patternGaps} pattern gaps)`);
    const failed = report.checks.filter(c => !c.passed);
    if (failed.length) {
      console.log(`\nFailing checks (${failed.length}):`);
      for (const c of failed) console.log(`  [FAIL] (${c.axis}) ${c.id}: ${c.label}\n         -> ${c.detail}`);
    }
  }
}

main().catch(e => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
