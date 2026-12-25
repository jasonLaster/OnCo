/** Select from the reviewed rows already attached to a retrieved paper. No corpus import,
 * arithmetic on estimates, or transfer of denominators between rows. */
import { CANONICAL_ENDPOINT_TABLE, type CanonicalCode } from "./canonical-endpoints";
import type { PaperResult } from "./paper-result";
import type { PaperResultsV3 } from "./paper-result-v3";
import { asksForSafety, isSafetyCount, printedPercent, safetyFigures } from "./ask-safety";
import { tokenize } from "./semantic";

// ---------------------------------------------------------------------------------------------------------------
// What the version 3 registries say about one stored row. Built by a caller that has the corpus; this module never
// loads it. Ask and the corpus consistency check read the same view, so they apply the same provenance rule.

type Grade = { minimum: number; maximum?: number };
/** A designed arm a group label is linked to, and whether its name or a reviewer made the link. */
export type GroupLink = { arm?: { record: string; name: string; by: "name" | "review" }; sameAs?: readonly string[] };
export type ResultRegistry = {
  endpoint?: {
    label: string;
    /** Only a decided id: a reviewer's ("review") or version 2's reading of the label ("label"). A version 3 label
     * rule and a suggestion for a reviewer are proposals, never decisions, and are left out. */
    code?: CanonicalCode;
    codeFrom?: "review" | "label";
    /** A reviewer read the paper and found that no canonical id fits this label. */
    reviewedNone?: boolean;
    /** Read off the label with the id; absent for a reviewed id, which says only which outcome it is. */
    modifiers?: readonly string[];
    grade?: Grade;
    scope?: string;
  };
  /** Group labels of the paper, with the designed arm and the same-as labels a reviewer or the arm's name gave. */
  groups?: Readonly<Record<string, GroupLink>>;
  /** Definitions of the subgroup levels this row reports. */
  strata?: readonly string[];
  /** For an adverse-event table: whose events it counts, when the table says. */
  attribution?: "any-cause" | "treatment-related";
};

/** The registry views of one paper in the form an entity record carries them: the paper's group links once, then
 * one entry per stored row in order (`null` for a row the registries do not describe). */
export type PaperResultRegistries = { groups: Record<string, GroupLink>; rows: (Omit<ResultRegistry, "groups"> | null)[] };

export function compactRegistries(views: readonly ResultRegistry[]): PaperResultRegistries {
  return {
    groups: { ...views.find(v => v.groups)?.groups },
    rows: views.map(view => {
      const row: Omit<ResultRegistry, "groups"> = { ...view };
      delete (row as ResultRegistry).groups;
      return Object.keys(row).length ? row : null;
    }),
  };
}
export function expandRegistries(paper: PaperResultRegistries): ResultRegistry[] {
  return paper.rows.map(row => ({ ...row, groups: paper.groups }));
}

/** The decided canonical id of a version 3 endpoint, or undefined. Never a rule's match or a suggestion. */
export function decidedEndpointCode(e: PaperResultsV3["endpoints"][string] | undefined): CanonicalCode | undefined {
  return e?.code && (e.codeFrom === "review" || e.codeFrom === "label") ? e.code : undefined;
}

/** One registry view per stored row, in the order of the paper's results (the v3 migration keeps that order). */
export function resultRegistries(doc: PaperResultsV3): ResultRegistry[] {
  const groups: Record<string, GroupLink> = {};
  for (const g of Object.values(doc.groups)) {
    const link: { arm?: GroupLink["arm"]; sameAs: string[] } = { sameAs: [] };
    if (g.arm && (g.arm.by === "name" || g.arm.by === "review")) link.arm = g.arm;
    groups[g.label] = link;
  }
  // A same-as decision links both labels, whichever one the review file named.
  for (const g of Object.values(doc.groups)) {
    const other = g.sameAs && doc.groups[g.sameAs]?.label;
    if (!other) continue;
    (groups[g.label].sameAs as string[]).push(other);
    (groups[other].sameAs as string[]).push(g.label);
  }
  const levels = new Map(Object.values(doc.subgroupFamilies).flatMap(f => f.levels.map(l => [l.key, l.definition] as const)));
  return doc.results.map(r => {
    const e = r.endpoint ? doc.endpoints[r.endpoint] : undefined;
    const code = decidedEndpointCode(e);
    const reviewedNone = !!e && !e.canonical && (e.idFrom === "review" || doc.decisions?.endpoints?.[e.label]?.decision === "none");
    const out: ResultRegistry = { groups };
    if (e) out.endpoint = {
      label: e.label, code, codeFrom: code ? e.codeFrom as "review" | "label" : undefined, reviewedNone,
      modifiers: code ? e.modifiers : undefined, grade: code ? e.grade : undefined, scope: code ? e.scope : undefined,
    };
    const strata = (r.strata ?? []).flatMap(k => levels.get(k) ?? []);
    if (strata.length) out.strata = strata;
    if (r.kind === "table" && r.attribution) out.attribution = r.attribution;
    return out;
  });
}

/** The designed-arm and same-as names a group label is linked to. Empty without a registry. An arm link keeps its
 * owning record: `armRecord` decides which records may supply it (a multi-trial paper links arms of several trials). */
export function linkedGroupNames(label: string, registry?: ResultRegistry, armRecord: (record: string) => boolean = () => true): string[] {
  const link = registry?.groups?.[label];
  if (!link) return [];
  return [...(link.arm && armRecord(link.arm.record) ? [link.arm.name] : []), ...(link.sameAs ?? [])];
}

