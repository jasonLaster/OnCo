/**
 * How much of each paper's content OnCo has extracted into the argument graph, and where the next backfill should go.
 *
 *   npx tsx scripts/reasoning/ingestion-audit.ts --coverage [--paper 34914339] --json
 *   npx tsx scripts/reasoning/ingestion-audit.ts --summary
 *   npx tsx scripts/reasoning/ingestion-audit.ts --top-backfill 30
 *   npx tsx scripts/reasoning/ingestion-audit.ts --candidates --json
 *   npx tsx scripts/reasoning/ingestion-audit.ts --slice metastatic-tnbc
 *   npx tsx scripts/reasoning/ingestion-audit.ts --scores-json > base.json  (once per wave, or save --paper ID --json)
 *   npx tsx scripts/reasoning/ingestion-audit.ts --paper 32101663 [--baseline-json base.json]
 *   npx tsx scripts/reasoning/ingestion-audit.ts --summary --json
 *
 * The score and checklist are defined in src/lib/reasoning/ingestion-yield.ts; the workflow that raises it is
 * docs/INGESTION-WORKFLOW.md.
 */
import { recordEval } from "../evals/capture";
import { assertLocalCorpusScriptAllowed } from "../local-worker-guard";
import { readFileSync } from "node:fs";
import { compareYield, yieldChange } from "./yield-baseline";
import protocol from "../../docs/ingestion/cohort-pilot.json";
import type { PaperYield, YieldReport } from "../../src/lib/reasoning/ingestion-yield";

const short = (s: string | undefined, n: number) => (s ?? "").replace(/\s+/g, " ").slice(0, n);
const row = (p: PaperYield) =>
  `${String(p.score).padStart(5)}  ${p.pmid.padEnd(9)} ext ${String(p.extraction).padStart(5)} wire ${String(p.wiring).padStart(5)}  ` +
  `res ${String(p.resultsCount).padStart(3)} id ${String(p.citableCount).padStart(3)} bound ${String(p.boundCount).padStart(3)} cited ${String(p.citedInClaimsCount).padStart(3)}  ` +
  `impact ${String(p.impact).padStart(4)}  ${short(p.name ?? p.trials.join(","), 70)}`;

function paperDetail(p: PaperYield): string {
  const lines = [row(p), `  trials: ${p.trials.join(", ") || "-"}   slices: ${p.slices.join(", ") || "-"}   type: ${p.paperType ?? "unknown"}   backfill value: ${p.backfillValue}`];
  for (const i of p.items) {
    lines.push(`  ${i.applicable ? `${(i.score * 100).toFixed(0).padStart(3)}%` : " n/a"}  ${i.id.padEnd(13)} ${i.picks.slice(0, 2).join(", ")}${i.missing.length ? `   <- ${i.missing.join("; ")}` : ""}`);
  }
  return lines.join("\n");
}

function summary(r: YieldReport): string {
  const out: string[] = [];
  const total = r.papers.reduce((n, p) => n + p.resultsCount, 0);
  out.push(`Extraction yield: ${r.papers.length} papers with extracted results, ${total} results`);
  out.push(`  corpus score        ${r.corpusScore}/100  (mean over every paper with results)`);
  out.push(`  claim-cited score   ${r.citedScore}/100  (mean over papers an argument slice cites)`);
  out.push(`  trial papers with no extracted result at all: ${r.unextractedTrialPapers.length}`);
  out.push("", "Checklist coverage (mean score where the item applies):");
  for (const i of r.itemCoverage) out.push(`  ${String(i.mean).padStart(5)}  ${i.id.padEnd(13)} ${String(i.applicable).padStart(4)} papers   ${i.label}`);
  out.push("", "Unbound result debt:");
  out.push(`  ${r.debt.noId} clinical results carry no id (cannot be cited)`);
  out.push(`  ${r.debt.idNotBound} results have an id but no typed binding`);
  out.push(`  ${r.debt.boundNotCited} bound results are cited by no claim`);
  out.push(`  ${r.debt.coreUnwired} load-bearing results (the checklist's picks) lack an id, a binding or a citation`);
  out.push("", "By argument slice (lowest yield first):");
  for (const s of r.bySlice) out.push(`  ${String(s.score).padStart(5)}  ${s.slice.padEnd(26)} ${s.papers} papers`);
  return out.join("\n");
}

