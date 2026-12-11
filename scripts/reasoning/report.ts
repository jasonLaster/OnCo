/**
 * Read an argument graph the way a reviewer would.
 *
 *   npx tsx scripts/reasoning/report.ts                 every claim: its lines, doubts and standing
 *   npx tsx scripts/reasoning/report.ts --inputs        the model-input table: one row per quantitative claim
 *   npx tsx scripts/reasoning/report.ts --impact <id>   what rests on a result: claims, defeaters, page cards, inputs, trials
 *   npx tsx scripts/reasoning/report.ts --stale         open defeaters, superseded cited cuts, and non-traceable inputs
 *   npx tsx scripts/reasoning/report.ts --decisions     structured decision models and their options' live standing
 *   npx tsx scripts/reasoning/report.ts --json          the same as data, for a modeller's own tools
 */
import { argumentGraph, decisionModels } from "../../src/data/reasoning";
import { evaluateDecision } from "../../src/lib/reasoning/decision";
import { describeSituation } from "../../src/lib/reasoning/situation";

const g = argumentGraph();
const args = process.argv.slice(2);

function estimateOf(resultId: string): string {
  const r = g.results.get(resultId)?.result as Record<string, unknown> | undefined;
  if (!r) return "?";
  if (r.kind === "relative-effect") {
    const ci = r.confidenceInterval as { lower: number; upper: number; levelPercent?: number } | undefined;
    return `${String(r.measure).replace("hazard-ratio", "HR")} ${r.estimate}${ci ? ` (${ci.levelPercent ?? "?"}% CI ${ci.lower}-${ci.upper})` : ""}`;
  }
  if (r.kind === "landmark-rate") {
    const lm = r.landmark as { value: number; unit: string } | string;
    const groups = (r.groups as { group: string; percent?: number | string; proportion?: number }[]).map(x => `${x.group}: ${x.percent ?? x.proportion}`).join("; ");
    return `${typeof lm === "string" ? lm : `${lm.value} ${lm.unit}`}: ${groups}`;
  }
  if (r.kind === "observed-proportion" || r.kind === "reported-percentage") {
    return (r.groups as { group: string; percent?: number; numerator?: number; denominator?: number }[])
      .map(x => `${x.group}: ${x.percent ?? `${x.numerator}/${x.denominator}`}`).join("; ");
  }
  return String(r.kind);
}

if (args[0] === "--impact") {
  console.log(JSON.stringify(g.impactOfResult(args[1]), null, 2));
} else if (args[0] === "--stale") {
  const openDefeaters = g.defeaters.filter(d => d.status === "open");
  const supersededCited = [...g.claims.values()].flatMap(c =>
    c.evidence.filter(l => l.result && g.supersededBy(l.result)).map(l => `${c.id} cites superseded ${l.result} -> ${g.supersededBy(l.result!)}`),
  );
  const weakInputs = g.inputs
    .map(i => ({ input: i, standing: g.inputStanding(i) }))
    .filter(({ standing }) => standing.verdict !== "traceable" && standing.verdict !== "judgment");
  console.log(`Open defeaters (${openDefeaters.length}):`);
  for (const d of openDefeaters) console.log(`  [${d.kind}] ${d.id}: ${d.statement}`);
  console.log(`\nSuperseded results still cited (${supersededCited.length}):`);
  for (const s of supersededCited) console.log(`  ${s}`);
  console.log(`\nContested, unsourced, or mismatched inputs (${weakInputs.length}):`);
  for (const { input, standing } of weakInputs) console.log(`  ${standing.verdict.padEnd(15)} ${input.use} :: ${input.id}`);
} else if (args[0] === "--decisions") {
  for (const m of decisionModels) {
    console.log(`\n## ${m.id}: ${m.title}\n  situation: ${describeSituation(m.situation)}`);
    for (const opt of evaluateDecision(g, m, m.situation)) {
      const f = opt.argumentsFor.length, a = opt.argumentsAgainst.length, u = opt.uncertainties.length;
      console.log(`  - ${opt.label} (${opt.applies ? "applies broadly" : "subgroup-restricted"}): ${f} for, ${a} against, ${u} uncertainties${opt.openDefeaters.length ? `, open defeaters: ${opt.openDefeaters.join(", ")}` : ""}`);
    }
  }
} else if (args[0] === "--inputs" || args[0] === "--json") {
  const rows = [...g.claims.values()].filter(c => ["effect", "prognosis", "rate", "safety", "translation"].includes(c.kind)).map(c => {
    const s = g.standing(c.id);
    const doubts = g.doubts(c);
    return {
      claim: c.id,
      kind: c.kind,
      statement: c.statement,
      situation: describeSituation(c.situation),
      outcome: c.outcome,
      lines: c.evidence.map(l => ({
        result: l.result ?? l.quote?.label,
        direction: l.direction,
        inference: l.inference,
        estimate: l.result ? estimateOf(l.result) : undefined,
        gaps: l.result ? g.lineGaps(c, l).map(x => `${x.key} (${x.detail})`) : [],
      })),
      premises: c.premises,
      independentCohorts: s.independentCohorts,
      doubts: { ...s.own, inherited: s.inherited.identified, inheritedOpen: s.inherited.open },
      openDoubts: doubts.filter(d => d.status === "open").map(d => d.statement),
      defeaters: g.defeatersOn(c.id).map(d => `${d.kind} [${d.status}]: ${d.statement}`),
    };
  });
  if (args[0] === "--json") console.log(JSON.stringify(rows, null, 2));
  else for (const r of rows) {
    console.log(`\n## ${r.claim} (${r.kind})\n${r.statement}\n  situation: ${r.situation}`);
    for (const l of r.lines) console.log(`  ${l.direction === "supports" ? "+" : "-"} [${l.inference}] ${l.result}: ${l.estimate ?? ""}${l.gaps.length ? `\n      gaps: ${l.gaps.join("; ")}` : ""}`);
    console.log(`  doubts ${r.doubts.identified} identified: ${r.doubts.resolved} resolved, ${r.doubts.residual} accepted, ${r.doubts.open} open; inherited ${r.doubts.inherited} (${r.doubts.inheritedOpen} open); independent cohorts ${r.independentCohorts}`);
    for (const d of r.defeaters) console.log(`  ! ${d}`);
  }
} else {
  let total = { identified: 0, resolved: 0, residual: 0, open: 0 };
  for (const c of g.claims.values()) {
    const s = g.standing(c.id);
    total = { identified: total.identified + s.own.identified, resolved: total.resolved + s.own.resolved, residual: total.residual + s.own.residual, open: total.open + s.own.open };
    console.log(`${c.id.padEnd(58)} ${c.kind.padEnd(11)} lines ${String(s.lines).padStart(2)}  cohorts ${s.independentCohorts}  doubts ${s.own.identified} (${s.own.resolved} resolved, ${s.own.residual} accepted, ${s.own.open} open)${s.assumption ? "  ASSUMPTION" : ""}`);
  }
  console.log(`\n${g.claims.size} claims, ${g.defeaters.length} stated defeaters; doubts ${total.identified}: ${total.resolved} resolved, ${total.residual} accepted, ${total.open} open`);
}
