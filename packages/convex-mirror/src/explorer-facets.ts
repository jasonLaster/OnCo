/**
 * Explorer read-model facets for schema v3 (pure; nothing here loads the corpus or touches Convex).
 *
 *  - `resultFacets` reads one stored paper result through its version 3 document (src/lib/paper-result-v3.ts):
 *    the canonical endpoint and who decided it, the subgroup family and when it was formed, and whether the row is
 *    or lacks an interaction test. The index stores them flat on `explorerEvidenceIndex` so Explorer and AI claim
 *    search read the substrate the evals read.
 *  - `summarizeProtocolSpec` condenses a `ProtocolSpec` (src/lib/reasoning/protocol-spec.ts) into the short,
 *    typed summary a trial page shows: who the authority is, what it obliges, the bounds it states.
 *
 * Provenance is never upgraded. An endpoint id is "review" (a reviewer read the paper), "label" (version 2 read the
 * label), "rule" (a version 3 label rule: a proposal that no reviewer confirmed) or "suggested" (the rule's match for
 * an endpoint a reviewer judged to be none, awaiting confirmation). Only the first two are decisions.
 */
import { canonicalEndpoint } from "../../../src/lib/canonical-endpoints";
import { ageConditionalWords } from "../../../src/lib/reasoning/age-conditional";
import type { PaperResultsV3 } from "../../../src/lib/paper-result-v3";
import type { ProtocolSpec, TimeWindow } from "../../../src/lib/reasoning/protocol-spec";

export type EndpointCodeFrom = "review" | "label" | "rule" | "suggested";

export type ResultFacets = {
  endpointCode?: string;
  endpointFamily?: string;
  endpointCodeFrom?: EndpointCodeFrom;
  hasSubgroup?: boolean;
  subgroupFamily?: string;
  subgroupFormedAt?: string;
  subgroupPrespecified?: boolean;
  subgroupStrata?: string[];
  /** When the trait was measured or the group formed, when the family states it. */
  subgroupTimingAt?: string;
  /** `subgroupTimingAt` was inferred, or filled by a rule or a model. */
  subgroupTimingInferred?: boolean;
  /** `subgroupFormedAt` was filled by a rule or a model. */
  subgroupFormedAtInferred?: boolean;
  /** The event the analysis counts time from. */
  timeOrigin?: string;
  /** `timeOrigin` was filled by a rule or a model. */
  timeOriginInferred?: boolean;
  hasInteractionTest?: boolean;
  /** The row's subgroup family has a recorded gap: no interaction test is available for it (not reported, or not readable). */
  interactionTestGap?: boolean;
  /**
   * What the recorded gap says. `unreported` and `no-interaction-test` are a confirmed absence: the paper was read and
   * prints no test. `inaccessible`, `figure-only` and `supplement-only` are unavailable evidence: the place a test could
   * be printed was not readable, so nothing is known about whether one exists. When a family has several gaps the
   * weakest claim wins, so the facet never says more than the evidence does.
   */
  interactionTestGapKind?: InteractionGapKind;
  /** The row reports a subgroup and its source passage carries a recorded conflict. */
  subgroupConflict?: boolean;
};

export type InteractionGapKind = "unreported" | "no-interaction-test" | "inaccessible" | "figure-only" | "supplement-only";
/** Weakest claim first: evidence that could not be read says less than a confirmed absence. */
const GAP_CLAIM_ORDER: readonly InteractionGapKind[] = ["inaccessible", "figure-only", "supplement-only", "unreported", "no-interaction-test"];

const MAX_STRATA = 8;

