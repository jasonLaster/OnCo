import { paperResults } from "@/data/paper-results";
import { argumentData, namedSlices } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import { isReasoningEligibleResult } from "@/lib/paper-result";
import { auditYield, type PaperMeta, type YieldInputs, type YieldReport } from "./ingestion-yield";

/** The yield auditor's inputs, read from the real corpus and the argument slices. */
export function corpusYieldInputs(): YieldInputs {
  const g = graph();
  const papers: PaperMeta[] = [];
  for (const p of g.kind("paper")) {
    const pmid = p.pmid ?? p.pubmedIndex?.pmid;
    if (!pmid) continue;
    const incoming = [...g.incoming(p.id).values()].reduce((n, xs) => n + xs.length, 0);
    const regs = [...(p.registrations ?? []).map(r => r.id), ...(p.pubmedIndex?.registrations ?? [])];
    papers.push({
      pmid, id: p.id, name: p.name, paperType: p.paperType, studyRole: p.studyRole, year: p.year,
      trials: p.trials ?? [], registrations: regs, degree: incoming, hasCaveats: (p.caveats?.length ?? 0) > 0,
    });
  }
  // Display-only `trust: "quoted"` rows are excluded from `argumentGraph()` (see `citableResults()` and
  // `quoted-results-guard.test.ts`), so they cannot carry argument-graph defeaters, bindings, or supersession edges.
  // Measure argument-graph yield over reasoning-eligible results only.
  const eligibleResults: YieldInputs["paperResults"] = {};
  for (const [pmid, rows] of Object.entries(paperResults)) {
    const eligible = rows.filter(isReasoningEligibleResult);
    if (eligible.length > 0) eligibleResults[pmid] = eligible;
  }
  return {
    paperResults: eligibleResults,
    papers,
    claims: argumentData.claims,
    bindings: argumentData.bindings,
    defeaters: argumentData.defeaters,
    cohorts: argumentData.cohorts,
    slices: namedSlices.map(([slice, s]) => ({ slice, claims: s.claims as never })),
  };
}

export function corpusYieldReport(): YieldReport {
  return auditYield(corpusYieldInputs());
}
