/**
 * Audit every `subgroup.containedIn` in the publication results, and measure what the schema v3 taxonomies in
 * src/lib/canonical-endpoints.ts change in the version 2 reviews (docs/proposals/schema-v3-taxonomies.md).
 *
 *   npx tsx scripts/audit-subgroup-contained-in.ts --out containedin-audit.json
 *
 * Run it on Modal (onco-modal-runner): it loads every publication result and the argument graph.
 *
 * `containedIn` is one free-text field doing four jobs. Version 2 copies every value into the paper's `groups`
 * registry, so a reasoning cohort id, a parent stratum and a population sentence all become "groups". Each value is
 * put in exactly one class, tried in this order:
 *   cohort-id         a reasoning cohort id, verified against `argumentGraph().cohorts`; the detail says how it relates
 *                     to the row's own `cohort` (the same, an ancestor, a descendant, no path, unregistered or absent).
 *   parent-subgroup   the `subgroup.definition` of another row of the same paper.
 *   population-label  a population as the paper words it: a row's `population` (paper-population), the start of
 *                     the row's own population (own-population-prefix), a reasoning cohort's description
 *                     (cohort-description), or a stock phrase such as "intention-to-treat population" (generic-population).
 *   unresolved        none of these: a kebab-case id that is no reasoning cohort, either because it is the `cohort` of
 *                     some row of the same paper that no slice registers (unregistered-row-cohort) or because nothing
 *                     uses it as a cohort (unknown-cohort-id); the row's own definition (self-reference); or text that
 *                     matches nothing (unmatched-text).
 * Values that would also fit a later class are counted in `overlaps`, so the order's effect is visible.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { sitePaperResultReviews } from "../src/lib/convex-site";
import { CANONICAL_ENDPOINTS, PaperReviewSchema } from "../src/lib/paper-result-v2";
import { ENDPOINTS } from "../src/lib/reasoning/argument-schema";
import { CANONICAL_ENDPOINT_TABLE, ENDPOINT_ORIGINS, classifyGroupCharacteristic, normaliseLabel, routeEndpointLabel } from "../src/lib/canonical-endpoints";

export const CONTAINED_IN_CATEGORIES = ["cohort-id", "parent-subgroup", "population-label", "unresolved"] as const;
export type ContainedInCategory = (typeof CONTAINED_IN_CATEGORIES)[number];
export const CONTAINED_IN_DETAILS = {
  "cohort-id": ["row-cohort", "ancestor-of-row-cohort", "descendant-of-row-cohort", "no-ancestry-path", "row-cohort-unregistered", "row-without-cohort"],
  "parent-subgroup": ["subgroup-definition"],
  "population-label": ["paper-population", "own-population-prefix", "cohort-description", "generic-population"],
  "unresolved": ["unregistered-row-cohort", "unknown-cohort-id", "self-reference", "unmatched-text"],
} as const satisfies Record<ContainedInCategory, readonly string[]>;
export type ContainedInDetail = (typeof CONTAINED_IN_DETAILS)[ContainedInCategory][number];

/** Some v1 result kinds share only the discriminator with this projection. They count toward total rows. */
export type RowLike = { kind?: string; cohort?: string; population?: string; subgroup?: { definition: string; containedIn?: string } };
/** The reasoning cohorts: membership, the chain of cohorts one lies inside (itself first), and ids by description. */
export type CohortIndex = { has(id: string): boolean; chain(id: string): string[]; byDescription: ReadonlyMap<string, readonly string[]> };
/** One paper's subgroup definitions and population labels, normalised, and the `cohort` ids its rows carry. */
export type PaperIndex = { definitions: ReadonlySet<string>; populations: ReadonlySet<string>; rowCohorts: ReadonlySet<string> };
export type ContainedInReading = { category: ContainedInCategory; detail: ContainedInDetail; overlaps: ContainedInCategory[] };

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)+$/;
/** Stock words for a whole analysed population. Matched anywhere in the normalised value. */
export const GENERIC_POPULATION = /\b(intention[- ]to[- ]treat|itt|mitt|full analysis set|safety (population|set|analysis set)|per[- ]protocol (population|set)|overall (study )?population|study population|whole (cohort|population|sample)|entire (cohort|population|sample)|overall cohort|total (population|cohort|sample)|all (randomi[sz]ed|enrolled|treated|evaluable|eligible|included)( patients| participants| subjects)?|all (patients|participants|subjects|women|men|cases))\b/;
/** A prefix shorter than this is too generic to say the row's population begins with it. */
const MIN_PREFIX = 12;