/** The facets of `doc.results[index]`, or undefined when the row carries none. `hasConflict` is the row's own flag. */
export function resultFacets(
  doc: PaperResultsV3, index: number, hasConflict = false, filled: ReadonlySet<string> = new Set(),
): ResultFacets | undefined {
  const r = doc.results[index];
  if (!r) return undefined;
  const out: ResultFacets = {};

  const endpoint = r.endpoint ? doc.endpoints[r.endpoint] : undefined;
  if (endpoint?.code && endpoint.codeFrom) {
    out.endpointCode = endpoint.code;
    out.endpointFamily = endpoint.family ?? canonicalEndpoint(endpoint.code)?.family;
    out.endpointCodeFrom = endpoint.codeFrom;
  } else if (endpoint?.suggestedCode) {
    out.endpointCode = endpoint.suggestedCode;
    out.endpointFamily = canonicalEndpoint(endpoint.suggestedCode)?.family;
    out.endpointCodeFrom = "suggested";
  }

  const origin = r.analysis ? doc.analyses[r.analysis]?.timeOrigin : undefined;
  if (origin && origin !== "not-stated") {
    out.timeOrigin = origin;
    if (filled.has(`${r.analysis}:timeOrigin`)) out.timeOriginInferred = true;
  }

  const interaction = r.statistic === "interaction";
  if (interaction) out.hasInteractionTest = true;

  // The family a row belongs to: the one an interaction names, or the one holding the level a subgroup estimate reports.
  const families = Object.entries(doc.subgroupFamilies);
  const found = r.family
    ? families.find(([key]) => key === r.family)
    : r.strata?.length
      ? families.find(([, f]) => f.levels.some(l => r.strata!.includes(l.key)))
      : undefined;
  const reported = r.reportedSubgroup;
  if (found || reported || r.strata?.length) {
    out.hasSubgroup = true;
    const family = found?.[1];
    if (family) {
      out.subgroupFamily = family.modifier;
      out.subgroupPrespecified = family.prespecified ?? undefined;
      if (family.timing.formedAt !== "unknown") {
        out.subgroupFormedAt = family.timing.formedAt;
        if (filled.has(`${found![0]}:timing.formedAt`)) out.subgroupFormedAtInferred = true;
      }
      if (family.timing.at !== "unknown") {
        out.subgroupTimingAt = family.timing.at;
        if (family.timing.basis !== "stated" || filled.has(`${found![0]}:timing.at`)) out.subgroupTimingInferred = true;
      }
      const labelOf = new Map(family.levels.map(l => [l.key, l.definition]));
      const strata = (interaction ? r.levels : r.strata) ?? [];
      const names = strata.map(k => labelOf.get(k)).filter((s): s is string => !!s);
      if (names.length) out.subgroupStrata = names.slice(0, MAX_STRATA);
      // A gap that names a family and no strata is a missing test for that family. The migration writes it with the
      // kind of the inventory row's status (`unreported`, `inaccessible`) and the schema also allows `figure-only`,
      // `supplement-only` and `no-interaction-test`, so any kind counts. A gap with strata is a missing estimate.
      if (!interaction && found) {
        const kinds = doc.gaps.filter(g => g.family === found[0] && !g.strata?.length).map(g => g.kind as InteractionGapKind);
        const kind = GAP_CLAIM_ORDER.find(k => kinds.includes(k));
        if (kind) {
          out.interactionTestGap = true;
          out.interactionTestGapKind = kind;
        }
      }
    }
    // The paper's own wording fills only what the registry could not say.
    if (out.subgroupFormedAt === undefined && reported?.formedAt && reported.formedAt !== "unknown") {
      out.subgroupFormedAt = reported.formedAt;
    }
    if (out.subgroupPrespecified === undefined && typeof reported?.prespecified === "boolean") {
      out.subgroupPrespecified = reported.prespecified;
    }
    if (!out.subgroupFamily && reported?.definition) out.subgroupFamily = reported.definition;
    if (hasConflict) out.subgroupConflict = true;
  }
  // Only stated facets: a key left `undefined` is not a JSON value, and `canonical` (the facet signature) refuses it.
  for (const key of Object.keys(out) as (keyof ResultFacets)[]) if (out[key] === undefined) delete out[key];
  return Object.keys(out).length ? out : undefined;
}

// ---------------------------------------------------------------------------------------------------------------------

export type ProtocolSummary = {
  specId: string;
  origin: string;
  authorityKind?: string;
  gateStrength: string;
  consensusLevel?: string;
  studyLabel?: string;
  trialId?: string;
  cohortIds?: string[];
  supersededBySpecId?: string;
  nctId?: string;
  /** Bounds the spec states, as short phrases: `ECOG ≤ 1`, `LVEF ≥ 50%`. Absent bounds are absent, never defaulted. */
  eligibility: string[];
  /** The protocol's own caveats in its words: organ notes, bound notes, and limits that could not be read. */
  caveats: string[];
  /** Up to `MAX_RULES` therapy rules; `therapyRuleCount` is the total. */
  therapyRules: ProtocolTherapyRule[];
  therapyRuleCount: number;
  biomarkerGateCount: number;
  hasDiseaseGates: boolean;
  amendmentCount: number;
  sourceCount: number;
};

/** A therapy rule with the calendar and wording that qualify it: "required, completed 2–12 weeks before trial entry". */
export type ProtocolTherapyRule = {
  rule: string;
  phase: string;
  agentOrClass: string;
  /** The window as typed in the spec. */
  timeWindow?: TimeWindow;
  /** The same window as a phrase, read from the typed fields alone. */
  timing?: string;
  /** The protocol's own qualification of the rule. */
  note?: string;
};

