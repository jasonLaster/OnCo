"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import type { LineageRequest } from "./LineageDrawer";
// Types only: the builder loads the argument graph, which must never reach the browser (src/lib/client-bundle.test.ts).
import type { ApiArgument, ApiClaim, ApiClaims, ApiDecision, ApiDowngrade, ApiIndex, ApiOpenQuestion, ApiOption, ApiTier } from "@/lib/reasoning/api-export";

/**
 * The interactive half of /reasoning/. The page renders the summary as static HTML; this fetches the static reasoning
 * API (scripts/build-reasoning-api.ts) only when a reader asks: one decision file when a model is chosen, the claim
 * index when the claim search is opened, the index when the question queue is filtered. Nothing here computes a tier
 * or a ranking; it shows what the files say.
 */

const BASE = "/api/v1/reasoning";
const TIERS: ApiTier[] = ["high", "moderate", "low", "very-low", "untested"];
const TIER_LABEL: Record<ApiTier, string> = { high: "High", moderate: "Moderate", low: "Low", "very-low": "Very low", untested: "Not graded" };
const TIER_CLASS: Record<ApiTier, string> = {
  high: "bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-200 dark:border-emerald-900",
  moderate: "bg-sky-50 text-sky-800 border border-sky-200 dark:bg-sky-950/30 dark:text-sky-200 dark:border-sky-900",
  low: "bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/30 dark:text-amber-200 dark:border-amber-900",
  "very-low": "bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-950/30 dark:text-rose-200 dark:border-rose-900",
  untested: "bg-surface text-muted border border-border",
};
const VERDICT_LABEL: Record<ApiOption["verdict"], string> = {
  supported: "Supported", uncertain: "Uncertain", contested: "Contested", undetermined: "Depends on the person", ineligible: "Not eligible",
};
const PAGE = 40;

/** The provenance drawer, loaded only when a reader asks where something comes from. */
const LineageDrawer = dynamic(() => import("./LineageDrawer").then((m) => m.LineageDrawer), { ssr: false });
type Trace = (r: LineageRequest) => void;

function TraceButton({ onClick, label = "Where this comes from" }: { onClick: () => void; label?: string }) {
  return <button type="button" className="text-xs text-muted underline hover:text-foreground" onClick={onClick}>{label}</button>;
}

const trialUrl = (nct: string) => `https://clinicaltrials.gov/study/${nct}`;
const pubmedUrl = (pmid: string) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;

function useJson<T>() {
  const cache = useRef(new Map<string, T>());
  const [state, setState] = useState<{ path?: string; data?: T; loading: boolean; error?: string }>({ loading: false });
  const load = async (path: string) => {
    const hit = cache.current.get(path);
    if (hit) { setState({ path, data: hit, loading: false }); return; }
    setState({ path, loading: true });
    try {
      const r = await fetch(`${BASE}/${path}`);
      if (!r.ok) throw new Error(String(r.status));
      const data = (await r.json()) as T;
      cache.current.set(path, data);
      setState((s) => (s.path === path ? { path, data, loading: false } : s));
    } catch {
      setState((s) => (s.path === path ? { path, loading: false, error: "This file could not be loaded. Check the connection and try again." } : s));
    }
  };
  return [state, load] as const;
}

function TierChip({ tier }: { tier: ApiTier }) {
  return <span className={`chip ${TIER_CLASS[tier]}`}>{TIER_LABEL[tier]}</span>;
}

function Downgrades({ items }: { items: ApiDowngrade[] }) {
  if (!items.length) return <p className="text-xs text-muted">No downgrades.</p>;
  return (
    <ul className="text-xs text-muted space-y-0.5 list-disc ps-4">
      {items.map((d, i) => (
        <li key={i}><span className="font-medium text-foreground">{d.domain}</span> −{d.steps}: {d.reason}{d.status ? ` (${d.status === "open" ? "unanswered" : "accepted"})` : ""}</li>
      ))}
    </ul>
  );
}