// Abbreviations that name one endpoint in oncology reports. Codes such as pr, pd, sd and mmr are left out:
// progesterone receptor, PD-1 or PD-L1, a standard deviation and mismatch repair are commoner readings.
const ABBREVIATIONS = new Set([
  "os", "pfs", "rpfs", "pfs2", "dfs", "idfs", "ddfs", "efs", "rfs", "drfs", "lrfs", "mfs", "dmfs", "bcrfs", "css",
  "ttp", "ttr", "tfst", "dor", "pcr", "mpr", "orr", "dcr", "cbr", "vgpr",
]);
// Long forms that differ from a slug but name the same row in reports.
const ALIASES: [string, CanonicalCode][] = [
  ["overall response", "orr"], ["relapse free survival", "rfs"], ["cancer specific survival", "css"],
  ["disease control rate", "dcr"], ["clinical benefit rate", "cbr"], ["objective response rate", "orr"],
];
const PHRASES: [RegExp, CanonicalCode][] = [
  ...CANONICAL_ENDPOINT_TABLE.flatMap(row => [
    ...(ABBREVIATIONS.has(row.code) ? [[row.code, row.code] as const] : []),
    [row.slug.replace(/-/g, " "), row.code] as const,
  ]),
  ...ALIASES,
].sort((a, b) => b[0].length - a[0].length).map(([phrase, code]): [RegExp, CanonicalCode] => [new RegExp("\\b" + phrase + "\\b", "g"), code]);

function endpointText(s: string) {
  return s.normalize("NFKC").toLowerCase().replace(/[\u2010-\u2015\u2212-]/g, " ").replace(/\bpathological\b/g, "pathologic")
    .replace(/\btumor\b/g, "tumour").replace(/\s+/g, " ");
}

/** Canonical endpoints a text names by short code or long name, longest first, so "radiographic progression-free
 * survival" is rPFS alone and never also PFS. */
export function endpointCodesIn(text: string): ReadonlySet<CanonicalCode> {
  const cached = codeCache.get(text);
  if (cached) return cached;
  let s = endpointText(text);
  const codes = new Set<CanonicalCode>();
  for (const [re, code] of PHRASES) {
    // Mask each match so a shorter name inside it ("progression-free survival" in rPFS) is not read again.
    s = s.replace(re, () => { codes.add(code); return " | "; });
  }
  // Registries repeat a few hundred endpoint labels across many rows. Bound the cache for a long-lived page.
  if (codeCache.size > 5000) codeCache.clear();
  codeCache.set(text, codes);
  return codes;
}
const codeCache = new Map<string, ReadonlySet<CanonicalCode>>();

/** A row's endpoint id. With a registry, only a decided id counts: a reviewed "none", a label rule or a suggestion
 * leaves the row without one, never re-read from its label. Without a registry, the label is read as version 2 reads
 * it, and only a label naming one endpoint gets an id. */
export function rowEndpointCode(row: PaperResult, registry?: ResultRegistry): CanonicalCode | undefined {
  if (!("endpoint" in row)) return;
  if (registry?.endpoint && registry.endpoint.label === row.endpoint) return registry.endpoint.code;
  const codes = endpointCodesIn(row.endpoint);
  return codes.size === 1 ? [...codes][0] : undefined;
}

/**
 * Which decided row endpoints answer an asked endpoint. Explicit, never by name similarity or family: a PFS question
 * may take a radiographic PFS row (PFS read on imaging), never PFS2 (a later progression); an rPFS question takes only
 * rPFS. An endpoint not listed is answered by itself alone. OS and all-cause mortality count the same deaths.
 */
const ANSWERED_BY: Partial<Record<CanonicalCode, readonly CanonicalCode[]>> = {
  pfs: ["pfs", "rpfs"],
  dfs: ["dfs", "idfs"],
  os: ["os", "all-cause-mortality"],
  "all-cause-mortality": ["all-cause-mortality", "os"],
};
/** The row's decided endpoint answers the asked one. */
export function answersEndpoint(asked: CanonicalCode, row: CanonicalCode) {
  return (ANSWERED_BY[asked] ?? [asked]).includes(row);
}

const unrelatedWords = /\b(?:unrelated|not (?:treatment[- ]|drug[- ])?related|not attributed to (?:study )?(?:treatment|drug))\b/i;
const relatedWords = /\b(?:(?:drug|treatment|trial)[- ]related|traes?|related to (?:study )?(?:drug|treatment)|attributed to (?:study )?(?:drug|treatment))\b/i;
const anyCauseWords = /\b(?:any[- ]cause|all[- ]cause|regardless of (?:cause|attribution))\b/i;
export type Attribution = "treatment-related" | "any-cause" | "unrelated";
/** Whose adverse events a row counts: a table's stated attribution, the label's decided modifiers, then its words.
 * "Unrelated" is an attribution of its own, never unknown. */
export function attributionOf(text: string, registry?: ResultRegistry): Attribution | undefined {
  if (registry?.attribution) return registry.attribution;
  const modifiers = registry?.endpoint?.modifiers ?? [];
  if (modifiers.includes("treatment-related")) return "treatment-related";
  if (modifiers.includes("any-cause")) return "any-cause";
  // Checked first: "unrelated to treatment" contains "related to treatment".
  if (unrelatedWords.test(text)) return "unrelated";
  return relatedWords.test(text) ? "treatment-related" : anyCauseWords.test(text) ? "any-cause" : undefined;
}
/** A safety question that names an attribution and a row that states another. A row stating none is not excluded. */
export function attributionConflict(question: string, endpoint: string, registry?: ResultRegistry) {
  const asked = asksForSafety(question) ? attributionOf(question) : undefined;
  const stated = asked && attributionOf(endpoint, registry);
  return !!asked && !!stated && asked !== stated;
}

