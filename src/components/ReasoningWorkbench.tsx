"use client";

import { CLAIM_INDEX_FILE, unpackClaims, type ClaimIndex } from "@/lib/reasoning/claim-index";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import type { LineageRequest } from "./LineageDrawer";
// Types only: the builder loads the argument graph, which must never reach the browser (src/lib/client-bundle.test.ts).
import type {
  ApiArgument, ApiClaim, ApiClaims, ApiDecision, ApiDowngrade, ApiIndex, ApiOpenQuestion, ApiOption, ApiProof, ApiRegulatoryEvent, ApiSupersessionChain, ApiTier, ApiTimeline,
} from "@/lib/reasoning/api-export";
// Both of these import nothing: the eligibility mirror and the label dictionary are safe in the browser.
import { evaluateEligibilityLite, OTHER_VALUE, unreadDimensionsLite } from "@/lib/reasoning/eligibility";
// The browser copy of the engine's drug safety gates, held to patient-safety.ts by ReasoningWorkbenchSafety.test.ts.
import { SAFETY_SEVERITY_LABEL, SAFETY_TOGGLES, safetyAlertsLite, safetyTogglesFor, type SafetyAlertLite, type SafetySeverityLite, type SafetyToggle } from "./ReasoningWorkbenchSafety";
import {
  DOUBT_STATUS_LABEL, ELIGIBILITY_LABEL, REASONING_TIERS, REGULATORY_CHANGE_LABEL, TIER_LABEL, VERDICT_LABEL,
  defeaterKindLabel, dimensionLabel, partialDateLabel, plural, regulatoryStatusLabel, type EligibilityStatus,
} from "@/lib/reasoning/reasoning-labels";

/**
 * The interactive half of /reasoning/. The page renders the summary as static HTML; this fetches the static reasoning
 * API (scripts/build-reasoning-api.ts) only when a reader asks: one decision file when a model is chosen, the claim
 * index when the claim search is opened, the index when the question queue is filtered, the timeline when its tab is
 * opened. Nothing here computes a tier or a ranking; it shows what the files say.
 *
 * The one thing it evaluates is eligibility, for the patient profile a reader builds: `evaluateEligibilityLite` over the
 * option branches and the cancer hierarchy the decision file carries, which the eval checks agrees with the engine.
 */

const BASE = "/api/v1/reasoning";
const TIERS = REASONING_TIERS;
const TIER_CLASS: Record<ApiTier, string> = {
  high: "bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-200 dark:border-emerald-900",
  moderate: "bg-sky-50 text-sky-800 border border-sky-200 dark:bg-sky-950/30 dark:text-sky-200 dark:border-sky-900",
  low: "bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/30 dark:text-amber-200 dark:border-amber-900",
  "very-low": "bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-950/30 dark:text-rose-200 dark:border-rose-900",
  untested: "bg-surface text-muted border border-border",
};
const ELIGIBILITY_CLASS: Record<EligibilityStatus, string> = {
  applies: "bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-200 dark:border-emerald-900",
  undetermined: "bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/30 dark:text-amber-200 dark:border-amber-900",
  ineligible: "bg-surface text-muted border border-border",
};
const PAGE = 40;
const CHAIN_PAGE = 15;
const FIELD = "rounded-lg border border-border bg-card px-3 py-1.5 text-sm";

const SAFETY_CLASS: Record<SafetySeverityLite, string> = {
  contraindicated: "bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-950/30 dark:text-rose-200 dark:border-rose-900",
  hold: "bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/30 dark:text-amber-200 dark:border-amber-900",
  warning: "bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/30 dark:text-amber-200 dark:border-amber-900",
};
const readableDrug = (d: string) => d.replace(/-/g, " ");
/** A fact the reader set, by the safety toggle's own label when it is one. */
const factLabel = (d: string) => SAFETY_TOGGLES.find((t) => t.dimension === d)?.label ?? dimensionLabel(d);

/** The provenance drawer, loaded only when a reader asks where something comes from. */
const LineageDrawer = dynamic(() => import("./LineageDrawer").then((m) => m.LineageDrawer), { ssr: false });
type Trace = (r: LineageRequest) => void;

function TraceButton({ onClick, label = "Where this comes from" }: { onClick: () => void; label?: string }) {
  return <button type="button" className="text-xs text-muted underline hover:text-foreground" onClick={onClick}>{label}</button>;
}

const trialUrl = (nct: string) => `https://clinicaltrials.gov/study/${nct}`;
const pubmedUrl = (pmid: string) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;