export function indexPaper(rows: readonly RowLike[]): PaperIndex {
  const definitions = new Set<string>(), populations = new Set<string>(), rowCohorts = new Set<string>();
  for (const r of rows) {
    if (r.cohort) rowCohorts.add(r.cohort);
    if (r.subgroup?.definition) definitions.add(normaliseLabel(r.subgroup.definition));
    if (r.population) populations.add(normaliseLabel(r.population));
  }
  return { definitions, populations, rowCohorts };
}

/** Put one row's `subgroup.containedIn` in exactly one class. The row must carry one. */
export function classifyContainedIn(row: RowLike, paper: PaperIndex, cohorts: CohortIndex): ContainedInReading {
  const raw = row.subgroup?.containedIn?.trim();
  if (raw === undefined) throw new Error("classifyContainedIn needs a row with subgroup.containedIn");
  if (!raw) return { category: "unresolved", detail: "unmatched-text", overlaps: [] };
  const value = normaliseLabel(raw);
  const own = normaliseLabel(row.subgroup!.definition);
  const ownPopulation = row.population ? normaliseLabel(row.population) : undefined;

  const isCohort = cohorts.has(raw);
  const isParent = value !== own && paper.definitions.has(value);
  const population: ContainedInDetail | undefined =
    paper.populations.has(value) ? "paper-population"
      : ownPopulation && value.length >= MIN_PREFIX && ownPopulation.startsWith(value) && /^[\s,;:()/-]/.test(ownPopulation.slice(value.length)) ? "own-population-prefix"
        : cohorts.byDescription.has(value) ? "cohort-description"
          : (!KEBAB.test(raw) || value === "intention-to-treat") && GENERIC_POPULATION.test(value) ? "generic-population"
            : undefined;

  const hits: ContainedInCategory[] = [];
  if (isCohort) hits.push("cohort-id");
  if (isParent) hits.push("parent-subgroup");
  if (population) hits.push("population-label");
  const overlaps = hits.slice(1);

  if (isCohort) {
    const rc = row.cohort;
    const detail: ContainedInDetail = !rc ? "row-without-cohort"
      : rc === raw ? "row-cohort"
        : !cohorts.has(rc) ? "row-cohort-unregistered"
          : cohorts.chain(rc).includes(raw) ? "ancestor-of-row-cohort"
            : cohorts.chain(raw).includes(rc) ? "descendant-of-row-cohort"
              : "no-ancestry-path";
    return { category: "cohort-id", detail, overlaps };
  }
  if (isParent) return { category: "parent-subgroup", detail: "subgroup-definition", overlaps };
  if (population) return { category: "population-label", detail: population, overlaps };
  const detail: ContainedInDetail = KEBAB.test(raw) ? (paper.rowCohorts.has(raw) ? "unregistered-row-cohort" : "unknown-cohort-id")
    : value === own ? "self-reference" : "unmatched-text";
  return { category: "unresolved", detail, overlaps };
}

export type ContainedInTally = {
  papers: number;
  rows: number;
  subgroupRows: number;
  containedInRows: number;
  papersWithContainedIn: number;
  kebabCaseValues: number;
  byCategory: Record<ContainedInCategory, number>;
  byDetail: Record<string, number>;
  overlaps: Record<string, number>;
  examples: Record<string, { pmid: string; containedIn: string; definition: string }[]>;
};