const expansions: Record<string, string> = {
  orr: "objective response", pcr: "pathological complete response", cr: "complete response",
  efs: "event-free survival", dfs: "disease-free survival", idfs: "invasive disease-free survival",
  rfs: "recurrence-free survival", pfs: "progression-free survival", os: "overall survival",
  sir: "standardized incidence ratio", smr: "standardized mortality ratio",
  asr: "age-standardized incidence", asir: "age-standardized incidence", hpv: "human papillomavirus",
  nsclc: "non-small-cell lung", ppv: "positive predictive value", npv: "negative predictive value",
};

export function resultWords(s: string) {
  // "Non-squamous" is one stratum, never "squamous" with a stray "non".
  const text = s.toLowerCase().replace(/[–‑]/g, "-")
    .replace(/\b[a-z]+\b/g, w => Object.hasOwn(expansions, w) ? expansions[w] : w)
    .replace(/\bnon[- ](?=[a-z])/g, "non")
    .replace(/\brespond(?:ed|s|ing)?\b/g, "response").replace(/\bsub-study\b/g, "substudy")
    .replace(/\bassign(?:ment|ed)?\b/g, "assignment").replace(/\bpathologic\b/g, "pathological")
    .replace(/\b(pre|post)[- ]?menopaus(?:e|al)\b/g, "$1menopausal menopause")
    .replace(/\b(?:lymph[- ]?)?(?:nodes?|nodal)\b/g, "node")
    .replace(/\b(positive|negative) node\b/g, "node-$1").replace(/\bnode (positive|negative)\b/g, "node-$1")
    .replace(/\b(?:tme[- ]free|organ[- ]preservation)\b/g, "organ preservation mesorectal excision-free")
    .replace(/\b(?:relapse|recurrence)[- ]free\b/g, "recurrence-free")
    .replace(/\b(?:incident|incidence)\b/g, "incidence").replace(/\b(?:detect(?:ed|ion)|found)\b/g, "detection")
    .replace(/\b(?:how far|travel(?:led|ed)?)\b/g, "distance").replace(/\bmenopausal status\b/g, "menopause")
    .replace(/\b(?:survive[ds]?|surviving|alive)\b/g, "survival")
    .replace(/\b(?:die[ds]?|dying|deaths?)\b/g, "mortality")
    .replace(/\b(?:men|males?)\b/g, "male").replace(/\b(?:women|females?)\b/g, "female")
    .replace(/\b(?:mutations?|mutated)\b/g, "mutation")
    .replace(/\b(?:trends?|declin(?:e|ed|ing)|fell|falling|rose)\b/g, "change")
    .replace(/\bhow (sensitive|specific|accurate)\b/g, (_, w) => w === "sensitive" ? "sensitivity" : w === "specific" ? "specificity" : "accuracy")
    .replace(/\b(?:screening|screened)\b/g, "screen")
    .replace(/\b(?:costs?|expenditure|spending)\b/g, "expense")
    .replace(/\b(?:rise|rising|increased?|decreased?|growth|changes?)\b/g, "change")
    .replace(/\b(?:litigation|lawsuits?|legal action)\b/g, "litigation")
    .replace(/\b(?:genome[- ]wide|genomic|genome)\b/g, "genome")
    .replace(/\b(?:tested|testing|tests?)\b/g, "test")
    .replace(/\b(?:reached|uptake|coverage)\b/g, "coverage")
    .replace(/\b(?:standardised|standardized)\b/g, "standardized")
    .replace(/\b(?:proportions?|fractions?|percentages?|shares?)\b/g, "share")
    .replace(/\b(?:diagnos(?:is|ed|es))\b/g, "diagnosis");
  return [...new Set(tokenize(text).filter(t => !/^(?:rate|patient|treatment|trial|study|group|people|arm|result|report|cancer|by|participant|paper|analysis)$/.test(t)))];
}

/** A word shared with the treatment or endpoint (e.g. "response" or "treated")
 * does not identify a subgroup. Require an actual stratum or a specific multiword match. */
export function subgroupHits(question: string, definition = "") {
  const asked = new Set(resultWords(question));
  const hits = resultWords(definition).filter(t => asked.has(t) &&
    !/^(?:response|survival|cell|disease|treat|previously|drug|overall|event|free|rate|therapy|tumor|metastatic|advanced|study|year|across|pooled|analysis|related|grade|dose|without|positive|negative)$/.test(t));
  return hits.length > 1 || hits.some(t => /^(?:(?:pre|post)menopausal|menopause|node|breast|lung|squamous|non[a-z]{4,}|male|female|urban|rural|stage|age|smoker|sex|(?:19|20)\d{2})$/.test(t)) ||
    /\b(?:subgroups?|subset|stratified)\b/i.test(question) ? hits : [];
}

/** A stratum the question names the complement of: a non-squamous level for a squamous question, or the reverse. */
export function complementaryStratum(question: string, definition = "") {
  const asked = new Set(resultWords(question)), level = new Set(resultWords(definition));
  const negated = (words: Set<string>, other: Set<string>) =>
    [...words].some(w => /^non[a-z]{4,}$/.test(w) && other.has(w.slice(3)) && !other.has(w));
  return negated(level, asked) || negated(asked, level);
}

export function duration(s: string) {
  const numbers = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  const m = /\b(\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten)[ ‑-]?(year|yr|month|mo|week|wk)s?\b/.exec(s.toLowerCase());
  return m && { value: Number(m[1]) || numbers.indexOf(m[1]), unit: m[2][0] === "y" ? "years" : m[2][0] === "m" ? "months" : "weeks" };
}