function useJson<T, Wire = T>(decode?: (wire: Wire) => T) {
  const cache = useRef(new Map<string, T>());
  const [state, setState] = useState<{ path?: string; data?: T; loading: boolean; error?: string }>({ loading: false });
  const load = async (path: string) => {
    const hit = cache.current.get(path);
    if (hit) { setState({ path, data: hit, loading: false }); return; }
    setState({ path, loading: true });
    try {
      const r = await fetch(`${BASE}/${path}`);
      if (!r.ok) throw new Error(String(r.status));
      const wire = await r.json();
      const data: T = decode ? decode(wire) : wire;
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
        <li key={i}><span className="font-medium text-foreground">{d.domain}</span> −{d.steps}: {d.reason}{d.status ? ` (${DOUBT_STATUS_LABEL[d.status]})` : ""}</li>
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
        <p className="text-xs text-muted mt-1"><code>{a.claim}</code> · {plural(a.independentCohorts, "independent cohort")} · {plural(a.openDoubts, "open doubt")}</p>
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

// ---------------------------------------------------------------------------------------------------------------------
// PATIENT PROFILE
// ---------------------------------------------------------------------------------------------------------------------

type Lite = Parameters<typeof evaluateEligibilityLite>[0][number];
type LiveEligibility = { eligibility: EligibilityStatus; missingDimensions: string[] };
/** The dimension a reader can set, and the values the options' branches name for it. `cancer` is the cancer itself. */
type ProfileDimension = {
  id: string; label: string; values: string[];
  /** How many options the engine named this dimension as deciding, at the decision's own situation. */
  decisive: number;
  /** True when "something else" is a real answer: the decision's situation leaves the dimension unrestricted and it is not exhaustive. */
  open: boolean;
};

const listOf = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);

/**
 * Dimensions whose values cover every person (situation.ts `DIMENSION_META`, `exhaustive`): a polyp is in one of the
 * size bands, so there is no "something else" to offer. src/lib/reasoning/api-export.test.ts holds this to the schema.
 */
export const EXHAUSTIVE_PROFILE_DIMENSIONS: readonly string[] = ["axillaryNodes", "ageBand", "polypSizeBand", "gbmAgeGroup"];

/**
 * The characteristics that can change which options apply: every dimension an option's branches restrict that the
 * decision's own situation leaves open or open to more than one value, and the cancer when branches name more than
 * one. Those the engine named as deciding an option at the decision's situation come first.
 */
export function profileDimensions(d: Pick<ApiDecision, "situation" | "options">): ProfileDimension[] {
  const situation = d.situation as unknown as Record<string, unknown>;
  const values = new Map<string, string[]>();
  const decisive = new Map<string, number>();
  const add = (k: string, v: string) => { const l = values.get(k) ?? []; if (!l.includes(v)) l.push(v); values.set(k, l); };
  for (const o of d.options) {
    for (const m of o.missingDimensions) decisive.set(m, (decisive.get(m) ?? 0) + 1);
    for (const b of o.branches as unknown as Record<string, unknown>[]) {
      for (const [k, v] of Object.entries(b)) {
        if (k === "cancer") { if (typeof v === "string") add(k, v); continue; }
        const own = listOf(situation[k]);
        for (const x of listOf(v)) if (!own.length || own.includes(x)) add(k, x);
      }
    }
  }
  const out: ProfileDimension[] = [];
  for (const [id, vs] of values) {
    if (id === "cancer") {
      const cancers = vs.filter((c) => c !== situation.cancer);
      if (cancers.length) out.push({ id, label: "Cancer", values: [String(situation.cancer), ...cancers], decisive: 0, open: false });
      continue;
    }
    const own = listOf(situation[id]);
    if (own.length === 1 || vs.length < 1) continue;
    out.push({ id, label: dimensionLabel(id), values: vs, decisive: decisive.get(id) ?? 0, open: own.length === 0 && !EXHAUSTIVE_PROFILE_DIMENSIONS.includes(id) });
  }
  return out.sort((a, b) => b.decisive - a.decisive || (a.id === "cancer" ? -1 : b.id === "cancer" ? 1 : 0) || a.label.localeCompare(b.label));
}

/**
 * The profile's "something else": a value none of the option's branches names, which the engine and its mirror read the
 * same way (eligibility.ts `OTHER_VALUE`). The select holds a printable stand-in for it.
 */
export const PROFILE_OTHER = "other-value";

/** The person the profile describes: the decision's own situation, narrowed by each value the reader chose. */
export function patientOf(d: Pick<ApiDecision, "situation">, profile: Record<string, string>): Lite {
  const out: Record<string, unknown> = { ...(d.situation as unknown as Record<string, unknown>) };
  for (const [k, v] of Object.entries(profile)) out[k] = k === "cancer" ? v : [v === PROFILE_OTHER ? OTHER_VALUE : v];
  return out as Lite;
}

function EligibilityBadge({ live }: { live: LiveEligibility }) {
  const text = live.eligibility === "undetermined" && live.missingDimensions.length
    ? `${ELIGIBILITY_LABEL.undetermined}: ${live.missingDimensions.map(dimensionLabel).join(", ")}`
    : ELIGIBILITY_LABEL[live.eligibility];
  return <span className={`chip ${ELIGIBILITY_CLASS[live.eligibility]}`} data-eligibility={live.eligibility}>{text}</span>;
}

function ProfilePanel({ d, dims, profile, setProfile, live, hideIneligible, setHideIneligible, safety, unread, alerts }: {
  d: ApiDecision; dims: ProfileDimension[]; profile: Record<string, string>; setProfile: (p: Record<string, string>) => void;
  live: Map<string, LiveEligibility>; hideIneligible: boolean; setHideIneligible: (v: boolean) => void;
  /** The safety facts worth asking for this decision, the facts set that no option is written on, and what the gates found. */
  safety: SafetyToggle[]; unread: string[]; alerts: SafetyAlertLite[];
}) {
  const labels = useMemo(() => new Map(d.options.map((o) => [o.id, o.label])), [d]);
  const counts = { applies: 0, undetermined: 0, ineligible: 0 };
  for (const l of live.values()) counts[l.eligibility]++;
  const tests = new Map<string, number>();
  for (const l of live.values()) if (l.eligibility === "undetermined") for (const m of l.missingDimensions) tests.set(m, (tests.get(m) ?? 0) + 1);
  const open = d.options.filter((o) => live.get(o.id)?.eligibility !== "ineligible").map((o) => o.id);
  const openSet = new Set(open);
  const pairs = d.pairs.filter((p) => openSet.has(p.a) && openSet.has(p.b));
  const incomparable = pairs.filter((p) => p.relation === "incomparable");
  const headToHead = pairs.filter((p) => p.relation === "head-to-head");
  // Options that remain, whose best evidence for is equally certain, and that no claim compares with each other: the
  // grades cannot put one ahead of another.
  const byId = new Map(d.options.map((o) => [o.id, o]));
  const ties: { tier: ApiTier; options: string[] }[] = [];
  for (const t of TIERS) {
    if (t === "untested") continue;
    const same = open.filter((id) => byId.get(id)?.strongestFor === t);
    if (same.length < 2) continue;
    const linked = same.some((a) => same.some((b) => a < b && headToHead.some((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a))));
    if (!linked) ties.push({ tier: t, options: same });
  }
  const set = (k: string, v: string) => { const next = { ...profile }; if (v) next[k] = v; else delete next[k]; setProfile(next); };
  const chosen = Object.keys(profile).length;
  return (
    <div className="card p-4" data-profile-filter>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-medium">Filter by patient profile</h3>
        <button type="button" className="ctl" onClick={() => setProfile({})} disabled={!chosen}>Reset profile</button>
      </div>
      <p className="text-xs text-muted mt-1">
        Set what is known about one person and leave the rest as not known. Each option then says whether it applies, does not apply, or needs a test or detail first. The profile stays in this browser. It changes who an option applies to, not the certainty of the evidence, which is graded for the people the trials counted.
      </p>
      {dims.length ? (
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {dims.map((dim) => (
            <label key={dim.id} className="text-xs text-muted flex flex-col gap-1">
              <span>{dim.label}{dim.decisive > 0 && <span className="sr-only"> (decides at least one option)</span>}{dim.decisive > 0 && <span aria-hidden> ●</span>}</span>
              <select value={profile[dim.id] ?? ""} onChange={(e) => set(dim.id, e.target.value)} className={FIELD}>
                <option value="">Not known</option>
                {dim.values.map((v) => <option key={v} value={v}>{v}</option>)}
                {dim.open && <option value={PROFILE_OTHER}>Something else</option>}
              </select>
            </label>
          ))}
        </div>
      ) : <p className="text-sm mt-2">Every option in this decision applies to the same people: there is nothing to set.</p>}
      {dims.some((x) => x.decisive > 0) && <p className="text-xs text-muted mt-2"><span aria-hidden>● </span>decides at least one option for the decision&apos;s own situation.</p>}
      {safety.length > 0 && (
        <fieldset className="mt-3 border-t border-border pt-3" data-safety-facts>
          <legend className="text-xs font-medium">Patient safety</legend>
          <p className="text-xs text-muted">No trial population in this decision is written on these. They do not change who an option applies to; they flag an option whose drugs a fact rules out, puts on hold or calls for care with.</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {safety.map((t) => (
              <label key={t.dimension} className="text-xs text-muted flex flex-col gap-1">
                <span>{t.label}</span>
                <select value={profile[t.dimension] ?? ""} onChange={(e) => set(t.dimension, e.target.value)} className={FIELD} aria-describedby={`hint-${t.dimension}`}>
                  <option value="">Not known</option>
                  {t.values.map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}
                </select>
                <span id={`hint-${t.dimension}`} className="text-[11px]">{t.hint}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {unread.length > 0 && (
        <div role="note" data-unread-facts className="mt-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
          <p><strong>Unread patient facts:</strong> {unread.map(factLabel).join(", ")}.</p>
          <p className="mt-1">
            No option in this decision is written on {unread.length === 1 ? "this fact" : "these facts"}, so the evidence did not weigh {unread.length === 1 ? "it" : "them"}: which options apply is the same whatever {unread.length === 1 ? "it is" : "they are"}.{" "}
            {unread.every((u) => SAFETY_TOGGLES.some((t) => t.dimension === u))
              ? (alerts.length
                ? `The safety checks compared ${unread.length === 1 ? "it" : "them"} with each option's drugs and flagged ${plural(new Set(alerts.map((a) => a.option)).size, "option")} below.`
                : `The safety checks compared ${unread.length === 1 ? "it" : "them"} with each option's drugs: none gives a drug ${unread.length === 1 ? "it rules" : "they rule"} out, puts on hold or calls for care with.`)
              : "A clinician must judge whether it changes anything."}
          </p>
        </div>
      )}
      <div className="mt-3 text-sm space-y-2" aria-live="polite">
        <p><strong>{chosen ? "With this profile" : "With nothing set"}:</strong> {plural(counts.applies, "option applies", "options apply")}, {plural(counts.undetermined, "needs", "need")} testing or a detail first, {plural(counts.ineligible, "does", "do")} not apply.</p>
        {tests.size > 0 && (
          <p className="text-xs">What would settle the rest: {[...tests].sort((a, b) => b[1] - a[1]).map(([m, n]) => `${dimensionLabel(m)} (${plural(n, "option")})`).join("; ")}.</p>
        )}
        {incomparable.length > 0 && (
          <p className="text-xs">
            {plural(incomparable.length, "pair")} of the options still open {incomparable.length === 1 ? "has" : "have"} never been compared in one trial, so any ordering between them would compare across trials:{" "}
            {incomparable.slice(0, 6).map((p) => `${labels.get(p.a)} and ${labels.get(p.b)}`).join("; ")}{incomparable.length > 6 ? `; and ${incomparable.length - 6} more` : ""}.
          </p>
        )}
        {ties.map((t) => (
          <p key={t.tier} className="text-xs">
            Evidence of the same certainty ({TIER_LABEL[t.tier].toLowerCase()}) and no direct comparison: {t.options.map((id) => labels.get(id)).join(", ")}. The grades cannot put one of these ahead of another.
          </p>
        ))}
        <label className="text-xs flex items-center gap-2"><input type="checkbox" checked={hideIneligible} onChange={(e) => setHideIneligible(e.target.checked)} /> Hide options that do not apply</label>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------------
// DECISIONS
// ---------------------------------------------------------------------------------------------------------------------

function OptionCard({ o, labels, model, trace, live, alerts = [] }: { o: ApiOption; labels: Map<string, string>; model: string; trace: Trace; live?: LiveEligibility; alerts?: SafetyAlertLite[] }) {
  const name = (id: string) => labels.get(id) ?? id;
  const claim = (claimId: string) => () => trace({ kind: "claim", claimId, file: { decision: model } });
  return (
    <li className={`card p-4 ${live?.eligibility === "ineligible" ? "opacity-70" : ""}`} data-option={o.id}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-medium">{o.label}</h3>
        <span className="chip">{VERDICT_LABEL[o.verdict]}</span>
      </div>
      {live && <p className="mt-1"><EligibilityBadge live={live} /></p>}
      {alerts.length > 0 && (
        <ul className="mt-1 space-y-1" data-safety-alerts>
          {alerts.map((a) => (
            <li key={a.gate} className="text-xs">
              <span className={`chip ${SAFETY_CLASS[a.severity]}`} data-safety={a.severity}>{SAFETY_SEVERITY_LABEL[a.severity]}: {a.drugs.map(readableDrug).join(", ")}</span>{" "}
              <span className="text-muted">{a.basis}{a.deferredToModel ? " Other options in this decision are written on this fact, so it is a caution here, not an exclusion." : ""}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted mt-1">Best evidence for: <TierChip tier={o.strongestFor} /> · against: <TierChip tier={o.strongestAgainst} /></p>
      <p className="mt-1"><TraceButton onClick={() => trace({ kind: "option", modelId: model, optionId: o.id })} label="Trace this option to its sources" /></p>
      {!live && o.missingDimensions.length > 0 && <p className="text-xs text-muted mt-1">Turns on: {o.missingDimensions.map(dimensionLabel).join(", ")}</p>}
      <details className="mt-2">
        <summary className="cursor-pointer text-xs text-muted">Who it applies to ({plural(o.appliesTo.length, "branch", "branches")})</summary>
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
          <ul className="text-sm space-y-1">{o.openDefeaters.map((d) => <li key={d.id}>{d.statement} <span className="text-xs text-muted">({defeaterKindLabel(d.kind).toLowerCase()})</span></li>)}</ul></>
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
  const dims = useMemo(() => profileDimensions(d), [d]);
  const parents = useMemo(() => new Map(Object.entries(d.cancerParents)), [d]);
  const [profile, setProfile] = useState<Record<string, string>>({});
  const [hideIneligible, setHideIneligible] = useState(false);
  const safety = useMemo(() => safetyTogglesFor(d.options, d.situation as unknown as Lite, parents), [d, parents]);
  const { live, unread, alerts } = useMemo(() => {
    const person = patientOf(d, profile);
    return {
      live: new Map(d.options.map((o) => [o.id, evaluateEligibilityLite(o.branches as unknown as Lite[], person, parents) as LiveEligibility])),
      unread: unreadDimensionsLite(d.options.map((o) => o.branches as unknown as Lite[]), d.situation as unknown as Lite, person, parents),
      alerts: safetyAlertsLite(d.options, d.situation as unknown as Lite, person, parents),
    };
  }, [d, profile, parents]);
  const h2h = d.pairs.filter((p) => p.relation === "head-to-head");
  const incomparable = d.pairs.filter((p) => p.relation === "incomparable");
  const shown = d.ranking.map((id) => byId.get(id)).filter((o): o is ApiOption => !!o).filter((o) => !hideIneligible || live.get(o.id)?.eligibility !== "ineligible");
  return (
    <div className="mt-4 space-y-4">
      <p className="text-sm text-muted">Compared for the decision&apos;s own situation: <code className="break-words">{d.situationText}</code>. An option that depends on the person turns on a detail this situation leaves open.</p>
      <ProfilePanel d={d} dims={dims} profile={profile} setProfile={setProfile} live={live} hideIneligible={hideIneligible} setHideIneligible={setHideIneligible} safety={safety} unread={unread} alerts={alerts} />
      <ol className="grid gap-3 lg:grid-cols-2">{shown.map((o) => <OptionCard key={o.id} o={o} labels={labels} model={d.id} trace={trace} live={live.get(o.id)} alerts={alerts.filter((a) => a.option === o.id)} />)}</ol>
      {shown.length < d.options.length && <p className="text-xs text-muted">{plural(d.options.length - shown.length, "option")} hidden because {d.options.length - shown.length === 1 ? "it does" : "they do"} not apply to this profile.</p>}
      <div className="card p-4">
        <h3 className="font-medium">Which options can be weighed against each other</h3>
        <p className="text-xs text-muted mt-1">A pair is head-to-head when a claim compares one option with the other. Any other ordering would compare across trials, which is not evidence of a difference.</p>
        {h2h.length > 0
          ? <ul className="text-sm mt-2 space-y-1">{h2h.map((p) => <li key={`${p.a}|${p.b}`}>{labels.get(p.a)} <span className="text-muted">vs</span> {labels.get(p.b)} <span className="text-xs text-muted">({p.claims.join(", ")})</span></li>)}</ul>
          : <p className="text-sm mt-2">No pair of options in this model is compared head to head.</p>}
        <p className="text-xs text-muted mt-2">{incomparable.length} of {plural(d.pairs.length, "pair")} have no head-to-head claim.</p>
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
          <div className="text-xs text-muted">Moves {plural(q.options.length, "option")}, {plural(q.claims.length, "claim")}, {plural(q.inputs.length, "model input")}{q.unblocksOptions.length ? `; last open question for ${q.unblocksOptions.length}` : ""}</div>
        </li>
      ))}
    </ol>
  );
}

// ---------------------------------------------------------------------------------------------------------------------
// CLAIMS AND QUESTIONS
// ---------------------------------------------------------------------------------------------------------------------

function ClaimRow({ c, trace }: { c: ApiClaim; trace: Trace }) {
  return (
    <li className="py-2">
      <div className="flex flex-wrap items-baseline gap-2"><TierChip tier={c.tier} /><span className="text-xs text-muted">{c.kind} · {c.cancer}</span>{c.openDefeaters.length > 0 && <span className="chip">{plural(c.openDefeaters.length, "open objection")}</span>}</div>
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

/** Filters a link can set: /reasoning/?tab=claims&cancer=<id>&q=<words> opens the claim search with them, loaded. */
type ClaimPreset = { trial?: string; q?: string; cancer?: string };

function ClaimSearch({ trace, preset }: { trace: Trace; preset?: ClaimPreset }) {
  const [state, load] = useJson<ApiClaims & Pick<ClaimIndex, "byTrial">, ClaimIndex>(
    wire => ({ ...unpackClaims(wire), byTrial: wire.byTrial }));
  const [trial, setTrial] = useState(preset?.trial ?? "");
  const [q, setQ] = useState(preset?.q ?? "");
  const [cancer, setCancer] = useState(preset?.cancer ?? "");
  // A link that set filters wants the results, not a button: load once on arrival.
  useEffect(() => {
    if (preset && !state.data && !state.loading) void load(CLAIM_INDEX_FILE);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [tier, setTier] = useState("");
  const [open, setOpen] = useState("");
  // How many rows are shown, for the current filters: changing a filter starts again at one page.
  const claims = state.data?.claims;
  const cancers = useMemo(() => [...new Set((claims ?? []).map((c) => c.cancer))].sort(), [claims]);
  // A cancer from a link that no claim names is dropped, not applied: the select has no such option and would read
  // "Any" over an empty list. The reader is told which one was set aside.
  const dropped = claims && cancer && !cancers.includes(cancer) ? cancer : undefined;
  const active = dropped ? "" : cancer;
  const sig = `${trial}|${q}|${active}|${tier}|${open}`;
  const [paging, setPaging] = useState({ sig, n: PAGE });
  const shown = paging.sig === sig ? paging.n : PAGE;
  const hits = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const offsets = trial && state.data && Object.hasOwn(state.data.byTrial, trial) ? state.data.byTrial[trial] : [];
    const candidates = trial && claims ? offsets.map(i => claims[i]) : claims ?? [];
    return candidates.filter((c) => (!active || c.cancer === active) && (!tier || c.tier === tier)
      && (!open || (c.openDefeaters.length > 0) === (open === "yes"))
      && terms.every((t) => `${c.id} ${c.statement}`.toLowerCase().includes(t)));
  }, [claims, q, active, tier, open, trial, state.data]);
  if (!claims) {
    return (
      <div className="mt-3">
        <button type="button" className="ctl" onClick={() => load(CLAIM_INDEX_FILE)} disabled={state.loading}>{state.loading ? "Loading claims…" : "Load the claims"}</button>
        {state.error && <p className="text-sm text-muted mt-2" role="status">{state.error}</p>}
      </div>
    );
  }
  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2 items-end">
        <label className="text-xs text-muted flex flex-col gap-1">Words in the claim<input type="search" value={q} onChange={(e) => setQ(e.target.value)} className={`${FIELD} w-64`} /></label>
        <label className="text-xs text-muted flex flex-col gap-1">Cancer<select value={active} onChange={(e) => setCancer(e.target.value)} className={FIELD}><option value="">Any</option>{cancers.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
        <label className="text-xs text-muted flex flex-col gap-1">Certainty<select value={tier} onChange={(e) => setTier(e.target.value)} className={FIELD}><option value="">Any</option>{TIERS.map((t) => <option key={t} value={t}>{TIER_LABEL[t]}</option>)}</select></label>
        <label className="text-xs text-muted flex flex-col gap-1">Open objections<select value={open} onChange={(e) => setOpen(e.target.value)} className={FIELD}><option value="">Any</option><option value="yes">Some</option><option value="no">None</option></select></label>
      </div>
      {trial && <p className="text-sm mt-2">Claims citing {trial} · <button type="button" className="underline" onClick={() => setTrial("")}>Clear trial filter</button></p>}
      {dropped && <p className="text-sm text-muted mt-2" role="status">No claim is recorded for the cancer “{dropped}” in the link, so claims for every cancer are shown.</p>}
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
        <select value={cancer} onChange={(e) => pick(e.target.value)} className={FIELD}>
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

// ---------------------------------------------------------------------------------------------------------------------
// TIMELINE
// ---------------------------------------------------------------------------------------------------------------------

/** A claim id that opens the provenance drawer, and is also a link a reader can copy: /reasoning/?claim=<id>&slice=<slice>. */
function ClaimLink({ id, slices, trace }: { id: string; slices: Record<string, string>; trace: Trace }) {
  const slice = slices[id];
  if (!slice) return <code className="text-xs">{id}</code>;
  const open = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    trace({ kind: "claim", claimId: id, file: { slice } });
  };
  return <a href={`?tab=timeline&claim=${encodeURIComponent(id)}&slice=${encodeURIComponent(slice)}`} onClick={open} className="chip chip-ref text-xs" title="Follow this claim to its sources"><code>{id}</code></a>;
}

function ClaimLinks({ ids, slices, trace, label }: { ids: string[]; slices: Record<string, string>; trace: Trace; label: ReactNode }) {
  if (!ids.length) return null;
  return <p className="text-xs mt-1 flex flex-wrap items-center gap-1"><span className="text-muted">{label}</span>{ids.map((id) => <ClaimLink key={id} id={id} slices={slices} trace={trace} />)}</p>;
}

function RegulatoryEvent({ e, t, trace }: { e: ApiRegulatoryEvent; t: ApiTimeline; trace: Trace }) {
  return (
    <li className="relative ps-4 border-s border-border py-1.5" data-regulatory-event={e.id}>
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="text-sm font-medium tabular-nums">{partialDateLabel(e.date)}</span>
        <span className="chip">{e.authority}</span>
        <span className="text-sm">{e.identifier}</span>
      </div>
      <p className="text-xs text-muted mt-0.5">{REGULATORY_CHANGE_LABEL[e.kind]}{e.supersedes ? ` (replacing ${e.supersedes})` : ""} · {regulatoryStatusLabel(e.status)}{e.replaced ? " · since replaced" : ""}</p>
      <p className="text-sm mt-1">{e.summary}</p>
      <p className="text-xs mt-1 flex flex-wrap gap-1 items-center">
        <a href={e.url} className="chip chip-ref" rel="noopener noreferrer" target="_blank">{e.authority} source</a>
        <span className="text-muted">read {partialDateLabel(e.checkedOn)}</span>
      </p>
      <ClaimLinks ids={e.affectedClaims} slices={t.claimSlices} trace={trace} label="Claims resting on it:" />
      {e.affectedToolCards.length > 0 && (
        <p className="text-xs mt-1 flex flex-wrap items-center gap-1"><span className="text-muted">Decision aids quoting it:</span>
          {[...new Set(e.affectedToolCards.map((c) => c.split("#")[0]))].map((tool) => <a key={tool} href={`/tools/${tool}/`} className="chip chip-ref">{tool}</a>)}
        </p>
      )}
    </li>
  );
}

function Regulatory({ t, trace }: { t: ApiTimeline; trace: Trace }) {
  const r = t.regulatory;
  const [since, setSince] = useState(r.windows[0]?.asOf ?? "");
  const w = r.windows.find((x) => x.asOf === since);
  const byId = new Map(r.events.map((e) => [e.id, e]));
  return (
    <div className="card p-4">
      <h3 className="font-medium">How the regulatory standing changed</h3>
      <p className="text-xs text-muted mt-1">
        Each appraisal, guideline version, approval and label a claim or a decision aid quotes, dated as the source dates it: a year or a month is not rounded to a day. The sources were read between {partialDateLabel(r.checkedFrom)} and {partialDateLabel(r.checkedTo)}; that last reading is &ldquo;now&rdquo; here.
      </p>
      {r.windows.length > 0 && (
        <div className="mt-3">
          <label className="text-xs text-muted flex flex-col gap-1 w-fit">Changes since
            <select value={since} onChange={(e) => setSince(e.target.value)} className={FIELD}>
              {r.windows.map((x) => <option key={x.asOf} value={x.asOf}>{partialDateLabel(x.asOf)}{x.asOf === r.checkedFrom ? " (the earliest reading)" : ""}</option>)}
            </select>
          </label>
          {w && (
            <div className="text-sm mt-2" aria-live="polite">
              <p>{plural(w.transitions.length, "change")} between {partialDateLabel(w.asOf)} and {partialDateLabel(w.current)}, touching {plural(w.affectedClaims.length, "claim")} and {plural(w.affectedToolCards.length, "decision-aid card")}.</p>
              {w.transitions.length > 0 && (
                <ul className="text-xs mt-1 space-y-0.5 list-disc ps-4">
                  {w.transitions.map((x) => (
                    <li key={x.recordId}>{partialDateLabel(x.date)}: {byId.get(x.recordId)?.identifier ?? x.recordId}, {REGULATORY_CHANGE_LABEL[x.kind].toLowerCase()} ({regulatoryStatusLabel(x.to).toLowerCase()}){x.certainty === "possible" ? "; the source dates it only to a month or a year that straddles this window" : ""}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
      <h4 className="kicker mt-4">Every dated change, oldest first</h4>
      <ol className="mt-2 space-y-1">{r.events.map((e) => <RegulatoryEvent key={e.id} e={e} t={t} trace={trace} />)}</ol>
      {r.undated.length > 0 && (
        <>
          <h4 className="kicker mt-4">Not dated by any source we hold</h4>
          <p className="text-xs text-muted mt-1">These are named rather than placed on the timeline by a guess.</p>
          <ul className="mt-2 space-y-2">
            {r.undated.map((u) => (
              <li key={u.id} className="text-sm">
                <span className="chip">{u.authority}</span> {u.identifier} <span className="text-xs text-muted">· {regulatoryStatusLabel(u.status)}</span>
                <p className="text-xs text-muted mt-0.5">{u.note}</p>
                <p className="text-xs mt-1"><a href={u.url} className="chip chip-ref" rel="noopener noreferrer" target="_blank">{u.authority} source</a></p>
                <ClaimLinks ids={u.affectedClaims} slices={t.claimSlices} trace={trace} label="Claims resting on it:" />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function Chain({ c, t, trace }: { c: ApiSupersessionChain; t: ApiTimeline; trace: Trace }) {
  return (
    <li className="card p-3" data-chain={c.head}>
      <div className="flex flex-wrap items-baseline gap-2">
        {c.trials.map((id) => (t.trialRoutes[id] ? <a key={id} href={t.trialRoutes[id]} className="font-medium hover:underline">{id}</a> : <code key={id}>{id}</code>))}
        <span className="text-sm">{c.endpoint}</span>
        <span className="text-xs text-muted">· {plural(c.cuts.length, "data cut")}</span>
      </div>
      <details className="mt-1"><summary className="cursor-pointer text-xs text-muted">Who the latest cut counts</summary><p className="text-xs mt-1">{c.population}</p></details>
      <ol className="mt-2 space-y-1">
        {c.cuts.map((x, i) => {
          const head = i === c.cuts.length - 1;
          return (
            <li key={x.resultId} className={`relative ps-4 border-s ${head ? "border-foreground" : "border-border"} text-sm`}>
              <span className="tabular-nums font-medium">{x.year ?? "Year not recorded"}</span>
              {" "}<span className={head ? "" : "text-muted"}>{x.figure}</span>
              {x.followUp && <span className="text-xs text-muted"> · {x.followUp}</span>}
              {x.final === false && <span className="text-xs text-muted"> · interim</span>}
              {head && <span className="chip ms-1 text-xs">Latest</span>}
              <span className="ms-1 inline-flex flex-wrap gap-1 align-middle">
                <a href={pubmedUrl(x.pmid)} className="chip chip-ref text-xs" rel="noopener noreferrer" target="_blank">PMID {x.pmid}</a>
                {x.paperRoute && <a href={x.paperRoute} className="chip chip-ref text-xs">Paper on OnCo</a>}
              </span>
            </li>
          );
        })}
      </ol>
      <ClaimLinks ids={c.citingHead} slices={t.claimSlices} trace={trace} label="Claims citing the latest cut:" />
      <ClaimLinks ids={c.citingEarlierOnly} slices={t.claimSlices} trace={trace} label={<strong>Still citing an earlier cut only:</strong>} />
    </li>
  );
}

function Supersessions({ t, trace }: { t: ApiTimeline; trace: Trace }) {
  const [q, setQ] = useState("");
  const [staleOnly, setStaleOnly] = useState(false);
  const sig = `${q}|${staleOnly}`;
  const [paging, setPaging] = useState({ sig, n: CHAIN_PAGE });
  const shown = paging.sig === sig ? paging.n : CHAIN_PAGE;
  const hits = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    return t.supersessions.filter((c) => (!staleOnly || c.citingEarlierOnly.length > 0)
      && terms.every((w) => `${c.head} ${c.trials.join(" ")} ${c.endpoint}`.toLowerCase().includes(w)));
  }, [t, q, staleOnly]);
  const stale = t.supersessions.filter((c) => c.citingEarlierOnly.length > 0).length;
  return (
    <div className="card p-4">
      <h3 className="font-medium">Data cuts that replaced earlier ones</h3>
      <p className="text-xs text-muted mt-1">
        A trial reports the same estimate again as follow-up grows. Each chain runs from its earliest cut to its latest, newest chain first, with the figure each cut printed and the claims that cite it. {stale ? `${plural(stale, "chain")} still ${stale === 1 ? "has" : "have"} a claim citing only an earlier cut.` : "No claim cites only an earlier cut of any chain."}
      </p>
      <div className="flex flex-wrap gap-2 items-end mt-3">
        <label className="text-xs text-muted flex flex-col gap-1">Trial or endpoint<input type="search" value={q} onChange={(e) => setQ(e.target.value)} className={`${FIELD} w-64`} /></label>
        {stale > 0 && <label className="text-xs flex items-center gap-2"><input type="checkbox" checked={staleOnly} onChange={(e) => setStaleOnly(e.target.checked)} /> Only chains with a claim on an earlier cut</label>}
      </div>
      <p className="text-sm text-muted mt-2" aria-live="polite">{hits.length} of {plural(t.supersessions.length, "chain")}</p>
      <ul className="mt-2 space-y-2">{hits.slice(0, shown).map((c) => <Chain key={c.head} c={c} t={t} trace={trace} />)}</ul>
      {hits.length > shown && <button type="button" className="ctl mt-2" onClick={() => setPaging({ sig, n: shown + CHAIN_PAGE })}>Show {Math.min(CHAIN_PAGE, hits.length - shown)} more</button>}
    </div>
  );
}

function Timeline({ active, trace }: { active: boolean; trace: Trace }) {
  const [state, load] = useJson<ApiTimeline>();
  useEffect(() => {
    if (active && !state.data && !state.loading && !state.error) void load("timeline.json");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);
  return (
    <div className="mt-3 space-y-4">
      <div aria-live="polite">
        {state.loading && <p className="text-sm text-muted">Loading the timeline…</p>}
        {state.error && <p className="text-sm text-muted">{state.error} <button type="button" className="ctl ms-2" onClick={() => load("timeline.json")}>Try again</button></p>}
      </div>
      {state.data && <Regulatory t={state.data} trace={trace} />}
      {state.data && <Supersessions t={state.data} trace={trace} />}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------------
// TABS
// ---------------------------------------------------------------------------------------------------------------------

const TABS = [
  { id: "decisions", label: "Explore a decision" },
  { id: "claims", label: "Search the claims" },
  { id: "questions", label: "Open questions by cancer" },
  { id: "timeline", label: "Freshness and regulatory timeline" },
] as const;
type Tab = (typeof TABS)[number]["id"];

/**
 * What the files on this page were built from, as hashes a reviewer or a script can check: the SHA-256 of the argument
 * graph and the Merkle root over every claim's proof bundle (index.json's `proof`), with the proof manifest, which names
 * every bundle's root and one root over all of them. Each bundle is verified against the graph before it is written.
 */
function ProvenanceHeader({ proof }: { proof: ApiProof }) {
  return (
    <div className="card mt-3 p-3 text-xs" data-proof-root={proof.claimsMerkleRoot}>
      <h3 className="kicker">Provenance and audit</h3>
      <dl className="mt-1.5 grid gap-x-3 gap-y-1 sm:grid-cols-[max-content_1fr]">
        <dt className="text-muted">Argument graph SHA-256</dt><dd><code className="break-all">{proof.graphSha256}</code></dd>
        <dt className="text-muted">Merkle root of {plural(proof.claims, "claim proof")}</dt><dd><code className="break-all">{proof.claimsMerkleRoot}</code></dd>
      </dl>
      <p className="mt-1.5 text-muted">
        Every claim, decision option, model input and decision-aid card has a proof bundle: the hashes of the statements, results and sources it rests on, folded into one Merkle root. Each is checked against the graph before it is published, and the build stops if one does not verify. The <a className="underline" href={`${BASE}/proofs/manifest.json`} type="application/json" aria-label="proof manifest (JSON file): every proof bundle's Merkle root and the claims root shown above">proof manifest</a> <span className="text-muted">(JSON)</span> lists every root with one root over all of them; any claim opens its sources.
      </p>
    </div>
  );
}

export function ReasoningWorkbench({ decisions, cancers, proof }: { decisions: { id: string; title: string; cancer: string; options: number }[]; cancers: string[]; proof?: ApiProof }) {
  const [state, load] = useJson<ApiDecision>();
  const [chosen, setChosen] = useState("");
  const [tab, setTab] = useState<Tab>("decisions");
  const [tracing, setTracing] = useState<LineageRequest | null>(null);
  const [claimPreset, setClaimPreset] = useState<ClaimPreset | undefined>(undefined);
  const tabRefs = useRef(new Map<Tab, HTMLButtonElement>());
  const choose = (id: string) => { setChosen(id); if (id) void load(`decisions/${id}.json`); };
  // Links from the WebMCP tools and the timeline, deferred so the first render matches the static HTML:
  //   ?decision=<id>                 opens that model;
  //   ?tab=claims|questions|timeline opens that tab;
  //   ?claim=<id>&slice=<slice>      opens the provenance drawer on that claim;
  //   ?tab=claims&cancer=<id>&q=<w>  opens the claim search with those filters (from a record page or Ask).
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const params = new URLSearchParams(window.location.search);
      const id = params.get("decision");
      if (id && decisions.some((d) => d.id === id)) choose(id);
      const asked = params.get("tab");
      const t = TABS.find((x) => x.id === asked);
      if (t) setTab(t.id);
      const pc = params.get("cancer"), pq = params.get("q"), trial = params.get("trial");
      if (t?.id === "claims" && (pc || pq || trial)) {
        setClaimPreset({ trial: trial ?? undefined, cancer: pc && /^[a-z0-9-]+$/.test(pc) ? pc : undefined, q: pq ? pq.slice(0, 80) : undefined });
      }
      const claim = params.get("claim"), slice = params.get("slice");
      if (claim && slice && /^[a-z0-9-]+$/.test(claim) && /^[a-z0-9-]+$/.test(slice)) setTracing({ kind: "claim", claimId: claim, file: { slice } });
    });
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const i = TABS.findIndex((x) => x.id === tab);
    const next = e.key === "ArrowRight" ? (i + 1) % TABS.length : e.key === "ArrowLeft" ? (i - 1 + TABS.length) % TABS.length : e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    setTab(TABS[next].id);
    tabRefs.current.get(TABS[next].id)?.focus();
  };
  const panel = (id: Tab, children: ReactNode) => (
    <section role="tabpanel" id={`wb-panel-${id}`} aria-labelledby={`wb-tab-${id}`} hidden={tab !== id} className="pt-4" tabIndex={0}>{children}</section>
  );
  return (
    <div>
      <h2 className="text-lg font-semibold">Work through the reasoning</h2>
      {proof && <ProvenanceHeader proof={proof} />}
      <div role="tablist" aria-label="Reasoning workbench" className="mt-3 flex flex-wrap gap-2 border-b border-border pb-2">
        {TABS.map((x) => (
          <button key={x.id} type="button" role="tab" id={`wb-tab-${x.id}`} aria-selected={tab === x.id} aria-controls={`wb-panel-${x.id}`} tabIndex={tab === x.id ? 0 : -1}
            ref={(el) => { if (el) tabRefs.current.set(x.id, el); }} onClick={() => setTab(x.id)} onKeyDown={onTabKey}
            className={`chip border ${tab === x.id ? "bg-foreground text-background border-foreground" : "bg-card border-border hover:bg-foreground/5"}`}>
            {x.label}
          </button>
        ))}
      </div>
      {panel("decisions", <>
        <h3 id="wb-decisions" className="text-base font-semibold">Explore a decision</h3>
        <p className="text-sm text-muted mt-1">Each option with the certainty of the evidence for and against it, every downgrade, what is not yet answered, and which options a trial has compared directly. Set a patient profile to see which options apply to one person.</p>
        <label className="text-xs text-muted flex flex-col gap-1 mt-3 w-fit">Decision
          <select value={chosen} onChange={(e) => choose(e.target.value)} className={`${FIELD} max-w-full`}>
            <option value="">Choose a decision</option>
            {decisions.map((d) => <option key={d.id} value={d.id}>{d.title} ({d.options} options)</option>)}
          </select>
        </label>
        <div aria-live="polite">
          {state.loading && <p className="text-sm text-muted mt-3">Loading…</p>}
          {state.error && <p className="text-sm text-muted mt-3">{state.error}</p>}
        </div>
        {state.data && state.data.id === chosen && <DecisionView key={state.data.id} d={state.data} trace={setTracing} />}
      </>)}
      {panel("claims", <>
        <h3 id="wb-claims" className="text-base font-semibold">Search the claims</h3>
        <p className="text-sm text-muted mt-1">Every structured claim, filtered by cancer, certainty or whether an objection to it is still unanswered.</p>
        <ClaimSearch key={claimPreset ? "preset" : "plain"} trace={setTracing} preset={claimPreset} />
      </>)}
      {panel("questions", <>
        <h3 id="wb-questions" className="text-base font-semibold">Open questions for one cancer</h3>
        <p className="text-sm text-muted mt-1">The same ranking as above, within the decisions about one cancer.</p>
        <QuestionQueue cancers={cancers} />
      </>)}
      {panel("timeline", <>
        <h3 id="wb-timeline" className="text-base font-semibold">Freshness and regulatory timeline</h3>
        <p className="text-sm text-muted mt-1">What changed over time: later data cuts that replaced a trial&apos;s earlier figures, and appraisals, guidelines and labels that took effect, were replaced or were withdrawn. Any claim opens its sources.</p>
        <Timeline active={tab === "timeline"} trace={setTracing} />
      </>)}
      {tracing && <LineageDrawer request={tracing} onClose={() => setTracing(null)} />}
    </div>
  );
}
