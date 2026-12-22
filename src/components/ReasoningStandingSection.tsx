import Link from "next/link";
import type { ReactNode } from "react";
import type { Entity } from "@/lib/schema";
import { namedSlices } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import { routeFor } from "@/lib/kinds";
import {
  cancerReasoningView, drugReasoningView, trialReasoningView,
  type CancerReasoningView, type ChainView, type ClaimView, type CutView, type DrugCancerView, type DrugReasoningView, type ModelRef, type TrialReasoningView,
} from "@/lib/reasoning/entity-views";
import type { GradeTier, TrialFreshness } from "@/lib/reasoning/reasoner";
import { claimProofHandle, graphSha256 } from "@/lib/reasoning/proof-handle";
import { claimKindLabel, domainLabel, REASONING_TIERS, TIER_LABEL } from "@/lib/reasoning/reasoning-labels";

/**
 * WHAT THE ARGUMENT GRAPH SAYS ABOUT THIS RECORD, on the record's own page.
 *
 * A pure server component: no client JavaScript, no hydration, expandable parts are native <details>. It renders on the
 * trial, medicine and cancer records the graph models (src/lib/reasoning/entity-views.ts) and on no other, so the
 * ~19,000 records it does not model pay nothing for it. It sits under the record's own sections, never above them.
 *
 * What it shows is what the reasoner computes, stated: the order of a trial's data cuts and which is the latest; each
 * claim's certainty tier (GRADE) with the ledger of what lowered it; the doubts nobody has answered; and the registered
 * trials that could answer them. It puts no probability on anything and picks no treatment.
 *
 * Its foot is a proof handle: how many claims the section draws on, the SHA-256 of the argument graph they come from,
 * and the proof bundle of the first claim shown, built and verified here against that graph, with links to open the
 * claim's sources in /reasoning/ and to read the bundle (scripts/build-proof-api.ts writes it). No claim id is printed.
 */

const TIER_BAR: Record<GradeTier, string> = { high: "bg-emerald-500", moderate: "bg-sky-500", low: "bg-amber-500", "very-low": "bg-orange-500", untested: "bg-stone-400" };
const TIERS = REASONING_TIERS;

const SMALL = "text-[13px] leading-snug";
/**
 * The furniture a section repeats on every claim is one short class each (.rs-* in globals.css), for the reason the
 * year rows carry .yr-*: a medicine's section prints dozens of claims, and the Tailwind utilities were a large part of
 * each one's markup. The section's budget is in src/lib/reasoning/entity-views.test.ts.
 */

/** Whether the graph holds anything for this record: the page asks before it builds the section, so a record without it costs nothing. */
export function hasReasoningStanding(e: Entity): boolean {
  return e.kind === "trial" ? !!trialReasoningView(e.id) : e.kind === "drug" ? !!drugReasoningView(e.id) : e.kind === "cancer" ? !!cancerReasoningView(e.id) : false;
}

/**
 * How much of the section a page prints. "full" is the whole section. "summary" is for a cancer hub whose Trials and
 * papers section has its own page (/cancers/<id>/evidence/): the hub keeps the heading, the certainty bar, a plain list
 * of the decisions modelled with their aids, the caveat and the proof trace, and links to the whole section on that
 * page, which renders it in full. Only cancer sections have a summary; a trial or medicine section is always whole.
 */
export type StandingMode = "summary" | "full";

export function ReasoningStandingSection({ e, mode = "full" }: { e: Entity; mode?: StandingMode }) {
  if (e.kind === "trial") { const v = trialReasoningView(e.id); return v ? <TrialStanding v={v} name={e.name} /> : null; }
  if (e.kind === "drug") { const v = drugReasoningView(e.id); return v ? <DrugStanding v={v} name={e.name} /> : null; }
  if (e.kind === "cancer") { const v = cancerReasoningView(e.id); return v ? (mode === "summary" ? <CancerSummary v={v} name={e.name} /> : <CancerStanding v={v} name={e.name} />) : null; }
  return null;
}

