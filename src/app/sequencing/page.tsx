import type { Metadata } from "next";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { interventionKey } from "@/lib/reasoning/intervention";
import { optionSituations } from "@/lib/reasoning/decision";
import { DIMENSION_NAMES, dimensionRelation } from "@/lib/reasoning/situation";
import { graph } from "@/lib/graph";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { sequencingIndex } from "@/lib/sequencing";
import { Container, GroupKicker, PageHeader } from "@/components/ui";
import { CancerIcon } from "@/components/CancerIcon";

export const metadata: Metadata = pageMeta({ title: "Lines of therapy", description: "For every cancer, the standard of care laid out by treatment line and biomarker subgroup, with guideline categories, evidence scores and the sequence and caution pairings that apply.", path: "/sequencing/" });

export default function SequencingIndexPage() {
  const idx = sequencingIndex().sort((a, b) => a.group.localeCompare(b.group) || a.name.localeCompare(b.name));
  const groups = [...new Set(idx.map((c) => c.group))];
  const rows = idx.reduce((n, c) => n + c.rows, 0);
  return (
    <>
      <PageHeader kicker={<GroupKicker id="map" />} title="Lines of therapy"
        lede={`${idx.length} cancers, ${rows} standard-of-care settings, each placed on a grid of treatment line against biomarker subgroup. The Navigator personalises one path; these tables show the whole map for a disease, with the sequence and caution pairings that say what should come before what.`} />
      <Container className="pb-16 space-y-10">
        <TreatmentModels />
        {groups.map((g) => (
          <section key={g}>
            <h2 className="kicker mb-3">{g[0].toUpperCase() + g.slice(1)}</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {idx.filter((c) => c.group === g).map((c) => (
                <Link key={c.id} href={`/sequencing/${c.id}/`} className="card block p-4">
                  <div className="flex items-start gap-3">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent"><CancerIcon cancerId={c.id} className="h-6 w-6" /></span>
                    <div className="min-w-0">
                      <div className="font-semibold leading-snug text-balance">{c.name}</div>
                      <div className="text-xs text-muted mt-1 tabular-nums">{c.rows} settings · {c.lines} lines · {c.subgroups} subgroups{c.pairings ? ` · ${c.pairings} sequence/caution pairings` : ""}</div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))}
        <section className="card p-5 text-sm max-w-3xl space-y-2">
          <h2 className="font-semibold text-base">How the grid is built</h2>
          <p>Each cancer&rsquo;s standard-of-care rows are parsed: the setting text is classified into a line (screening, early, locally advanced, first line, maintenance, second line, third line and beyond, special situations) and a biomarker subgroup (HER2, EGFR, KRAS G12C, MSI-H, BRCA, PD-L1 and so on, or &ldquo;all comers&rdquo;). NCCN and ESMO-MCBS chips come from the row&rsquo;s guideline mapping; the evidence score is the best <Link href="/evidence/" className="underline">evidence strength</Link> among the linked products and trials. Pairings of type &ldquo;sequence&rdquo; and &ldquo;caution&rdquo; that touch the cancer or its products are listed beneath the table.</p>
        </section>
      </Container>
    </>
  );
}

function TreatmentModels() {
  const g = argumentGraph();
  const corpus = graph();
  return (
    <section aria-labelledby="treatment-models" className="space-y-3">
      <h2 className="text-xl font-semibold" id="treatment-models">Structured treatment sequencing models</h2>
      <p className="max-w-3xl text-sm">
        Which options have researchers tested against each other? Open a model to see the pairs.
        Incomparable means the model has no matching head-to-head claim. Comparing results from separate trials cannot
        establish which treatment works better. We label a pair direct only when a randomised study compared the treatments and the model can identify both options unambiguously. Other matches are unconfirmed.
      </p>
      <p className="max-w-3xl text-sm text-muted">
        Numbers refer to the options in each list. A conflict marks alternatives the model excludes from the same plan.
        An earlier treatment may also be required. The lists cover different stages and groups, so check which apply with your care team.
      </p>
      <div className="card divide-y divide-border text-sm">
        {decisionModels.map(model => {
          const { options } = model;
          const { pairs } = g.compareOptions(model, model.situation);
          const index = (id: string) => options.findIndex(o => o.id === id);
          // A pair can match through an empty comparator, a reused drug in a different
          // setting or even a cross-trial argument. Require identifiable arms, compatible
          // settings and a randomized result before calling it a direct comparison.
          const arms = options.map(o => o.intervention.map(interventionKey).sort().join("+"));
          const unique = (i: number) => arms[i] && arms.indexOf(arms[i]) === arms.lastIndexOf(arms[i]);
          const comparisons = pairs.map(pair => {
            const a = index(pair.a), b = index(pair.b);
            const left = options[a], right = options[b];
            const conflict = left.conflictsWith.includes(right.id) || right.conflictsWith.includes(left.id);
            const compatible = pair.relation === "head-to-head" && optionSituations(left).some(x => optionSituations(right).some(y =>
              x.cancer === y.cancer && DIMENSION_NAMES.every(d => dimensionRelation(x, y, d) !== "differs")));
            const sources = pair.claims.flatMap(id => {
              const claim = g.claims.get(id)!;
              if (!compatible || !unique(a) || !unique(b)) return [];
              return claim.evidence.flatMap(line => {
                if (line.inference !== "randomized-comparison" || !line.result || !g.bindings.has(line.result) || g.supersededBy(line.result)) return [];
                if (g.lineGaps(claim, line).some(gap => ["intervention", "comparator", "regimen"].includes(gap.key))) return [];
                return [g.results.get(line.result)!.pmid];
              });
            });
            return { a, b, conflict, relation: pair.relation, pmid: sources[0] };
          });
          const direct = comparisons.filter(p => p.pmid).length;
          const incomparable = comparisons.filter(p => p.relation === "incomparable").length;
          return (
            <details key={model.id} className="p-4">
              <summary className="cursor-pointer font-medium">
                {model.title}
                <span className="block mt-1 text-muted font-normal tabular-nums">
                  {direct} direct randomised · {incomparable} incomparable · {pairs.length - direct - incomparable} unconfirmed
                </span>
              </summary>
              <ol className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {options.map((o, i) => {
                  const related = comparisons.filter(p => p.a === i || p.b === i);
                  const other = (p: typeof related[number]) => (p.a === i ? p.b : p.a) + 1;
                  const conflicts = related.filter(p => p.conflict).map(other);
                  const unmatched = related.filter(p => p.relation === "incomparable").map(other);
                  const unconfirmed = related.filter(p => p.relation === "head-to-head" && !p.pmid).map(other);
                  return (
                    <li key={o.id} className="rounded-lg border border-border p-3 space-y-1">
                      <strong>{i + 1}. {o.label}</strong>
                      {related.filter(p => p.pmid).map(p => (
                        <p key={other(p)}>Direct randomised comparison with {other(p)} · <a className="underline" href={`https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/`}>PubMed {p.pmid}</a></p>
                      ))}
                      {unmatched.length > 0 && <p className="text-muted">Incomparable with {unmatched.length === related.length ? "all other options" : unmatched.join(", ")}</p>}
                      {unconfirmed.length > 0 && <p className="text-muted">Unconfirmed match with {unconfirmed.join(", ")}</p>}
                      {conflicts.length > 0 && <p>Conflicts with {conflicts.join(", ")}</p>}
                      {o.requiresPrior.length > 0 && <p>Requires prior treatment with {o.requiresPrior.map(id => corpus.get(id)?.name ?? id).join(", ")}</p>}
                    </li>
                  );
                })}
              </ol>
            </details>
          );
        })}
      </div>
    </section>
  );
}