/** Classify every `containedIn` in a corpus of papers. `examples` keeps the first few of each detail. */
export function auditContainedIn(papers: Readonly<Record<string, readonly RowLike[]>>, cohorts: CohortIndex, examplesPerDetail = 4): ContainedInTally {
  const byCategory = Object.fromEntries(CONTAINED_IN_CATEGORIES.map(c => [c, 0])) as Record<ContainedInCategory, number>;
  const byDetail: Record<string, number> = Object.fromEntries(Object.values(CONTAINED_IN_DETAILS).flat().map(d => [d, 0]));
  const t: ContainedInTally = { papers: 0, rows: 0, subgroupRows: 0, containedInRows: 0, papersWithContainedIn: 0, kebabCaseValues: 0, byCategory, byDetail, overlaps: {}, examples: {} };
  for (const pmid of Object.keys(papers).sort()) {
    const rows = papers[pmid];
    t.papers++;
    t.rows += rows.length;
    const paper = indexPaper(rows);
    let any = false;
    for (const r of rows) {
      if (!r.subgroup) continue;
      t.subgroupRows++;
      if (r.subgroup.containedIn === undefined) continue;
      any = true;
      t.containedInRows++;
      if (KEBAB.test(r.subgroup.containedIn.trim())) t.kebabCaseValues++;
      const reading = classifyContainedIn(r, paper, cohorts);
      t.byCategory[reading.category]++;
      t.byDetail[reading.detail]++;
      for (const o of reading.overlaps) t.overlaps[`${reading.category}+${o}`] = (t.overlaps[`${reading.category}+${o}`] ?? 0) + 1;
      const ex = (t.examples[reading.detail] ??= []);
      if (ex.length < examplesPerDetail) ex.push({ pmid, containedIn: r.subgroup.containedIn, definition: r.subgroup.definition });
    }
    if (any) t.papersWithContainedIn++;
  }
  return t;
}

// ---------------------------------------------------------------------------------------------------------------
// Coverage of the version 2 reviews

export type ReviewLike = {
  groups?: Record<string, { decision: string; characteristic?: string }>;
  endpoints?: Record<string, { decision: string; canonical?: string }>;
};

const count = (m: Record<string, number>, k: string) => { m[k] = (m[k] ?? 0) + 1; };
const share = (n: number, d: number) => (d === 0 ? 0 : Math.round((n / d) * 10000) / 100);
const top = (m: Map<string, number>, n: number) => [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n).map(([label, c]) => ({ label, count: c }));

/**
 * A rough lexical tally of what the endpoint labels still marked "none" are about, first theme that matches. It
 * points the next taxonomy at the largest groups; it is not a classification.
 */
export const RESIDUAL_ENDPOINT_THEMES: readonly [string, RegExp][] = [
  ["screening-vaccination-uptake", /\b(screen\w*|uptake|attend\w*|vaccinat\w*|immuni[sz]\w*|pap|mammogra\w*|colonoscop\w*)\b/],
  ["incidence-prevalence-burden", /\b(incidence|prevalen\w*|new cases|cases|burden|share of|proportion of|asr|age-standardi[sz]ed|registered)\b/],
  ["survival-mortality", /\b(surviv\w*|mortality|deaths?|died|dying|fatal\w*)\b/],
  ["care-access-delay-cost", /\b(time to|delay\w*|wait\w*|interval|turnaround|days|approv\w*|reimburs\w*|access\w*|availab\w*|costs?|price\w*|listing|referral|distance|travel)\b/],
  ["diagnostic-accuracy-detection", /\b(sensitiv\w*|specificit\w*|auc|auroc|accuracy|predictive value|detect\w*|positivity|concordance|agreement)\b/],
  ["knowledge-attitude-experience", /\b(knowledge|aware\w*|attitude\w*|belie\w*|perceiv\w*|perception\w*|rating|rated|satisf\w*|willing\w*|intention|preference\w*|trust)\b/],
  ["pharmacology-laboratory", /\b(clearance|cmax|half-life|concentration|exposure|pharmacokinetic\w*|expression|level|levels|count|counts|activity|binding|ic50)\b/],
  ["adverse-events-toxicity", /\b(adverse|toxicit\w*|complication\w*|grade \d|infection\w*|bleeding|neutropeni\w*)\b/],
];

