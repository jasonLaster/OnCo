/**
 * npx tsx scripts/reasoning/eval-vignettes.ts [--verbose | --json] [--strict]
 * Known gaps count as failures. --strict also exits nonzero for those gaps.
 */
import { recordEval } from "../evals/capture";
import { namedSlices } from "../../src/data/reasoning";
import { runVignetteEval, vignetteCategories } from "../../src/lib/reasoning/eval-vignettes";

const results = runVignetteEval();
const checks = results.flatMap(r => r.checks);
const failures = checks.filter(c => !c.passed);
const parity = checks.filter(c => c.label.includes(" lite "));
const models = new Set(results.flatMap(r => r.models));
const slices = namedSlices.filter(([, s]) => s.decisions.some(d => models.has(d.id)));
function score(rows: { passed: boolean }[]) {
  const passed = rows.filter(r => r.passed).length;
  return { passed, failed: rows.length - passed, total: rows.length };
}
const categories = Object.keys(vignetteCategories).map(category => {
  const cases = results.filter(r => r.category === category);
  return { category, cases: score(cases), assertions: score(cases.flatMap(r => r.checks)) };
});
const summary = { slices: slices.length, models: models.size, cases: score(results), assertions: score(checks), parity: score(parity) };
const fraction = (s: ReturnType<typeof score>) => `${s.passed}/${s.total}`;
const failedGate = failures.some(c => !c.gap) || (failures.length && process.argv.includes("--strict"));
recordEval({ summary, categories, results }, !failedGate);
if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ summary, categories, results }, null, 2));
} else {
  console.log(`OnCo clinical vignettes — ${summary.slices} slices, ${summary.models} models`);
  console.log("Category          Cases    Failed    Assertions    Failed");
  for (const row of [...categories, { ...summary, category: "Overall" }]) {
    console.log(row.category.padEnd(17), fraction(row.cases).padEnd(8), String(row.cases.failed).padEnd(9),
      fraction(row.assertions).padEnd(13), row.assertions.failed);
  }
  console.log(`Strict case pass rate ${(100 * summary.cases.passed / results.length).toFixed(2)}% · full/Lite agreement ${fraction(summary.parity)}`);
  const verbose = process.argv.includes("--verbose");
  for (const r of results) {
    if (!verbose && r.passed) continue;
    console.log(`\n[${r.passed ? "PASS" : "FAIL"}] ${r.id} — ${r.question}`);
    const grouped = new Map<string, string[]>();
    for (const c of r.checks) {
      if (!verbose && c.passed) continue;
      const message = c.passed ? `PASS ${c.actual}` : `${c.gap ?? "NEW FAILURE"} · expected ${c.expected}, got ${c.actual}`;
      if (!grouped.has(message)) grouped.set(message, []);
      grouped.get(message)!.push(c.label);
    }
    for (const [message, labels] of grouped) console.log(`  ${message}\n    ${labels.join(", ")}`);
  }
}
if (failedGate) process.exitCode = 1;
