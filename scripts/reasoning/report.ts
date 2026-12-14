/**
 * Read an argument graph the way a reviewer would.
 *
 *   npx tsx scripts/reasoning/report.ts                 every claim: its lines, doubts and standing
 *   npx tsx scripts/reasoning/report.ts --inputs        the model-input table: one row per quantitative claim
 *   npx tsx scripts/reasoning/report.ts --impact <id>   what rests on a result: claims, defeaters, page cards, inputs, trials
 *   npx tsx scripts/reasoning/report.ts --stale         open defeaters, superseded cited cuts, and non-traceable inputs
 *   npx tsx scripts/reasoning/report.ts --decisions     structured decision models and their options' live standing
 *   npx tsx scripts/reasoning/report.ts --grade [prefix]  GRADE-style certainty tier per claim, with its downgrade ledger
 *   npx tsx scripts/reasoning/report.ts --freshness     corpus trial records that print a superseded cut or omit the latest cut's paper
 *   npx tsx scripts/reasoning/report.ts --supersession  every supersedes chain: cycles, branches, cohort mismatches, unnoted citations
 *   npx tsx scripts/reasoning/report.ts --cite-closure  uncited same-trial strata whose interval includes no effect, under a positive claim
 *   npx tsx scripts/reasoning/report.ts --coverage      cells of a claim's people that no supporting line measured, read jointly
 *   npx tsx scripts/reasoning/report.ts --stale-notes   applicability notes that name neither a live gap nor a live doubt
 *   npx tsx scripts/reasoning/report.ts --covariates <c1,c2,...>  claims whose estimates cannot be combined as they stand
 *   npx tsx scripts/reasoning/report.ts --json          the same as data, for a modeller's own tools
 */
import { argumentGraph, decisionModels } from "../../src/data/reasoning";
import { effectTimeText } from "../../src/lib/effect-time";
import { graph } from "../../src/lib/graph";
import { cancerParentsFrom } from "../../src/lib/reasoning/argument";
import { evaluateDecision } from "../../src/lib/reasoning/decision";
import { describeSituation } from "../../src/lib/reasoning/situation";

const g = argumentGraph().setCancerParents(cancerParentsFrom(graph().kind("cancer")));
const args = process.argv.slice(2);

