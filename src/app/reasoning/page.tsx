import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { Container, GroupKicker, PageHeader } from "@/components/ui";
import { ReasoningWorkbench } from "@/components/ReasoningWorkbench";
import { API_TIERS, buildReasoningApi, REASONING_DISCLAIMER, trialUrl, type ApiOpenQuestion, type ApiTier, type TierCounts } from "@/lib/reasoning/api-export";

export const metadata: Metadata = pageMeta({
  title: "Clinical reasoning and evidence workbench",
  description: "Cancer treatment decisions as structured arguments: every claim graded for certainty with its downgrades, which options a trial compared directly, and the open questions whose answer would change the most.",
  path: "/reasoning/",
});

const TIER_LABEL: Record<ApiTier, string> = { high: "High", moderate: "Moderate", low: "Low", "very-low": "Very low", untested: "Not graded" };
/** Bar colours by tier, most certain darkest. The same order as the legend. */
const TIER_BAR: Record<ApiTier, string> = { high: "bg-emerald-600", moderate: "bg-sky-500", low: "bg-amber-500", "very-low": "bg-rose-500", untested: "bg-zinc-300 dark:bg-zinc-600" };

function TierBar({ tiers, label }: { tiers: TierCounts; label: string }) {
  const total = API_TIERS.reduce((n, t) => n + tiers[t], 0) || 1;
  const text = API_TIERS.map((t) => `${TIER_LABEL[t]} ${tiers[t]}`).join(", ");
  return (
    <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-surface" role="img" aria-label={`${label}: ${text}`}>
      {API_TIERS.map((t) => (tiers[t] ? <span key={t} className={TIER_BAR[t]} style={{ width: `${(tiers[t] / total) * 100}%` }} /> : null))}
    </div>
  );
}

function Question({ q }: { q: ApiOpenQuestion }) {
  return (
    <li>
      {q.kind === "ongoing-trial"
        ? <a href={trialUrl(q.id)} className="font-medium hover:underline" rel="noopener noreferrer" target="_blank">{q.id}</a>
        : <code className="text-sm">{q.id}</code>}
      <span className="text-muted text-sm"> · {q.kind === "ongoing-trial" ? "ongoing trial" : "open objection"} · {q.cancers.join(", ")}</span>
      <div className="text-sm">{q.statement}</div>
      <div className="text-xs text-muted">
        Moves {q.options.length} {q.options.length === 1 ? "option" : "options"} in {q.models.length} {q.models.length === 1 ? "decision" : "decisions"}, {q.claims.length} {q.claims.length === 1 ? "claim" : "claims"} and {q.inputs.length} model {q.inputs.length === 1 ? "input" : "inputs"}
        {q.unblocksOptions.length > 0 && `; the last open question for ${q.unblocksOptions.length} ${q.unblocksOptions.length === 1 ? "option" : "options"}`}
      </div>
    </li>
  );
}