export function endpointCoverage(reviews: readonly ReviewLike[]) {
  const decisions: Record<string, number> = {};
  const canonicalByCode: Record<string, number> = {}, baselineByCharacteristic: Record<string, number> = {}, residualThemes: Record<string, number> = {};
  const stillNoneLabels = new Map<string, number>();
  let none = 0, rerouted = 0, toBaseline = 0;
  for (const review of reviews) {
    for (const [label, e] of Object.entries(review.endpoints ?? {})) {
      count(decisions, e.decision);
      if (e.decision !== "none") continue;
      none++;
      const route = routeEndpointLabel(label);
      if (route.route === "canonical") { rerouted++; count(canonicalByCode, route.code); }
      else if (route.route === "baseline") { toBaseline++; count(baselineByCharacteristic, route.characteristic); }
      else {
        stillNoneLabels.set(label, (stillNoneLabels.get(label) ?? 0) + 1);
        const text = normaliseLabel(label);
        count(residualThemes, RESIDUAL_ENDPOINT_THEMES.find(([, p]) => p.test(text))?.[0] ?? "unthemed");
      }
    }
  }
  const total = Object.values(decisions).reduce((a, b) => a + b, 0);
  const stillNone = none - rerouted - toBaseline;
  return {
    decisions, total,
    before: { none, noneShareOfDecisions: share(none, total) },
    after: {
      toCanonical: rerouted, toBaseline, stillNone,
      // Baseline rows leave the endpoint registry, so they leave the denominator too.
      noneShareOfDecisions: share(stillNone, total - toBaseline),
      noneReductionPercent: share(none - stillNone, none),
      canonicalByCode, baselineByCharacteristic,
    },
    residualThemes,
    distinctStillNoneLabels: stillNoneLabels.size,
    topStillNone: top(stillNoneLabels, 25),
  };
}

export function characteristicCoverage(reviews: readonly ReviewLike[]) {
  const before: Record<string, number> = {}, after: Record<string, number> = {}, reassigned: Record<string, number> = {};
  const stillOtherLabels = new Map<string, number>();
  let characteristicDecisions = 0, other = 0, joint = 0, uninformative = 0;
  for (const review of reviews) {
    for (const [label, g] of Object.entries(review.groups ?? {})) {
      if (g.decision !== "characteristic" || !g.characteristic) continue;
      characteristicDecisions++;
      count(before, g.characteristic);
      if (g.characteristic !== "other") { count(after, g.characteristic); continue; }
      other++;
      const reading = classifyGroupCharacteristic(label);
      if (reading.uninformative) uninformative++;
      if (reading.matched.length > 1) joint++;
      if (reading.characteristic) { count(after, reading.characteristic); count(reassigned, reading.characteristic); }
      else { count(after, "other"); stillOtherLabels.set(label, (stillOtherLabels.get(label) ?? 0) + 1); }
    }
  }
  const stillOther = after.other ?? 0;
  return {
    characteristicDecisions,
    before: { other, otherShare: share(other, characteristicDecisions), byCharacteristic: before },
    after: {
      reassigned: other - stillOther, stillOther, uninformative, unclassified: stillOther - uninformative,
      jointLabels: joint, otherShare: share(stillOther, characteristicDecisions), otherReductionPercent: share(other - stillOther, other),
      reassignedTo: reassigned, byCharacteristic: after,
    },
    distinctStillOtherLabels: stillOtherLabels.size,
    topStillOther: top(stillOtherLabels, 25),
  };
}

