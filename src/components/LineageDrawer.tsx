"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
// Types only: the builder traces the argument graph, which must never reach the browser (src/lib/client-bundle.test.ts).
import type {
  ApiLineageBundle, ApiLineageClaim, ApiLineageDefeater, ApiLineageLine, ApiLineageOption, ApiLineagePaper, ApiLineageResult, ApiLineageStatement,
} from "@/lib/reasoning/lineage-export";

/**
 * THE PROVENANCE DRAWER on /reasoning/: from an option or a claim, step by step, down to the papers, registered trials
 * and regulatory documents it rests on.
 *
 *   Option → Claim (certainty and every step that lowered it) → Evidence line (population, endpoint, clock)
 *          → the words the figure was read from, or the quoted statement and its SHA-256 → PubMed, DOI, ClinicalTrials.gov,
 *            NICE, FDA or EMA
 *
 * It fetches one lineage file (scripts/build-lineage-api.ts) when opened and shows what the file says; nothing here
 * grades, ranks or infers.
 */

export type LineageRequest =
  | { kind: "option"; modelId: string; optionId: string }
  | { kind: "claim"; claimId: string; /** The file that holds it: a decision's or a slice's. */ file: { decision: string } | { slice: string } };

const BASE = "/api/v1/reasoning/lineage";
const fileOf = (r: LineageRequest) => (r.kind === "option" ? `decisions/${r.modelId}.json` : "decision" in r.file ? `decisions/${r.file.decision}.json` : `slices/${r.file.slice}.json`);

const TIER_LABEL: Record<string, string> = { high: "High", moderate: "Moderate", low: "Low", "very-low": "Very low", untested: "Not graded" };
const TIER_CLASS: Record<string, string> = {
  high: "bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-200 dark:border-emerald-900",
  moderate: "bg-sky-50 text-sky-800 border border-sky-200 dark:bg-sky-950/30 dark:text-sky-200 dark:border-sky-900",
  low: "bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/30 dark:text-amber-200 dark:border-amber-900",
  "very-low": "bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-950/30 dark:text-rose-200 dark:border-rose-900",
  untested: "bg-surface text-muted border border-border",
};
const ROLE_LABEL: Record<ApiLineageOption["claims"][number]["role"], string> = { for: "For", against: "Against", uncertainty: "Not yet answered" };
const DOMAIN_LABEL: Record<string, string> = {
  design: "Kind of study", "risk-of-bias": "How the analysis was done", inconsistency: "Some evidence points the other way",
  indirectness: "Studied in different people or treatments", imprecision: "Imprecise or early result", premise: "Rests on a less certain finding", note: "Note",
};

const cache = new Map<string, ApiLineageBundle>();

function Ext({ href, children }: { href: string; children: ReactNode }) {
  return <a href={href} className="chip chip-ref" rel="noopener noreferrer" target="_blank">{children}</a>;
}

function Step({ label, children }: { label: string; children: ReactNode }) {
  return (
    <li className="relative ps-4 border-s border-border">
      <span className="kicker block">{label}</span>
      <div className="mt-0.5">{children}</div>
    </li>
  );
}

function Paper({ p }: { p: ApiLineagePaper }) {
  return (
    <p className="text-xs flex flex-wrap items-center gap-1">
      {p.title && <span className="text-muted">{p.title}{p.journal ? `, ${p.journal}` : ""}{p.year ? ` ${p.year}` : ""}</span>}
      <Ext href={p.pubmedUrl}>PMID {p.pmid}</Ext>
      {p.doiUrl && <Ext href={p.doiUrl}>DOI {p.doi}</Ext>}
    </p>
  );
}

