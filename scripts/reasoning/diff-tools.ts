/**
 * Eval v3 probe 11, `decide-vs-model-differential`: run every decision tool's `decide()` against the decision model
 * for the same patient, over every answer vector, and print where they disagree.
 *
 *   npx tsx scripts/reasoning/diff-tools.ts                 human-readable summary with a witness per mismatch
 *   npx tsx scripts/reasoning/diff-tools.ts --json          machine-readable JSON
 *   npx tsx scripts/reasoning/diff-tools.ts --tool <id>     one tool
 *   npx tsx scripts/reasoning/diff-tools.ts --assumptions   also print what each adapter fixes that the tool does not ask
 *   npx tsx scripts/reasoning/diff-tools.ts --check         exit 1 when any mismatch is found (a report, not a gate, by default)
 *
 * A mismatch is a disagreement, not a verdict: whether the tool or the model is wrong is read from the cited source.
 */
import { recordEval } from "../evals/capture";
import { argumentGraph } from "../../src/data/reasoning";
import { MISMATCH_KINDS, TOOL_ADAPTERS, diffAllDecisionTools, diffDecisionTool, type AllToolsReport, type ToolDiffReport, type ToolMismatch } from "../../src/lib/reasoning/tool-differential";

const args = process.argv.slice(2);
const flag = (f: string) => args.includes(f);
const only = args.includes("--tool") ? args[args.indexOf("--tool") + 1] : undefined;

const graph = argumentGraph();
const all: AllToolsReport = only
  ? (() => {
    const t = diffDecisionTool(graph, only);
    return { tools: [t], vectors: t.vectors, vectorsWithMismatch: t.vectorsWithMismatch, byKind: t.byKind, raw: t.raw, mismatches: MISMATCH_KINDS.reduce((n, k) => n + t.byKind[k], 0), unadapted: [] };
  })()
  : diffAllDecisionTools(graph);

recordEval(all, flag("--check") ? !all.mismatches : undefined);
if (flag("--json")) {
  console.log(JSON.stringify(all, null, 2));
} else {
  const fmt = (o: Record<string, string>) => Object.entries(o).map(([k, v]) => `${k}=${v}`).join(" ");
  const trig = (m: ToolMismatch) => Object.entries(m.trigger).map(([k, v]) => `${k}∈{${v.join(",")}}`).join(" ");
  const line = (m: ToolMismatch) => [
    `    [${m.kind}] card ${m.cardId} -> ${m.optionId}  (${m.count}/${m.vectors} vectors)`,
    ...m.witnesses.map((w, i) => `        witness ${i + 1}${w.blocking.length ? ` [${w.blocking.join(", ")}]` : ""} (${w.count}): ${fmt(w.answers)}`),
    `        values seen: ${trig(m) || "(every value)"}`,
    `        model: ${m.detail}${m.missingDimensions.length ? `  [would be decided by: ${m.missingDimensions.join(", ")}]` : ""}`,
  ].join("\n");
  const head = (r: ToolDiffReport) => {
    const k = MISMATCH_KINDS.map(x => `${x.replace("shown-", "").replace("-as-eligible", "")}=${r.byKind[x]}`).join("  ");
    return `${r.toolId.padEnd(34)} ${String(r.vectors).padStart(4)} vectors  ${String(r.vectorsWithMismatch).padStart(4)} with mismatch  ${String(r.mismatches.length).padStart(2)} distinct  (${k})`;
  };
  console.log("OnCo decision-tool differential (Eval v3, probe 11: decide-vs-model-differential)");
  console.log("=".repeat(112));
  for (const r of all.tools) console.log(head(r));
  console.log("-".repeat(112));
  console.log(`TOTAL  ${all.tools.length} tools, ${all.vectors} answer vectors tested, ${all.vectorsWithMismatch} vector-level hits, ${all.mismatches} distinct mismatches`);
  for (const k of MISMATCH_KINDS) console.log(`  ${k.padEnd(32)} ${String(all.byKind[k]).padStart(3)} distinct   ${String(all.raw[k]).padStart(5)} instances`);
  if (all.unadapted.length) console.log(`\nTOOLS WITHOUT AN ADAPTER: ${all.unadapted.join(", ")}`);
  for (const r of all.tools) {
    console.log(`\n## ${r.toolId}  (model: ${r.modelIds.join(", ")})`);
    const c = r.coverage;
    console.log(`   coverage: ${c.cardsMapped}/${c.cards} cards and ${c.optionsMapped}/${c.options} options compared`);
    if (flag("--assumptions")) for (const a of TOOL_ADAPTERS[r.toolId]!.assumptions) console.log(`   assumes: ${a}`);
    if (!r.mismatches.length) console.log("   no mismatches");
    for (const m of r.mismatches) console.log(line(m));
  }
}
if (flag("--check") && all.mismatches > 0) process.exitCode = 1;