function Argument({ a, onTrace }: { a: ApiArgument; onTrace: () => void }) {
  return (
    <li className="py-1.5">
      <div className="flex flex-wrap items-baseline gap-2"><TierChip tier={a.tier} /><span className="text-sm">{a.summary}</span></div>
      <details className="mt-1 ms-1">
        <summary className="cursor-pointer text-xs text-muted">Claim and downgrade ledger ({a.downgrades.length})</summary>
        <p className="text-xs mt-1">{a.statement}</p>
        <p className="text-xs text-muted mt-1"><code>{a.claim}</code> · {a.independentCohorts} independent {a.independentCohorts === 1 ? "cohort" : "cohorts"} · {a.openDoubts} open {a.openDoubts === 1 ? "doubt" : "doubts"}</p>
        <div className="mt-1"><Downgrades items={a.downgrades} /></div>
        <p className="mt-1"><TraceButton onClick={onTrace} label="Follow this claim to its sources" /></p>
      </details>
    </li>
  );
}

function Trials({ ids }: { ids: string[] }) {
  if (!ids.length) return null;
  return <span className="inline-flex flex-wrap gap-1">{ids.map((n) => <a key={n} href={trialUrl(n)} className="chip chip-ref" rel="noopener noreferrer" target="_blank">{n}</a>)}</span>;
}

function OptionCard({ o, labels, model, trace }: { o: ApiOption; labels: Map<string, string>; model: string; trace: Trace }) {
  const name = (id: string) => labels.get(id) ?? id;
  const claim = (claimId: string) => () => trace({ kind: "claim", claimId, file: { decision: model } });
  return (
    <li className="card p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-medium">{o.label}</h3>
        <span className="chip">{VERDICT_LABEL[o.verdict]}</span>
      </div>
      <p className="text-xs text-muted mt-1">Best evidence for: <TierChip tier={o.strongestFor} /> · against: <TierChip tier={o.strongestAgainst} /></p>
      <p className="mt-1"><TraceButton onClick={() => trace({ kind: "option", modelId: model, optionId: o.id })} label="Trace this option to its sources" /></p>
      {o.missingDimensions.length > 0 && <p className="text-xs text-muted mt-1">Turns on: {o.missingDimensions.join(", ")}</p>}
      <details className="mt-2">
        <summary className="cursor-pointer text-xs text-muted">Who it applies to ({o.appliesTo.length} {o.appliesTo.length === 1 ? "branch" : "branches"})</summary>
        <ul className="text-xs mt-1 space-y-0.5">{o.appliesTo.map((b, i) => <li key={i}><code className="break-words">{b}</code></li>)}</ul>
      </details>
      {o.argumentsFor.length > 0 && <><h4 className="kicker mt-3">For</h4><ul className="divide-y divide-border">{o.argumentsFor.map((a) => <Argument key={a.claim} a={a} onTrace={claim(a.claim)} />)}</ul></>}
      {o.argumentsAgainst.length > 0 && <><h4 className="kicker mt-3">Against</h4><ul className="divide-y divide-border">{o.argumentsAgainst.map((a) => <Argument key={a.claim} a={a} onTrace={claim(a.claim)} />)}</ul></>}
      {o.uncertainties.length > 0 && (
        <><h4 className="kicker mt-3">Not yet answered</h4>
          <ul className="text-sm space-y-1">{o.uncertainties.map((u) => <li key={u.claim}>{u.statement} <Trials ids={u.ongoingTrials} /></li>)}</ul></>
      )}
      {o.openDefeaters.length > 0 && (
        <><h4 className="kicker mt-3">Open objections</h4>
          <ul className="text-sm space-y-1">{o.openDefeaters.map((d) => <li key={d.id}>{d.statement} <span className="text-xs text-muted">({d.kind})</span></li>)}</ul></>
      )}
      {(o.requiresPrior.length > 0 || o.conflictsWith.length > 0 || o.dominatedBy.length > 0) && (
        <ul className="text-xs text-muted mt-3 space-y-0.5">
          {o.requiresPrior.length > 0 && <li>Needs before it: {o.requiresPrior.join(", ")}</li>}
          {o.conflictsWith.length > 0 && <li>Not combined with: {o.conflictsWith.map(name).join("; ")}</li>}
          {o.dominatedBy.length > 0 && <li>A head-to-head comparison favours: {o.dominatedBy.map(name).join("; ")}</li>}
        </ul>
      )}
    </li>
  );
}