async function main() {
  const args = process.argv.slice(2);
  const flag = (name: string) => args.includes(name);
  const value = (name: string): string | undefined => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
  const json = flag("--json");
  const baseline = value("--baseline-json");
  if (flag("--baseline-json") && (!baseline || baseline.startsWith("--") || !/^\d+$/.test(value("--paper") ?? "") || flag("--coverage") || flag("--scores-json"))) {
    throw Error("Use --paper PMID --baseline-json FILE with a saved --scores-json or --paper PMID --json audit");
  }
  assertLocalCorpusScriptAllowed("tsx scripts/reasoning/ingestion-audit.ts");

  const [
    { argumentData, argumentGraph },
    { siteEnrolmentEnvelopes },
    { ArgumentGraph },
    { coverage, lookupLevels },
    { corpusYieldInputs },
    { auditYield, ingestionCandidates, topBackfill },
  ] = await Promise.all([
    import("../../src/data/reasoning"),
    import("../../src/lib/convex-site"),
    import("../../src/lib/reasoning/argument"),
    import("../../src/lib/reasoning/cohort-depth"),
    import("../../src/lib/reasoning/ingestion-corpus"),
    import("../../src/lib/reasoning/ingestion-yield"),
  ]);
  const pilotPublications = siteEnrolmentEnvelopes()
    .filter(e => e.wave === "cohort-pilot")
    .map(e => e.payload as import("../../src/lib/reasoning/cohort-depth").Publication);

  const inputs = corpusYieldInputs();
  const report = auditYield(inputs);

  if (flag("--scores-json")) {
    recordEval({ scores: Object.fromEntries(report.papers.map(p => [p.pmid, p.score])) });
    console.log(JSON.stringify({ scores: Object.fromEntries(report.papers.map(p => [p.pmid, p.score])) }));
  } else if (flag("--coverage")) {
    const original = argumentGraph();
    const shadow = new ArgumentGraph(argumentData, original.results, { cancerParents: original.cancerParents, publications: pilotPublications });
    const selected = value("--paper");
    const levels = value("--levels")?.split(",");
    const analysis = value("--analysis");
    if (levels && (!selected || !analysis)) throw Error("--levels requires --paper and --analysis");
    const papers = (selected ? [selected] : protocol.development).map(pmid => {
      const publication = pilotPublications.find(p => p.pmid === pmid);
      const legacy = report.papers.find(p => p.pmid === pmid);
      const links = [...shadow.analysisLinks.keys()].filter(id => original.results.get(id)?.pmid === pmid).map(result => ({
        result, before: original.interactionTestsFor(result), after: shadow.interactionTestsFor(result),
      }));
      const affected = [...original.claims.values()].filter(c => c.evidence.some(e => links.some(l => l.result === e.result)));
      const grades = affected.map(c => ({ claim: c.id, before: original.gradeClaim(c.id), after: shadow.gradeClaim(c.id) }));
      const status = publication ? "scoped" : pmid === "41111043" ? "no-public-full-text-in-pilot" : "not-inventoried";
      const match = levels && analysis && publication ? lookupLevels(publication, analysis, levels) : undefined;
      const describe = (rows: NonNullable<typeof match>["direct"]) => rows.map(r => ({
        levels: r.levels, regions: r.regions, result: original.results.get(r.result!)?.result,
        tests: shadow.interactionTestsFor(r.result!), denominators: r.denominators,
      }));
      const query = match && { ...match, direct: describe(match.direct), marginal: describe(match.marginal) };
      return { pmid, status, query, legacyScore: legacy?.score ?? null, legacySubgroup: legacy?.items.find(i => i.id === "subgroup")?.score ?? null,
        coverage: publication ? coverage(publication) : null, links,
        claimsReviewed: grades.length, changedGrades: grades.filter(g => JSON.stringify(g.before) !== JSON.stringify(g.after)) };
    });
    recordEval({ coverage: papers.map(p => ({ pmid: p.pmid, status: p.status, legacyScore: p.legacyScore,
      claimsReviewed: p.claimsReviewed, changedGrades: p.changedGrades.length, coverage: p.coverage })) });
    console.log(JSON.stringify(papers, null, json ? undefined : 2));
  } else if (value("--paper")) {
    const pmid = value("--paper")!;
    const p = report.papers.find(x => x.pmid === pmid);
    const change = baseline ? compareYield(pmid, p?.score, JSON.parse(readFileSync(baseline, "utf8"))) : undefined;
    recordEval(p ? { ...p, ...change } : { pmid, extracted: false, ...change });
    const suffix = change ? "\n" + yieldChange(change) : "";
    if (!p) {
      const miss = inputs.papers.find(x => x.pmid === pmid);
      const msg = miss ? `PMID ${pmid} is in the corpus (${miss.id}) with NO extracted results: extract it from scratch.` : `PMID ${pmid} is not in paper-results: new paper (check the corpus with npm run dedupe first).`;
      console.log(json ? JSON.stringify({ pmid, extracted: false, note: msg, ...change }) : msg + suffix);
    } else console.log(json ? JSON.stringify({ ...p, ...change }, null, 1) : paperDetail(p) + suffix);
  } else if (value("--slice")) {
    const s = report.bySlice.find(x => x.slice === value("--slice"));
    const ps = report.papers.filter(p => p.slices.includes(value("--slice")!)).sort((a, b) => a.score - b.score);
    if (!s) { console.error(`unknown slice ${value("--slice")}; known: ${report.bySlice.map(x => x.slice).join(", ")}`); process.exit(2); }
    recordEval({ ...s, papers: ps });
    console.log(json ? JSON.stringify({ ...s, papers: ps }, null, 1) : [`${value("--slice")}: ${s.score}/100 over ${s.papers} papers`, ...ps.map(row)].join("\n"));
  } else if (flag("--candidates")) {
    const candidates = ingestionCandidates(inputs, report);
    recordEval({ candidates });
    console.log(json ? JSON.stringify(candidates) : candidates.map(p => p.pmid + "\t" + p.queue).join("\n"));
  } else if (value("--top-backfill")) {
    const top = topBackfill(report, Number(value("--top-backfill")) || 30);
    recordEval({ top });
    console.log(json ? JSON.stringify(top, null, 1) : [`Top ${top.length} under-extracted high-impact papers (impact x missing yield):`, ...top.map((p, i) => `${String(i + 1).padStart(2)}. value ${String(p.backfillValue).padStart(5)} ${row(p)}\n      ${p.gaps.slice(0, 3).join(" | ")}`)].join("\n"));
  } else {
    recordEval({ corpusScore: report.corpusScore, citedScore: report.citedScore, papers: report.papers.length,
      results: report.papers.reduce((n, p) => n + p.resultsCount, 0), debt: report.debt, bySlice: report.bySlice,
      itemCoverage: report.itemCoverage, unextractedTrialPapers: report.unextractedTrialPapers.length });
    console.log(json ? JSON.stringify({ corpusScore: report.corpusScore, citedScore: report.citedScore, papers: report.papers.length, debt: report.debt, bySlice: report.bySlice, itemCoverage: report.itemCoverage, unextractedTrialPapers: report.unextractedTrialPapers.length }, null, 1) : summary(report));
  }
}

main().catch(e => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