function estimateOf(resultId: string): string {
  const r = g.results.get(resultId)?.result as Record<string, unknown> | undefined;
  if (!r) return "?";
  if (r.kind === "relative-effect") {
    const ci = r.confidenceInterval as { lower: number; upper: number; levelPercent?: number } | undefined;
    const when = effectTimeText(r);
    return `${String(r.measure).replace("hazard-ratio", "HR")}${when ? ` ${when}` : ""} ${r.estimate}${ci ? ` (${ci.levelPercent ?? "?"}% CI ${ci.lower}-${ci.upper})` : ""}`;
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
} else if (args[0] === "--grade") {
  const prefix = args[1] ?? "";
  const tally: Record<string, number> = {};
  for (const c of g.claims.values()) {
    if (!c.id.startsWith(prefix)) continue;
    const gr = g.gradeClaim(c.id);
    tally[gr.tier] = (tally[gr.tier] ?? 0) + 1;
    console.log(`\n${c.id}: ${gr.tier.toUpperCase()} (started ${gr.start}, ${gr.basis}; ${gr.independentCohorts} independent cohort(s))`);
    for (const e of gr.ledger) console.log(`  ${e.steps ? `-${e.steps}` : "  "} ${e.domain.padEnd(13)} ${e.reason}${e.status ? ` [${e.status}]` : ""}`);
  }
  console.log(`\n${Object.entries(tally).map(([k, v]) => `${v} ${k}`).join(", ")}`);
} else if (args[0] === "--freshness") {
  const rows = g.auditTrialFreshness(graph());
  for (const r of rows) console.log(`${r.status.padEnd(18)} ${r.trial.padEnd(20)} ${r.latest}${r.latestPaper ? ` [${r.latestPaper}]` : ""}: ${r.detail}`);
  const count = (s: string) => rows.filter(r => r.status === s).length;
  console.log(`\n${rows.length} finding(s) across ${new Set(rows.map(r => r.trial)).size} trial records: ${count("stale-figures")} print a superseded figure, ${count("missing-head-paper")} omit the latest cut's paper`);
} else if (args[0] === "--supersession") {
  const a = g.auditSupersession();
  console.log(`${a.edges} supersedes edge(s), ${a.heads.length} chain head(s)`);
  for (const c of a.cycles) console.log(`  CYCLE    ${c.join(" -> ")}`);
  for (const b of a.branches) console.log(`  BRANCH   ${b.earlier} <- ${b.later.join(", ")}`);
  for (const m of a.cohortMismatches) console.log(`  COHORT   ${m.earlier} -> ${m.later}: ${m.detail}`);
  for (const u of a.unnotedCitations) console.log(`  UNNOTED  ${u.claim} cites ${u.result} (latest ${u.head}) with no superseded note`);
  for (const x of g.auditCrossTrialFreshness()) console.log(`  CROSS    ${x.claim} weighs ${x.result} (latest ${x.head}) across ${x.trials.join(", ")}`);
} else if (args[0] === "--cite-closure") {
  const rows = g.citeClosure();
  for (const r of rows) console.log(`${r.claim}\n  cites ${r.cited}; uncited ${r.stratum} (${r.interval.lower}-${r.interval.upper})`);
  console.log(`\n${rows.length} uncited stratum/strata under ${new Set(rows.map(r => r.claim)).size} positive claim(s)`);
} else if (args[0] === "--coverage") {
  let n = 0;
  for (const c of g.claims.values()) {
    const cells = g.coverageGaps(c);
    if (!cells.length) continue;
    n++;
    console.log(`${c.id}: ${cells.length} unmeasured cell(s)`);
    for (const cell of cells.slice(0, 8)) console.log(`  ${Object.entries(cell).map(([k, v]) => `${k}=${v}`).join(", ")}`);
  }
  console.log(`\n${n} claim(s) with people no supporting line measured`);
} else if (args[0] === "--stale-notes") {
  const rows = g.staleNotes();
  for (const r of rows) console.log(`${r.claim.padEnd(58)} ${r.line} :: ${r.key}`);
  console.log(`\n${rows.length} stale note(s) across ${new Set(rows.map(r => r.claim)).size} claim(s)`);
} else if (args[0] === "--covariates") {
  const ids = (args[1] ?? "").split(",").filter(Boolean);
  if (ids.length < 2) { console.error("usage: --covariates <claim1,claim2,...>"); process.exit(1); }
  const { profiles, overlaps } = g.covariateOverlaps(ids);
  for (const p of profiles) {
    console.log(`${p.claim}: about ${p.factors.join(", ") || "no named factor"}`);
    for (const a of p.adjustedFor) console.log(`  ${a.result} adjusts for ${a.concepts.join(", ")}`);
  }
  console.log("");
  for (const o of overlaps) console.log(`${o.kind === "double-count" ? "DOUBLE-COUNT" : "shared      "} ${o.claims.join(" + ")}: ${o.detail}`);
  if (!overlaps.length) console.log("no overlapping covariates");
} else if (args[0] === "--decisions") {
  for (const m of decisionModels) {
    console.log(`\n## ${m.id}: ${m.title}\n  situation: ${describeSituation(m.situation)}`);
    for (const opt of evaluateDecision(g, m, m.situation)) {
      const f = opt.argumentsFor.length, a = opt.argumentsAgainst.length, u = opt.uncertainties.length;
      const standing = opt.eligibility === "undetermined" ? `undetermined: needs ${opt.missingDimensions.join(", ")}` : opt.applies ? "applies broadly" : "subgroup-restricted";
      console.log(`  - ${opt.label} (${standing}): ${f} for, ${a} against, ${u} uncertainties${opt.openDefeaters.length ? `, open defeaters: ${opt.openDefeaters.join(", ")}` : ""}`);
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