/** `completed 2–12 weeks before trial entry`, `last dose at least 4 weeks before trial entry`. Nothing is inferred. */
export function timingPhrase(w: TimeWindow): string {
  const unit = w.unit;
  const range =
    w.min !== undefined && w.max !== undefined
      ? `${w.min}–${w.max} ${unit}`
      : w.min !== undefined
        ? `at least ${w.min} ${unit}`
        : `at most ${w.max} ${unit}`;
  return `${w.measures === "completion" ? "completed" : "last dose"} ${range} ${w.direction} ${w.relativeTo}`;
}

const MAX_RULES = 12;
const MAX_PHRASE = 300;
const clip = (text: string) => (text.length > MAX_PHRASE ? text.slice(0, MAX_PHRASE - 1) + "…" : text);

export function summarizeProtocolSpec(spec: ProtocolSpec): ProtocolSummary {
  const eligibility: string[] = [];
  const { fitness, cns, renal, cardiac, hepatic, pulmonary } = spec;
  if (fitness?.ecogMax !== undefined) eligibility.push(`ECOG ≤ ${fitness.ecogMax}`);
  if (fitness?.kpsMin !== undefined) eligibility.push(`KPS ≥ ${fitness.kpsMin}`);
  if (fitness?.ageMin !== undefined) eligibility.push(`Age ≥ ${fitness.ageMin}`);
  if (fitness?.ageMax !== undefined) eligibility.push(`Age ≤ ${fitness.ageMax}`);
  // Directly after the bounds it qualifies, and never clipped: a bound read without its condition misleads.
  if (fitness?.ageConditional) eligibility.push(ageConditionalWords(fitness.ageConditional));
  if (cns?.policy) eligibility.push(`CNS: ${cns.policy}`);
  if (cns?.leptomeningeal) eligibility.push(`Leptomeningeal disease ${cns.leptomeningeal}`);
  if (renal?.minCrCl !== undefined) eligibility.push(`CrCl ${renal.exclusive ? ">" : "≥"} ${renal.minCrCl} mL/min`);
  // The female floor is its own bound. Whether it is exclusive is not recorded, so no operator is claimed.
  if (renal?.female !== undefined) eligibility.push(`Women: CrCl floor ${renal.female} mL/min`);
  if (renal?.serumCrAlt) eligibility.push(`Or serum creatinine: ${clip(renal.serumCrAlt)}`);
  if (cardiac?.lvefMin !== undefined) eligibility.push(`LVEF ${cardiac.lvefExclusive ? ">" : "≥"} ${cardiac.lvefMin}%`);
  if (cardiac?.qtcFMaxMs) {
    const { male, female, exclusive } = cardiac.qtcFMaxMs;
    eligibility.push(`QTcF ${exclusive ? "<" : "≤"} ${male} ms (men), ${female} ms (women)`);
  }
  if (hepatic?.childPugh) eligibility.push(`Child-Pugh ${hepatic.childPugh} or better`);
  if (pulmonary?.priorIldPneumonitis) eligibility.push(`Prior ILD/pneumonitis: ${pulmonary.priorIldPneumonitis}`);
  if (pulmonary?.radiationFibrosisAllowed !== undefined) {
    eligibility.push(`Radiation fibrosis ${pulmonary.radiationFibrosisAllowed ? "allowed" : "not allowed"}`);
  }

  const caveats: string[] = [];
  if (hepatic?.note) caveats.push(`Hepatic: ${clip(hepatic.note)}`);
  if (pulmonary?.note) caveats.push(`Pulmonary: ${clip(pulmonary.note)}`);
  if (spec.organNotes) caveats.push(`Organ function: ${clip(spec.organNotes)}`);
  for (const [field, note] of Object.entries(spec.notes ?? {})) caveats.push(`${field}: ${clip(note)}`);
  for (const [field, note] of Object.entries(spec.unverified ?? {})) caveats.push(`Not verified (${field}): ${clip(note)}`);

  const out: ProtocolSummary = {
    specId: spec.specId,
    origin: spec.origin,
    gateStrength: spec.gateStrength,
    eligibility,
    caveats,
    therapyRules: (spec.therapyRules ?? []).slice(0, MAX_RULES).map(t => ({
      rule: t.rule,
      phase: t.phase,
      agentOrClass: t.agentOrClass,
      ...(t.timeWindow && { timeWindow: { ...t.timeWindow }, timing: timingPhrase(t.timeWindow) }),
      ...(t.note && { note: clip(t.note) }),
    })),
    therapyRuleCount: spec.therapyRules?.length ?? 0,
    biomarkerGateCount: spec.biomarkerGates?.length ?? 0,
    hasDiseaseGates: !!spec.diseaseGates && Object.keys(spec.diseaseGates).length > 0,
    amendmentCount: spec.amendments?.length ?? 0,
    sourceCount: spec.sources.length,
  };
  if (spec.authorityKind) out.authorityKind = spec.authorityKind;
  if (spec.consensusLevel) out.consensusLevel = spec.consensusLevel;
  if (spec.studyLabel) out.studyLabel = spec.studyLabel;
  if (spec.trialId) out.trialId = spec.trialId;
  if (spec.nctId) out.nctId = spec.nctId;
  if (spec.cohortIds) out.cohortIds = [...spec.cohortIds];
  if (spec.supersededBySpecId) out.supersededBySpecId = spec.supersededBySpecId;
  return out;
}

