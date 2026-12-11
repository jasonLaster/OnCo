import type { Metadata } from "next";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { GRADE_TIERS, type GradeTier } from "@/lib/reasoning/reasoner";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { routeFor } from "@/lib/schema";
import { Pictogram } from "@/components/Pictogram";
import { Container, GroupKicker, PageHeader } from "@/components/ui";
import { StaticTable } from "@/components/filters/StaticTable";
import { pageRows } from "@/lib/static-tables";
import { EVIDENCE_COLUMNS, EVIDENCE_TABLE, evidenceRanked, evidenceRows } from "@/lib/tables/evidence";

export const metadata: Metadata = pageMeta({ title: "Trials by strength of evidence", description: "Every trial ranked by evidence strength, with its primary endpoint drawn as people out of 100, and the scoring formula disclosed.", path: "/evidence/" });

export default function EvidencePage() {
  const ranked = evidenceRanked();
  const withOutcomes = ranked.filter((r) => r.t.outcomes.some((o) => o.arms.some((a) => a.value !== undefined)));
  // The page carries the first rows; the rest is /api/v1/tables/evidence.json (scripts/build-tables.ts), fetched on demand.
  const table = pageRows(EVIDENCE_TABLE, evidenceRows(ranked));
  return (
    <>
      <PageHeader kicker={<GroupKicker id="intel" />} title="Trials by strength of evidence"
        lede="Every trial in OnCo ranked by a disclosed evidence-strength score, with its primary endpoint drawn as people out of 100 or as median months. The score measures how much and what kind of evidence exists, not how large the benefit is." />
      <Container className="pb-16">
        <ClaimCertainty />
        <details className="card p-4 text-sm mb-8">
          <summary className="cursor-pointer font-medium">How the score is computed</summary>
          <ul className="mt-2 space-y-1 text-muted">
            <li>Phase: 3 → 30 · 2/3 → 22 · 2 → 15 · 1/2 → 8 · 1 → 4 · observational or platform → 10</li>
            <li>Size: 5 × log10 of the number of people in the scored endpoint analysis, rounded and capped at 20. If the analysis size is not recorded, the score uses trial enrolment.</li>
            <li>Primary endpoint: overall survival → 20 · time to progression or recurrence → 14 · surrogate (response, pCR, detection) → 8</li>
            <li>Result: positive → 15 · mixed → 6 · ongoing → 0 · negative or withdrawn → −20</li>
            <li>Replication: an independent or consistent confirming study → 10</li>
            <li>A linked product is approved → 5</li>
          </ul>
          <p className="mt-2 text-muted">Products score from their status tier, their best linked trial, and approvals; technologies and targets from their status and best linked product. Full code in <code>src/lib/evidence.ts</code>.</p>
        </details>

        <h2 className="text-lg font-semibold mb-3">Primary endpoints as pictures</h2>
        <div className="grid gap-3 lg:grid-cols-2 mb-10">
          {withOutcomes.slice(0, 12).map(({ t }) => {
            const o = t.outcomes.find((x) => x.primary && x.arms.some((a) => a.value !== undefined)) ?? t.outcomes.find((x) => x.arms.some((a) => a.value !== undefined))!;
            return <div key={t.id}><div className="text-sm mb-1"><Link href={routeFor(t)} className="font-medium hover:underline">{t.name}</Link><span className="text-muted"> · {t.setting.split(":")[0]}</span></div><Pictogram o={o} /></div>;
          })}
        </div>

        <h2 className="text-lg font-semibold mb-3">All trials by evidence strength</h2>
        <StaticTable rows={table.rows} more={table.more} columns={EVIDENCE_COLUMNS} noun="trials" url defaultSort={{ key: "rank", dir: 1 }} />
      </Container>
    </>
  );
}

const tierName: Record<GradeTier, string> = {
  high: "High", moderate: "Moderate", low: "Low", "very-low": "Very low", untested: "Untested",
};

// Keep the examples stable as the graph grows. The findings, papers and grades come from the graph.
const examples = [
  ["bcc-imi-fu", "Superficial basal cell carcinoma"],
  ["mnsclc-flaura2-pfs", "First treatment for advanced EGFR-mutated non-small-cell lung cancer"],
  ["ovarian-paola-os", "First-line maintenance for advanced ovarian cancer"],
  ["igbc-uk-dfs", "Incidental gallbladder cancer · observational study"],
] as const;

function ClaimCertainty() {
  const g = argumentGraph();
  const grades = Array.from(g.claims.keys(), id => g.gradeClaim(id));
  return (
    <section aria-labelledby="claim-certainty" className="mb-10 space-y-4">
      <h2 id="claim-certainty" className="text-xl font-semibold">GRADE-certainty claims from the argument graph</h2>
      <p className="max-w-3xl text-sm">
        How certain is a particular finding? OnCo applies the same GRADE-style rules to {grades.length} claims
        across {decisionModels.length} decision models. Each grade starts with the study design and accounts for limitations.
        Untested means there is no evidence grade for that statement. The trial score below uses a separate points formula.
      </p>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {([...GRADE_TIERS, "untested"] as const).map(tier => (
          <div key={tier} className="card p-3">
            <dt className="text-sm text-muted">{tierName[tier]}</dt>
            <dd className="text-xl font-semibold tabular-nums">{grades.filter(g => g.tier === tier).length}</dd>
          </div>
        ))}
      </dl>
      <div className="card overflow-x-auto">
        <table className="onco">
          <caption className="sr-only">Selected claims, their sources and reasons for each certainty grade</caption>
          <thead><tr><th scope="col">Finding in the study group</th><th scope="col">Certainty</th></tr></thead>
          <tbody>{examples.map(([id, setting]) => {
            const claim = g.claims.get(id)!;
            const grade = g.gradeClaim(id);
            const pmids = new Set(claim.evidence.flatMap(l => l.result ? [g.results.get(l.result)!.pmid] : []));
            return (
              <tr key={id}>
                <td>
                  <strong>{setting}</strong>
                  <p className="mt-1">{claim.statement}</p>
                  {Array.from(pmids, pmid => <a key={pmid} className="mr-2 underline" href={`https://pubmed.ncbi.nlm.nih.gov/${pmid}/`}>PubMed {pmid}</a>)}
                </td>
                <td className="align-top sm:w-2/5">
                  <strong>{tierName[grade.tier]}</strong>
                  <details className="mt-1">
                    <summary className="cursor-pointer underline">Why this grade?<span className="sr-only"> {setting}</span></summary>
                    <p className="mt-2">Starting grade · {tierName[grade.start]}</p>
                    <ol className="mt-2 space-y-2 [overflow-wrap:anywhere]">
                      {grade.ledger.map((entry, i) => (
                        <li key={i}>
                          {entry.steps > 0 && <strong>−{entry.steps} {entry.domain.replaceAll("-", " ")} · </strong>}
                          {entry.reason}
                        </li>
                      ))}
                    </ol>
                  </details>
                </td>
              </tr>
            );
          })}</tbody>
        </table>
      </div>
      <p className="text-sm text-muted">These findings describe groups. A grade alone cannot tell how much a treatment might help one person.</p>
    </section>
  );
}