function Result({ r, b }: { r: ApiLineageResult; b: ApiLineageBundle }) {
  const f = r.figures;
  const paper = b.papers[r.pmid];
  return (
    <ol className="space-y-2">
      <Step label="Figure as recorded">
        <p className="text-xs">
          <code>{r.id}</code> · {f.metric.replace(/-/g, " ").replace(":", ", ")}
          {f.value !== undefined && <> {f.value}</>}
          {f.ci && <> ({f.ci.levelPercent ? `${f.ci.levelPercent}% CI ` : ""}{f.ci.lower} to {f.ci.upper})</>}
          {f.pValue !== undefined && <>, p {f.pOperator ?? "="} {f.pValue}</>}
        </p>
        {f.groups.length > 0 && <ul className="text-xs text-muted">{f.groups.map((g, i) => <li key={i}>{g}</li>)}</ul>}
      </Step>
      <Step label={`The words it was read from (${r.span.section}${r.span.location ? `, ${r.span.location}` : ""})`}>
        <blockquote className="text-xs border-s-2 border-border ps-2 whitespace-pre-line break-words">{r.span.text}</blockquote>
        {r.span.url && <p className="text-xs mt-1"><Ext href={r.span.url}>Source document</Ext></p>}
      </Step>
      {r.cohort && (
        <Step label="Who was counted">
          <p className="text-xs">{r.cohort.description}{r.cohort.n ? ` (${r.cohort.n} people)` : ""}</p>
          {r.cohort.trials.length > 0 && (
            <p className="text-xs mt-1 flex flex-wrap gap-1">
              {r.cohort.trials.map((t) => (t.url ? <Ext key={t.id} href={t.url}>{t.registryId}</Ext> : <span key={t.id} className="chip">{t.name ?? t.id}{t.registryId ? ` ${t.registryId}` : " (no registry id)"}</span>))}
            </p>
          )}
        </Step>
      )}
      <Step label="Primary paper">{paper ? <Paper p={paper} /> : <p className="text-xs"><Ext href={`https://pubmed.ncbi.nlm.nih.gov/${r.pmid}/`}>PMID {r.pmid}</Ext></p>}</Step>
    </ol>
  );
}

function Statement({ s }: { s: ApiLineageStatement }) {
  return (
    <ol className="space-y-2">
      <Step label={`Quoted statement (${s.sourceKind.replace(/-/g, " ")}, ${s.issuer})`}>
        <blockquote className="text-xs border-s-2 border-border ps-2 break-words">{s.text}</blockquote>
        <p className="text-xs text-muted mt-1 break-all">SHA-256 <code>{s.sha256}</code>{s.hashVerified ? " · matches the stored text" : " · does not match the stored text"} · read {s.checkedOn}</p>
      </Step>
      <Step label="Source">
        <p className="text-xs flex flex-wrap gap-1 items-center">
          <span className="text-muted">{s.label}</span>
          <Ext href={s.url}>Open</Ext>
          {s.regulatory.map((r) => <Ext key={r.id} href={r.url}>{r.authority} {r.identifier} · {r.status.replace(/-/g, " ")}{r.effectiveDate ? ` since ${r.effectiveDate}` : ""}</Ext>)}
        </p>
      </Step>
    </ol>
  );
}

function Line({ l, b }: { l: ApiLineageLine; b: ApiLineageBundle }) {
  const r = l.result ? b.results[l.result] : undefined;
  const s = l.statement ? b.statements[l.statement] : undefined;
  const notes = Object.entries(l.applicability);
  return (
    <li className="card p-3">
      <p className="text-xs">
        <span className="font-medium">{l.direction === "supports" ? "Supports" : "Disputes"}</span> · {l.inference.replace(/-/g, " ")}
        {l.endpoint && <> · {l.endpoint.replace(/-/g, " ")}</>}
        {l.timeOrigin && l.timeOrigin !== "not-stated" && <> · clock from {l.timeOrigin.replace(/-/g, " ")}</>}
      </p>
      {l.population && <p className="text-xs text-muted mt-0.5 break-words">Population: <code>{l.population}</code></p>}
      {l.superseded && <p className="text-xs mt-0.5">A later data cut replaces this result: <code>{l.superseded.latest}</code></p>}
      {notes.length > 0 && (
        <details className="mt-1">
          <summary className="cursor-pointer text-xs text-muted">How it differs from the claim ({notes.length})</summary>
          <ul className="text-xs mt-1 space-y-0.5">{notes.map(([k, v]) => <li key={k}><span className="font-medium">{k}</span>: {v}</li>)}</ul>
          {l.overlapNote && <p className="text-xs mt-1">{l.overlapNote}</p>}
        </details>
      )}
      <div className="mt-2">{r ? <Result r={r} b={b} /> : s ? <Statement s={s} /> : <p className="text-xs">This source is not in the file.</p>}</div>
    </li>
  );
}