function DecisionView({ d, trace }: { d: ApiDecision; trace: Trace }) {
  const labels = useMemo(() => new Map(d.options.map((o) => [o.id, o.label])), [d]);
  const byId = useMemo(() => new Map(d.options.map((o) => [o.id, o])), [d]);
  const h2h = d.pairs.filter((p) => p.relation === "head-to-head");
  const incomparable = d.pairs.filter((p) => p.relation === "incomparable");
  return (
    <div className="mt-4 space-y-4">
      <p className="text-sm text-muted">Compared for the decision&apos;s own situation: <code className="break-words">{d.situationText}</code>. An option that depends on the person turns on a detail this situation leaves open.</p>
      <ol className="grid gap-3 lg:grid-cols-2">{d.ranking.map((id) => byId.get(id)).filter((o): o is ApiOption => !!o).map((o) => <OptionCard key={o.id} o={o} labels={labels} model={d.id} trace={trace} />)}</ol>
      <div className="card p-4">
        <h3 className="font-medium">Which options can be weighed against each other</h3>
        <p className="text-xs text-muted mt-1">A pair is head-to-head when a claim compares one option with the other. Any other ordering would compare across trials, which is not evidence of a difference.</p>
        {h2h.length > 0
          ? <ul className="text-sm mt-2 space-y-1">{h2h.map((p) => <li key={`${p.a}|${p.b}`}>{labels.get(p.a)} <span className="text-muted">vs</span> {labels.get(p.b)} <span className="text-xs text-muted">({p.claims.join(", ")})</span></li>)}</ul>
          : <p className="text-sm mt-2">No pair of options in this model is compared head to head.</p>}
        <p className="text-xs text-muted mt-2">{incomparable.length} of {d.pairs.length} pairs have no head-to-head claim.</p>
      </div>
      {d.openQuestions.length > 0 && (
        <div className="card p-4">
          <h3 className="font-medium">Open questions in this decision</h3>
          <QuestionList items={d.openQuestions} />
        </div>
      )}
    </div>
  );
}

function QuestionList({ items }: { items: ApiOpenQuestion[] }) {
  return (
    <ol className="text-sm mt-2 space-y-2 list-decimal ps-5">
      {items.map((q) => (
        <li key={`${q.kind}:${q.id}`}>
          {q.kind === "ongoing-trial" ? <a href={trialUrl(q.id)} className="font-medium hover:underline" rel="noopener noreferrer" target="_blank">{q.id}</a> : <code>{q.id}</code>}
          <span className="text-muted"> · {q.kind === "ongoing-trial" ? "ongoing trial" : "open objection"}</span>
          <div>{q.statement}</div>
          <div className="text-xs text-muted">Moves {q.options.length} {q.options.length === 1 ? "option" : "options"}, {q.claims.length} {q.claims.length === 1 ? "claim" : "claims"}, {q.inputs.length} model {q.inputs.length === 1 ? "input" : "inputs"}{q.unblocksOptions.length ? `; last open question for ${q.unblocksOptions.length}` : ""}</div>
        </li>
      ))}
    </ol>
  );
}

