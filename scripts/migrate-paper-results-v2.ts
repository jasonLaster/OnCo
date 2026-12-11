/**
 * Converts publication results from schema version 1 (src/lib/paper-result.ts) to the proposed version 2
 * (src/lib/paper-result-v2.ts), and proves nothing was lost.
 *
 * It is a function of its input, so it can be run again whenever src/data/paper-results.json changes:
 *
 *   npx tsx scripts/migrate-paper-results-v2.ts [--in src/data/paper-results.json] [--out <file>] [--json]
 *
 * It prints, per version 1 kind, how many results converted, how many validate, and every version 1 value it could
 * not find in the version 2 output. With --out it writes the version 2 documents, keyed by PubMed id. It changes
 * no shapes and no content in the repository: it reads results and paper records and writes only where told.
 *
 * Nothing here computes a number. Every value in the output is a value from the input, moved; a percentage is never
 * made from counts, a proportion never made from a percent, and a missing piece stays missing.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import { z } from "zod";
import { PaperResultSchema, type PaperResult } from "../src/lib/paper-result";
import {
  PaperResultsV2Schema, type Anchor, type Interval, type PaperResultV2, type PaperResultsV2, type Quantity, type Test,
  CANONICAL_ENDPOINTS, QUANTITY_SCALES,
} from "../src/lib/paper-result-v2";

type V1<K extends PaperResult["kind"]> = Extract<PaperResult, { kind: K }>;
/** A version 2 result before its id is known. */
type ResultBody = PaperResultV2 extends infer T ? T extends unknown ? Omit<T, "id"> : never : never;
type Json = string | number | boolean | null | undefined | Json[] | { [k: string]: Json };

/** What the migration knows about the paper a set of results belongs to. */
export interface PaperContext {
  endpoints?: { name: string }[];
  cohorts?: { name: string }[];
  biomarkerDefinitions?: { name: string }[];
}

// ---------------------------------------------------------------------------------------------------------------
// Small helpers

const hash = (s: string, length = 8) => createHash("sha256").update(s).digest("hex").slice(0, length);

