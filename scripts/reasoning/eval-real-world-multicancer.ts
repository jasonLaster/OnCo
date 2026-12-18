// npx tsx scripts/reasoning/eval-real-world-multicancer.ts [--case M1] [--verbose] [--strict] [--json]
import { recordEval } from "../evals/capture";
import { parseArgs } from "node:util";
import { axes, coreAxes, crossAxes, runMulticancerEval } from "../../src/lib/reasoning/eval-real-world-multicancer";

export function main(args: string[], print: (...values: string[]) => void = console.log): number {
  const { values } = parseArgs({ args, options: {
    case: { type: "string" }, verbose: { type: "boolean" }, strict: { type: "boolean" }, json: { type: "boolean" },
  } });
  const report = runMulticancerEval(values.case);
  const percent = (n: number | null) => n === null ? "—" : (n * 100).toFixed(2) + "%";
  const row = (label: string, ...values: string[]) => print(label.padEnd(32), ...values.map(x => x.padStart(9)));
  const failedGate = report.leaks.length || (values.strict && report.passed !== report.total);
  recordEval(report, !failedGate);
  if (values.json) {
    print(JSON.stringify(report, null, 2));
  } else {
    row("Multicancer", ...coreAxes, "core", ...crossAxes, "strict");
    for (const r of report.results) {
      row(r.id + " " + r.theme, ...coreAxes.map(a => percent(r.scores[a])), percent(r.score),
        ...crossAxes.map(a => r.checks[a].length ? r.checks[a].filter(c => c.passed).length + "/" + r.checks[a].length : "—"),
        r.passed ? "PASS" : "FAIL");
    }
    row("Overall", ...coreAxes.map(a => percent(report.scores[a])), percent(report.coreScore),
      ...crossAxes.map(a => percent(report.scores[a])), report.passed + "/" + report.total);
    print("Mean across scored axes", percent(report.score), " | Negative-control leaks", String(report.leaks.length));
    for (const r of report.results) {
      if (values.verbose) print("\n" + r.id, r.question);
      for (const a of axes) for (const c of r.checks[a]) {
        if (values.verbose || c.defect) print(r.id, a, c.passed ? "PASS" : c.defect ? "DEFECT" : "GAP", c.label, c.defect ?? c.gap ?? "");
      }
    }
  }
  return failedGate ? 1 : 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));