function ClaimRow({ c, trace }: { c: ApiClaim; trace: Trace }) {
  return (
    <li className="py-2">
      <div className="flex flex-wrap items-baseline gap-2"><TierChip tier={c.tier} /><span className="text-xs text-muted">{c.kind} · {c.cancer}</span>{c.openDefeaters.length > 0 && <span className="chip">{c.openDefeaters.length} open {c.openDefeaters.length === 1 ? "objection" : "objections"}</span>}</div>
      <p className="text-sm mt-1">{c.statement}</p>
      <details className="mt-1">
        <summary className="cursor-pointer text-xs text-muted">Ledger and sources</summary>
        <p className="text-xs text-muted mt-1"><code>{c.id}</code>{c.premises.length > 0 && <> · rests on {c.premises.join(", ")}</>}</p>
        <div className="mt-1"><Downgrades items={c.downgrades} /></div>
        {c.citedPmids.length > 0 && <p className="text-xs mt-1 flex flex-wrap gap-1">{c.citedPmids.map((p) => <a key={p} href={pubmedUrl(p)} className="chip chip-ref" rel="noopener noreferrer" target="_blank">PMID {p}</a>)}</p>}
        {c.ongoingTrials.length > 0 && <p className="text-xs mt-1"><Trials ids={c.ongoingTrials} /></p>}
        <p className="mt-1"><TraceButton onClick={() => trace({ kind: "claim", claimId: c.id, file: { slice: c.slice } })} label="Follow this claim to its sources" /></p>
      </details>
    </li>
  );
}

function ClaimSearch({ trace }: { trace: Trace }) {
  const [state, load] = useJson<ApiClaims>();
  const [q, setQ] = useState("");
  const [cancer, setCancer] = useState("");
  const [tier, setTier] = useState("");
  const [open, setOpen] = useState("");
  // How many rows are shown, for the current filters: changing a filter starts again at one page.
  const sig = `${q}|${cancer}|${tier}|${open}`;
  const [paging, setPaging] = useState({ sig, n: PAGE });
  const shown = paging.sig === sig ? paging.n : PAGE;
  const claims = state.data?.claims;
  const cancers = useMemo(() => [...new Set((claims ?? []).map((c) => c.cancer))].sort(), [claims]);
  const hits = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    return (claims ?? []).filter((c) => (!cancer || c.cancer === cancer) && (!tier || c.tier === tier)
      && (!open || (c.openDefeaters.length > 0) === (open === "yes"))
      && terms.every((t) => `${c.id} ${c.statement}`.toLowerCase().includes(t)));
  }, [claims, q, cancer, tier, open]);
  const field = "rounded-lg border border-border bg-card px-3 py-1.5 text-sm";
  if (!claims) {
    return (
      <div className="mt-3">
        <button type="button" className="ctl" onClick={() => load("claims.json")} disabled={state.loading}>{state.loading ? "Loading claims…" : "Load the claims"}</button>
        {state.error && <p className="text-sm text-muted mt-2" role="status">{state.error}</p>}
      </div>
    );
  }
  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2 items-end">
        <label className="text-xs text-muted flex flex-col gap-1">Words in the claim<input type="search" value={q} onChange={(e) => setQ(e.target.value)} className={`${field} w-64`} /></label>
        <label className="text-xs text-muted flex flex-col gap-1">Cancer<select value={cancer} onChange={(e) => setCancer(e.target.value)} className={field}><option value="">Any</option>{cancers.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
        <label className="text-xs text-muted flex flex-col gap-1">Certainty<select value={tier} onChange={(e) => setTier(e.target.value)} className={field}><option value="">Any</option>{TIERS.map((t) => <option key={t} value={t}>{TIER_LABEL[t]}</option>)}</select></label>
        <label className="text-xs text-muted flex flex-col gap-1">Open objections<select value={open} onChange={(e) => setOpen(e.target.value)} className={field}><option value="">Any</option><option value="yes">Some</option><option value="no">None</option></select></label>
      </div>
      <p className="text-sm text-muted mt-2" aria-live="polite">{hits.length} of {claims.length} claims</p>
      <ul className="divide-y divide-border">{hits.slice(0, shown).map((c) => <ClaimRow key={c.id} c={c} trace={trace} />)}</ul>
      {hits.length > shown && <button type="button" className="ctl mt-2" onClick={() => setPaging({ sig, n: shown + PAGE })}>Show {Math.min(PAGE, hits.length - shown)} more</button>}
    </div>
  );
}