export default function ReasoningPage() {
  const { index, audits } = buildReasoningApi();
  const c = index.counts;
  const titleOf = new Map(index.decisions.map((d) => [d.id, d.title]));
  const stats: [string, number][] = [
    ["decisions", c.decisions], ["options", c.options], ["claims", c.claims], ["objections recorded", c.defeaters], ["still open", c.openDefeaters], ["model inputs", c.inputs],
  ];
  const sup = audits.supersession;
  return (
    <>
      <PageHeader kicker={<GroupKicker id="intel" />} title="Clinical reasoning and evidence workbench"
        lede="Treatment decisions written down as arguments. Each claim carries a certainty grade with every step that lowered it, each option shows what stands for and against it, and the open questions are ranked by how much an answer would change. The grades say how sure the evidence is, not how large a benefit is." />
      <Container className="pb-16 space-y-12">
        <section aria-labelledby="summary">
          <h2 id="summary" className="sr-only">Summary</h2>
          <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {stats.map(([label, n]) => (
              <div key={label} className="card p-3"><dt className="kicker">{label}</dt><dd className="text-2xl font-semibold tabular-nums">{n}</dd></div>
            ))}
          </dl>
          <p className="text-sm text-muted mt-3">
            The reasoning engine&apos;s own test harness ({index.eval.version}) passes {index.eval.passed} of {index.eval.checks} checks ({index.eval.assertionPct}% of assertions), on {index.eval.axes.map((a) => `${a.axis} ${a.passed}/${a.total}`).join(", ")}.
          </p>
          <p className="text-sm text-muted mt-2">{REASONING_DISCLAIMER}</p>
        </section>

        <section aria-labelledby="certainty">
          <h2 id="certainty" className="text-lg font-semibold">How sure the evidence is, decision by decision</h2>
          <p className="text-sm text-muted mt-1">
            Every claim is graded the way GRADE grades a body of evidence: randomized trials start high, other designs low, and each concern about bias, inconsistency, indirectness or imprecision lowers the grade one step. A claim that something has not been studied, or that rests only on a quoted guideline, is not graded.
          </p>
          <ul className="flex flex-wrap gap-3 text-xs mt-3" aria-label="Legend">
            {API_TIERS.map((t) => <li key={t} className="flex items-center gap-1.5"><span className={`inline-block h-2.5 w-2.5 rounded-full ${TIER_BAR[t]}`} aria-hidden="true" />{TIER_LABEL[t]} ({index.tiers[t]})</li>)}
          </ul>
          <div className="mt-3"><TierBar tiers={index.tiers} label={`All ${c.claims} claims`} /></div>
          <div className="overflow-x-auto mt-4">
            <table className="w-full text-sm">
              <caption className="sr-only">Claims by certainty in each decision</caption>
              <thead><tr className="text-left text-muted text-xs"><th scope="col" className="py-1 pe-3 font-medium">Decision</th><th scope="col" className="py-1 pe-3 font-medium tabular-nums">Claims</th>{API_TIERS.map((t) => <th key={t} scope="col" className="py-1 pe-3 font-medium">{TIER_LABEL[t]}</th>)}<th scope="col" className="py-1 font-medium w-1/4">Spread</th></tr></thead>
              <tbody>
                {index.slices.map((s) => (
                  <tr key={s.id} className="border-t border-border">
                    <th scope="row" className="py-1.5 pe-3 font-normal text-left">{(s.decision && titleOf.get(s.decision)) ?? s.id}</th>
                    <td className="py-1.5 pe-3 tabular-nums">{s.claims}</td>
                    {API_TIERS.map((t) => <td key={t} className="py-1.5 pe-3 tabular-nums">{s.tiers[t]}</td>)}
                    <td className="py-1.5"><TierBar tiers={s.tiers} label={`${s.claims} claims`} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="open-questions">
          <h2 id="open-questions" className="text-lg font-semibold">Which open question would change the most decisions if it were answered?</h2>
          <p className="text-sm text-muted mt-1">
            Unanswered objections and registered trials still running, ranked by how many options, claims and model inputs an answer would move, across all {c.decisions} decisions. The ranking counts what an answer would touch; it does not guess which way it will go. {c.openQuestions} open questions in all; the first {index.openQuestions.length} are here.
          </p>
          <ol className="mt-3 space-y-3 list-decimal ps-5">{index.openQuestions.map((q) => <Question key={`${q.kind}:${q.id}`} q={q} />)}</ol>
        </section>

        <section aria-labelledby="audits">
          <h2 id="audits" className="text-lg font-semibold">What the corpus audits found</h2>
          <p className="text-sm text-muted mt-1">The engine checks its own sources on every build. These are the gaps it names rather than hides.</p>
          <div className="grid gap-3 md:grid-cols-2 mt-3">
            <div className="card p-4">
              <h3 className="font-medium">Subgroups a positive claim leaves out</h3>
              <p className="text-sm text-muted mt-1">{audits.citeClosure.count} {audits.citeClosure.count === 1 ? "subgroup" : "subgroups"} of a cited trial whose interval includes no effect, under a claim that the treatment helped, and not cited by it.</p>
              <ul className="text-xs mt-2 space-y-1">{audits.citeClosure.rows.slice(0, 5).map((r) => <li key={`${r.claim}|${r.stratum}`}><code>{r.stratum}</code> <span className="text-muted">(interval {r.interval.lower} to {r.interval.upper}) under</span> <code>{r.claim}</code></li>)}</ul>
            </div>
            <div className="card p-4">
              <h3 className="font-medium">Trial records behind the latest data cut</h3>
              <p className="text-sm text-muted mt-1">{audits.trialFreshness.staleFigures} trial {audits.trialFreshness.staleFigures === 1 ? "record prints" : "records print"} a figure from an earlier data cut; {audits.trialFreshness.missingHeadPaper} {audits.trialFreshness.missingHeadPaper === 1 ? "does" : "do"} not list the paper of the latest cut.</p>
              <ul className="text-xs mt-2 space-y-1">{audits.trialFreshness.rows.filter((r) => r.status === "stale-figures").slice(0, 5).map((r) => <li key={`${r.trial}|${r.latest}`}><code>{r.trial}</code> <span className="text-muted">{r.detail}</span></li>)}</ul>
            </div>
            <div className="card p-4">
              <h3 className="font-medium">Chains of data cuts</h3>
              <p className="text-sm text-muted mt-1">{sup.edges} links from a later data cut to an earlier one, ending in {sup.heads.length} latest cuts: {sup.cycles.length} cycles, {sup.branches.length} branches, {sup.cohortMismatches.length} links across different populations, {sup.unnotedCitations.length} citations of an earlier cut with no note saying why. {audits.crossTrial.count} claims set one trial&apos;s earlier cut beside another trial&apos;s latest.</p>
            </div>
            <div className="card p-4">
              <h3 className="font-medium">People no supporting trial measured, and unfilled slots</h3>
              <p className="text-sm text-muted mt-1">{audits.coverageGaps.claims} {audits.coverageGaps.claims === 1 ? "claim speaks" : "claims speak"} for {audits.coverageGaps.cells} groups of people that no supporting line measured. The completeness patterns name {audits.patterns.byPattern["adjuvant-drug-evidence"]} drug and cancer pairs without a survival or safety claim, {audits.patterns.byPattern["absence-bridge"]} unanswered questions with no trial or bridging claim, and {audits.patterns.byPattern["decision-card-integrity"]} card figures not yet traced to a claim.</p>
            </div>
          </div>
        </section>

        <ReasoningWorkbench decisions={index.decisions.map((d) => ({ id: d.id, title: d.title, cancer: d.cancer, options: d.options }))} cancers={Object.keys(index.openQuestionsByCancer)} />

        <section aria-labelledby="data">
          <h2 id="data" className="text-lg font-semibold">The data</h2>
          <p className="text-sm text-muted mt-1">
            Everything on this page is static JSON, rebuilt with the site: <a className="underline" href={index.files.index}>index</a>, <a className="underline" href={index.files.claims}>claims</a>, <a className="underline" href={index.files.audits}>audits</a>, and one file per decision at <code>{index.files.decision}</code>. Browsers with a model context can call <code>onco_reason_decision</code>, <code>onco_grade_claim</code> and <code>onco_open_questions</code>.
          </p>
        </section>
      </Container>
    </>
  );
}