function Defeater({ d, b, open }: { d: ApiLineageDefeater; b: ApiLineageBundle; open: (id: string) => void }) {
  return (
    <li className="text-xs">
      <span className="chip">{d.status === "open" ? "Unanswered" : d.status === "resolved" ? "Answered" : "Accepted"}</span> {d.statement}
      {d.resolution && <p className="text-muted mt-0.5">Answer: {d.resolution}</p>}
      <p className="mt-0.5 flex flex-wrap gap-1">
        {d.basis.results.map((id) => { const p = b.papers[b.results[id]?.pmid ?? ""]; return p ? <Ext key={id} href={p.pubmedUrl}>PMID {p.pmid}</Ext> : <code key={id}>{id}</code>; })}
        {d.basis.statements.map((id) => { const s = b.statements[id]; return s ? <Ext key={id} href={s.url}>{s.issuer}</Ext> : null; })}
        {d.basis.claims.map((id) => <button key={id} type="button" className="chip" onClick={() => open(id)}>Rests on {id}</button>)}
      </p>
    </li>
  );
}

function ClaimChain({ c, b, open, summary }: { c: ApiLineageClaim; b: ApiLineageBundle; open: (id: string) => void; summary?: string }) {
  return (
    <div className="space-y-3">
      <div>
        <p className="text-xs flex flex-wrap items-center gap-2">
          <span className={`chip ${TIER_CLASS[c.tier] ?? TIER_CLASS.untested}`}>{TIER_LABEL[c.tier] ?? c.tier}</span>
          <span className="text-muted">{c.kind} · <code>{c.id}</code></span>
        </p>
        {summary && <p className="text-sm font-medium mt-1">{summary}</p>}
        <p className="text-sm mt-1">{c.statement}</p>
        {c.downgrades.length > 0 ? (
          <ul className="text-xs text-muted mt-1 list-disc ps-4">
            {c.downgrades.map((d, i) => <li key={i}><span className="font-medium text-foreground">{DOMAIN_LABEL[d.domain] ?? d.domain}</span> −{d.steps}: {d.reason}</li>)}
          </ul>
        ) : <p className="text-xs text-muted mt-1">No step lowered the certainty of this claim.</p>}
        {c.assumption && <p className="text-xs mt-1">Assumed: {c.assumption}</p>}
      </div>
      {c.lines.length > 0 && <><h4 className="kicker">Evidence ({c.lines.length})</h4><ul className="space-y-2">{c.lines.map((l, i) => <Line key={i} l={l} b={b} />)}</ul></>}
      {c.searches.length > 0 && (
        <><h4 className="kicker">Searches that looked for evidence</h4>
          <ul className="text-xs space-y-1">{c.searches.map((s, i) => (
            <li key={i}>{s.registry} on {s.on}: {s.found} found. {s.reading} <Ext href={s.url}>Search</Ext>
              {s.ongoingTrials.map((n) => <Ext key={n} href={`https://clinicaltrials.gov/study/${n}`}>{n}</Ext>)}</li>
          ))}</ul></>
      )}
      {c.premises.length > 0 && (
        <><h4 className="kicker">Rests on</h4>
          <ul className="text-xs space-y-1">{c.premises.map((p) => <li key={p}><button type="button" className="underline text-start" onClick={() => open(p)}>{b.claims[p]?.statement ?? p}</button></li>)}</ul></>
      )}
      {c.defeaters.length > 0 && <><h4 className="kicker">Objections ({c.defeaters.length})</h4><ul className="space-y-1.5">{c.defeaters.map((d) => <Defeater key={d.id} d={d} b={b} open={open} />)}</ul></>}
    </div>
  );
}

