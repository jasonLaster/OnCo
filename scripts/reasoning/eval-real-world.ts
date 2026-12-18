// npx tsx scripts/reasoning/eval-real-world.ts [--json] [--verbose] [--strict]
import { recordEval } from "../evals/capture";
import { axes, runRealWorldEval } from "../../src/lib/reasoning/eval-real-world";

const report = runRealWorldEval();
const percent = (n: number) => (100 * n).toFixed(2) + "%";
const row = (name: string, item: Pick<typeof report, "scores" | "score">) =>
  console.log(name.padEnd(32), ...[...axes.map(a => item.scores[a]), item.score].map(n => percent(n).padStart(9)));

const failedGate = report.newDefects.length || (process.argv.includes("--strict") && report.passed !== report.total);
recordEval(report, !failedGate);
if (process.argv.includes("--json")) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log("Real-world questions".padEnd(32), ...[...axes, "mean"].map(a => a.padStart(9)));
  for (const r of report.results) row(r.id + " " + r.theme, r);
  row("Overall", report);
  console.log("Strict cases " + report.passed + "/" + report.total + " (" + percent(report.strictPassRate) + ")");
  for (const d of report.defects) console.log(report.newDefects.includes(d) ? "NEW DEFECT" : "KNOWN DEFECT", d);
  if (process.argv.includes("--verbose")) {
    for (const r of report.results) {
      console.log("\n" + r.id, r.question);
      for (const axis of axes) for (const c of r.checks[axis]) {
        console.log(" ", axis, c.passed ? "PASS" : c.defect ? "DEFECT" : "GAP", c.label, c.defect ?? c.gap ?? "");
      }
    }
  }
}
if (failedGate) process.exitCode = 1;