type Time = { value: number; unit: string };
export function sameDuration(a?: Time | null, b?: Time | null) {
  if (!a || !b) return false;
  const months = (t: Time) => t.unit === "years" ? t.value * 12 : t.value;
  return a.unit === b.unit ? a.value === b.value :
    [a, b].every(t => /^(years|months)$/.test(t.unit)) && months(a) === months(b);
}

export function requestedRatio(q: string) {
  return /\b(hazard|odds|risk|rate) ratios?\b/i.exec(q)?.[1].toLowerCase() ??
    (/\ba?HR\b(?![+-]|[- ]positive)/.test(q) ? "hazard" : /\ba?OR\b/.test(q) ? "odds" :
      /\ba?RR\b|\brelative risk\b/i.test(q) ? "risk" : undefined);
}

export function asksForPaperResult(q: string) {
  return !!requestedRatio(q) || /\b(?:mortality|deaths?|died|alive|trends?|changes?|disparit(?:y|ies)|association|associated|differences?|predictors?|risk factors?|SIR|SMR|p[- ]values?|confidence intervals?|denominators?|how sensitive|how specific|how accurate|tested positive)\b/i.test(q) ||
    /\b(?:how many|how often|how common|how much|rates?|numbers?|sensitivity|specificity|predictive value|accuracy|ppv|npv|survival|survived|[perd]fs|idfs|os|asi?r|percent|percentages?|prevalence|incidence|frequenc(?:y|ies)|fractions?|shares?|proportions?|counts?|cases|screening|screened|litigation|lawsuits?|stage distribution|mutation frequency|positivity|coverage|uptake|diagnosed|averages?|mean|detection|distribution|detected|outcomes?|results?|reported|findings?|find|show|median|ratios?)\b/i.test(q);
}

type Interval = { levelPercent?: number; lower: string | number; upper: string | number; scale?: string };
// Bounds printed on another scale than their estimate say so, as the paper printed them.
function formatInterval(printed: (n: number) => string, ci?: Interval, label = ci?.scale ? `CI on the ${ci.scale} scale` : "CI") {
  const bound = (x: string | number) => typeof x === "string" ? x.replace("-", " ") : printed(x);
  return ci ? ` (${ci.levelPercent ? ci.levelPercent + "% " : ""}${label} ${bound(ci.lower)} to ${bound(ci.upper)})` : "";
}
const operators = { equal: "=", "less-than": "<", "greater-than": ">", "less-than-or-equal": "≤", "greater-than-or-equal": "≥" };
const size = (n?: number) => n === undefined ? "" : ` (n = ${n})`;

/** Keep the row's own scale. An incidence rate, a landmark probability and a measured
 * fraction can all answer "how common" but are not interchangeable. */
