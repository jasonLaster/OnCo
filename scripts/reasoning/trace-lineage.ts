/**
 * Trace any OnCo reasoning output down to its raw sources, or audit the lineage of all of them.
 *
 *   npx tsx scripts/reasoning/trace-lineage.ts --claim <id>
 *   npx tsx scripts/reasoning/trace-lineage.ts --option <modelId>:<optionId>
 *   npx tsx scripts/reasoning/trace-lineage.ts --card <toolId>:<cardId>
 *   npx tsx scripts/reasoning/trace-lineage.ts --input <id>
 *   npx tsx scripts/reasoning/trace-lineage.ts --figure <claimId>:<number>
 *   npx tsx scripts/reasoning/trace-lineage.ts --audit           completeness report; exits 1 on any broken hop
 *
 * Add --json for the bounded JSON of a trace (serializeLineage), or the full audit object with --audit.
 * The engine is src/lib/reasoning/lineage.ts.
 */
import { recordEval } from "../evals/capture";
import { argumentGraph, decisionModels } from "../../src/data/reasoning";
import { REGULATORY_RECORDS } from "../../src/data/reasoning/regulatory";
import { DECISION_TOOLS } from "../../src/lib/decision-tools";
import { auditLineage, buildLineageContext, serializeLineage, traceLineage, type LineageNode, type LineageTarget } from "../../src/lib/reasoning/lineage";
import { lineageCorpus } from "../../src/lib/reasoning/lineage-export";

const args = process.argv.slice(2);
const json = args.includes("--json");
const arg = (flag: string) => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : undefined; };
const pair = (v: string, flag: string): [string, string] => {
  const i = v.lastIndexOf(":");
  if (i <= 0) { console.error(`${flag} takes <a>:<b>`); process.exit(2); }
  return [v.slice(0, i), v.slice(i + 1)];
};

const g = argumentGraph();
const corpus = lineageCorpus();

function line(n: LineageNode): string {
  const d = n.data;
  switch (d.kind) {
    case "tool-card": return `CARD ${d.toolId}#${d.cardId} "${d.title}"${d.compiled ? ` (compiled from ${d.model})` : ""}`;
    case "decision-model": return `MODEL ${d.modelId}: ${d.title}`;
    case "decision-option": return `OPTION ${d.modelId}/${d.optionId} "${d.label}"${d.requiresPrior.length ? ` needs ${d.requiresPrior.join(",")}` : ""}${d.conflictsWith.length ? ` conflicts ${d.conflictsWith.join(",")}` : ""}`;
    case "model-input": return `INPUT ${d.inputId} [${d.verdict}] ${d.label} = ${d.values.join(", ")}`;
    case "figure": return `FIGURE ${d.number} in ${d.claimId}${d.verbatim ? " (verbatim)" : ""}`;
    case "claim": return `CLAIM ${d.claimId} <${d.role}> [${d.tier}${d.downgrades.length ? `; ${d.downgrades.map(x => `${x.domain} -${x.steps}`).join(", ")}` : ""}] ${d.statement}`;
    case "claim-ref": return `CLAIM ${d.claimId} <${d.role}> (${d.reason === "cycle" ? "cycle" : "see above"})`;
    case "assumption": return `ASSUMPTION ${d.claimId}/${d.assumptionId} [${d.assumptionKind}, ${d.status}] carries ${d.carries} from ${d.from.join(",")} across ${d.bridges.join(",")}; fails to ${d.failsTo}`;
    case "defeater": return `DEFEATER ${d.defeaterId} [${d.defeaterKind}, ${d.status}] ${d.statement}`;
    case "evidence-line": return `LINE ${d.direction} ${d.inference}${d.result ? ` ${d.result}` : " quote"}${d.endpoint ? ` | ${d.endpoint}` : ""}${d.timeOrigin ? ` from ${d.timeOrigin}` : ""}${d.superseded ? ` | superseded -> ${d.superseded.latest}` : ""}`;
    case "paper-result": return `RESULT ${d.resultId} ${d.figures.metric}${d.figures.value !== undefined ? ` ${d.figures.value}` : ""}${d.figures.ci ? ` (${d.figures.ci.lower}-${d.figures.ci.upper})` : ""}${d.figures.pValue !== undefined ? ` p=${d.figures.pValue}` : ""} | span: "${d.sourceSpan.text.replace(/\s+/g, " ").slice(0, 160)}"`;
    case "statement": return `STATEMENT ${d.statementId} sha256=${d.sha256.slice(0, 16)}… ${d.hashVerified ? "verified" : "UNVERIFIED"} ${d.sourceKind} | "${d.text.replace(/\s+/g, " ").slice(0, 120)}"`;
    case "cohort": return `COHORT ${d.cohortId}${d.n ? ` n=${d.n}` : ""}${d.parents.length ? ` in ${d.parents.join(",")}` : ""}`;
    case "paper": return `PAPER PMID ${d.pmid}${d.doi ? ` doi:${d.doi}` : ""}${d.journal ? ` ${d.journal}` : ""}${d.year ? ` ${d.year}` : ""} ${d.pubmedUrl}`;
    case "trial": return `TRIAL ${d.trialId}${d.registryId ? ` ${d.registryId}` : ""}${d.url ? ` ${d.url}` : ""}`;
    case "regulatory": return `REGULATORY ${d.authority} ${d.identifier} [${d.status}${d.effectiveDate ? ` ${d.effectiveDate}` : ""}] ${d.url}`;
    case "search": return `SEARCH ${d.registry} on ${d.on}: ${d.found} found | ${d.url}`;
    case "registry-trial": return `ONGOING ${d.nctId} ${d.url}`;
    case "judgment": return `${d.basis.toUpperCase()} ${d.note}`;
  }
}