// ---------------------------------------------------------------------------------------------------------------------
// PROOF HANDLE
// ---------------------------------------------------------------------------------------------------------------------

/** Claim id to the slice file that holds it, which the /reasoning/ provenance drawer needs to open the claim. */
let sliceOf: Map<string, string> | undefined;
const SLICES = namedSlices as unknown as readonly (readonly [string, { readonly claims: readonly { id: string }[] }])[];
const claimSlice = (id: string) => (sliceOf ??= new Map(SLICES.flatMap(([slice, data]) => data.claims.map((c) => [c.id, slice] as const)))).get(id);

/** The claim's place in the /reasoning/ workbench, when its slice is known. */
const claimTrace = (claimId: string) => {
  const slice = claimSlice(claimId);
  return slice ? `/reasoning/?claim=${encodeURIComponent(claimId)}&slice=${encodeURIComponent(slice)}` : undefined;
};

/**
 * The foot of the section: claim count, graph hash, and the verified proof of the first claim shown. Server-rendered, a
 * few hundred bytes. `where` says where that claim is printed: above it, or on the page the summary links to.
 */
function ProofTrace({ claims, first, where = "above" }: { claims: number; first?: string; where?: string }) {
  const sha = graphSha256();
  const handle = first ? claimProofHandle(first) : null;
  const p = handle && { verified: handle.verified, bundle: handle.href, trace: claimTrace(first!) };
  return (
    <p className="mt-3 max-w-3xl text-xs text-muted" data-proof-trace={p ? (p.verified ? "verified" : "failed") : "none"}>
      <span className="font-medium text-foreground">{p?.verified ? "Verified proof trace" : "Proof trace"}</span>{`: ${claims} ${claims === 1 ? "claim" : "claims"} from argument graph `}<code>{sha.slice(0, 12)}</code>{". "}
      {p ? <>{`The SHA-256 proof of the first claim ${where} ${p.verified ? "verifies against it" : "does not verify against it"}.`}{p.trace ? <> <Link className="underline" href={p.trace}>Follow it to its sources</Link> or <a className="underline" href={p.bundle}>read the proof</a>.</> : <> <a className="underline" href={p.bundle}>Read the proof</a>.</>}</>
        : <>Every claim&rsquo;s proof is in the <Link className="underline" href="/reasoning/">reasoning workbench</Link>.</>}
    </p>
  );
}

/** The first claim each kind of section shows, so the footer's "first claim above" is the one a reader sees first. */
const firstShown = {
  trial: (v: TrialReasoningView) => v.claims[0]?.id,
  drug: (v: DrugReasoningView) => { const c = v.byCancer[0]; return c && (c.efficacy[0] ?? c.overallSurvival[0] ?? c.safety[0] ?? c.absence[0])?.id; },
  cancer: (v: CancerReasoningView) => v.weakestClaims[0]?.id,
};

// ---------------------------------------------------------------------------------------------------------------------
// SHARED PIECES
// ---------------------------------------------------------------------------------------------------------------------

function Frame({ kind, title, lede, children, proof }: { kind: string; title: string; lede: ReactNode; children: ReactNode; proof: ReactNode }) {
  return (
    <section id="evidence-standing" className="mt-10 scroll-mt-28" aria-labelledby="evidence-standing-h" data-reasoning-standing={kind}>
      <div className="kicker mb-1">Evidence standing</div>
      <h2 id="evidence-standing-h" className="text-lg font-semibold tracking-tight">{title}</h2>
      <p className="mt-1 max-w-3xl text-sm text-muted">{lede}</p>
      <div className="mt-4 space-y-5">{children}</div>
      <p className="mt-4 max-w-3xl text-xs text-muted">Figures are results in the study populations named, not forecasts for one person. A certainty rating is about how far the evidence can be trusted for the people it counted, and a person&rsquo;s own stage, subtype and health change what applies to them.</p>
      {proof}
    </section>
  );
}