export function LineageDrawer({ request, onClose }: { request: LineageRequest; onClose: () => void }) {
  const file = fileOf(request);
  const [state, setState] = useState<{ file: string; data?: ApiLineageBundle; error?: string }>({ file });
  // Claims opened from inside the drawer, so a reader can walk premises and back.
  const [stack, setStack] = useState<string[]>([]);
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  useEffect(() => {
    if (cache.has(file)) return;
    let live = true;
    fetch(`${BASE}/${file}`)
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<ApiLineageBundle>; })
      .then((data) => { cache.set(file, data); if (live) setState({ file, data }); })
      .catch(() => { if (live) setState({ file, error: "The sources could not be loaded. Check the connection and try again." }); });
    return () => { live = false; };
  }, [file]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close.current(); };
    window.addEventListener("keydown", key);
    const before = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    return () => { window.removeEventListener("keydown", key); before?.focus?.(); };
  }, []);

  const b = cache.get(file) ?? (state.file === file ? state.data : undefined);
  const error = state.file === file ? state.error : undefined;
  const open = (id: string) => setStack((s) => [...s, id]);
  const top = stack[stack.length - 1];
  const option = b && request.kind === "option" ? b.options.find((o) => o.id === request.optionId) : undefined;
  const rootClaim = request.kind === "claim" ? request.claimId : undefined;
  const shown = top ?? rootClaim;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={onClose}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label="Where this comes from"
        tabIndex={-1}
        className="h-full w-full max-w-2xl overflow-y-auto bg-card border-s border-border p-4 sm:p-6 shadow-xl outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="kicker">Where this comes from</p>
            <h2 className="text-lg font-semibold">{option ? option.label : "Claim"}</h2>
          </div>
          <button type="button" className="ctl" onClick={onClose}>Close</button>
        </div>
        <p className="text-xs text-muted mt-2">Each step names what it rests on, down to the paper, the registered trial or the regulatory document. Certainty tiers grade how sure the evidence is, not how large a benefit is.</p>
        {stack.length > 0 && <button type="button" className="ctl mt-3" onClick={() => setStack((s) => s.slice(0, -1))}>Back</button>}
        <div className="mt-4" aria-live="polite">
          {!b && !error && <p className="text-sm text-muted">Loading…</p>}
          {error && <p className="text-sm text-muted">{error}</p>}
          {b && shown && (b.claims[shown]
            ? <ClaimChain c={b.claims[shown]!} b={b} open={open} />
            : <p className="text-sm">This claim is not in the file.</p>)}
          {b && !shown && option && (
            <div className="space-y-4">
              {option.appliesTo.length > 0 && (
                <details>
                  <summary className="cursor-pointer text-xs text-muted">Who the option applies to ({option.appliesTo.length})</summary>
                  <ul className="text-xs mt-1 space-y-0.5">{option.appliesTo.map((a, i) => <li key={i}><code className="break-words">{a}</code></li>)}</ul>
                </details>
              )}
              {(option.requiresPrior.length > 0 || option.conflictsWith.length > 0) && (
                <p className="text-xs text-muted">{option.requiresPrior.length > 0 && <>Needs before it: {option.requiresPrior.join(", ")}. </>}{option.conflictsWith.length > 0 && <>Not combined with: {option.conflictsWith.join(", ")}.</>}</p>
              )}
              <ol className="space-y-2">
                {option.claims.map((c) => {
                  const claim = b.claims[c.claim];
                  return (
                    <li key={`${c.role}:${c.claim}`} className="card p-3">
                      <p className="text-xs flex flex-wrap items-center gap-2">
                        <span className="kicker">{ROLE_LABEL[c.role]}</span>
                        {claim && <span className={`chip ${TIER_CLASS[claim.tier] ?? TIER_CLASS.untested}`}>{TIER_LABEL[claim.tier] ?? claim.tier}</span>}
                      </p>
                      <p className="text-sm mt-1">{c.summary ?? claim?.statement ?? c.claim}</p>
                      <button type="button" className="ctl mt-2" onClick={() => open(c.claim)}>Follow to the sources</button>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
          {b && b.broken.length > 0 && <p className="text-xs text-muted mt-4">{b.broken.length} step(s) in this file do not resolve to a source.</p>}
        </div>
      </div>
    </div>
  );
}
