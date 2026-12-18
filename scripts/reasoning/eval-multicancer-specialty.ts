/** npx tsx scripts/reasoning/eval-multicancer-specialty.ts [--strict] [--json] */
import { recordEval } from "../evals/capture";
import { axes, failureKey, runSpecialtyEval } from "../../src/lib/reasoning/eval-multicancer-specialty";

const report = runSpecialtyEval();
const pct = (p: number) => (100 * p).toFixed(1) + "%";
const failedGate = report.overall.criticalSafetyMisses || report.overall.unexpectedFailures ||
    (process.argv.includes("--strict") && !report.strictPass);
recordEval(report, !failedGate);
if (process.argv.includes("--json")) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(report.provenance);
  console.log(report.overall.total, "question families across", report.groups.length, "groups and", report.modelCount + "/" + (report.modelCount + report.missingModels.length), "decision models.");
  if (report.missingModels.length) console.log("Uncovered decision models", report.missingModels.join(", "));
  console.log("Group | passed | pooled (95% interval) | equally weighted by specialty | specialties | knownGaps | unexpectedFailures | criticalSafetyMisses");
  for (const r of [...report.groups, { group: "All", ...report.overall }]) {
    console.log([r.group, r.passed + "/" + r.total, pct(r.pooled) + " (" + r.interval.map(pct).join("–") + ")",
      pct(r.equallyWeighted), r.specialties, r.knownGaps, r.unexpectedFailures, r.criticalSafetyMisses].join(" | "));
  }
  for (const axis of axes) {
    const checks = report.results.flatMap(r => r.checks.filter(c => c.axis === axis));
    console.log(axis, checks.filter(c => c.pass).length + "/" + checks.length, "checks");
  }
  console.log("Server/browser alert parity", report.parity.matched + "/" + report.parity.total, "option visits including negative controls");
  console.log("Stale or changed gaps", report.staleGaps.length);
  if (report.overall.criticalSafetyMisses) console.log("BLOCKED. No critical safety misses are allowed, including known gaps.");
  console.log("Failures are shown as check | expected | observed. Known gaps still score zero.");
  for (const r of report.results.filter(r => !r.passed)) {
    console.log(r.id, r.specialty, r.models.join(", "), r.critical ? "CRITICAL" : "", r.knownGap ?? "UNEXPECTED", r.question);
    for (const c of r.checks.filter(c => !c.pass)) console.log(c.critical ? "  CRITICAL" : "  ", c.axis, failureKey(c));
  }
  if (report.staleGaps.length) console.log("Stale or changed gap declarations", report.staleGaps);
}
if (failedGate) process.exitCode = 1;