function print(n: LineageNode, indent = "") {
  console.log(`${indent}${line(n)}`);
  for (const i of n.issues) console.log(`${indent}  ! ${i.severity} ${i.code}: ${i.detail}`);
  for (const c of n.children) print(c, `${indent}  `);
}

function audit() {
  const t0 = Date.now();
  const a = auditLineage(g, decisionModels, DECISION_TOOLS, corpus, { regulatory: REGULATORY_RECORDS });
  recordEval(a);
  process.exitCode = a.broken.length ? 1 : 0;
  if (json) { console.log(JSON.stringify(a, null, 2)); return; }
  const row = (label: string, x: { total: number; reachingPrimary: number; broken: number; pctReachingPrimary: number }, extra = "") =>
    console.log(`  ${label.padEnd(16)} ${String(x.reachingPrimary).padStart(4)}/${String(x.total).padEnd(4)} reach a raw source (${x.pctReachingPrimary}%)  broken: ${x.broken}${extra}`);
  console.log(`OnCo lineage audit: ${a.claims.total} claims, ${a.options.models} decision models, ${a.inputs.total} model inputs, ${a.toolCards.tools} tools (${a.toolCards.compiledTools} compiled)`);
  console.log("=".repeat(96));
  row("claims", a.claims);
  row("decision options", a.options, `  with a PMID/DOI/NCT/regulatory id: ${a.options.withRawIdentifiers} (${a.options.pctWithRawIdentifiers}%)${a.options.withoutRawIdentifier.length ? `; not: ${a.options.withoutRawIdentifier.join(", ")}` : ""}`);
  row("model inputs", { ...a.inputs, total: a.inputs.onClaims }, `  (on claims; plus ${a.inputs.judgment} judgment and ${a.inputs.unsourced} declared unsourced of ${a.inputs.total})`);
  row("tool cards", a.toolCards, `  coverage cards ${a.toolCards.gapCards}`);
  console.log(`  figures          ${a.figures.verbatim}/${a.figures.total} printed numbers found word for word in a span, quote or search (${a.figures.pctVerbatim}%); ${a.figures.structuredOnly} only in the structured record; ${a.figures.unverified} unverified`);
  console.log(`  statements       ${a.statements.hashVerified}/${a.statements.total} SHA-256 verified`);
  console.log(`  raw sources      ${a.primary.papers} papers, ${a.primary.trials} trials (${a.primary.trialsWithRegistryId} with a registry id), ${a.primary.regulatoryDocs} regulatory records, ${a.primary.searches} dated searches, ${a.primary.registryTrials} ongoing registered trials`);
  console.log(`  max depth        ${a.maxDepth}`);
  console.log(`  warnings         ${Object.entries(a.warnings).map(([k, v]) => `${k} ${v}`).join(", ") || "none"}`);
  console.log("-".repeat(96));
  if (a.broken.length) {
    console.log(`BROKEN: ${a.broken.length} hop(s)`);
    for (const b of a.broken.slice(0, 60)) console.log(`  [${b.code}] ${b.at}: ${b.detail}`);
  } else console.log("Lineage whole: 0 broken hops.");
  console.log(`(${((Date.now() - t0) / 1000).toFixed(1)}s)`);
}

if (args.includes("--audit")) audit();
else traceOne();

function traceOne() {

  let target: LineageTarget | undefined;
  if (arg("--claim")) target = { kind: "claim", claimId: arg("--claim")! };
  else if (arg("--input")) target = { kind: "model-input", inputId: arg("--input")! };
  else if (arg("--option")) { const [modelId, optionId] = pair(arg("--option")!, "--option"); target = { kind: "decision-option", modelId, optionId }; }
  else if (arg("--card")) { const [toolId, cardId] = pair(arg("--card")!, "--card"); target = { kind: "tool-card", toolId, cardId }; }
  else if (arg("--figure")) { const [claimId, number] = pair(arg("--figure")!, "--figure"); target = { kind: "figure", claimId, number }; }
  if (!target) { console.error("Give one of --claim, --option, --card, --input, --figure or --audit"); process.exit(2); }

  const context = buildLineageContext(g, { models: decisionModels, tools: DECISION_TOOLS, corpus, regulatory: REGULATORY_RECORDS });
  const trace = traceLineage(g, target, { context });
  if (json) console.log(JSON.stringify(serializeLineage(trace), null, 2));
  else {
    print(trace.root);
    const s = trace.summary;
    console.log("-".repeat(96));
    console.log(`${s.target}: ${s.nodes} nodes, depth ${s.maxDepth}, ${s.primaryPapers.length} papers, ${s.trials.length} trials, ${s.regulatoryDocs.length} regulatory records, ${s.statements.length} statements, ${s.openDefeaters.length} open defeaters, ${s.broken.length} broken`);
  }
  process.exitCode = trace.summary.broken.length ? 1 : 0;
}