function QuestionQueue({ cancers }: { cancers: string[] }) {
  const [state, load] = useJson<ApiIndex>();
  const [cancer, setCancer] = useState("");
  const pick = (value: string) => { setCancer(value); if (!state.data) void load("index.json"); };
  const list = state.data ? (cancer ? state.data.openQuestionsByCancer[cancer] ?? [] : state.data.openQuestions) : null;
  return (
    <div className="mt-3">
      <label className="text-xs text-muted flex flex-col gap-1 w-fit">Cancer
        <select value={cancer} onChange={(e) => pick(e.target.value)} className="rounded-lg border border-border bg-card px-3 py-1.5 text-sm">
          <option value="">Choose a cancer</option>{cancers.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </label>
      <div aria-live="polite">
        {state.loading && <p className="text-sm text-muted mt-2">Loading…</p>}
        {state.error && <p className="text-sm text-muted mt-2">{state.error}</p>}
        {list && (list.length ? <QuestionList items={list} /> : <p className="text-sm mt-2">No open question is recorded for this cancer.</p>)}
      </div>
    </div>
  );
}

export function ReasoningWorkbench({ decisions, cancers }: { decisions: { id: string; title: string; cancer: string; options: number }[]; cancers: string[] }) {
  const [state, load] = useJson<ApiDecision>();
  const [chosen, setChosen] = useState("");
  const [tracing, setTracing] = useState<LineageRequest | null>(null);
  const choose = (id: string) => { setChosen(id); if (id) void load(`decisions/${id}.json`); };
  // A link such as /reasoning/?decision=<id> (from the WebMCP tools) opens that model, deferred so the first render
  // matches the static HTML.
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const id = new URLSearchParams(window.location.search).get("decision");
      if (id && decisions.some((d) => d.id === id)) choose(id);
    });
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="space-y-10">
      <section aria-labelledby="wb-decisions">
        <h2 id="wb-decisions" className="text-lg font-semibold">Explore a decision</h2>
        <p className="text-sm text-muted mt-1">Each option with the certainty of the evidence for and against it, every downgrade, what is not yet answered, and which options a trial has compared directly.</p>
        <label className="text-xs text-muted flex flex-col gap-1 mt-3 w-fit">Decision
          <select value={chosen} onChange={(e) => choose(e.target.value)} className="rounded-lg border border-border bg-card px-3 py-1.5 text-sm max-w-full">
            <option value="">Choose a decision</option>
            {decisions.map((d) => <option key={d.id} value={d.id}>{d.title} ({d.options} options)</option>)}
          </select>
        </label>
        <div aria-live="polite">
          {state.loading && <p className="text-sm text-muted mt-3">Loading…</p>}
          {state.error && <p className="text-sm text-muted mt-3">{state.error}</p>}
        </div>
        {state.data && state.data.id === chosen && <DecisionView d={state.data} trace={setTracing} />}
      </section>
      <section aria-labelledby="wb-claims">
        <h2 id="wb-claims" className="text-lg font-semibold">Search the claims</h2>
        <p className="text-sm text-muted mt-1">Every structured claim, filtered by cancer, certainty or whether an objection to it is still unanswered.</p>
        <ClaimSearch trace={setTracing} />
      </section>
      <section aria-labelledby="wb-questions">
        <h2 id="wb-questions" className="text-lg font-semibold">Open questions for one cancer</h2>
        <p className="text-sm text-muted mt-1">The same ranking as above, within the decisions about one cancer.</p>
        <QuestionQueue cancers={cancers} />
      </section>
      {tracing && <LineageDrawer request={tracing} onClose={() => setTracing(null)} />}
    </div>
  );
}