export function readReviews(dir?: string): ReviewLike[] {
  if (dir && existsSync(dir)) {
    const files = readdirSync(dir).filter(f => f.endsWith(".json")).sort();
    if (files.length) return files.map(f => PaperReviewSchema.parse(JSON.parse(readFileSync(join(dir, f), "utf8"))));
  }
  return sitePaperResultReviews().map(r => PaperReviewSchema.parse(r.payload));
}

// ---------------------------------------------------------------------------------------------------------------

async function main() {
  const args = process.argv.slice(2);
  const out = args.includes("--out") ? args[args.indexOf("--out") + 1] : undefined;
  const started = Date.now();
  const { paperResults } = await import("../src/data/paper-results");
  const { argumentGraph } = await import("../src/data/reasoning");
  const g = argumentGraph();
  const byDescription = new Map<string, string[]>();
  for (const c of g.cohorts.values()) {
    const key = normaliseLabel(c.description);
    byDescription.set(key, [...(byDescription.get(key) ?? []), c.id]);
  }
  const cohorts: CohortIndex = { has: id => g.cohorts.has(id), chain: id => g.cohortChain(id), byDescription };
  const containedIn = auditContainedIn(paperResults, cohorts);
  const reviews = readReviews();
  const report = {
    taxonomy: {
      v2: CANONICAL_ENDPOINTS.length, argument: ENDPOINTS.length, unified: CANONICAL_ENDPOINT_TABLE.length,
      byOrigin: Object.fromEntries(ENDPOINT_ORIGINS.map(origin => [origin, CANONICAL_ENDPOINT_TABLE.filter(r => r.origin === origin).length])),
    },
    reasoningCohorts: g.cohorts.size,
    reviewFiles: reviews.length,
    containedIn,
    endpoints: endpointCoverage(reviews),
    characteristics: characteristicCoverage(reviews),
    seconds: Math.round((Date.now() - started) / 1000),
  };
  if (out) writeFileSync(out, JSON.stringify(report, null, 2) + "\n");
  const c = report.containedIn, e = report.endpoints, ch = report.characteristics;
  console.log(`taxonomy: ${JSON.stringify(report.taxonomy)}`);
  console.log(`papers ${c.papers}, rows ${c.rows}, subgroup rows ${c.subgroupRows}, containedIn ${c.containedInRows} in ${c.papersWithContainedIn} papers (${c.kebabCaseValues} kebab-case); reasoning cohorts ${report.reasoningCohorts}`);
  for (const cat of CONTAINED_IN_CATEGORIES) {
    console.log(`  ${cat}: ${c.byCategory[cat]} (${share(c.byCategory[cat], c.containedInRows)}%)  ${CONTAINED_IN_DETAILS[cat].map(d => `${d} ${c.byDetail[d]}`).join(", ")}`);
  }
  console.log(`  overlaps: ${JSON.stringify(c.overlaps)}`);
  console.log(`endpoints: ${e.total} decisions; none ${e.before.none} (${e.before.noneShareOfDecisions}%) -> ${e.after.stillNone} (${e.after.noneShareOfDecisions}%): ${e.after.toCanonical} to canonical rows, ${e.after.toBaseline} to baselines`);
  console.log(`characteristics: ${ch.characteristicDecisions} decisions; other ${ch.before.other} (${ch.before.otherShare}%) -> ${ch.after.stillOther} (${ch.after.otherShare}%), ${ch.after.jointLabels} multi-match labels, ${ch.after.uninformative} uninformative`);
  console.log(`${report.reviewFiles} review files, ${report.seconds}s${out ? `; report in ${out}` : ""}`);
}

if (process.argv[1]?.endsWith("audit-subgroup-contained-in.ts")) main().catch(e => { console.error(e); process.exit(1); });