/**
 * What links a spec to a corpus trial, built from the graph: trial ids, their registry ids, the trials each paper
 * reports (`paper.trials`) and the trial each reasoning cohort belongs to. Each map keeps every candidate so an
 * ambiguous link can be told from a unique one.
 */
export type TrialLookup = {
  trials: ReadonlySet<string>;
  byNct: ReadonlyMap<string, readonly string[]>;
  byPmid: ReadonlyMap<string, readonly string[]>;
  byCohort: ReadonlyMap<string, readonly string[]>;
};

export function trialLookup(input: {
  trials: Iterable<{ id: string; nct?: string }>;
  papers: Iterable<{ pmid?: string; trials?: readonly string[] }>;
  cohorts: Iterable<{ id: string; trial?: string }>;
}): TrialLookup {
  const trials = new Set<string>();
  const byNct = new Map<string, string[]>();
  const byPmid = new Map<string, string[]>();
  const byCohort = new Map<string, string[]>();
  const push = (map: Map<string, string[]>, key: string, trial: string) => {
    const list = map.get(key) ?? [];
    if (!list.includes(trial)) list.push(trial);
    map.set(key, list);
  };
  for (const t of input.trials) {
    trials.add(t.id);
    if (t.nct) push(byNct, t.nct.toUpperCase(), t.id);
  }
  for (const p of input.papers) {
    if (!p.pmid) continue;
    for (const t of p.trials ?? []) if (trials.has(t)) push(byPmid, String(p.pmid), t);
  }
  for (const c of input.cohorts) if (c.trial && trials.has(c.trial)) push(byCohort, c.id, c.trial);
  return { trials, byNct, byPmid, byCohort };
}

/**
 * The corpus trial a spec describes, or undefined. Only links the corpus itself states count: the spec's own
 * `trialId`, a registry id shared with exactly one trial, a paper that reports exactly one trial, and the cohorts the
 * spec covers when they all belong to one trial. A link that offers several trials is no evidence. Links that point at
 * different trials leave the spec unattached, because attaching an eligibility bar to the wrong trial page misleads.
 */
export function resolveSpecTrial(spec: ProtocolSpec, lookup: TrialLookup): string | undefined {
  const found = new Set<string>();
  if (spec.trialId && lookup.trials.has(spec.trialId)) found.add(spec.trialId);
  const sole = (candidates: readonly string[] | undefined) => {
    if (candidates?.length === 1) found.add(candidates[0]);
  };
  if (spec.nctId) sole(lookup.byNct.get(spec.nctId.toUpperCase()));
  if (spec.pmid) sole(lookup.byPmid.get(spec.pmid));
  if (spec.cohortIds?.length) {
    const cohortTrials = spec.cohortIds.map(id => lookup.byCohort.get(id));
    // Every covered cohort must name the same single trial. A cohort without a trial says nothing either way.
    const named = cohortTrials.filter((c): c is readonly string[] => !!c);
    const all = new Set(named.flat());
    if (named.length && all.size === 1) found.add([...all][0]);
  }
  return found.size === 1 ? [...found][0] : undefined;
}

/**
 * Summaries by corpus trial id, in the order given. With a `lookup`, a spec is placed on the trial it resolves to
 * (`resolveSpecTrial`) and its summary names that trial. Without one, only a spec's own `trialId` places it. A spec that
 * resolves to no trial is kept off every trial page.
 */
export function protocolSummariesByTrial(
  specs: readonly ProtocolSpec[],
  lookup?: TrialLookup,
): Map<string, ProtocolSummary[]> {
  const out = new Map<string, ProtocolSummary[]>();
  for (const spec of specs) {
    const trialId = lookup ? resolveSpecTrial(spec, lookup) : spec.trialId;
    if (!trialId) continue;
    const list = out.get(trialId) ?? [];
    list.push({ ...summarizeProtocolSpec(spec), trialId });
    out.set(trialId, list);
  }
  return out;
}
