import type { ReactNode } from "react";
import type { ReasoningCard, ReasoningClaim, ReasoningComparison, ReasoningTier } from "@/lib/ask-reasoning";

/**
 * The structured evidence card Ask OnCo shows beneath an answer when the question names a drug, trial or comparison the
 * argument graph models (src/lib/ask-reasoning.ts). Presentational and server-renderable: it reads one `ReasoningCard`
 * and draws it, certainty first, then what stands against it and what is still open.
 */

const TIER: Record<ReasoningTier, { label: string; tone: string; title: string }> = {
  high: { label: "Certainty: high", tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200", title: "GRADE-style tier: further research is unlikely to change this estimate" },
  moderate: { label: "Certainty: moderate", tone: "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200", title: "GRADE-style tier: further research may change this estimate" },
  low: { label: "Certainty: low", tone: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200", title: "GRADE-style tier: further research is likely to change this estimate" },
  "very-low": { label: "Certainty: very low", tone: "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200", title: "GRADE-style tier: the estimate is very uncertain" },
  untested: { label: "Not graded", tone: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300", title: "Nothing was measured: this records what was searched for and not found, or rests on quoted text or an assumption" },
};
const KIND: Record<ReasoningClaim["kind"], string> = { effect: "effect", absence: "no trial found", safety: "harms", rate: "rate", prognosis: "outlook", translation: "borrowed from another setting" };
const DOMAIN: Record<string, string> = { "risk-of-bias": "Risk of bias", imprecision: "Imprecision", indirectness: "Indirectness", inconsistency: "Inconsistency", premise: "Premise", design: "Design", note: "Note" };

const nct = (id: string) => (
  <a key={id} href={`https://clinicaltrials.gov/study/${id}`} target="_blank" rel="noopener noreferrer" className="underline">{id}</a>
);
const list = (items: ReactNode[]) => items.flatMap((x, i) => (i ? [", ", x] : [x]));

function Ledger({ claim }: { claim: ReasoningClaim }) {
  if (!claim.downgrades.length) return null;
  const lowered = claim.downgrades.reduce((n, d) => n + d.steps, 0);
  return (
    <details className="mt-2 text-sm">
      <summary className="cursor-pointer text-muted">How the certainty was reached{lowered ? ` (lowered ${lowered} ${lowered === 1 ? "step" : "steps"})` : ""}</summary>
      <ul className="mt-1.5 space-y-1 pl-4 list-disc marker:text-muted">
        {claim.downgrades.map((d, i) => (
          <li key={i}>
            <span className="font-medium">{DOMAIN[d.domain] ?? d.domain}{d.steps ? ` (−${d.steps})` : ""}</span>: {d.reason}
            {d.status === "open" && <span className="ml-1 text-xs text-amber-800 dark:text-amber-200">still open</span>}
            {d.status === "residual" && <span className="ml-1 text-xs text-muted">stated by the authors</span>}
          </li>
        ))}
      </ul>
    </details>
  );
}

function Claim({ claim }: { claim: ReasoningClaim }) {
  const tier = TIER[claim.tier];
  return (
    <li className="py-3 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
        <span className={`chip ${tier.tone}`} title={tier.title}>{tier.label}</span>
        <span className="chip bg-foreground/5 text-muted">{KIND[claim.kind]}</span>
        {claim.kind !== "absence" && claim.cohorts > 0 && <span className="text-xs text-muted">{claim.cohorts} independent {claim.cohorts === 1 ? "cohort" : "cohorts"}</span>}
      </div>
      <p className="text-[15px] leading-relaxed">{claim.statement}</p>
      <Ledger claim={claim} />
      {claim.searches && claim.searches.length > 0 && (
        <p className="mt-1.5 text-xs text-muted">Searched: {claim.searches.map((s) => `${s.registry} on ${s.on} (${s.found} found)`).join("; ")}.</p>
      )}
      {claim.ongoingTrials.length > 0 && <p className="mt-1.5 text-sm">Ongoing on ClinicalTrials.gov: {list(claim.ongoingTrials.map(nct))}</p>}
      {claim.openDefeaters.length > 0 && (
        <div role="note" className="mt-2 rounded border border-amber-300 bg-amber-50 px-2.5 py-2 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100">
          <strong className="font-medium">Still open</strong>
          <ul className="mt-1 space-y-1 pl-4 list-disc">{claim.openDefeaters.map((d) => <li key={d.id}>{d.statement}</li>)}</ul>
        </div>
      )}
      <p className="mt-1.5 text-[11px] text-muted"><code>{claim.id}</code></p>
    </li>
  );
}

function Comparison({ c, card }: { c: ReasoningComparison; card: ReasoningCard }) {
  const name = (ids: string[]) => ids.map((d) => card.names[d] ?? d.replace(/-/g, " ")).join(" + ");
  const byId = new Map([...card.claims, ...card.questions].map((x) => [x.id, x]));
  const said = (ids: string[]) => ids.map((id) => byId.get(id)?.statement).filter((x): x is string => !!x);
  const head = c.relation === "head-to-head";
  const untested = said(c.untestedWarning?.claims ?? []);
  const harms = said(c.safetyClaims ?? []);
  return (
    <div className="rounded border border-border bg-foreground/[0.03] px-3 py-2.5 text-sm">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className={`chip ${head ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200" : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200"}`}>{head ? "Compared head to head" : "No head-to-head comparison"}</span>
        <span className="font-medium">{name(c.drugsA)} and {name(c.drugsB)}</span>
      </div>
      <p className="mt-1 text-muted">{card.names[c.modelId] ?? c.modelId}: {c.labelA} / {c.labelB}.</p>
      <p className="mt-1.5">
        {head
          ? "A trial gave one against the other, so the claims below compare them directly."
          : "No claim in OnCo's argument graph compares them directly. Setting one above the other would rest on separate trials in different people, which is not evidence of a difference between them."}
      </p>
      {c.conflicts && <p className="mt-1.5">The decision model treats them as exclusive, or as needing an order that no trial has tested.</p>}
      {untested.length > 0 && <p className="mt-1.5"><strong className="font-medium">Given together or in sequence:</strong> {untested[0]}</p>}
      {harms.length > 0 && <p className="mt-1.5"><strong className="font-medium">Harms measured together:</strong> {harms[0]}</p>}
    </div>
  );
}

export function AskReasoningCard({ card }: { card: ReasoningCard }) {
  return (
    <section className="mt-6 card p-4" aria-label="Structured evidence check">
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <span className="kicker">Structured evidence check</span>
        {card.matched.trials.length + card.matched.drugs.length > 0 && (
          <span className="text-xs text-muted">on {[...card.matched.trials, ...card.matched.drugs].map((id) => card.names[id] ?? id.replace(/-/g, " ")).join(", ")}</span>
        )}
      </div>
      <p className="text-xs text-muted mb-3">Computed from the OnCo argument graph: each claim is graded from the results it cites, with every step written down. This is not a recommendation.</p>
      {card.comparison && (
        <div className="space-y-2 mb-3">
          <Comparison c={card.comparison} card={card} />
          {card.otherComparisons?.map((c) => <Comparison key={c.modelId} c={c} card={card} />)}
        </div>
      )}
      <ul className="divide-y divide-border">{card.claims.map((c) => <Claim key={c.id} claim={c} />)}</ul>
      {card.questions.length > 0 && (
        <div className="mt-3 border-t border-border pt-3">
          <div className="kicker mb-1.5">Left open for the same drugs</div>
          <ul className="divide-y divide-border">{card.questions.map((c) => <Claim key={c.id} claim={c} />)}</ul>
        </div>
      )}
      {card.supersessionNote && <p className="mt-3 text-sm text-muted">{card.supersessionNote}</p>}
    </section>
  );
}