export function formatResult(r: PaperResult): string | undefined {
  if (!("endpoint" in r) && r.kind !== "diagnostic-accuracy") return;
  // Numeric JSON loses trailing zeroes. Restore precision only when this row
  // prints a unique decimal spelling of the structured value.
  const numbers: string[] = r.source.text.match(/\b(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?\b/g) ?? [];
  const printed = (value: number) => {
    const spellings = new Set(numbers.filter(n => Number(n.replaceAll(",", "")) === Math.abs(value)));
    const spelling = [...spellings][0];
    return spellings.size === 1 && /[.,]/.test(spelling) ? (value < 0 ? "-" : "") + spelling : String(value);
  };
  const countText = (value: number) => {
    const grouped = value.toLocaleString("en-US");
    return numbers.includes(grouped) ? grouped : String(value);
  };
  const interval = (ci?: Interval, label?: string) => formatInterval(printed, ci, label);
  if (r.kind === "diagnostic-accuracy") {
    const measures = r.measures.map(m => {
      const value = m.percent !== undefined ? printed(m.percent) + "%" : m.proportion !== undefined ? printed(m.proportion) :
        m.percentRange && printed(m.percentRange.lower) + "% to " + printed(m.percentRange.upper) + "%";
      const count = m.numerator !== undefined && m.denominator ? ` (${m.numerator} of ${m.denominator})` : size(m.denominator);
      return m.measure.replaceAll("-", " ") + " " + value + count + interval(m.confidenceInterval) +
        interval(m.confidenceIntervalProportion, "CI on the proportion scale");
    });
    return [r.test, r.threshold, "against " + r.referenceStandard, r.validation?.replaceAll("-", " ")].filter(Boolean).join(", ") +
      ": " + measures.join(", ") + ".";
  }
  let endpoint = r.endpoint;
  let values: string[];
  if (r.kind === "relative-effect") {
    if (!r.perUnit && (!r.group || !r.referenceGroup || r.referenceGroup === "not-stated")) return;
    const time = r.effectTime;
    if (time && !("at" in time)) return;
    if (time) endpoint += ` at ${time.at.value} ${time.at.unit}`;
    const measure = [r.adjustment, r.measure.replace("-", " "), r.perUnit].filter(Boolean).join(" ");
    const comparison = r.group && r.referenceGroup && r.referenceGroup !== "not-stated" ? `${r.group} versus ${r.referenceGroup}, ` : "";
    const bound = r.confidenceBound;
    const limit = bound ? ` (${bound.levelPercent ? bound.levelPercent + "% " : ""}one-sided ${bound.direction} bound ${printed(bound.value)})` : "";
    values = [`${comparison}${measure} ${printed(r.estimate)}${interval(r.confidenceInterval)}${limit}${interval(r.credibleInterval, "credible interval")}`];
  } else if (r.kind === "standardised-ratio") {
    values = [`standardised ${r.measure} ratio ${printed(r.estimate)}${interval(r.confidenceInterval)} relative to ${r.referencePopulation}`];
  } else if (r.kind === "incidence-rate") {
    const unit = /per [\d,\s]+ population\b/i.test([r.endpointDefinition, r.source.text].join(" ")) ? "population" : "person-years";
    values = r.groups.map(g => `${g.group} ${printed(g.rate)} per ${r.perPersonYears.toLocaleString("en-US")} ${unit}${interval(g.confidenceInterval)}` +
      (g.events === undefined ? "" : ` (${countText(g.events)} events)`) + (g.personYears === undefined || unit === "population" ? "" : ` (${printed(g.personYears)} person-years observed)`));
  } else if (r.kind === "categorical-distribution") {
    if (r.groups.length * r.categories.length > 10) return;
    values = r.groups.map(g => g.group + size(g.denominator) + ", " + g.counts.map(c => {
      const pct = c.percent === undefined ? "" : printed(c.percent) + "%";
      return c.category + " " + (c.n === undefined ? pct : c.n + (pct ? " (" + pct + ")" : ""));
    }).join(", "));
  } else if (r.kind === "comparison-test") {
    if (r.hypothesisTest.pValue === undefined) return;
    endpoint = [endpoint, r.hypothesisTest.test, r.adjustment, r.direction].filter(Boolean).join(", ");
    values = r.groups.map(g => g + size(r.groupSizes?.find(s => s.group === g)?.n));
  } else if (r.kind === "model-estimated-proportion") {
    endpoint += ", estimated by " + r.method;
    values = r.groups.map(g => g.group + " " + printed(g.estimatedPercent) + "%" + interval(g.credibleInterval, "credible interval"));
  } else if (r.kind === "event-count") {
    values = r.groups.map(g => `${g.group}, ${countText(g.events)}`);
  } else if (r.kind === "relative-change") {
    const bound = r.relation && r.relation !== "equal" ? operators[r.relation] + " " : "";
    values = [`${r.group} versus ${r.comparator}, ${bound}${printed(r.value)}${r.scale === "percent-change" ? "%" : "-fold"} ${r.direction}${interval(r.confidenceInterval)}`];
  } else if (r.kind === "risk-difference") {
    const val = r.proportionDifference !== undefined
      ? printed(r.proportionDifference)
      : printed(r.percentagePoints!) + " percentage points";
    const delta = [val, r.direction].filter(Boolean).join(" ");
    values = [`${r.group} versus ${r.referenceGroup}, risk difference ${delta}${interval(r.confidenceInterval)}`];
  } else if (r.kind === "score-difference") {
    endpoint += ", " + [r.instrument, r.timepoint].filter(Boolean).join(", ");
    const delta = [printed(r.difference), r.measureUnit, r.direction].filter(Boolean).join(" ");
    values = [`${r.group} versus ${r.referenceGroup}, difference ${delta}${interval(r.confidenceInterval)}`];
  } else if (r.kind === "continuous-summary") {
    if (r.timepoint && !endpoint.includes(r.timepoint)) endpoint += ", " + r.timepoint;
    if (!r.groups || r.groups.some(g => g.summary.value === undefined)) return;
    values = r.groups.map(({group, summary: v, n}) => [group + ",", v.statistic?.replace("-", " "), v.direction,
      v.relation?.replace("-", " "), v.value === undefined ? undefined : printed(v.value), r.measureUnit].filter(x => x !== undefined).join(" ") + size(n) +
      (v.spread?.type === "confidence-interval" ? interval(v.spread) : ""));
  } else if (r.kind === "median-time-to-event") {
    values = r.groups.map(g => `${g.group}, median ${typeof g.median === "number" ? printed(g.median) + " " + r.unit : g.median.replace("-", " ")}${size(g.n)}${interval(g.confidenceInterval)}`);
  } else if (r.kind === "landmark-rate") {
    if (r.landmark === "time-not-stated") return;
    if (r.estimand === "cumulative-incidence" && !/cumulative incidence/i.test(endpoint)) endpoint += ", cumulative incidence";
    endpoint += r.timeScale ? ` by age ${r.landmark.value}` : ` at ${r.landmark.value} ${r.landmark.unit}`;
    values = r.groups.map(g => `${g.group} ${g.proportion !== undefined ? printed(g.proportion) : (typeof g.percent === "number" ? printed(g.percent) + "%" : "not estimable")}${size(g.n)}${interval(g.confidenceInterval)}`);
  } else if (r.kind === "observed-proportion" || r.kind === "reported-percentage") {
    if (/\b(?:19|20)\d{2}\b/.test(r.assessment) && !r.population.includes(r.assessment) && !endpoint.includes(r.assessment))
      endpoint += ", " + r.assessment;
    values = r.groups.map((g, i) => {
      const count = g.numerator === undefined ? "" : g.denominator === undefined ? countText(g.numerator) : `${countText(g.numerator)} of ${countText(g.denominator)}`;
      const tableRate = r.kind === "observed-proportion" ? printedPercent(r, i) : undefined;
      const percent = tableRate ? tableRate + "%" : "percent" in g && g.percent !== undefined ? `${printed(g.percent)}%` :
        "percentRange" in g && g.percentRange ? `${g.percentRange.lower}% to ${g.percentRange.upper}%` : "";
      const detail = count ? (percent ? ` (${percent})` : "") : size(g.denominator);
      return `${g.group}, ${count || percent}${detail}${interval(g.confidenceInterval)}`;
    });
  } else return;
  const test = r.hypothesisTest;
  const p = test?.pValue === undefined ? "" : `, P ${operators[test.relation ?? "equal"]} ${printed(test.pValue)}`;
  const analysed = r.nAnalysed !== undefined && !r.population.includes(String(r.nAnalysed)) &&
    !values.some(v => v.includes(" of " + r.nAnalysed) || v.includes("n = " + r.nAnalysed)) ? ` (${r.nAnalysed} analysed)` : "";
  const events = r.nEvents === undefined || values.some(v => v.includes(r.nEvents + " events")) ? "" : ` (${r.nEvents} events)`;
  return `${endpoint}${analysed}${events}: ${values.join(" versus ")}${p}.`;
}

export function populationLabel(row: PaperResult) {
  if (!("population" in row)) return "";
  const subgroup = "subgroup" in row ? row.subgroup?.definition : undefined;
  const unit = "analysisUnit" in row && row.analysisUnit && row.analysisUnit !== "patients"
    ? "unit of analysis is " + row.analysisUnit.replaceAll("-", " ") : "";
  return [row.population, unit, subgroup && !row.population.toLowerCase().includes(subgroup.toLowerCase()) ? subgroup : ""].filter(Boolean).join(", ");
}

/** A shared "survival" or "response" alone must not turn one endpoint into another. */
export function endpointMatches(question: string, endpoint: string) {
  const asked = new Set(resultWords(question));
  const words = resultWords(endpoint);
  if (asked.has("survival") && words.includes("survival")) {
    const types = ["overall", "progression", "recurrence", "event", "disease", "excision"];
    const exact = types.filter(t => asked.has(t) && (t === "overall" || asked.has("free")));
    if (exact.length && !exact.some(t => words.includes(t))) return false;
    if (asked.has("invasive") && words.includes("disease") && !words.includes("invasive")) return false;
  }
  if (asked.has("complete") && words.includes("response") && !words.includes("complete")) return false;
  return true;
}

/** Disclosures are not ranked like estimates. A companion row may carry the
 * discrepancy even if the selected measure, wording or rounding differs.
 * Reuse the event selector for attribution, grade and name equivalence. */
export function resultConflicts(rows: readonly PaperResult[], text: string, own: boolean, targeted: boolean, question: string,
  registry?: (row: PaperResult) => ResultRegistry | undefined) {
  const evidence = question + " " + text;
  const spoken = new Set(resultWords(evidence));
  const numeric = /\b\d+(?:\.\d+)?\b/.test(text.replace(/\b(?:19|20)\d{2}\b/g, ""));
  const time = duration(question);
  return rows.flatMap(row => {
    if (!("sourceConflict" in row) || !row.sourceConflict) return [];
    const note = [row.sourceConflict.note];
    if ("subgroup" in row && row.subgroup && (!subgroupHits(evidence, row.subgroup.definition).length ||
        complementaryStratum(question, [row.subgroup.definition, ...registry?.(row)?.strata ?? []].join(" ")))) return [];
    if (row.kind === "relative-effect" && time && row.effectTime && "at" in row.effectTime &&
        !sameDuration(time, row.effectTime.at)) return [];
    if (row.kind === "landmark-rate" && time && row.landmark !== "time-not-stated" &&
        !/\bfollow[- ]?up\b/i.test(question) && !sameDuration(time, row.landmark)) return [];
    if (row.kind === "adverse-event-table" || isSafetyCount(row)) {
      const event = asksForSafety(question) ? question : text;
      // The attribution filter applies to disclosures as to figures.
      if (attributionConflict(question, "endpoint" in row ? row.endpoint : "", registry?.(row))) return [];
      return safetyFigures(event, [row]).filter(item => !attributionConflict(question, item.endpoint, registry?.(row))).length ? note : [];
    }
    if (own && numeric && !targeted) return note;
    if (row.kind === "diagnostic-accuracy") {
      return resultWords(row.test).some(w => spoken.has(w)) &&
        row.measures.some(m => resultWords(m.measure).every(w => spoken.has(w))) ? note : [];
    }
    if (!("endpoint" in row)) return [];
    const words = resultWords(row.endpoint).filter(w => !/^(?:overall|free|any|adverse|grade|related|share|total|number|vs|versus|\d+(?:-\d+)?)$/.test(w));
    const hits = words.filter(w => spoken.has(w));
    // A long endpoint often spells out the analysis method or population
    // after the measure. Two specific shared terms still identify its core.
    const core = words.filter(w => !/^(?:survival|response|number|outcome|year|month|time|diagnosis|disease|event)$/.test(w));
    const coreMatch = core.length > 0 && core.every(w => spoken.has(w)) && hits.length >= 2;
    const same = hits.length && (coreMatch || hits.length === words.length || hits.length >= Math.max(2, words.length * 0.7)) &&
      endpointMatches(row.endpoint, evidence) && endpointMatches(evidence, row.endpoint);
    const primary = row.analysis === "primary" || row.analysis === "co-primary";
    const safety = row.endpointType === "safety" || row.analysisSet === "safety";
    if (!same && !(own && primary && safety === asksForSafety(evidence) && endpointMatches(question, row.endpoint))) return [];
    return note;
  });
}

/** Rank endpoints before population words shared by every row of a registry.
 * Keep one report together, and only include comparable rows or further requested measures. */
export function paperFigures(question: string, rows: readonly PaperResult[], registry?: (row: PaperResult) => ResultRegistry | undefined) {
  const asked = new Set(resultWords(question));
  const askedCodes = [...endpointCodesIn(question)];
  // A death in a registry is not necessarily an adverse event.
  const safety = asksForSafety(question.replace(/\b(?:deaths?|died)\b/gi, "mortality"));
  const match = (s: string) => resultWords(s).filter(w => asked.has(w));
  const time = duration(question);
  const ratio = requestedRatio(question);
  const paired = ratio && /\b(?:and|with|plus)\b/i.test(question) &&
    /\b(?:prevalence|incidence|survival|median|rates?|percentages?|proportions?|frequenc(?:y|ies)|how many)\b/i.test(question);
  const standard = /\b(?:SIR|standardi[sz]ed incidence ratio)\b/i.test(question) ? "incidence" :
    /\b(?:SMR|standardi[sz]ed mortality ratio)\b/i.test(question) ? "mortality" : undefined;
  const comparison = /\b(?:by (?:sex|gender|race|age|stage|era|period|region)|across|between|disparit(?:y|ies)|compare[ds]?|versus|vs|trend|over time|stratified)\b/i.test(question);
  const distribution = /\b(?:most|commonest|leading|top)\b/i.test(question);
  type Candidate = { row: PaperResult; text: string; score: number; hits: string[]; context: string[] };
  const candidates = rows.flatMap<Candidate>(row => {
    if (standard && (row.kind !== "standardised-ratio" || row.measure !== standard)) return [];
    if (row.kind === "diagnostic-accuracy") {
      const hits = match(row.measures.map(m => m.measure.replaceAll("-", " ")).join(" "));
      const context = match([row.test, row.threshold, row.referenceStandard, populationLabel(row)].join(" "));
      const text = formatResult(row);
      return text && hits.length ? [{ row, text, hits, context, score: hits.length * 5 + context.length }] : [];
    }
    if (!("endpoint" in row) || isSafetyCount(row)) return [];
    if (safety && !asksForSafety(row.endpoint) && !ratio && !asked.has("survival") && !asked.has("response")) return [];
    if (row.kind === "relative-effect" && row.effectTime &&
        (!("at" in row.effectTime) || !sameDuration(time, row.effectTime.at))) return [];
    if (ratio && (row.kind === "relative-effect" ? row.measure !== ratio + "-ratio" : !paired)) return [];
    if (row.kind === "comparison-test" && !/\b(?:p[- ]values?|significan\w*|differ\w*|compar\w*)\b/i.test(question)) return [];
    if (row.kind === "median-time-to-event" && time && !asked.has("median")) return [];
    if (row.kind === "landmark-rate" && time && (row.landmark === "time-not-stated" || row.timeScale || !sameDuration(time, row.landmark))) return [];
    if (!endpointMatches(question, row.endpoint)) return [];
    const reg = registry?.(row);
    if (row.subgroup && complementaryStratum(question, [row.subgroup.definition, ...reg?.strata ?? []].join(" "))) return [];
    // Canonical ids: a named endpoint finds its row under another spelling (DoR, duration of response), and a row
    // whose decided endpoint does not answer the one asked is never taken, whatever its measure (an rPFS hazard
    // ratio question takes no OS hazard ratio, a median PFS question no PFS2 median).
    const code = askedCodes.length ? rowEndpointCode(row, reg) : undefined;
    if (code && !askedCodes.some(a => answersEndpoint(a, code))) return [];
    const exact = !!code && askedCodes.includes(code);
    // A treatment-related question never takes an any-cause or unrelated row, nor the reverse.
    if (attributionConflict(question, row.endpoint, reg)) return [];
    const hits = match([row.endpoint, "measure" in row ? row.measure : "",
      row.kind === "score-difference" ? row.instrument : ""].join(" "));
    if (exact && !hits.length) hits.push("endpoint:" + code);
    const groups = row.kind === "relative-effect" ? [row.group, row.referenceGroup, row.perUnit] :
      row.kind === "relative-change" ? [row.group, row.comparator] :
      "groups" in row ? row.groups?.map(g => typeof g === "string" ? g : g.group) : [];
    // A reviewed or exact-name arm link lets a question name the designed arm rather than the table's label.
    const linked = (groups ?? []).flatMap(g => g ? linkedGroupNames(g, reg) : []);
    const groupHits = match([...(groups ?? []), ...linked, ...(row.kind === "categorical-distribution" ? row.categories : [])].join(" "))
      .filter(w => !hits.includes(w));
    const context = match([populationLabel(row), row.analysisSet, "assessment" in row ? row.assessment : "",
      "timepoint" in row ? row.timepoint : ""].join(" "));
    const definition = match(row.endpointDefinition ?? "").filter(w => !hits.includes(w) && !groupHits.includes(w));
    const share = distribution && row.kind === "reported-percentage" && /\b(?:share|distribution|proportion)\b/i.test(row.endpoint);
    const incidence = row.kind === "incidence-rate" && /\b(?:how often|common|incidence|asi?r|new cases)\b/i.test(question);
    const outcome = row.kind === "relative-effect" && /\b(?:odds|risk|die sooner|mortality|death|died|more common|association|associated|predictors?|disparities|hazard)\b/i.test(question);
    const prevalence = /\b(?:prevalence|how common|percentage|proportion|fraction|share|frequenc(?:y|ies)|how many|how often|uptake|positivity)\b/i.test(question) &&
      (row.kind === "observed-proportion" || row.kind === "reported-percentage");
    if (!hits.length && !groupHits.length && !ratio && !incidence && !outcome &&
        !(prevalence && context.length) && !(definition.length && (context.length || definition.length >= 2))) return [];
    // An exact canonical match needs no literal "survival": rPFS answers "radiographic progression-free survival".
    if (asked.has("survival") && !exact && !hits.includes("survival") && !ratio && !(asked.has("mortality") && hits.includes("mortality"))) return [];
    if (asked.has("survival") && time && !ratio && row.kind !== "landmark-rate" && !sameDuration(time, duration(row.endpoint))) return [];
    if (asked.has("median") && row.kind === "landmark-rate") return [];
    if (row.kind === "relative-effect" && !ratio && !outcome) return [];
    if (row.kind === "relative-effect" && (/\badjusted\b/i.test(question) || /\ba(?:HR|OR|RR)\b/.test(question)) && row.adjustment !== "adjusted") return [];
    if (row.kind === "relative-effect" && /\bunadjusted\b/i.test(question) && row.adjustment !== "unadjusted") return [];
    if (asked.has("distance") && !hits.includes("distance")) return [];
    if (/\bincidence\b/i.test(question) && !hits.includes("incidence") && !incidence && !prevalence && !outcome) return [];
    if (asked.has("litigation") && ![...hits, ...groupHits, ...context].includes("litigation")) return [];
    // Large registries can put the whole time series in a single row.
    // Only narrow independent cells, never a row-wide statistical comparison.
    let display = row;
    if ("groups" in row && row.groups && row.groups.length > 8) {
      if (row.kind !== "incidence-rate" || row.hypothesisTest) return [];
      const columns = row.groups.filter(g => match(g.group).some(w => groupHits.includes(w)));
      if (!columns.length || columns.length > 8) return [];
      display = { ...row, groups: columns };
    }
    const text = formatResult(display);
    if (!text) return [];
    let score = hits.length * 5 + groupHits.length * 3 + Math.min(4, context.length) + Math.min(3, definition.length);
    if (row.hypothesisTest?.pValue !== undefined && /\bp[- ]values?\b/i.test(question)) score += 4;
    if (row.kind === "observed-proportion" && /\b(?:how many|denominators?|counts?)\b/i.test(question)) score += 4;
    if (row.analysis === "primary" || row.analysis === "co-primary") score += 3;
    if (row.subgroup) score += subgroupHits(question, [row.subgroup.definition, ...reg?.strata ?? []].join(" ")).length ? 4 : -2;
    if (row.kind === "reported-percentage" && /\b(?:percent|share|fraction|proportion|prevalence|percentage|how common)\b/i.test(question)) score += 3;
    if (row.kind === "relative-effect" && row.adjustment === "adjusted" && !asked.has("unadjusted")) score += 2;
    if (row.kind === "continuous-summary" && /\bhow (?:far|many|much)\b/i.test(question)) score += 4;
    if (incidence || outcome || (ratio && row.kind === "relative-effect") || share || (row.kind === "landmark-rate" && time)) score += 6;

    if (row.kind === "categorical-distribution" && /\b(?:distribution|stage|breakdown)\b/i.test(question)) score += 5;
    if (row.kind === "landmark-rate" && asked.has("survival")) score += 4;
    if (row.kind === "continuous-summary" && row.groups?.some(g => g.summary.statistic && asked.has(g.summary.statistic))) score += 5;
    if (row.kind === "relative-change" && asked.has("change")) score += 6;
    if (/\b(?:all (?:cancer )?(?:sites|types)|overall|grand total)\b/i.test(row.endpoint)) score += 3;
    if (/\b(?:both sexes|total)\b/i.test(row.endpoint)) score++;
    if (distribution && /\b(?:other|miscellaneous)\b/i.test(row.endpoint)) score -= 5;
    return [{ row, text, score, hits: [...hits, ...groupHits], context: [...context, ...definition] }];
  });
  // Among dozens of rows sharing a measure and a cohort, a rare match
  // (a particular marker, stratum or period) is more useful than another
  // occurrence of the name of the cohort.
  const frequency = new Map<string, number>();
  const terms = (c: Candidate) => new Set([...c.hits, ...c.context]);
  for (const c of candidates) for (const w of terms(c)) frequency.set(w, (frequency.get(w) ?? 0) + 1);
  for (const c of candidates) for (const w of terms(c)) {
    if (frequency.get(w)! * 2 <= candidates.length) c.score += 3;
  }
  candidates.sort((a, b) => b.score - a.score);
  const best = candidates[0];
  if (!best) return [];
  // Tied shares only have a meaningful order within the same denominator.
  const group = best.row.kind === "reported-percentage" ? best.row.groups[0] : undefined;
  if (distribution && group?.denominator && group.percent !== undefined) {
    const shares = candidates.flatMap(c => {
      if (c.row.kind !== "reported-percentage" || c.score !== best.score) return [];
      const g = c.row.groups[0];
      return g.group === group.group && g.denominator === group.denominator && g.percent !== undefined
        ? [{ candidate: c, percent: g.percent }] : [];
    });
    return shares.sort((a, b) => b.percent - a.percent).slice(0, 2).map(s => s.candidate);
  }
  const chosen = [best];
  const covered = terms(best);
  for (const c of candidates.slice(1)) {
    if (chosen.length === (paired || comparison ? 3 : 2)) break;
    if (chosen.some(x => x.text === c.text && populationLabel(x.row) === populationLabel(c.row))) continue;
    const companion = paired && !chosen.some(x => (x.row.kind === "relative-effect") === (c.row.kind === "relative-effect")) &&
      c.hits.some(w => best.hits.includes(w));
    const sameMeasure = comparison && c.score === best.score && c.row.kind === best.row.kind && "endpoint" in c.row &&
      "endpoint" in best.row && c.row.endpoint === best.row.endpoint;
    const extra = c.hits.some(w => !covered.has(w)) ||
      c.context.some(w => !covered.has(w) && (comparison || /^(?:male|female|urban|rural|stage|\d{4})$/.test(w)));
    if (!companion && (c.score < best.score * 0.55 || (!extra && !sameMeasure))) continue;
    chosen.push(c);
    for (const w of terms(c)) covered.add(w);
  }
  return chosen;
}