/** JSON with keys sorted, so that equal content always gives the same string. */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().filter(k => (value as Record<string, unknown>)[k] !== undefined)
      .map(k => `${JSON.stringify(k)}:${canonicalJson((value as Record<string, unknown>)[k])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

/** A kebab-case key from a label, cut at a word boundary. */
export function slug(text: string, max = 40): string {
  const s = text.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/\+/g, " plus ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  if (s.length <= max) return s || "x";
  const cut = s.slice(0, max);
  return (cut.includes("-") ? cut.slice(0, cut.lastIndexOf("-")) : cut) || "x";
}

/** Drops undefined fields so the output carries only what was stated. */
function clean<T>(value: T): T {
  if (Array.isArray(value)) return value.map(clean) as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) if (v !== undefined) out[k] = clean(v);
    return out as T;
  }
  return value;
}

const RELATION: Record<string, Quantity["relation"]> = {
  "equal": "equal", "approximately": "approximately", "less-than": "less-than", "greater-than": "greater-than",
  "at-least": "at-least", "greater-than-or-equal": "at-least", "less-than-or-equal": "at-most",
};
const relation = (r: string | undefined) => r === undefined ? undefined : RELATION[r];

const ci = (c: { levelPercent?: number; lower: number; upper: number | "not-reached" } | undefined, type: "confidence" | "credible" = "confidence"): Interval | undefined =>
  c && { type, level: c.levelPercent, lower: c.lower, upper: c.upper };

type V1Spread = { type: "sd" | "sem" | "median-absolute-deviation"; value: number } | { type: "iqr" | "range" | "confidence-interval"; lower: number; upper: number };
const spread = (s: V1Spread | undefined): Interval | undefined => {
  if (!s) return undefined;
  if ("value" in s) return { type: s.type, value: s.value };
  return { type: s.type === "confidence-interval" ? "confidence" : s.type, lower: s.lower, upper: s.upper };
};
const intervals = (...xs: (Interval | undefined)[]) => {
  const out = xs.filter((x): x is Interval => x !== undefined);
  return out.length ? out : undefined;
};
const probabilityQ = (value: number | undefined, rel?: string): Quantity | undefined =>
  value === undefined ? undefined : { scale: "probability", value, relation: relation(rel) };

/** The scale a printed unit names, or "measure" with the unit kept. */
function scaleOf(unit: string | undefined): Pick<Quantity, "scale" | "unit"> {
  if (unit !== undefined && (QUANTITY_SCALES as readonly string[]).includes(unit) && unit !== "measure") return { scale: unit as Quantity["scale"] };
  return { scale: "measure", unit };
}

type V1Hypothesis = NonNullable<V1<"comparison-test">["hypothesisTest"]>;
function test(t: V1Hypothesis | undefined): Test | undefined {
  if (!t) return undefined;
  const marginQ = (): Quantity | undefined => {
    if (t.margin === undefined) return undefined;
    switch (t.marginScale) {
      case "percentage-points": return { scale: "percentage-points", value: t.margin };
      case "hazard-ratio": case "odds-ratio": return { scale: "ratio", unit: t.marginScale, value: t.margin };
      case "ratio": return { scale: "ratio", value: t.margin };
      default: return { scale: "measure", unit: t.marginScale, value: t.margin };
    }
  };
  return {
    name: t.test,
    p: probabilityQ(t.pValue, t.relation),
    // A bound printed for a q-value with no p-value belongs to the q-value.
    falseDiscoveryRate: probabilityQ(t.falseDiscoveryRate, t.pValue === undefined ? t.relation : undefined),
    prespecifiedAlpha: t.prespecifiedAlpha,
    sidedness: t.sidedness,
    testType: t.testType,
    margin: marginQ(),
  };
}

/** Prose, table or figure, read from the location the publication gives. */
export function anchor(s: { section?: "abstract" | "full-text"; location?: string; text: string }): Anchor {
  const loc = s.location;
  if (loc && /\btables?\b/i.test(loc)) return { type: "table", section: s.section, table: loc, text: s.text };
  if (loc && /\bfig(ure|s|\.)?\b/i.test(loc)) return { type: "figure", section: s.section, figure: loc, text: s.text };
  return { type: "prose", section: s.section, location: loc, text: s.text };
}

// ---------------------------------------------------------------------------------------------------------------
// Registries

/**
 * Collects the names one paper's results use and gives each a key. Keys come from the name alone, so they do not
 * depend on the order of the results; two names that would share a key each get a short hash of the name instead.
 */
class Registries {
  readonly groupLabels = new Set<string>();
  readonly endpointEntries = new Map<string, { label: string; definition?: string; type?: string }>();
  readonly cohortLabels = new Set<string>();
  readonly biomarkerNames = new Set<string>();
  private groupKeys = new Map<string, string>();
  private endpointKeys = new Map<string, string>();
  private cohortKeys = new Map<string, string>();
  private biomarkerKeys = new Map<string, string>();

  group = (label: string | undefined): string | undefined => {
    if (label === undefined) return undefined;
    this.groupLabels.add(label);
    return this.groupKeys.get(label) ?? label;
  };
  endpoint = (label: string | undefined, definition?: string, type?: string): string | undefined => {
    if (label === undefined) return undefined;
    const identity = canonicalJson({ label, definition, type });
    this.endpointEntries.set(identity, { label, definition, type });
    return this.endpointKeys.get(identity) ?? identity;
  };
  cohort = (label: string | undefined): string | undefined => {
    if (label === undefined) return undefined;
    this.cohortLabels.add(label);
    return this.cohortKeys.get(label) ?? label;
  };
  biomarker = (name: string | undefined): string | undefined => {
    if (name === undefined) return undefined;
    this.biomarkerNames.add(name);
    return this.biomarkerKeys.get(name) ?? name;
  };

  /** Assigns keys once every name is known. */
  assign() {
    const keyed = (identities: string[], base: (identity: string) => string) => {
      const bySlug = new Map<string, string[]>();
      for (const id of identities) bySlug.set(base(id), [...(bySlug.get(base(id)) ?? []), id]);
      const out = new Map<string, string>();
      for (const [s, ids] of bySlug) for (const id of ids) out.set(id, ids.length === 1 ? s : `${slug(s, 34)}-${hash(id, 5)}`);
      return out;
    };
    this.groupKeys = keyed([...this.groupLabels], slug);
    this.endpointKeys = keyed([...this.endpointEntries.keys()], id => slug(this.endpointEntries.get(id)!.label));
    this.cohortKeys = keyed([...this.cohortLabels], slug);
    this.biomarkerKeys = keyed([...this.biomarkerNames], slug);
  }

  build(results: PaperResultV2[], context: PaperContext = {}): Omit<PaperResultsV2, "results"> {
    const lower = (s: string) => s.toLowerCase().trim();
    const paperEndpoints = new Map((context.endpoints ?? []).map(e => [lower(e.name), e.name]));
    const paperCohorts = new Map((context.cohorts ?? []).map(c => [lower(c.name), c.name]));
    const groups: PaperResultsV2["groups"] = {};
    for (const label of this.groupLabels) groups[this.groupKeys.get(label)!] = { label };
    // A group's basis is recorded only when every comparison that uses it agrees. "single-group" describes a result
    // that reports one group alone, not how the group was formed, so it does not count.
    const bases = new Map<string, Set<string>>();
    for (const r of results) {
      if (!r.basis || r.basis === "single-group") continue;
      for (const key of comparedGroups(r)) bases.set(key, (bases.get(key) ?? new Set()).add(r.basis));
    }
    for (const [key, set] of bases) if (set.size === 1) groups[key].basis = [...set][0] as PaperResultsV2["groups"][string]["basis"];
    const endpoints: PaperResultsV2["endpoints"] = {};
    for (const [identity, e] of this.endpointEntries) {
      endpoints[this.endpointKeys.get(identity)!] = clean({
        label: e.label, definition: e.definition, type: e.type as PaperResultsV2["endpoints"][string]["type"],
        canonical: canonicalEndpoint(e.label), paperEndpoint: paperEndpoints.get(lower(e.label)),
      });
    }
    const cohorts: PaperResultsV2["cohorts"] = {};
    for (const label of this.cohortLabels) cohorts[this.cohortKeys.get(label)!] = clean({ label, paperCohort: paperCohorts.get(lower(label)) });
    const biomarkers: PaperResultsV2["biomarkers"] = {};
    for (const name of this.biomarkerNames) biomarkers[this.biomarkerKeys.get(name)!] = { name };
    return { groups, endpoints, cohorts, biomarkers };
  }
}

/** The groups a result compares, as keys: not its subgroup, strata, or the groups named in its interventions. */
function comparedGroups(r: PaperResultV2): string[] {
  const keys: (string | undefined)[] = [];
  switch (r.kind) {
    case "estimate": keys.push(...(r.estimates ?? []).map(e => e.group), r.reference); break;
    case "contrast": keys.push(r.group, r.reference === "not-stated" ? undefined : r.reference, ...(r.sizes ?? []).map(s => s.group)); break;
    case "test": case "claim": keys.push(...(r.groups ?? []).map(g => g.group)); break;
    case "table": keys.push(...(r.groups ?? []).map(g => g.group), ...r.rows.flatMap(row => [row.group, ...(row.cells ?? []).map(c => c.group)])); break;
    case "agreement": break;
  }
  return [...new Set(keys.filter((k): k is string => k !== undefined))];
}

/**
 * Endpoints with a fixed meaning. A label counts only when it begins with the endpoint's name, after an optional
 * landmark ("5-year overall survival"), so "Non-pCR" and "Residual disease (non-pCR)" are left without one.
 */
const CANONICAL_PATTERNS: [typeof CANONICAL_ENDPOINTS[number], RegExp][] = [
  ["pcr", /^(pathologic(al)? complete response|pcr)\b/i],
  ["idfs", /^invasive disease[- ]free survival\b/i],
  ["ddfs", /^distant disease[- ]free survival\b/i],
  ["dfs", /^disease[- ]free survival\b/i],
  ["efs", /^event[- ]free survival\b/i],
  ["rfs", /^(relapse|recurrence)[- ]free survival\b/i],
  ["pfs", /^progression[- ]free survival\b/i],
  ["os", /^overall survival\b/i],
  ["css", /^cancer[- ]specific survival\b/i],
  ["orr", /^(objective|overall) response( rate)?\b(?! at day)/i],
  ["ttp", /^time to progression\b/i],
  ["dor", /^duration of response\b/i],
  ["cbr", /^clinical benefit rate\b/i],
  ["rcb", /^residual cancer burden\b/i],
  ["dlt", /^dose[- ]limiting toxicit(y|ies)\b/i],
];
export function canonicalEndpoint(label: string): typeof CANONICAL_ENDPOINTS[number] | undefined {
  // "Progression-free survival and overall survival" is two endpoints, so neither.
  if (/\band (overall|progression-free|disease-free|event-free) survival\b/i.test(label)) return undefined;
  const bare = label.replace(/^\d+-(year|month)\s+/i, "");
  return CANONICAL_PATTERNS.find(([, re]) => re.test(bare))?.[0];
}

// ---------------------------------------------------------------------------------------------------------------
// One result

type Clinical = V1<"observed-proportion"> | V1<"reported-percentage"> | V1<"model-estimated-proportion"> | V1<"landmark-rate">
  | V1<"median-time-to-event"> | V1<"relative-effect"> | V1<"comparison-test"> | V1<"interaction-test"> | V1<"continuous-summary">
  | V1<"categorical-distribution"> | V1<"dose-escalation"> | V1<"score-difference"> | V1<"duration-bound"> | V1<"event-count">
  | V1<"relative-change"> | V1<"stated-comparison"> | V1<"effect-modification-claim">;
type V1Model = NonNullable<V1<"relative-effect">["model"]>;

/** The fields every kind shares, from whichever of them this version 1 result carries. */
function common(r: PaperResult, reg: Registries) {
  const a = r as Partial<Clinical> & Partial<V1<"correlation">> & Partial<V1<"diagnostic-accuracy">> & Partial<V1<"model-discrimination">>;
  const cc = "comparisonContext" in r ? r.comparisonContext : undefined;
  const { adjustment: ccAdjustment, ...ccRest } = cc ?? {};
  const comparisonContext = cc && Object.values(ccRest).some(v => v !== undefined)
    ? { ...ccRest, coInterventions: ccRest.coInterventions?.map(c => ({ ...c, group: reg.group(c.group)! })) }
    : undefined;
  const conflict = "sourceConflict" in r && r.sourceConflict
    ? { anchor: anchor({ location: r.sourceConflict.location, text: r.sourceConflict.text }), note: r.sourceConflict.note }
    : undefined;
  return {
    cohort: reg.cohort(a.population),
    unit: a.analysisUnit,
    basis: a.groupBasis,
    groupAscertainment: a.groupAscertainment,
    subgroup: a.subgroup && {
      group: reg.group(a.subgroup.definition)!, basis: a.subgroup.basis, prespecified: a.subgroup.prespecified,
      containedIn: reg.group(a.subgroup.containedIn),
    },
    analysis: a.analysis,
    analysisSet: a.analysisSet,
    validation: a.validation,
    n: a.nAnalysed,
    events: a.nEvents,
    followUp: a.followUp && {
      statistic: a.followUp.statistic,
      time: { scale: a.followUp.unit, value: a.followUp.value, intervals: intervals(spread(a.followUp.spread)) },
      method: a.followUp.method,
    },
    maturity: a.maturity,
    multiplicity: a.multiplicity,
    missingData: a.missingData,
    ccAdjustment,
    comparisonContext,
    intervention: a.intervention?.map(i => ({ ...i, group: reg.group(i.group) })),
    perturbation: a.perturbation?.map(p => ({ ...p, group: reg.group(p.group) })),
    replicates: a.replicates,
    clustering: a.clustering,
    marker: (a.biomarker ?? a.compartment ?? a.reader) !== undefined
      ? { biomarker: reg.biomarker(a.biomarker), compartment: a.compartment, reader: a.reader } : undefined,
    test: test(a.hypothesisTest),
    statedSignificance: a.statedSignificance,
    biomarkerRole: a.biomarkerRole,
    externalComparator: a.externalComparator && externalComparator(a.externalComparator),
    source: anchor(r.source),
    context: "context" in r && r.context ? anchor(r.context) : undefined,
    conflict,
  };
}

function externalComparator(c: NonNullable<V1<"observed-proportion">["externalComparator"]>) {
  const s = scaleOf(c.unit);
  const diff = s.scale === "percent" ? { scale: "percentage-points" as const } : s;
  return {
    description: c.description,
    basis: c.basis,
    value: c.value !== undefined || c.range
      ? { ...s, value: c.value, intervals: c.range && [{ type: "range" as const, lower: c.range.lower, upper: c.range.upper }] } : undefined,
    targetDifference: c.targetDifference === undefined ? undefined : { ...diff, value: c.targetDifference },
    statedDifference: c.statedDifference === undefined ? undefined : { ...diff, value: c.statedDifference },
    authorsConclusion: c.authorsConclusion,
  };
}

/** One adjustment block from the three version 1 places. */
function adjustment(status: "adjusted" | "unadjusted" | undefined, model: V1Model | { type: string; covariates?: string[] } | undefined, cc: ReturnType<typeof common>["ccAdjustment"]) {
  const m = model as Partial<V1Model> & { type?: string } | undefined;
  const known = ["cox", "logistic", "fine-gray", "linear", "longitudinal", "other"];
  const modelType = m?.type !== undefined && known.includes(m.type) ? m.type as V1Model["type"] : undefined;
  const modelName = m?.type !== undefined && !known.includes(m.type) ? m.type : m?.name;
  const modelBlock = m && (modelType ?? modelName ?? m.selection ?? m.stratifiedBy ?? m.interactionTerms) !== undefined
    ? { type: modelType, name: modelName, selection: m.selection, stratifiedBy: m.stratifiedBy, interactionTerms: m.interactionTerms } : undefined;
  if (m?.type !== undefined && !known.includes(m.type) && m.name !== undefined) throw new Error("A model with a free type and a name");
  const balanced = cc?.status === "matched" || cc?.status === "weighted";
  if (m?.covariates && cc?.covariates && !balanced) throw new Error("Model covariates and separately stated covariates");
  const covariates = m?.covariates ?? (balanced ? undefined : cc?.covariates);
  const ccStatus = cc?.status === "adjusted" || cc?.status === "unadjusted" ? cc.status : undefined;
  const out = {
    status: status ?? ccStatus,
    balancing: cc?.status === "matched" || cc?.status === "weighted" ? cc.status : undefined,
    method: cc?.method,
    covariates,
    balance: cc?.balance,
    model: modelBlock,
    balancedOn: balanced ? cc?.covariates : undefined,
  };
  if (status !== undefined && ccStatus !== undefined && status !== ccStatus) throw new Error(`Two adjustment statuses: ${status} and ${ccStatus}`);
  return Object.values(out).some(v => v !== undefined) ? out : undefined;
}

type ContinuousValue = NonNullable<V1<"continuous-summary">["groups"]>[number]["summary"];
const summaryQ = (v: ContinuousValue, unit: string | undefined): Quantity => ({
  scale: "measure", unit, value: v.value, relation: relation(v.relation), direction: v.direction, intervals: intervals(spread(v.spread)),
});
const percentQ = (value: number | "not-estimable" | undefined, ...ivs: (Interval | undefined)[]): Quantity | undefined => {
  const iv = intervals(...ivs);
  if (value === undefined && !iv) return undefined;
  return value === "not-estimable" ? { scale: "percent", printed: "not-estimable", intervals: iv } : { scale: "percent", value, intervals: iv };
};
const difference = (d: { percentagePoints?: number; confidenceInterval?: V1<"observed-proportion">["groups"][number]["confidenceInterval"] } | undefined) =>
  d && { value: { scale: "percentage-points" as const, value: d.percentagePoints, intervals: intervals(ci(d.confidenceInterval)) } };

/** A pharmacokinetic parameter as an estimate's statistic; "other" and "time-course" are named for their kind. */
const PK_STATISTIC = (p: V1<"pharmacokinetics">["parameter"]) =>
  p === "other" ? "pharmacokinetic-other" as const : p === "time-course" ? "pharmacokinetic-time-course" as const : p;

/** Converts one version 1 result. Group, endpoint, cohort and biomarker names go through the registries. */
export function convertResult(r: PaperResult, reg: Registries): ResultBody {
  const { ccAdjustment, ...c } = common(r, reg);
  const clinicalEndpoint = (x: Clinical) => reg.endpoint(x.endpoint, x.endpointDefinition, x.endpointType);
  const g = reg.group;
  const out = ((): ResultBody => {
    switch (r.kind) {
      case "observed-proportion":
        return {
          kind: "estimate", statistic: "proportion", ...c, endpoint: clinicalEndpoint(r), timing: { label: r.assessment },
          adverseEventGrade: r.adverseEventGrade,
          estimates: r.groups.map(x => ({ group: g(x.group), count: x.numerator, n: x.denominator, value: percentQ(undefined, ci(x.confidenceInterval)) })),
          difference: difference(r.difference),
        };
      case "reported-percentage":
        return {
          kind: "estimate", statistic: "percentage", ...c, endpoint: clinicalEndpoint(r), timing: { label: r.assessment },
          adverseEventGrade: r.adverseEventGrade,
          estimates: r.groups.map(x => ({
            group: g(x.group), count: x.numerator, n: x.denominator,
            value: percentQ(x.percent, x.percentRange && { type: "range", lower: x.percentRange.lower, upper: x.percentRange.upper }, ci(x.confidenceInterval)),
          })),
          difference: difference(r.difference),
        };
      case "model-estimated-proportion":
        return {
          kind: "estimate", statistic: "model-proportion", ...c, endpoint: clinicalEndpoint(r), timing: { label: r.assessment },
          adverseEventGrade: r.adverseEventGrade, method: r.method,
          estimates: r.groups.map(x => ({ group: g(x.group), value: percentQ(x.estimatedPercent, ci(x.credibleInterval, "credible")) })),
          posterior: r.posteriorProbability && { statement: r.posteriorProbability.statement, probability: probabilityQ(r.posteriorProbability.probability)! },
        };
      case "landmark-rate":
        return {
          kind: "estimate", statistic: "landmark-rate", ...c, endpoint: clinicalEndpoint(r),
          timing: r.landmark === "time-not-stated" ? { timeNotStated: true } : { time: { scale: r.landmark.unit, value: r.landmark.value } },
          estimates: r.groups.map(x => ({ group: g(x.group), n: x.n, value: percentQ(x.percent, ci(x.confidenceInterval)) })),
          difference: difference(r.difference),
        };
      case "median-time-to-event":
        return {
          kind: "estimate", statistic: "median-time", ...c, endpoint: clinicalEndpoint(r), estimator: r.estimator,
          estimates: r.groups.map(x => ({
            group: g(x.group), n: x.n,
            value: {
              scale: r.unit, ...(x.median === "not-reached" ? { printed: "not-reached" as const } : { value: x.median }),
              intervals: intervals(ci(x.confidenceInterval), x.range && { type: "range", lower: x.range.lower, upper: x.range.upper }),
            },
          })),
        };
      case "continuous-summary": {
        const adj = adjustment(undefined, r.model, ccAdjustment);
        const diff = r.difference && {
          value: { scale: "measure" as const, unit: r.measureUnit, value: r.difference.value, direction: r.difference.direction, intervals: intervals(ci(r.difference.confidenceInterval)) },
          between: r.difference.comparison,
        };
        const base = { ...c, endpoint: clinicalEndpoint(r), measure: r.measure, timing: r.timepoint === undefined ? undefined : { label: r.timepoint }, adjustment: adj };
        if (!r.groups) {
          // A difference with no group summaries is a contrast.
          return { kind: "contrast", statistic: "difference", ...base, estimate: diff!.value, between: diff!.between, reference: g(r.referenceGroup) };
        }
        return {
          kind: "estimate", statistic: "summary", ...base, reference: g(r.referenceGroup),
          estimates: r.groups.map(x => ({ group: g(x.group), n: x.n, summary: x.summary.statistic, value: summaryQ(x.summary, r.measureUnit), test: test(x.hypothesisTest) })),
          difference: diff,
        };
      }
      case "event-count":
        return { kind: "estimate", statistic: "event-count", ...c, endpoint: clinicalEndpoint(r), estimates: r.groups.map(x => ({ group: g(x.group), count: x.events })) };
      case "duration-bound":
        return { kind: "estimate", statistic: "duration-bound", ...c, endpoint: clinicalEndpoint(r), estimates: [{ value: { scale: r.unit, value: r.value, relation: relation(r.relation) } }] };
      case "dose-response":
        return {
          kind: "estimate", statistic: r.measure, ...c, cohort: reg.cohort(r.system), unit: r.analysisUnit, agent: r.agent,
          estimates: [{ value: { scale: "measure", unit: r.unit, value: r.value, intervals: intervals(ci(r.confidenceInterval)) } }],
        };
      case "analytical-detection":
        return {
          kind: "estimate", statistic: r.metric, ...c, cohort: reg.cohort(r.sampleContext), assay: r.assay, measure: r.measurand,
          estimates: [{ value: { scale: "measure", unit: r.unit, value: r.value } }],
        };
      case "pharmacokinetics": {
        const base = { ...c, cohort: reg.cohort(r.population), unit: r.analysisUnit, agent: r.agent, measure: r.measure, specimen: r.specimen, dose: r.dose, n: r.n };
        if (r.timeCourse) {
          if (r.summary || r.value !== undefined || r.range) throw new Error("A time course with a summary as well");
          return {
            kind: "table", statistic: "time-course", ...base, parameter: r.parameter,
            rows: r.timeCourse.map(p => ({
              timepoint: p.timepoint, subject: p.subject, group: g(p.group),
              value: p.value === undefined ? undefined : { scale: "measure" as const, unit: r.unit, value: p.value },
              detected: p.detected, count: p.detectable, n: p.evaluable,
            })),
          };
        }
        if (r.summary && r.value !== undefined) throw new Error("A pharmacokinetic summary and a separate value");
        const range: Interval | undefined = r.range && { type: "range", lower: r.range.lower, upper: r.range.upper };
        const value: Quantity = r.summary
          ? { ...summaryQ(r.summary, r.unit), intervals: intervals(spread(r.summary.spread), range) }
          : { scale: "measure", unit: r.unit, value: r.value, intervals: intervals(range) };
        return { kind: "estimate", statistic: PK_STATISTIC(r.parameter), ...base, estimates: [{ summary: r.summary?.statistic, value }] };
      }
      case "relative-effect":
        return {
          kind: "contrast", statistic: r.measure, ...c, endpoint: clinicalEndpoint(r),
          group: g(r.group), reference: r.referenceGroup === "not-stated" ? "not-stated" : g(r.referenceGroup), perUnit: r.perUnit,
          statedDirection: r.direction, adjustment: adjustment(r.adjustment, r.model, ccAdjustment),
          estimate: { scale: "ratio", value: r.estimate, intervals: intervals(ci(r.confidenceInterval), ci(r.credibleInterval, "credible")) },
          posterior: r.posteriorProbability && { statement: r.posteriorProbability.statement, probability: probabilityQ(r.posteriorProbability.probability)! },
        };
      case "score-difference":
        return {
          kind: "contrast", statistic: "score-difference", ...c, endpoint: clinicalEndpoint(r), instrument: r.instrument,
          timing: r.timepoint === undefined ? undefined : { label: r.timepoint }, itemScale: r.itemScale,
          group: g(r.group), reference: g(r.referenceGroup), sizes: r.groupSizes?.map(s => ({ group: g(s.group)!, n: s.n })),
          estimate: { scale: "measure", unit: r.measureUnit, value: r.difference, direction: r.direction, intervals: intervals(ci(r.confidenceInterval)) },
          minimalImportantDifference: r.minimalImportantDifference === undefined ? undefined : typeof r.minimalImportantDifference === "number"
            ? { scale: "measure", unit: r.measureUnit, value: r.minimalImportantDifference }
            : { scale: "measure", unit: r.measureUnit, intervals: [{ type: "range", lower: r.minimalImportantDifference.lower, upper: r.minimalImportantDifference.upper }] },
          adjustment: adjustment(undefined, r.model, ccAdjustment),
        };
      case "relative-change":
        if (r.direction === "ratio") throw new Error("A relative change with direction ratio");
        return {
          kind: "contrast", statistic: r.scale, ...c, endpoint: clinicalEndpoint(r), measure: r.measure,
          timing: r.timepoint === undefined ? undefined : { label: r.timepoint }, group: g(r.group), reference: g(r.comparator),
          estimate: { scale: r.scale === "fold-change" ? "fold" : "percent", value: r.value, relation: relation(r.relation), direction: r.direction, intervals: intervals(ci(r.confidenceInterval)) },
        };
      case "comparison-test":
        return {
          kind: "test", statistic: "comparison", ...c, endpoint: clinicalEndpoint(r),
          groups: r.groups.map(l => ({ group: g(l)!, n: r.groupSizes?.find(s => s.group === l)?.n })),
          reference: g(r.referenceGroup), statedDirection: r.direction, adjustment: adjustment(r.adjustment, r.model, ccAdjustment),
        };
      case "interaction-test":
        return {
          kind: "test", statistic: "interaction", ...c, endpoint: clinicalEndpoint(r),
          interaction: { contrast: r.contrast, modifier: r.modifier, strata: r.strata?.map(s => g(s)!) },
          adjustment: adjustment(r.adjustment, r.model, ccAdjustment),
        };
      case "correlation":
        return {
          kind: "agreement", statistic: "correlation", ...c, variables: r.variables, coefficient: r.coefficient, sign: r.direction, n: r.n,
          value: r.value !== undefined || r.confidenceInterval ? { scale: "coefficient", value: r.value, intervals: intervals(ci(r.confidenceInterval)) } : undefined,
        };
      case "diagnostic-accuracy":
        return {
          kind: "agreement", statistic: "diagnostic-accuracy", ...c, endpoint: reg.endpoint(r.referenceStandard, r.endpointDefinition),
          indexTest: r.test, threshold: r.threshold, development: r.development && developmentOf(r.development), counts: r.counts,
          measures: r.measures.map(m => ({
            measure: m.measure, count: m.numerator, n: m.denominator,
            value: { scale: m.percent !== undefined ? "percent" as const : "proportion" as const, value: m.percent ?? m.proportion, intervals: intervals(ci(m.confidenceInterval)) },
          })),
        };
      case "model-discrimination":
        return {
          kind: "agreement", statistic: r.metric, ...c, endpoint: reg.endpoint(r.predictionTask, r.endpointDefinition),
          cohort: reg.cohort(r.evaluationPopulation), model: r.model, evaluationUnit: r.evaluationUnit, n: r.n,
          value: { scale: r.auroc !== undefined ? "proportion" : "percent", value: r.auroc ?? r.aurocPercent, intervals: intervals(ci(r.confidenceInterval)) },
          timing: r.horizon && { time: { scale: r.horizon.unit, value: r.horizon.value } },
          development: r.development && developmentOf(r.development), decisionCurve: r.decisionCurve,
        };
      case "adverse-event-table":
        return {
          kind: "table", statistic: "adverse-events", ...c, gradingSystem: r.gradingSystem,
          groups: r.groups.map(x => ({ group: g(x.group)!, n: x.denominator })),
          rows: r.events.map(e => ({
            label: e.term, grade: e.adverseEventGrade,
            cells: e.counts.map(x => ({ group: g(x.group), count: x.n, value: x.percent === undefined ? undefined : { scale: "percent" as const, value: x.percent } })),
          })),
        };
      case "categorical-distribution":
        return {
          kind: "table", statistic: "categorical", ...c, endpoint: clinicalEndpoint(r), columns: r.categories, ordered: r.ordered,
          rows: r.groups.map(x => ({
            group: g(x.group), n: x.denominator,
            cells: x.counts.map(k => ({ category: k.category, count: k.n, value: k.percent === undefined ? undefined : { scale: "percent" as const, value: k.percent } })),
          })),
        };
      case "dose-escalation":
        return {
          kind: "table", statistic: "dose-levels", ...c, endpoint: clinicalEndpoint(r), design: r.design, dltWindow: r.dltWindow, rp2d: r.rp2d, mtd: r.mtd,
          rows: r.doseLevels.map(d => ({ label: d.level, regimen: d.regimen, n: d.nEvaluable, nTreated: d.nTreated, count: d.nWithDlt, items: d.dlts })),
        };
      case "qualitative-assay":
        return {
          kind: "table", statistic: "qualitative", ...c, measure: r.marker, assay: r.assay, columns: r.scale,
          rows: r.observations.map(o => ({ subject: o.subject, timepoint: o.timepoint, level: o.value })),
        };
      case "differential-expression":
        return {
          kind: "table", statistic: "differential-expression", ...c, assay: r.assay, between: r.comparison, cellType: r.cellType,
          featuresTested: r.featuresTested, featuresSelected: r.totalSignificant, higher: r.upregulated, lower: r.downregulated, thresholds: r.thresholds,
          rows: (r.highlightedFeatures ?? []).map(f => ({
            label: f.feature, targetId: f.targetId, direction: f.direction === "up" ? "higher" as const : "lower" as const,
            value: f.log2FoldChange === undefined ? undefined : { scale: "log2-fold" as const, value: f.log2FoldChange },
            p: probabilityQ(f.pValue), adjustedP: probabilityQ(f.adjustedP), validated: f.validated,
          })),
        };
      case "pathway-enrichment":
        return {
          kind: "table", statistic: "pathway-enrichment", ...c, assay: r.assay, database: r.database, between: r.comparison,
          n: r.geneSetSize, fdrThreshold: r.fdrThreshold,
          rows: r.pathways.map(p => {
            if (p.adjustedP === undefined && p.adjustedPRelation !== undefined) throw new Error("A bound with no adjusted p-value");
            return { label: p.name, direction: p.direction && (p.direction === "enriched" ? "higher" as const : "lower" as const), adjustedP: probabilityQ(p.adjustedP, p.adjustedPRelation) };
          }),
        };
      case "feature-importance":
        return {
          kind: "table", statistic: "feature-importance", ...c, model: r.model, endpoint: reg.endpoint(r.predictionTask), method: r.method,
          featuresTested: r.featuresEvaluated,
          rows: r.features.map(f => ({ label: f.feature, value: f.value === undefined ? undefined : { scale: "measure" as const, value: f.value }, rank: f.rank, statedDirection: f.direction })),
        };
      case "stated-comparison":
        return {
          kind: "claim", statistic: "stated-comparison", ...c, endpoint: clinicalEndpoint(r), groups: r.groups.map(x => ({ group: g(x.group)!, n: x.n })),
          statedDirection: r.direction, numbersIn: r.numbersIn, testNamed: r.testNamed,
        };
      case "effect-modification-claim":
        return {
          kind: "claim", statistic: "effect-modification", ...c, endpoint: clinicalEndpoint(r),
          interaction: { contrast: r.contrast, modifier: r.modifier, modifierBasis: r.modifierBasis, strata: r.strata.map(s => g(s)!) },
          claim: r.claim, support: r.support, numbersIn: r.numbersIn,
        };
    }
  })();
  // Kinds that carry no model still carry the comparability adjustment.
  const withAdjustment = "adjustment" in out ? out : { ...out, adjustment: adjustment(undefined, undefined, ccAdjustment) };
  return clean(withAdjustment as ResultBody);
}

function developmentOf(d: NonNullable<V1<"diagnostic-accuracy">["development"]>) {
  return { ...d, calibration: d.calibration && { test: d.calibration.test, p: probabilityQ(d.calibration.pValue)! } };
}

// ---------------------------------------------------------------------------------------------------------------
// Ids

/** The version 2 statistic each version 1 result becomes. */
export function statisticOf(r: PaperResult): string {
  return convertResult(r, new Registries()).statistic;
}

/** A result with every number and every quoted text taken out: what it is about, not what it found. */
function identity(r: PaperResult): Json {
  const strip = (v: unknown): Json => {
    if (typeof v === "number") return null;
    if (Array.isArray(v)) return v.map(strip);
    if (v && typeof v === "object") {
      const out: Record<string, Json> = {};
      for (const [k, x] of Object.entries(v)) {
        if (k === "source" || k === "context" || k === "sourceConflict") continue;
        out[k] = strip(x);
      }
      return out;
    }
    return v as Json;
  };
  return { ...(strip(r) as Record<string, Json>), section: r.source.section, location: r.source.location ?? null };
}

/**
 * Ids for one paper's results, in their order. An id is the result's statistic and a hash of what it is about: its
 * kind, endpoint, groups, population, subgroup, measure and where it was read, but none of its numbers. Moving a
 * result, or correcting a number it misread, keeps its id. Two results about the same thing are told apart by their
 * quoted text, then by their numbers; only exact duplicates fall back to a count.
 */
export function resultIds(results: PaperResult[]): string[] {
  const tiers = [
    (r: PaperResult) => canonicalJson(identity(r)),
    (r: PaperResult) => canonicalJson([identity(r), r.source.text]),
    (r: PaperResult) => canonicalJson(r),
  ];
  const ids = results.map(r => `${statisticOf(r)}-${hash(tiers[0](r))}`);
  for (let tier = 1; tier < tiers.length; tier++) {
    const counts = new Map<string, number>();
    ids.forEach(id => counts.set(id, (counts.get(id) ?? 0) + 1));
    results.forEach((r, i) => { if (counts.get(ids[i])! > 1) ids[i] = `${statisticOf(r)}-${hash(tiers[tier](r))}`; });
  }
  const seen = new Map<string, number>();
  return ids.map(id => {
    const n = (seen.get(id) ?? 0) + 1;
    seen.set(id, n);
    return n === 1 ? id : `${id}-${n}`;
  });
}

// ---------------------------------------------------------------------------------------------------------------
// One paper, and all of them

/** Puts what a result is about first and where it was read last, so a reader of the JSON meets them in that order. */
const KEY_ORDER = ["id", "kind", "statistic", "endpoint", "measure", "cohort", "unit", "basis", "subgroup", "timing"];
const LAST_KEYS = ["source", "context", "conflict"];
function ordered<T extends object>(r: T): T {
  const keys = Object.keys(r);
  const rank = (k: string) => KEY_ORDER.includes(k) ? KEY_ORDER.indexOf(k) - 100 : LAST_KEYS.includes(k) ? 100 + LAST_KEYS.indexOf(k) : 0;
  return Object.fromEntries(keys.map((k, i) => [k, i] as const).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([k]) => [k, r[k as keyof T]])) as T;
}

export function migratePaper(results: PaperResult[], context: PaperContext = {}): PaperResultsV2 {
  // First pass collects every name; keys are assigned once all are known; the second pass uses them.
  const reg = new Registries();
  results.forEach(r => convertResult(r, reg));
  reg.assign();
  const ids = resultIds(results);
  const converted = results.map((r, i) => ordered({ id: ids[i], ...convertResult(r, reg) }) as PaperResultV2);
  return { ...reg.build(converted, context), results: converted };
}

// ---------------------------------------------------------------------------------------------------------------
// Proof that nothing was lost

/**
 * Version 1 values that version 2 spells differently. Each is a rename of one value, never a merge of two that meant
 * different things: "greater-than-or-equal" and "at-least" both meant the same bound.
 */
const RENAMED: Record<string, Json> = {
  "string:greater-than-or-equal": "at-least",
  "string:less-than-or-equal": "at-most",
  "string:confidence-interval": "confidence",
  "string:up": "higher",
  "string:down": "lower",
  "string:enriched": "higher",
  "string:depleted": "lower",
  "string:time-not-stated": true,
};

/** Every leaf value in a version 1 result, except its kind, which becomes the statistic. */
export function v1Leaves(r: PaperResult): Json[] {
  const out: Json[] = [];
  const walk = (v: unknown, key?: string) => {
    if (Array.isArray(v)) v.forEach(x => walk(x));
    else if (v && typeof v === "object") {
      for (const [k, x] of Object.entries(v)) {
        if (k === "kind") continue;
        // A comparison test's group sizes repeat labels its `groups` already hold; version 2 keeps each label once.
        if (k === "groupSizes" && r.kind === "comparison-test") { (x as { n: number }[]).forEach(s => walk(s.n)); continue; }
        walk(x, k);
      }
    }
    else if (v !== undefined && v !== null) {
      const renamed = RENAMED[`${typeof v}:${v}`];
      // A pharmacokinetic estimate's "other" or "time-course" parameter becomes its statistic, prefixed.
      if (key === "parameter" && r.kind === "pharmacokinetics" && !r.timeCourse && (v === "other" || v === "time-course")) out.push(`pharmacokinetic-${v}`);
      else out.push(renamed !== undefined ? renamed : v as Json);
    }
  };
  walk(r);
  return out;
}

/** Every leaf value in a version 2 result, with each registry key replaced by the entry it names. */
export function v2Leaves(r: PaperResultV2, doc: Omit<PaperResultsV2, "results">): Json[] {
  const out: Json[] = [];
  const entry = (registry: Record<string, object>, key: string) => registry[key] ?? key;
  const walk = (v: unknown, key?: string) => {
    if (typeof v === "string" && key !== undefined) {
      if (key === "endpoint") return walk(entry(doc.endpoints, v));
      if (key === "cohort") return walk(entry(doc.cohorts, v));
      if (key === "biomarker") return walk(entry(doc.biomarkers, v));
      if (["group", "reference", "containedIn"].includes(key) && v !== "not-stated") return walk(doc.groups[v]?.label ?? v);
      if (key === "strata") return walk(doc.groups[v]?.label ?? v);
    }
    if (Array.isArray(v)) v.forEach(x => walk(x, key === "strata" ? "strata" : undefined));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, k);
    else if (v !== undefined && v !== null) out.push(v as Json);
  };
  walk(r);
  return out;
}

/** The version 1 values missing from the version 2 result, counting repeats: an empty list proves coverage. */
export function uncovered(r: PaperResult, v2: PaperResultV2, doc: Omit<PaperResultsV2, "results">): Json[] {
  const have = new Map<string, number>();
  for (const leaf of v2Leaves(v2, doc)) have.set(`${typeof leaf}:${leaf}`, (have.get(`${typeof leaf}:${leaf}`) ?? 0) + 1);
  const missing: Json[] = [];
  for (const leaf of v1Leaves(r)) {
    const k = `${typeof leaf}:${leaf}`;
    const n = have.get(k) ?? 0;
    if (n > 0) have.set(k, n - 1);
    else missing.push(leaf);
  }
  return missing;
}

export interface KindReport { kind: string; v2: string; results: number; converted: number; valid: number; uncoveredValues: number; problems: string[] }
export interface MigrationReport { papers: number; results: number; byKind: KindReport[]; invalidPapers: string[]; registries: Record<string, number> }

/** Migrates every paper and checks every result: it converts, the paper validates, and no version 1 value is missing. */
export function migrateAll(input: Record<string, unknown[]>, contexts: Record<string, PaperContext> = {}): { output: Record<string, PaperResultsV2>; report: MigrationReport } {
  const output: Record<string, PaperResultsV2> = {};
  const byKind = new Map<string, KindReport>();
  const invalidPapers: string[] = [];
  const registries = { groups: 0, endpoints: 0, cohorts: 0, biomarkers: 0, canonicalEndpoints: 0, linkedPaperEndpoints: 0, groupsWithBasis: 0 };
  let total = 0;
  for (const [pmid, raw] of Object.entries(input)) {
    const results = z.array(PaperResultSchema).parse(raw);
    total += results.length;
    let doc: PaperResultsV2;
    try {
      doc = migratePaper(results, contexts[pmid]);
    } catch (e) {
      invalidPapers.push(`${pmid}: ${(e as Error).message}`);
      continue;
    }
    output[pmid] = doc;
    const parsed = PaperResultsV2Schema.safeParse(doc);
    if (!parsed.success) invalidPapers.push(`${pmid}: ${parsed.error.issues.slice(0, 3).map(i => `${i.path.join(".")} ${i.message}`).join("; ")}`);
    const badResults = new Set(parsed.success ? [] : parsed.error.issues.filter(i => i.path[0] === "results").map(i => i.path[1] as number));
    registries.groups += Object.keys(doc.groups).length;
    registries.endpoints += Object.keys(doc.endpoints).length;
    registries.cohorts += Object.keys(doc.cohorts).length;
    registries.biomarkers += Object.keys(doc.biomarkers).length;
    registries.canonicalEndpoints += Object.values(doc.endpoints).filter(e => e.canonical).length;
    registries.linkedPaperEndpoints += Object.values(doc.endpoints).filter(e => e.paperEndpoint).length;
    registries.groupsWithBasis += Object.values(doc.groups).filter(g => g.basis).length;
    results.forEach((r, i) => {
      const v2 = doc.results[i];
      const k = byKind.get(r.kind) ?? { kind: r.kind, v2: `${v2.kind}`, results: 0, converted: 0, valid: 0, uncoveredValues: 0, problems: [] };
      if (!k.v2.split(", ").includes(v2.kind)) k.v2 += `, ${v2.kind}`;
      k.results++;
      k.converted++;
      if (!badResults.has(i)) k.valid++;
      const missing = uncovered(r, v2, doc);
      k.uncoveredValues += missing.length;
      if (missing.length) k.problems.push(`${pmid} ${v2.id}: not carried ${missing.map(m => JSON.stringify(m)).join(", ")}`);
      byKind.set(r.kind, k);
    });
  }
  return { output, report: { papers: Object.keys(input).length, results: total, byKind: [...byKind.values()].sort((a, b) => b.results - a.results), invalidPapers, registries } };
}

/** Paper records from the corpus, for linking registries to what the paper itself lists. */
export async function paperContexts(): Promise<Record<string, PaperContext>> {
  const { graph } = await import("../src/lib/graph");
  const out: Record<string, PaperContext> = {};
  for (const p of graph().kind("paper") as unknown as (PaperContext & { pmid?: string; pubmedIndex?: { pmid: string } })[]) {
    const pmid = p.pmid ?? p.pubmedIndex?.pmid;
    if (pmid) out[pmid] = { endpoints: p.endpoints, cohorts: p.cohorts, biomarkerDefinitions: p.biomarkerDefinitions };
  }
  return out;
}

async function main() {
  const arg = (name: string) => { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : undefined; };
  const input = JSON.parse(fs.readFileSync(arg("--in") ?? "src/data/paper-results.json", "utf8"));
  const { output, report } = migrateAll(input, await paperContexts());
  if (arg("--out")) fs.writeFileSync(arg("--out")!, JSON.stringify(output, null, 2) + "\n");
  if (process.argv.includes("--json")) { console.log(JSON.stringify(report, null, 2)); return; }
  console.log(`${report.results} results in ${report.papers} papers\n`);
  console.log("v1 kind".padEnd(28) + "v2 kind".padEnd(12) + "results  converted  valid  values not carried");
  for (const k of report.byKind) {
    console.log(k.kind.padEnd(28) + k.v2.padEnd(12) + String(k.results).padStart(7) + String(k.converted).padStart(11) + String(k.valid).padStart(7) + String(k.uncoveredValues).padStart(21));
  }
  console.log(`\nRegistries: ${JSON.stringify(report.registries)}`);
  const problems = report.byKind.flatMap(k => k.problems);
  if (problems.length) console.log(`\nNot carried:\n${problems.join("\n")}`);
  if (report.invalidPapers.length) console.log(`\nInvalid:\n${report.invalidPapers.join("\n")}`);
  if (problems.length || report.invalidPapers.length) process.exitCode = 1;
}

if (process.argv[1]?.endsWith("migrate-paper-results-v2.ts")) main().catch(e => { console.error(e); process.exit(1); });
