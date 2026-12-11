/**
 * Converts publication results from schema version 1 (src/lib/paper-result.ts) to the proposed version 2
 * (src/lib/paper-result-v2.ts), and proves nothing was lost.
 *
 * It is a function of its input, so it can be run again whenever the results change. By default it reads every
 * results file src/data/paper-results.ts joins; --in reads one file instead:
 *
 *   npx tsx scripts/migrate-paper-results-v2.ts [--in <file>] [--out <file>] [--json]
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
  CANONICAL_ENDPOINTS, ENDPOINT_MODIFIERS, PaperReviewSchema, QUANTITY_SCALES, type PaperReview,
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
  /** Designed arms from the paper's own record ("paper") and from each linked trial (its id). */
  arms?: { record: string; name: string; regimen?: { drugId?: string }[] }[];
  /** Linked trials, so one whose arms no label names can be flagged. */
  trials?: string[];
  /** What a reader decided about this paper's open questions, from src/data/paper-result-reviews. */
  review?: PaperReview;
}

/** A name compared loosely enough to ignore typography and nothing else: case, dashes, spaces, a closing full stop. */
export const sameName = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[‐-―−]/g, "-").replace(/\s+/g, " ").replace(/[.\s]+$/, "").trim();
/** The words that tell arms apart. "No" stays, because "No bevacizumab" is not "Bevacizumab"; a plural is its singular. */
const words = (s: string) => new Set(sameName(s).split(/[^a-z0-9]+/)
  .filter(w => w && !["and", "plus", "with", "the", "of", "alone", "arm", "group", "cohort", "patients"].includes(w))
  .map(w => w.length > 3 ? w.replace(/s$/, "") : w));
/** The words two names share, as a share of all the words either uses: "Placebo" and "Placebo plus chemotherapy" share half. */
const overlap = (a: string, b: string) => {
  const [x, y] = [words(a), words(b)];
  const shared = [...x].filter(w => y.has(w)).length;
  return shared / (new Set([...x, ...y]).size || 1);
};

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

type V1Interval = { levelPercent?: number; lower: number | "not-estimable"; upper: number | "not-reached" | "not-estimable" };
const ci = (c: V1Interval | undefined, type: "confidence" | "credible" = "confidence", scale?: "percent" | "proportion"): Interval | undefined =>
  c && { type, level: c.levelPercent, lower: c.lower, upper: c.upper, scale };
/** The single bound of a one-sided interval: the other side was not estimated, so it is not given one. */
const oneSided = (b: { levelPercent?: number; direction: "lower" | "upper"; value: number } | undefined): Interval | undefined =>
  b && { type: "confidence", level: b.levelPercent, oneSided: b.direction, [b.direction]: b.value };
const range = (r: { lower: number; upper: number } | undefined, type: "range" | "iqr" = "range"): Interval | undefined =>
  r && { type, lower: r.lower, upper: r.upper };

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
    marginScale: t.margin === undefined ? t.marginScale : undefined,
  };
}