/** The certainty as a dot and a word: colour never carries it alone, and the markup stays small on a page that repeats it. */
function TierPill({ tier }: { tier: GradeTier }) {
  return <span className="chip rs-c" data-tier={tier} aria-label={`Certainty of evidence: ${TIER_LABEL[tier].toLowerCase()}`}><i aria-hidden className={`rs-dot ${TIER_BAR[tier]}`} />{TIER_LABEL[tier]}</span>;
}

const nctLink = (nct: string) => <a key={nct} className="chip rs-c hover:underline" href={`https://clinicaltrials.gov/study/${nct}`} rel="noopener" aria-label={`Registry entry ${nct} on ClinicalTrials.gov`}>{nct}</a>;

/**
 * One claim: the certainty and the sentence on the summary line; inside, what lowered the certainty (the ledger's
 * downgrades, each with its reason and whether it is open or stated), the reasons for doubt nobody has answered, and the
 * registered trials that could answer them. Unchanged ledger notes are left out: they say what did not matter.
 */
function Claim({ c }: { c: ClaimView }) {
  const lowered = c.start !== c.tier && c.start !== "untested";
  const stand = [`${c.independentCohorts} independent ${c.independentCohorts === 1 ? "cohort" : "cohorts"}`, c.openDoubts ? `${c.openDoubts} open ${c.openDoubts === 1 ? "doubt" : "doubts"}` : "", c.acceptedDoubts ? `${c.acceptedDoubts} stated by the authors` : ""].filter(Boolean).join(", ");
  const start = c.tier === "untested" ? "Not graded: it rests on a search, a quoted guideline or an assumption, not a measured result" : lowered ? `Started ${TIER_LABEL[c.start].toLowerCase()}, ended ${TIER_LABEL[c.tier].toLowerCase()}` : `Started and stayed ${TIER_LABEL[c.tier].toLowerCase()}`;
  return (
    <li>
      <details className="card">
        <summary className="rs-sum"><TierPill tier={c.tier} /> <span className="kicker">{claimKindLabel(c.kind)}</span> {c.statement}</summary>
        <div className="rs-body">
          <p>{start}. {stand}.</p>
          {c.downgrades.length > 0 && <ul className="rs-ul">{c.downgrades.map((l, i) => <li key={i}><span className="font-medium text-foreground">{domainLabel(l.domain)} <span className="tabular-nums">&minus;{l.steps}</span></span>: {l.reason}{l.status ? ` (${l.status === "open" ? "open" : "stated by the authors"})` : ""}</li>)}</ul>}
          {c.openDefeaters.length > 0 && <div><div className="kicker mb-1">Open reasons for doubt</div><ul className="rs-ul">{c.openDefeaters.map((d) => <li key={d.id}>{d.statement}</li>)}</ul></div>}
          {c.ongoingTrials.length > 0 && <div className="flex flex-wrap items-center gap-1.5"><span className="kicker me-1">Registered trials that could answer it</span>{c.ongoingTrials.map(nctLink)}</div>}
        </div>
      </details>
    </li>
  );
}

function ClaimList({ title, claims, cap = 6, linkedOverflow = false, level = 4 }: { title: string; claims: ClaimView[]; cap?: number; linkedOverflow?: boolean; level?: 3 | 4 }) {
  if (!claims.length) return null;
  const shown = claims.slice(0, cap), rest = linkedOverflow ? [] : claims.slice(cap);
  const H = `h${level}` as "h3" | "h4";
  return (
    <div>
      <H className="kicker mb-2">{title} <span className="rs-n">({claims.length})</span></H>
      <ul className="space-y-2">{shown.map((c) => <Claim key={c.id} c={c} />)}</ul>
      {rest.length > 0 && (
        <details className="mt-2">
          <summary className="rs-more">{rest.length} more {rest.length === 1 ? "claim" : "claims"}</summary>
          <ul className="mt-2 space-y-1.5">{rest.map((c) => <li key={c.id} className={SMALL}><TierPill tier={c.tier} /> <span className="kicker">{claimKindLabel(c.kind)}</span> {c.statement}</li>)}</ul>
        </details>
      )}
    </div>
  );
}