/** Prose, table or figure, read from the location the publication gives. */
export function anchor(s: { section?: "abstract" | "full-text"; location?: string; text: string; url?: string; decimalSeparator?: "," }): Anchor {
  const loc = s.location;
  const common = { section: s.section, url: s.url, decimalSeparator: s.decimalSeparator };
  if (loc && /(^|[^a-z])e?tables?\b/i.test(loc)) return { type: "table", ...common, table: loc, text: s.text };
  if (loc && /(^|[^a-z])e?fig(ure|ures|s|\.)?\b/i.test(loc)) return { type: "figure", ...common, figure: loc, text: s.text };
  return { type: "prose", ...common, location: loc, text: s.text };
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
    const review: NonNullable<PaperResultsV2["review"]> = [];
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

    // Arms: a group is an arm only when its label is the arm's name. Anything else is a question for a reader.
    const arms = context.arms ?? [];
    const assigned = Object.entries(groups).filter(([, g]) => g.basis === "assigned-treatment" || g.basis === "assigned-strategy");
    const armOf = new Map<string, string>();
    for (const [key, g] of Object.entries(groups)) {
      const matches = arms.filter(a => sameName(a.name) === sameName(g.label));
      const records = new Set(matches.map(a => a.record));
      // The paper's own record wins over a trial's; two trials naming the same arm differently would be a question.
      const arm = matches.find(a => a.record === "paper") ?? (records.size === 1 ? matches[0] : undefined);
      if (!arm) continue;
      g.arm = { record: arm.record, name: arm.name, by: "name" };
      const drugIds = [...new Set((arm.regimen ?? []).map(r => r.drugId).filter((d): d is string => d !== undefined && d !== null))];
      if (drugIds.length) g.drugIds = drugIds;
      armOf.set(key, `${arm.record}\u0000${arm.name}`);
    }
    if (assigned.length && !arms.length) review.push({ issue: "arms-not-recorded", keys: assigned.map(([k]) => k).sort() });
    for (const [key, g] of assigned) {
      if (g.arm || !arms.length) continue;
      // Only the closest arms, and only when they share at least half of all the words the two names use.
      const best = Math.max(0, ...arms.map(a => overlap(a.name, g.label)));
      const candidates = best >= 0.5 ? arms.filter(a => overlap(a.name, g.label) === best) : [];
      review.push(clean({ issue: "arm-not-matched" as const, keys: [key], candidates: candidates.length ? [...new Set(candidates.map(a => a.name))] : undefined }));
      // A label that may be an arm another label already names may be the same group twice.
      const twins = [...armOf].filter(([, arm]) => candidates.some(a => `${a.record}\u0000${a.name}` === arm)).map(([k]) => k);
      for (const twin of twins) review.push({ issue: "possibly-same-group", keys: [twin, key].sort() });
    }
    for (const trial of context.trials ?? []) {
      const trialArms = arms.filter(a => a.record === trial);
      if (trialArms.length && assigned.length && !trialArms.some(a => [...armOf.values()].includes(`${a.record}\u0000${a.name}`))) {
        review.push({ issue: "trial-arms-unmatched", candidates: [trial] });
      }
    }
    // A paper endpoint is linked by its exact name, or else by its id when it is the paper's only endpoint with that id.
    const paperByCanonical = new Map<string, string[]>();
    for (const e of context.endpoints ?? []) {
      const c = parseEndpoint(e.name).canonical;
      if (c) paperByCanonical.set(c, [...(paperByCanonical.get(c) ?? []), e.name]);
    }
    const endpoints: PaperResultsV2["endpoints"] = {};
    for (const [identity, e] of this.endpointEntries) {
      const key = this.endpointKeys.get(identity)!;
      const parsed = parseEndpoint(e.label);
      const byId = parsed.canonical ? paperByCanonical.get(parsed.canonical) : undefined;
      endpoints[key] = clean({
        label: e.label, definition: e.definition, type: e.type as PaperResultsV2["endpoints"][string]["type"],
        canonical: parsed.canonical, modifiers: parsed.modifiers, grade: parsed.grade, scope: parsed.scope,
        idFrom: parsed.canonical ? "label" as const : undefined,
        paperEndpoint: paperEndpoints.get(lower(e.label)) ?? (byId?.length === 1 ? byId[0] : undefined),
      });
      if (parsed.mixed) review.push({ issue: "endpoint-label-mixed", keys: [key] });
    }
    const cohorts: PaperResultsV2["cohorts"] = {};
    for (const label of this.cohortLabels) cohorts[this.cohortKeys.get(label)!] = clean({ label, paperCohort: paperCohorts.get(lower(label)) });
    const biomarkers: PaperResultsV2["biomarkers"] = {};
    for (const name of this.biomarkerNames) biomarkers[this.biomarkerKeys.get(name)!] = { name };

    // A stratum's biomarker: only when the label begins with exactly one biomarker's name, as "PD-L1 positive" begins
    // with "PD-L1". "No ctDNA detected" does not, and is left for a reader.
    const known = new Map<string, string>();
    for (const [key, b] of Object.entries(biomarkers)) known.set(sameName(b.name), key);
    for (const b of context.biomarkerDefinitions ?? []) if (!known.has(sameName(b.name))) known.set(sameName(b.name), "");
    for (const [key, g] of Object.entries(groups)) {
      if (g.basis !== "measured-characteristic") continue;
      const label = sameName(g.label);
      const hits = [...known.keys()].filter(name => label === name || (label.startsWith(name) && /^[\s+\-:/(≥<>=]/.test(label.slice(name.length))));
      const longest = hits.sort((a, b) => b.length - a.length)[0];
      // A shorter name inside the longest ("PD-L1" in "PD-L1 CPS") is the same biomarker read more closely; two unrelated names are ambiguous.
      if (longest && hits.every(h => longest.startsWith(h))) {
        let bkey = known.get(longest)!;
        if (!bkey) {
          const name = context.biomarkerDefinitions!.find(b => sameName(b.name) === longest)!.name;
          bkey = Object.hasOwn(biomarkers, slug(name)) ? `${slug(name, 34)}-${hash(name, 5)}` : slug(name);
          biomarkers[bkey] = { name };
          known.set(longest, bkey);
        }
        g.biomarker = bkey;
      } else {
        review.push(clean({ issue: "characteristic-not-linked" as const, keys: [key], candidates: hits.length ? hits : undefined }));
      }
    }
    const open = this.applyReview(context, groups, endpoints, biomarkers, review);
    return clean({ groups, endpoints, cohorts, biomarkers, review: open.length ? open : undefined });
  }

  /**
   * Applies what a reader decided, and returns the questions still open. A decision is applied only as far as it can
   * be checked here: an arm must be in the record it names, a same-as label must be a group of this paper. Anything
   * that fails throws, so a bad review file stops the migration rather than linking the wrong thing.
   */
  private applyReview(context: PaperContext, groups: PaperResultsV2["groups"], endpoints: PaperResultsV2["endpoints"],
    biomarkers: PaperResultsV2["biomarkers"], questions: NonNullable<PaperResultsV2["review"]>) {
    const decided = context.review;
    if (!decided) return questions;
    const keyOf = new Map(Object.entries(groups).map(([k, g]) => [g.label, k]));
    const settled = new Set<string>();
    for (const [label, d] of Object.entries(decided.groups ?? {})) {
      const key = keyOf.get(label);
      if (!key) throw new Error(`Review of ${decided.pmid} names a group no result uses: ${label}`);
      const g = groups[key];
      if (d.decision === "unsure") continue;
      settled.add(key);
      if (d.decision === "arm") {
        if (g.arm) throw new Error(`Review of ${decided.pmid} links ${label}, already its arm's name`);
        if (d.record !== "article") {
          const arm = (context.arms ?? []).find(a => a.record === d.record && a.name === d.arm);
          if (!arm) throw new Error(`Review of ${decided.pmid}: no arm "${d.arm}" in ${d.record}`);
          const drugIds = [...new Set((arm.regimen ?? []).map(r => r.drugId).filter((x): x is string => !!x))];
          if (drugIds.length) g.drugIds = drugIds;
        } else if (d.drugIds) g.drugIds = d.drugIds;
        g.arm = { record: d.record!, name: d.arm!, by: "review" };
      }
      if (d.decision === "same-as") {
        const other = keyOf.get(d.sameAs!);
        if (!other || other === key) throw new Error(`Review of ${decided.pmid}: ${label} is the same as an unknown group ${d.sameAs}`);
        g.sameAs = other;
        settled.add(other);
      }
      if (d.characteristic) g.characteristic = d.characteristic;
      if (d.biomarker) {
        const existing = Object.entries(biomarkers).find(([, b]) => sameName(b.name) === sameName(d.biomarker!))?.[0];
        const bkey = existing ?? (Object.hasOwn(biomarkers, slug(d.biomarker)) ? `${slug(d.biomarker, 34)}-${hash(d.biomarker, 5)}` : slug(d.biomarker));
        biomarkers[bkey] ??= { name: d.biomarker };
        g.biomarker = bkey;
      }
    }
    const keyOfEndpoint = new Map(Object.entries(endpoints).map(([k, e]) => [e.label, k]));
    const settledEndpoints = new Set<string>();
    for (const [label, d] of Object.entries(decided.endpoints ?? {})) {
      const key = keyOfEndpoint.get(label);
      if (!key) throw new Error(`Review of ${decided.pmid} names an endpoint no result uses: ${label}`);
      if (d.decision === "unsure") continue;
      if (endpoints[key].canonical) throw new Error(`Review of ${decided.pmid} gives an id to ${label}, which its label already gives`);
      settledEndpoints.add(key);
      endpoints[key] = clean({ ...endpoints[key], canonical: d.canonical, idFrom: "review" as const });
    }
    const armRecords = new Set(Object.values(groups).map(g => g.arm?.record));
    return questions.filter(q => {
      if (q.issue === "trial-arms-unmatched") return !armRecords.has(q.candidates![0]);
      if (q.issue === "endpoint-label-mixed") return !q.keys!.every(k => settledEndpoints.has(k));
      if (q.issue === "possibly-same-group") return !q.keys!.some(k => settled.has(k));
      return !q.keys!.every(k => settled.has(k));
    });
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

type Canonical = typeof CANONICAL_ENDPOINTS[number];
type Modifier = typeof ENDPOINT_MODIFIERS[number];
export interface ParsedEndpoint { canonical?: Canonical; modifiers?: Modifier[]; grade?: { minimum: number; maximum?: number }; scope?: string; mixed?: true }

/**
 * Outcomes by the words that name them. Each must start the label, after any landmark or modifier, so "Non-pCR" and
 * "Local progression-free survival" are left without an id rather than given a near one. Order matters: the longer
 * name comes first ("invasive disease-free" before "disease-free").
 */
const ENDPOINT_NAMES: [Canonical, RegExp][] = [
  ["pcr", /^(pathologic(al)? complete (response|remission)|pcr)\b/i],
  ["mpr", /^(major pathologic(al)? response|mpr)\b/i],
  ["rcb", /^residual cancer burden\b/i],
  ["idfs", /^(invasive disease[- ]free survival|idfs)\b/i],
  ["ddfs", /^(distant disease[- ]free survival|ddfs)\b/i],
  ["dfs", /^(disease[- ]free survival|dfs)\b/i],
  ["efs", /^(event[- ]free survival|efs)\b/i],
  ["drfs", /^distant (relapse|recurrence)[- ]free survival\b/i],
  ["lrfs", /^(local|locoregional|loco-regional) (relapse|recurrence)[- ]free survival\b/i],
  ["bcrfs", /^biochemical (relapse|recurrence|progression)[- ]free survival\b/i],
  ["rfs", /^((relapse|recurrence)[- ]free survival|rfs)\b/i],
  ["pfs2", /^(second progression[- ]free survival|progression[- ]free survival 2|progression[- ]free survival (after|on) (the )?next line of therapy|pfs2)\b/i],
  ["rpfs", /^((radiographic|radiological) progression[- ]free survival|rpfs)\b/i],
  ["pfs", /^(progression[- ]free survival|pfs)\b/i],
  ["dmfs", /^distant metastasis[- ]free survival\b/i],
  ["mfs", /^(metastasis[- ]free survival|mfs)\b/i],
  ["ffs", /^failure[- ]free survival\b/i],
  ["css", /^((\w+ )?cancer[- ]specific survival|css)\b/i],
  ["os", /^(overall survival|os)\b/i],
  ["ttp", /^time to (disease )?progression\b/i],
  ["ttr", /^time to (recurrence|relapse)\b/i],
  ["ttf", /^time to treatment failure\b/i],
  ["tfst", /^time to first subsequent (anti-?cancer )?(therapy|treatment)\b/i],
  ["dor", /^duration of (objective )?response\b/i],
  ["orr", /^((objective|overall) response( rate)?|orr)\b(?! at day)/i],
  ["bor", /^best overall response\b/i],
  ["cr", /^complete (response|remission)( rate)?\b/i],
  ["dcr", /^disease control( rate)?\b/i],
  ["cbr", /^clinical benefit( rate)?\b/i],
  // An event counted, not a time to it. "Progression" alone is left out: it means a grade, a stage or a best response as often as an event.
  ["local-recurrence", /^(local|locoregional|loco-regional) (recurrence|relapse)\b(?!\s+or death)(?![- ]free)/i],
  ["distant-metastasis", /^distant (metastasis|metastases|recurrence)\b(?!\s+or death)(?![- ]free)/i],
  ["recurrence", /^((disease|radiologic(al)?) )?(recurrence|relapse)\b(?!\s+or death)(?![- ]free)/i],
  ["cancer-incidence", /^(\w+ )?cancer incidence\b/i],
  ["all-cause-mortality", /^(all[- ]cause mortality|deaths? from any cause|mortality from any cause)\b/i],
  ["cancer-mortality", /^((\w+ )?cancer[- ](specific )?mortality|deaths? (attributed to|from) (\w+ )?cancer)\b/i],
  ["other-cause-mortality", /^other[- ]cause mortality\b/i],
  ["dlt", /^(dose[- ]limiting toxicit(y|ies)|dlts?)\b/i],
  ["ae-discontinuation", /^((treatment )?discontinu(ation|ed)( of (treatment|study (drug|treatment)))?|discontinued (study )?(drug|treatment)) (because of|due to|for) (an? )?(treatment[- ]related |treatment[- ]emergent )?(adverse events?|toxicity)\b/i],
  ["ae-dose-interruption", /^dose interruptions? (because of|due to|for) (an? )?(treatment[- ]related |treatment[- ]emergent )?adverse events?\b/i],
  ["ae-dose-reduction", /^dose reductions? (because of|due to|for) (an? )?(treatment[- ]related |treatment[- ]emergent )?adverse events?\b/i],
  ["adverse-events", /^(adverse events?|aes?|toxicit(y|ies))\b/i],
];

/** Words before the outcome that qualify it, each with what it means. Read off the front of the label one at a time. */
const LEADING: [RegExp, (m: RegExpMatchArray, p: ParsedEndpoint) => void][] = [
  [/^\d+(\.\d+)?[- ](year|month|week|day)s?[- ]/i, () => {}],
  [/^(one|two|three|four|five|ten)[- ](year|month)[- ]/i, () => {}],
  [/^confirmed /i, (_, p) => add(p, "confirmed")],
  [/^investigator[- ](assessed|reported|determined) /i, (_, p) => add(p, "investigator-assessed")],
  [/^(centrally|independently)[- ]assessed /i, (_, p) => add(p, "centrally-assessed")],
  [/^restricted mean /i, (_, p) => add(p, "restricted-mean")],
  [/^(participants|patients) with an? (event: )?/i, () => {}],
  [/^(any|all)[- ]grade /i, (_, p) => add(p, "any-grade")],
  [/^any (?=adverse|ae)/i, (_, p) => add(p, "any-grade")],
  [/^(ctcae|rtog|nci[- ]ctcae)( v?\d(\.\d)?)? /i, () => {}],
  [/^grade (\d) (?:or|to|-|–) (\d) /i, (m, p) => { p.grade = { minimum: Number(m[1]), maximum: Number(m[2]) }; }],
  [/^grade (\d)(?: or (?:higher|above|worse|more|greater)|\+| and above) /i, (m, p) => { p.grade = { minimum: Number(m[1]) }; }],
  [/^grade ?(?:≥|>=) ?(\d) /i, (m, p) => { p.grade = { minimum: Number(m[1]) }; }],
  [/^grade (\d) /i, (m, p) => { p.grade = { minimum: Number(m[1]), maximum: Number(m[1]) }; }],
  [/^serious /i, (_, p) => add(p, "serious")],
  [/^(treatment|drug)[- ]related /i, (_, p) => add(p, "treatment-related")],
  [/^treatment[- ]emergent /i, (_, p) => add(p, "treatment-emergent")],
  [/^(potentially )?immune[- ](mediated|related) /i, (_, p) => add(p, "immune-mediated")],
];
/** Words after the outcome that qualify it. What is left after these is the scope. */
const TRAILING: [RegExp, (m: RegExpMatchArray, p: ParsedEndpoint) => void][] = [
  [/^\s*\((os|pfs|dfs|efs|rfs|idfs|orr|pcr|dor|ttp|rpfs|mfs|aes?)\)/i, () => {}],
  [/^\s*,? ?(by|per|on|according to) (blinded )?independent (central )?review( committee)?( assessment)?(\s*\(bicr\))?/i, (_, p) => add(p, "centrally-assessed")],
  [/^\s*,? ?(by|per|on) (bicr|central review|central assessment)/i, (_, p) => add(p, "centrally-assessed")],
  [/^\s*\(bicr\)/i, (_, p) => add(p, "centrally-assessed")],
  [/^\s*,? ?(by|per) investigator( assessment| review)?/i, (_, p) => add(p, "investigator-assessed")],
  [/^\s*,? ?(of )?grade (\d) (?:or|to|-|–) (\d)\b/i, (m, p) => { p.grade = { minimum: Number(m[2]), maximum: Number(m[3]) }; }],
  [/^\s*,? ?(of )?grade (\d)(?: or (?:higher|above|worse|more|greater)|\+| and above)/i, (m, p) => { p.grade = { minimum: Number(m[2]) }; }],
  [/^\s*,? ?any cause\b/i, (_, p) => add(p, "any-cause")],
  [/^\s*,? ?any grade\b/i, (_, p) => add(p, "any-grade")],
];
function add(p: ParsedEndpoint, m: Modifier) {
  if (!(p.modifiers ??= []).includes(m)) p.modifiers.push(m);
}
const ADVERSE = new Set<Canonical>(["adverse-events", "ae-discontinuation", "ae-dose-interruption", "ae-dose-reduction"]);

/**
 * Reads an endpoint label into its outcome, the modifiers it prints, and the slice of the outcome it is about. A label
 * that names two outcomes ("Progression-free survival and overall survival") is `mixed` and gets no id.
 */
export function parseEndpoint(label: string): ParsedEndpoint {
  const p: ParsedEndpoint = {};
  let rest = label.normalize("NFKC").replace(/[‐-―−]/g, "-").trim();
  for (let again = true; again;) {
    again = false;
    for (const [re, apply] of LEADING) {
      const m = rest.match(re);
      if (m) { apply(m, p); rest = rest.slice(m[0].length); again = true; }
    }
  }
  const hit = ENDPOINT_NAMES.find(([, re]) => re.test(rest));
  if (!hit) return {};
  const [canonical, re] = hit;
  rest = rest.slice(rest.match(re)![0].length);
  for (let again = true; again;) {
    again = false;
    for (const [tre, apply] of TRAILING) {
      const m = rest.match(tre);
      if (m) { apply(m, p); rest = rest.slice(m[0].length); again = true; }
    }
  }
  // A second outcome after "and" or "or" makes the label two endpoints, so it is neither.
  const second = rest.match(/^\s*(,\s*)?(and|or|\/)\s+(.*)$/i);
  if (second && parseEndpoint(second[3]).canonical) return { mixed: true };
  // "Recurrence or incompletely resected disease" is a composite of the outcome and something else, so it is not the outcome.
  if (/^\s*,?\s*or\s/i.test(rest)) return {};
  // Grades and attributions belong to adverse events; on any other outcome they mean the label was misread.
  if (!ADVERSE.has(canonical) && (p.grade || p.modifiers?.some(m => ["any-grade", "serious", "treatment-related", "treatment-emergent", "immune-mediated"].includes(m)))) return {};
  const scope = rest.replace(/^[\s,:;–-]+/, "").replace(/\s+$/, "");
  return clean({ canonical, modifiers: p.modifiers, grade: p.grade, scope: scope || undefined });
}

/** The canonical id alone, for callers that need only which outcome a label names. */
export function canonicalEndpoint(label: string): Canonical | undefined {
  return parseEndpoint(label).canonical;
}

// ---------------------------------------------------------------------------------------------------------------
// One result

type Clinical = V1<"observed-proportion"> | V1<"reported-percentage"> | V1<"model-estimated-proportion"> | V1<"landmark-rate">
  | V1<"median-time-to-event"> | V1<"relative-effect"> | V1<"comparison-test"> | V1<"interaction-test"> | V1<"continuous-summary">
  | V1<"categorical-distribution"> | V1<"dose-escalation"> | V1<"score-difference"> | V1<"duration-bound"> | V1<"event-count">
  | V1<"relative-change"> | V1<"stated-comparison"> | V1<"effect-modification-claim"> | V1<"restricted-mean-time"> | V1<"standardised-ratio">
  | V1<"incidence-rate"> | V1<"number-needed">;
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
    patientReported: a.patientReported,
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
const difference = (d: V1<"observed-proportion">["difference"]) =>
  d && { value: { scale: "percentage-points" as const, value: d.percentagePoints, intervals: intervals(ci(d.confidenceInterval), oneSided(d.confidenceBound)) } };
/** A rate printed as a percent or as a proportion, with its interval on whichever scale the bounds were printed. */
const rateQ = (percent: number | "not-estimable" | undefined, proportion: number | undefined, c: V1Interval | undefined): Quantity | undefined =>
  proportion !== undefined ? { scale: "proportion", value: proportion, intervals: intervals(ci(c)) } : percentQ(percent, ci(c));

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
          timing: r.landmark === "time-not-stated" ? { timeNotStated: true } : { time: { scale: r.landmark.unit, value: r.landmark.value }, timeScale: r.timeScale },
          estimand: r.estimand, competingRisks: r.competingRisks,
          estimates: r.groups.map(x => ({ group: g(x.group), n: x.n, value: rateQ(x.percent, x.proportion, x.confidenceInterval) })),
          difference: difference(r.difference),
        };
      case "median-time-to-event":
        return {
          kind: "estimate", statistic: "median-time", ...c, endpoint: clinicalEndpoint(r), estimator: r.estimator,
          estimates: r.groups.map(x => ({
            group: g(x.group), n: x.n,
            value: {
              scale: r.unit, ...(typeof x.median === "number" ? { value: x.median } : { printed: x.median }),
              intervals: intervals(ci(x.confidenceInterval), range(x.range), range(x.interquartileRange, "iqr")),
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
      case "restricted-mean-time":
        return {
          kind: "estimate", statistic: "restricted-mean-time", ...c, endpoint: clinicalEndpoint(r),
          timing: { time: { scale: r.restriction.unit, value: r.restriction.value } },
          estimates: r.groups.map(x => ({ group: g(x.group), n: x.n, value: { scale: r.meanUnit ?? r.restriction.unit, value: x.mean, intervals: intervals(ci(x.confidenceInterval)) } })),
          difference: r.difference && { value: { scale: r.meanUnit ?? r.restriction.unit, value: r.difference.value, intervals: intervals(ci(r.difference.confidenceInterval)) } },
        };
      case "incidence-rate":
        return {
          kind: "estimate", statistic: "incidence-rate", ...c, endpoint: clinicalEndpoint(r), perPersonYears: r.perPersonYears,
          estimates: r.groups.map(x => ({
            group: g(x.group), count: x.events, personYears: x.personYears,
            value: { scale: "measure", unit: `per ${r.perPersonYears} person-years`, value: x.rate, intervals: intervals(ci(x.confidenceInterval)) },
          })),
        };
      case "standardised-ratio":
        return {
          kind: "contrast", statistic: r.measure === "mortality" ? "standardised-mortality-ratio" : "standardised-incidence-ratio", ...c,
          endpoint: clinicalEndpoint(r), referencePopulation: r.referencePopulation, standardisedOn: r.standardisationVariables,
          expectedEvents: r.expectedEvents, personYears: r.personYears,
          estimate: { scale: "ratio", value: r.estimate, intervals: intervals(ci(r.confidenceInterval)) },
        };
      case "number-needed":
        return {
          kind: "contrast", statistic: "number-needed", ...c, endpoint: clinicalEndpoint(r), action: r.action,
          group: g(r.group), reference: g(r.referenceGroup), method: r.method, eventsPrevented: r.eventsPrevented,
          timing: r.horizon && { time: { scale: r.horizon.unit, value: r.horizon.value } },
          sizes: r.denominators?.map(d => ({ group: g(d.group)!, n: d.n })),
          estimate: { scale: "count", value: r.estimate, intervals: intervals(ci(r.confidenceInterval)) },
        };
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
          estimate: { scale: "ratio", value: r.estimate, intervals: intervals(ci(r.confidenceInterval), oneSided(r.confidenceBound), ci(r.credibleInterval, "credible")) },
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
        // "2.9:1 in favour of PSMA PET/CT" is a ratio printed as such: a fold change on the ratio scale.
        if (r.direction === "ratio") {
          if (r.scale !== "fold-change") throw new Error("A ratio printed as a percent change");
          return {
            kind: "contrast", statistic: "fold-change", ...c, endpoint: clinicalEndpoint(r), measure: r.measure,
            timing: r.timepoint === undefined ? undefined : { label: r.timepoint }, group: g(r.group), reference: g(r.comparator),
            estimate: { scale: "ratio", value: r.value, relation: relation(r.relation), intervals: intervals(ci(r.confidenceInterval)) },
          };
        }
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
            value: {
              scale: m.proportion !== undefined ? "proportion" as const : "percent" as const, value: m.percent ?? m.proportion,
              intervals: intervals(range(m.percentRange), ci(m.confidenceInterval), ci(m.confidenceIntervalProportion, "confidence", "proportion")),
            },
          })),
        };
      case "model-discrimination":
        return {
          kind: "agreement", statistic: r.metric, ...c, endpoint: reg.endpoint(r.predictionTask, r.endpointDefinition),
          cohort: reg.cohort(r.evaluationPopulation), model: r.model, evaluationUnit: r.evaluationUnit, n: r.n,
          value: { scale: r.aurocPercent !== undefined ? "percent" : "proportion", value: r.auroc ?? r.aurocPercent ?? r.auprc, intervals: intervals(ci(r.confidenceInterval)) },
          timing: r.horizon && { time: { scale: r.horizon.unit, value: r.horizon.value } },
          development: r.development && developmentOf(r.development), decisionCurve: r.decisionCurve,
        };
      case "model-calibration":
        return {
          kind: "agreement", statistic: "calibration", ...c, endpoint: reg.endpoint(r.predictionTask, r.endpointDefinition),
          cohort: reg.cohort(r.evaluationPopulation), model: r.model, evaluationUnit: r.evaluationUnit, validation: r.validation, n: r.n,
          observed: r.observedPercent === undefined ? undefined : { scale: "percent", value: r.observedPercent },
          meanPredicted: r.meanPredictedPercent === undefined ? undefined : { scale: "percent", value: r.meanPredictedPercent },
          measures: r.measures.map(m => ({ measure: m.measure, value: { scale: "measure" as const, value: m.estimate, intervals: intervals(ci(m.confidenceInterval)) } })),
        };
      case "adverse-event-table":
        return {
          kind: "table", statistic: "adverse-events", ...c, gradingSystem: r.gradingSystem, attribution: r.attribution, leadingTo: r.leadingTo,
          groups: r.groups.map(x => ({ group: g(x.group)!, n: x.denominator })),
          rows: r.events.map(e => ({
            label: e.term, grade: e.adverseEventGrade,
            cells: e.counts.map(x => ({ group: g(x.group), count: x.n, value: x.percent === undefined ? undefined : { scale: "percent" as const, value: x.percent }, exposureRate: x.exposureRate })),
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
      // A standardised ratio's measure ("mortality", "incidence") becomes its statistic.
      else if (key === "measure" && r.kind === "standardised-ratio") out.push(`standardised-${v}-ratio`);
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

/**
 * Every number in a result with the group it sits under: the label of the nearest enclosing object that names a group,
 * or "" for a number that belongs to no group. A subgroup names the stratum a whole result is confined to, not a group
 * a number belongs to, so it is not counted. `label` turns a version 2 key back into its label.
 */
function placedNumbers(r: unknown, label: (key: string) => string = k => k): string[] {
  const out: string[] = [];
  const walk = (v: unknown, group: string, key?: string) => {
    if (key === "source" || key === "context" || key === "conflict" || key === "sourceConflict") return;
    if (typeof v === "number") out.push(`${group}\u0000${v}`);
    else if (Array.isArray(v)) v.forEach(x => walk(x, group));
    else if (v && typeof v === "object") {
      const own = (v as { group?: unknown }).group;
      const here = typeof own === "string" && key !== "subgroup" ? label(own) : group;
      for (const [k, x] of Object.entries(v)) walk(x, here, k);
    }
  };
  walk(r, "");
  return out.sort();
}

/**
 * The version 1 numbers that version 2 puts under a different group, or under none. Coverage proves every value
 * arrived; this proves each number arrived under the group it was reported for.
 */
export function misplaced(r: PaperResult, v2: PaperResultV2, doc: Omit<PaperResultsV2, "results">): string[] {
  const have = new Map<string, number>();
  for (const p of placedNumbers(v2, k => doc.groups[k]?.label ?? k)) have.set(p, (have.get(p) ?? 0) + 1);
  const out: string[] = [];
  for (const p of placedNumbers(r)) {
    const n = have.get(p) ?? 0;
    if (n > 0) have.set(p, n - 1);
    else out.push(p.replace("\u0000", ": "));
  }
  return out;
}

export interface KindReport { kind: string; v2: string; results: number; converted: number; valid: number; uncoveredValues: number; misplacedNumbers: number; problems: string[] }
export interface MigrationReport {
  papers: number; results: number; byKind: KindReport[]; invalidPapers: string[]; registries: Record<string, number>;
  /** How many of each review issue the papers raise. */
  review: Record<string, number>;
}

/** Migrates every paper and checks every result: it converts, the paper validates, and no version 1 value is missing. */
export function migrateAll(input: Record<string, unknown[]>, contexts: Record<string, PaperContext> = {}): { output: Record<string, PaperResultsV2>; report: MigrationReport } {
  const output: Record<string, PaperResultsV2> = {};
  const byKind = new Map<string, KindReport>();
  const invalidPapers: string[] = [];
  const registries = {
    groups: 0, groupsWithBasis: 0, assignedGroups: 0, groupsOnArms: 0, groupsWithDrugs: 0, measuredGroups: 0, groupsWithBiomarker: 0,
    endpoints: 0, canonicalEndpoints: 0, linkedPaperEndpoints: 0, cohorts: 0, biomarkers: 0,
  };
  const review: Record<string, number> = {};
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
    const gs = Object.values(doc.groups);
    registries.groupsWithBasis += gs.filter(g => g.basis).length;
    registries.assignedGroups += gs.filter(g => g.basis === "assigned-treatment" || g.basis === "assigned-strategy").length;
    registries.groupsOnArms += gs.filter(g => g.arm).length;
    registries.groupsWithDrugs += gs.filter(g => g.drugIds).length;
    registries.measuredGroups += gs.filter(g => g.basis === "measured-characteristic").length;
    registries.groupsWithBiomarker += gs.filter(g => g.biomarker).length;
    for (const item of doc.review ?? []) review[item.issue] = (review[item.issue] ?? 0) + 1;
    results.forEach((r, i) => {
      const v2 = doc.results[i];
      const k = byKind.get(r.kind) ?? { kind: r.kind, v2: `${v2.kind}`, results: 0, converted: 0, valid: 0, uncoveredValues: 0, misplacedNumbers: 0, problems: [] };
      if (!k.v2.split(", ").includes(v2.kind)) k.v2 += `, ${v2.kind}`;
      k.results++;
      k.converted++;
      if (!badResults.has(i)) k.valid++;
      const missing = uncovered(r, v2, doc);
      k.uncoveredValues += missing.length;
      if (missing.length) k.problems.push(`${pmid} ${v2.id}: not carried ${missing.map(m => JSON.stringify(m)).join(", ")}`);
      const moved = misplaced(r, v2, doc);
      k.misplacedNumbers += moved.length;
      if (moved.length) k.problems.push(`${pmid} ${v2.id}: under another group ${moved.join("; ")}`);
      byKind.set(r.kind, k);
    });
  }
  return { output, report: { papers: Object.keys(input).length, results: total, byKind: [...byKind.values()].sort((a, b) => b.results - a.results), invalidPapers, registries, review } };
}

/** Paper records from the corpus, for linking registries to what the paper itself lists. */
export const REVIEW_DIR = "src/data/paper-result-reviews";

/** Every reader's decisions, keyed by PubMed id. A file's name and its pmid must agree. */
export function readReviews(dir = REVIEW_DIR): Record<string, PaperReview> {
  const out: Record<string, PaperReview> = {};
  if (!fs.existsSync(dir)) return out;
  for (const file of fs.readdirSync(dir).filter(f => f.endsWith(".json")).sort()) {
    const review = PaperReviewSchema.parse(JSON.parse(fs.readFileSync(`${dir}/${file}`, "utf8")));
    if (`${review.pmid}.json` !== file) throw new Error(`${file} holds the review of ${review.pmid}`);
    out[review.pmid] = review;
  }
  return out;
}

export async function paperContexts(): Promise<Record<string, PaperContext>> {
  const reviews = readReviews();
  const { graph } = await import("../src/lib/graph");
  const out: Record<string, PaperContext> = {};
  type PaperRecord = Omit<PaperContext, "arms"> & {
    pmid?: string; pubmedIndex?: { pmid: string }; trials?: string[];
    studyDesign?: { arms?: { name: string; regimen?: { drugId?: string }[] }[] };
  };
  for (const p of graph().kind("paper") as unknown as PaperRecord[]) {
    const pmid = p.pmid ?? p.pubmedIndex?.pmid;
    if (!pmid) continue;
    const arms: NonNullable<PaperContext["arms"]> = (p.studyDesign?.arms ?? []).map(a => ({ record: "paper", name: a.name, regimen: a.regimen }));
    for (const trialId of p.trials ?? []) {
      for (const a of (graph().get(trialId) as { arms?: { name: string; regimen?: { drugId?: string }[] }[] } | undefined)?.arms ?? []) {
        arms.push({ record: trialId, name: a.name, regimen: a.regimen });
      }
    }
    out[pmid] = { endpoints: p.endpoints, cohorts: p.cohorts, biomarkerDefinitions: p.biomarkerDefinitions, arms, trials: p.trials, review: reviews[pmid] };
  }
  return out;
}

/** The results files src/data/paper-results.ts joins, read from its imports so the two cannot drift apart. */
export function resultFiles(): string[] {
  const source = fs.readFileSync("src/data/paper-results.ts", "utf8");
  return [...source.matchAll(/^import \w+ from "\.\/([\w.-]+\.json)";$/gm)].map(m => `src/data/${m[1]}`);
}

/** Every paper's raw version 1 results, from all the results files. A PubMed id in two files is an error, as it is there. */
export function readAllResults(files = resultFiles()): Record<string, unknown[]> {
  const out: Record<string, unknown[]> = {};
  for (const file of files) {
    for (const [pmid, results] of Object.entries(JSON.parse(fs.readFileSync(file, "utf8")) as Record<string, unknown[]>)) {
      if (Object.hasOwn(out, pmid)) throw new Error(`Results for ${pmid} are in two files`);
      out[pmid] = results;
    }
  }
  return out;
}

async function main() {
  const arg = (name: string) => { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : undefined; };
  const input = arg("--in") ? JSON.parse(fs.readFileSync(arg("--in")!, "utf8")) : readAllResults();
  const { output, report } = migrateAll(input, await paperContexts());
  if (arg("--out")) fs.writeFileSync(arg("--out")!, JSON.stringify(output, null, 2) + "\n");
  if (process.argv.includes("--json")) { console.log(JSON.stringify(report, null, 2)); return; }
  console.log(`${report.results} results in ${report.papers} papers\n`);
  console.log("v1 kind".padEnd(28) + "v2 kind".padEnd(20) + "results  converted  valid  not carried  under another group");
  for (const k of report.byKind) {
    console.log(k.kind.padEnd(28) + k.v2.padEnd(20) + String(k.results).padStart(7) + String(k.converted).padStart(11) + String(k.valid).padStart(7)
      + String(k.uncoveredValues).padStart(13) + String(k.misplacedNumbers).padStart(21));
  }
  console.log(`\nRegistries: ${JSON.stringify(report.registries)}`);
  console.log(`For review: ${JSON.stringify(report.review)}`);
  const problems = report.byKind.flatMap(k => k.problems);
  if (problems.length) console.log(`\nNot carried:\n${problems.join("\n")}`);
  if (report.invalidPapers.length) console.log(`\nInvalid:\n${report.invalidPapers.join("\n")}`);
  if (problems.length || report.invalidPapers.length) process.exitCode = 1;
}

if (process.argv[1]?.endsWith("migrate-paper-results-v2.ts")) main().catch(e => { console.error(e); process.exit(1); });