function ModelList({ models, cap = 6 }: { models: ModelRef[]; cap?: number }) {
  if (!models.length) return null;
  const shown = models.slice(0, cap), rest = models.slice(cap);
  return (
    <div>
      <h3 className="kicker mb-2">Decisions modelled <span className="tabular-nums font-normal">({models.length})</span></h3>
      <ul className="grid gap-2 sm:grid-cols-2">{shown.map((m) => (
        <li key={m.id} className="card p-3 text-sm">
          <div className="font-medium">{m.title}</div>
          <div className="mt-0.5 text-xs text-muted tabular-nums">{m.options} {m.options === 1 ? "option" : "options"} compared, each with its evidence and doubts</div>
          {m.tool && <Link className="mt-1.5 inline-block text-xs underline" href={m.tool.href}>Walk through it: {m.tool.name}</Link>}
        </li>
      ))}</ul>
      {rest.length > 0 && (
        <details className="mt-2">
          <summary className="cursor-pointer text-xs text-muted">{rest.length} more {rest.length === 1 ? "decision" : "decisions"} modelled</summary>
          <ul className="mt-2 space-y-1 text-xs text-muted">
            {rest.map((m) => (
              <li key={m.id}>{m.title} ({m.options} {m.options === 1 ? "option" : "options"}){m.tool ? <> — <Link className="underline" href={m.tool.href}>{m.tool.name}</Link></> : null}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------------
// TRIAL
// ---------------------------------------------------------------------------------------------------------------------

function CutRow({ c }: { c: CutView }) {
  return (
    <tr className={c.isHead ? "font-medium" : "text-muted"}>
      <td className="whitespace-nowrap">{c.paper ? <Link className="underline" href={c.paper.route}>{c.paper.year ?? "Paper"}</Link> : "Paper not in OnCo"}{c.isHead && <span className="chip ms-2 bg-foreground/5 text-[11px]">Latest</span>}</td>
      <td className="tabular-nums">{c.figure}</td>
      <td className="tabular-nums">{c.followUp ?? ""}{c.final === false ? <span className="block text-xs">interim analysis</span> : null}</td>
      <td className="whitespace-nowrap"><a className="underline" href={c.pubmedUrl} rel="noopener">PubMed {c.pmid}</a></td>
    </tr>
  );
}

function CutTable({ cuts, label }: { cuts: CutView[]; label: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="onco" aria-label={label}>
        <thead><tr><th scope="col">Data cut</th><th scope="col">Result</th><th scope="col">Follow-up</th><th scope="col">Source</th></tr></thead>
        <tbody>{cuts.map((c) => <CutRow key={c.resultId} c={c} />)}</tbody>
      </table>
    </div>
  );
}

function Chain({ chain }: { chain: ChainView }) {
  const n = chain.cuts.length;
  return (
    <div className="card p-3">
      <h4 className="text-sm font-medium first-letter:uppercase">{chain.endpoint}</h4>
      <p className="mb-2 mt-0.5 text-xs text-muted">{chain.population ? `${chain.population}. ` : ""}{n} data cuts, oldest first; the last replaces the ones above it.</p>
      <CutTable cuts={chain.cuts} label={`${chain.endpoint}: data cuts in order`} />
    </div>
  );
}

const FRESH_TEXT = { "stale-figures": "The headline result printed on this page includes a figure that only an earlier data cut reported.", "missing-head-paper": "The key papers listed on this page do not include the paper of the latest data cut." } as const;

function Freshness({ a }: { a: TrialFreshness }) {
  const paper = a.latestPaper ? graph().get(a.latestPaper) : undefined;
  return <li>{FRESH_TEXT[a.status]}{paper ? <> Latest cut{a.latestYear ? `, ${a.latestYear}` : ""}: <Link className="underline" href={routeFor(paper)}>{paper.name}</Link>.</> : a.latestYear ? ` The latest cut is from ${a.latestYear}.` : ""}</li>;
}

function TrialStanding({ v, name }: { v: TrialReasoningView; name: string }) {
  const n = v.claims.length;
  // A closed details element still ships every statement. Keep small trials self-contained.
  const linkAll = n > 20;
  return (
    <Frame kind="trial" title={`What the evidence for ${name} stands on`} proof={<ProofTrace claims={n} first={firstShown.trial(v)} />}
      lede={`${v.supersessionChains.length ? `${v.supersessionChains.length} ${v.supersessionChains.length === 1 ? "result has" : "results have"} been updated by later data cuts, and the page shows each in order. ` : ""}${n ? `${n} ${n === 1 ? "claim rests" : "claims rest"} on this trial, each with its certainty and what lowered it.` : "No claim in the graph rests on this trial yet."}`}>
      {v.freshnessAlerts.length > 0 && (
        <div className="card border-amber-300 bg-amber-50/60 p-3 dark:border-amber-900 dark:bg-amber-950/20" role="note" aria-label="Out-of-date figures on this record">
          <div className="kicker mb-1">Check the latest cut</div>
          <ul className="space-y-1 text-xs">{v.freshnessAlerts.map((a, i) => <Freshness key={i} a={a} />)}</ul>
        </div>
      )}
      {v.supersessionChains.length > 0 && <div><h3 className="kicker mb-2">How the results were updated</h3><div className="space-y-3">{v.supersessionChains.map((c) => <Chain key={c.cuts[c.cuts.length - 1].resultId} chain={c} />)}</div></div>}
      {n > 0 && <ClaimList title="Claims that cite this trial" claims={v.claims} cap={5} level={3} linkedOverflow={linkAll} />}
      {linkAll && <Link className="text-sm underline" href={`/reasoning/?tab=claims&trial=${encodeURIComponent(v.trial)}`}>See all {n} claims that cite {name}</Link>}
      {v.uncitedNullStrata.length > 0 && (
        <details className="card p-3">
          <summary className="cursor-pointer text-sm">Groups in this trial where the interval includes no effect, which the claims above do not cite <span className="tabular-nums text-muted">({v.uncitedNullStrata.length})</span></summary>
          <ul className="mt-2 list-disc space-y-1 ps-5 text-xs text-muted tabular-nums">{v.uncitedNullStrata.map((g) => <li key={`${g.claim}/${g.stratum}`}>{g.stratumCut.population ? `${g.stratumCut.population}: ` : ""}{g.stratumCut.figure}{g.stratumCut.endpoint ? ` (${g.stratumCut.endpoint})` : ""}</li>)}</ul>
        </details>
      )}
    </Frame>
  );
}

// ---------------------------------------------------------------------------------------------------------------------
// DRUG
// ---------------------------------------------------------------------------------------------------------------------

function CancerGroup({ c, compact = false }: { c: DrugCancerView; compact?: boolean }) {
  const record = graph().get(c.cancer);
  const total = c.efficacy.length + c.overallSurvival.length + c.safety.length + c.absence.length;
  const effCap = compact ? 1 : 4;
  const safeCap = compact ? 1 : 3;
  // Even a single cancer can have dozens of secondary results. Keep the full ledgers
  // for the leading claims and link once per cancer instead of embedding every other row.
  const more = c.efficacy.length > effCap || c.overallSurvival.length > effCap
    || c.safety.length > safeCap || c.absence.length > safeCap;
  return (
    <div className="card p-4">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="text-base font-medium">{record ? <Link className="hover:underline" href={routeFor(record)}>{record.name}</Link> : c.cancer.replace(/-/g, " ")}</h3>
        <span className="text-xs text-muted tabular-nums">{total} {total === 1 ? "claim" : "claims"}</span>
      </div>
      <div className="space-y-4">
        <ClaimList title="Efficacy" claims={c.efficacy} cap={effCap} linkedOverflow />
        <ClaimList title="Overall survival" claims={c.overallSurvival} cap={effCap} linkedOverflow />
        <ClaimList title="Safety" claims={c.safety} cap={safeCap} linkedOverflow />
        <ClaimList title="Not yet tested" claims={c.absence} cap={safeCap} linkedOverflow />
        {more && <Link className="text-xs underline" href={`/reasoning/?tab=claims&cancer=${encodeURIComponent(c.cancer)}`}>See all claims for this cancer</Link>}
        {c.ongoingTrials.length > 0 && <div className="flex flex-wrap items-center gap-1.5"><span className="kicker me-1">Ongoing registered trials</span>{c.ongoingTrials.map(nctLink)}</div>}
      </div>
    </div>
  );
}

const MAX_DRUG_CANCERS = 5;

function DrugStanding({ v, name }: { v: DrugReasoningView; name: string }) {
  const cancers = v.byCancer.length;
  const compact = cancers >= 3;
  const shown = v.byCancer.slice(0, MAX_DRUG_CANCERS);
  const rest = v.byCancer.slice(MAX_DRUG_CANCERS);
  return (
    <Frame kind="drug" title={`The evidence profile of ${name}`} proof={<ProofTrace claims={v.claimCount} first={firstShown.drug(v)} />}
      lede={`${v.claimCount} ${v.claimCount === 1 ? "claim" : "claims"} in ${cancers} ${cancers === 1 ? "cancer" : "cancers"}, each graded for how far the evidence can be trusted, with the questions no trial has answered kept in view.`}>
      {shown.map((c) => <CancerGroup key={c.cancer} c={c} compact={compact} />)}
      {rest.length > 0 && (
        <details className="card p-4">
          <summary className="cursor-pointer text-sm font-medium">{rest.length} more {rest.length === 1 ? "cancer" : "cancers"} in the argument graph</summary>
          <ul className="mt-2 space-y-1 text-xs text-muted tabular-nums [&_a]:font-medium [&_a]:text-foreground [&_a]:underline">
            {rest.map((c) => {
              const record = graph().get(c.cancer);
              const total = c.efficacy.length + c.overallSurvival.length + c.safety.length + c.absence.length;
              return (
                <li key={c.cancer}>
                  {record ? <Link href={routeFor(record)}>{record.name}</Link> : c.cancer.replace(/-/g, " ")}
                  {" — "}{total} {total === 1 ? "claim" : "claims"}
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs text-muted">Explore every cancer and claim in the <Link className="underline" href="/reasoning/">reasoning workbench</Link>.</p>
        </details>
      )}
      {compact ? <ModelLinks models={v.decisionModels} /> : <ModelList models={v.decisionModels} />}
    </Frame>
  );
}

// ---------------------------------------------------------------------------------------------------------------------
// CANCER
// ---------------------------------------------------------------------------------------------------------------------

function TierBar({ v }: { v: CancerReasoningView }) {
  const total = v.claimCount || 1;
  const summary = TIERS.filter((t) => v.tiers[t]).map((t) => `${v.tiers[t]} ${TIER_LABEL[t].toLowerCase()}`).join(", ");
  return (
    <div className="card p-4">
      <h3 className="kicker mb-2">How certain the claims are</h3>
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-foreground/10" role="img" aria-label={`Certainty of ${v.claimCount} claims: ${summary}`}>
        {TIERS.filter((t) => v.tiers[t]).map((t) => <span key={t} className={TIER_BAR[t]} style={{ width: `${((v.tiers[t] / total) * 100).toFixed(2)}%` }} />)}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">{TIERS.filter((t) => v.tiers[t]).map((t) => <li key={t} className="rs-leg"><i aria-hidden className={`rs-dot ${TIER_BAR[t]}`} />{TIER_LABEL[t]}<span>{v.tiers[t]}</span></li>)}</ul>
      {v.openDefeaters > 0 && <p className="mt-2 text-xs text-muted tabular-nums">{`${v.openDefeaters} stated ${v.openDefeaters === 1 ? "reason" : "reasons"} for doubt still open.`}</p>}
    </div>
  );
}

const cancerTitle = (name: string) => `How well the evidence holds for ${name}`;
const cancerLede = (v: CancerReasoningView) => `${v.claimCount} ${v.claimCount === 1 ? "claim" : "claims"}, each rated for how far the evidence can be trusted or marked not graded where nothing was measured${v.covers.length > 1 ? ", counting the subtypes of this cancer" : ""}.`;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The decisions modelled as one plain list: each links to its aid when there is one. The summary's version of ModelList. */
function ModelLinks({ models }: { models: ModelRef[] }) {
  if (!models.length) return null;
  return (
    <div>
      <h3 className="kicker mb-2">{`Decisions modelled (${models.length})`}</h3>
      <ul className="rs-ul text-sm">{models.map((m) => <li key={m.id}>{m.tool ? <Link className="underline" href={m.tool.href}>{m.tool.name}</Link> : m.title}</li>)}</ul>
    </div>
  );
}

/**
 * The hub's summary of a cancer's section, for a cancer whose Trials and papers section has its own page. The weakest
 * claims and the open questions are on that page, in the full section; the hub keeps what a reader needs to decide
 * whether to go there, and the aids. It keeps the section's id, so a link to #evidence-standing still lands here.
 */
function CancerSummary({ v, name }: { v: CancerReasoningView; name: string }) {
  const full = `/cancers/${v.cancer}/evidence/#evidence-standing`;
  const parts = [
    v.weakestClaims.length ? `the ${plural(v.weakestClaims.length, "claim")} the evidence supports least` : "",
    v.openQuestions.length ? `the ${plural(v.openQuestions.length, "open question")} that would settle the most` : "",
  ].filter(Boolean);
  return (
    <Frame kind="cancer" title={cancerTitle(name)} proof={<ProofTrace claims={v.claimCount} first={firstShown.cancer(v)} where="in the full section" />} lede={cancerLede(v)}>
      <TierBar v={v} />
      <ModelLinks models={v.models} />
      <p className="text-sm"><Link className="underline" href={full}>{parts.length ? `Read ${parts.join(" and ")}` : "Read the full section"}</Link></p>
    </Frame>
  );
}

function CancerStanding({ v, name }: { v: CancerReasoningView; name: string }) {
  return (
    <Frame kind="cancer" title={cancerTitle(name)} proof={<ProofTrace claims={v.claimCount} first={firstShown.cancer(v)} />} lede={cancerLede(v)}>
      <TierBar v={v} />
      <ModelList models={v.models} />
      {v.weakestClaims.length > 0 && <ClaimList title="Claims the evidence supports least" claims={v.weakestClaims} cap={5} level={3} />}
      {v.openQuestions.length > 0 && (
        <div>
          <h3 className="kicker mb-2">Open questions that would settle the most</h3>
          <ol className="space-y-2">{v.openQuestions.map((q) => (
            <li key={`${q.kind}/${q.id}`} className="card p-3 text-sm">
              {q.kind === "ongoing-trial"
                ? <div className="flex flex-wrap items-center gap-2"><span>Result of the registered trial</span>{nctLink(q.id)}<span className="text-muted">could answer a question in the {q.modelTitle.toLowerCase()} model.</span></div>
                : <div>{q.statement}</div>}
              <div className="mt-1 text-xs text-muted tabular-nums">Bears on {q.options} {q.options === 1 ? "option" : "options"} and {q.claims} {q.claims === 1 ? "claim" : "claims"}{q.unblocksOptions ? `; would leave ${q.unblocksOptions} ${q.unblocksOptions === 1 ? "option" : "options"} with nothing else open` : ""}.</div>
            </li>
          ))}</ol>
        </div>
      )}
    </Frame>
  );
}
