/** Select from the reviewed rows already attached to a retrieved paper. No corpus import,
 * arithmetic on estimates, or transfer of denominators between rows. */
import type { PaperResult } from "./paper-result";
import { asksForSafety, isSafetyCount } from "./ask-safety";
import { tokenize } from "./semantic";

const expansions: Record<string, string> = {
  orr: "objective response", pcr: "pathological complete response", cr: "complete response",
  efs: "event-free survival", dfs: "disease-free survival", idfs: "invasive disease-free survival",
  rfs: "recurrence-free survival", pfs: "progression-free survival", os: "overall survival",
  asr: "age-standardized incidence", asir: "age-standardized incidence", hpv: "human papillomavirus",
  nsclc: "non-small-cell lung", ppv: "positive predictive value", npv: "negative predictive value",
};

export function resultWords(s: string) {
  const text = s.toLowerCase().replace(/[–‑]/g, "-")
    .replace(/\b[a-z]+\b/g, w => Object.hasOwn(expansions, w) ? expansions[w] : w)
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
    .replace(/\b(?:screening|screened)\b/g, "screen")
    .replace(/\b(?:costs?|expenditure|spending)\b/g, "expense")
    .replace(/\b(?:rise|rising|increased?|decreased?|growth|changes?)\b/g, "change")
    .replace(/\b(?:litigation|lawsuits?|legal action)\b/g, "litigation")
    .replace(/\b(?:mutated|mutations?)\b/g, "mutation")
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
  return hits.length > 1 || hits.some(t => /^(?:(?:pre|post)menopausal|menopause|node|breast|lung|squamous|male|female|women|men|stage|age|smoker|sex)$/.test(t)) ||
    /\b(?:subgroups?|subset|stratified)\b/i.test(question) ? hits : [];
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
      /\bRR\b|\brelative risk\b/i.test(q) ? "risk" : undefined);
}

export function asksForPaperResult(q: string) {
  return !!requestedRatio(q) || /\b(?:how many|how often|how common|how much|rates?|numbers?|sensitivity|specificity|predictive value|accuracy|ppv|npv|survival|survived|[perd]fs|idfs|os|asi?r|percent|percentages?|prevalence|incidence|frequenc(?:y|ies)|fractions?|shares?|proportions?|counts?|cases|screening|screened|litigation|lawsuits?|stage distribution|mutation frequency|positivity|coverage|uptake|diagnosed|averages?|mean|detection|distribution|detected|outcomes?|results?|reported|findings?|find|show|median|ratios?)\b/i.test(q);
}

type Interval = { levelPercent?: number; lower: string | number; upper: string | number };
function formatInterval(printed: (n: number) => string, ci?: Interval, label = "CI") {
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
  const numbers = r.source.text.match(/\b\d+(?:\.\d+)?\b/g) ?? [];
  const printed = (value: number) => {
    const spellings = new Set(numbers.filter(n => Number(n) === Math.abs(value)));
    const spelling = [...spellings][0];
    return spellings.size === 1 && spelling.includes(".") ? (value < 0 ? "-" : "") + spelling : String(value);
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
      (g.events === undefined ? "" : ` (${g.events} events)`) + (g.personYears === undefined || unit === "population" ? "" : ` (${printed(g.personYears)} person-years observed)`));
  } else if (r.kind === "categorical-distribution") {
    if (r.groups.length * r.categories.length > 10) return;
    values = r.groups.map(g => g.group + size(g.denominator) + ", " + g.counts.map(c => {
      const pct = c.percent === undefined ? "" : printed(c.percent) + "%";
      return c.category + " " + (c.n === undefined ? pct : c.n + (pct ? " (" + pct + ")" : ""));
    }).join(", "));
  } else if (r.kind === "event-count") {
    values = r.groups.map(g => `${g.group}, ${g.events}`);
  } else if (r.kind === "relative-change") {
    const bound = r.relation && r.relation !== "equal" ? operators[r.relation] + " " : "";
    values = [`${r.group} versus ${r.comparator}, ${bound}${printed(r.value)}${r.scale === "percent-change" ? "%" : "-fold"} ${r.direction}${interval(r.confidenceInterval)}`];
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
    values = r.groups.map(g => {
      const count = g.numerator === undefined ? "" : g.denominator === undefined ? String(g.numerator) : `${g.numerator} of ${g.denominator}`;
      const percent = "percent" in g && g.percent !== undefined ? `${printed(g.percent)}%` :
        "percentRange" in g && g.percentRange ? `${g.percentRange.lower}% to ${g.percentRange.upper}%` : "";
      const detail = count ? (percent ? ` (${percent})` : "") : size(g.denominator);
      return `${g.group}, ${count || percent}${detail}${interval(g.confidenceInterval)}`;
    });
  } else return;
  const test = r.hypothesisTest;
  const p = test?.pValue === undefined ? "" : `, P ${operators[test.relation ?? "equal"]} ${printed(test.pValue)}`;
  const analysed = r.nAnalysed !== undefined && !r.population.includes(String(r.nAnalysed)) &&
    !values.some(v => v.includes(" of " + r.nAnalysed) || v.includes("n = " + r.nAnalysed)) ? ` (${r.nAnalysed} analysed)` : "";
  return `${endpoint}${analysed}: ${values.join(" versus ")}${p}.`;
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

/** A figure in a summary may be rounded or taken from a companion row.
 * Keep disclosures from that source even if the conflicting values differ.
 * A targeted trial answer has narrower scope: keep the selected endpoint and
 * primary findings, never another subgroup or an unrelated follow-up. */
export function resultConflicts(rows: readonly PaperResult[], text: string, own: boolean, targeted: boolean) {
  const spoken = new Set(resultWords(text));
  const numeric = /\b\d+(?:\.\d+)?\b/.test(text.replace(/\b(?:19|20)\d{2}\b/g, ""));
  return rows.flatMap(row => {
    if (!("sourceConflict" in row) || !row.sourceConflict) return [];
    if (own && numeric && !targeted) return [row.sourceConflict.note];
    if (!("endpoint" in row)) return [];
    const words = resultWords(row.endpoint).filter(w => !/^(?:overall|free|any|adverse|grade|related|share|total|number|vs|versus|\d+(?:-\d+)?)$/.test(w));
    const hits = words.filter(w => spoken.has(w));
    const same = hits.length && (hits.length === words.length || hits.length >= Math.max(2, words.length * 0.7)) &&
      endpointMatches(row.endpoint, text) && endpointMatches(text, row.endpoint);
    const primary = row.analysis === "primary" || row.analysis === "co-primary";
    const safety = isSafetyCount(row) || row.endpointType === "safety" || row.analysisSet === "safety";
    if (!same && !(own && primary && safety === asksForSafety(text))) return [];
    if (row.subgroup && !subgroupHits(text, row.subgroup.definition).length) return [];
    return [row.sourceConflict.note];
  });
}

/** Rank endpoints before population words shared by every row of a registry.
 * Keep one report together, and only include comparable rows or further requested measures. */
export function paperFigures(question: string, rows: readonly PaperResult[]) {
  const asked = new Set(resultWords(question));
  const safety = asksForSafety(question);
  const match = (s: string) => resultWords(s).filter(w => asked.has(w));
  const time = duration(question);
  const ratio = requestedRatio(question);
  const distribution = /\b(?:most|commonest|leading|top)\b/i.test(question);
  type Candidate = { row: PaperResult; text: string; score: number; hits: string[]; context: string[] };
  const candidates = rows.flatMap<Candidate>(row => {
    if (row.kind === "diagnostic-accuracy") {
      const hits = match(row.measures.map(m => m.measure.replaceAll("-", " ")).join(" "));
      const context = match([row.test, row.referenceStandard, populationLabel(row)].join(" "));
      const text = formatResult(row);
      return text && hits.length ? [{ row, text, hits, context, score: hits.length * 5 + context.length }] : [];
    }
    if (!("endpoint" in row) || isSafetyCount(row)) return [];
    if (safety && !asksForSafety(row.endpoint) && !ratio && !asked.has("survival") && !asked.has("response")) return [];
    if (row.kind === "relative-effect" && row.effectTime &&
        (!("at" in row.effectTime) || !sameDuration(time, row.effectTime.at))) return [];
    if (ratio && (row.kind !== "relative-effect" || row.measure !== ratio + "-ratio")) return [];
    if (row.kind === "median-time-to-event" && time && !asked.has("median")) return [];
    if (row.kind === "landmark-rate" && time && (row.landmark === "time-not-stated" || row.timeScale || !sameDuration(time, row.landmark))) return [];
    if (!endpointMatches(question, row.endpoint)) return [];
    const hits = match([row.endpoint, row.kind === "continuous-summary" ? row.measure : "",
      row.kind === "score-difference" ? row.instrument : ""].join(" "));
    const groups = row.kind === "relative-effect" ? [row.group, row.referenceGroup] :
      "groups" in row ? row.groups?.map(g => typeof g === "string" ? g : g.group) : [];
    const groupHits = match([...(groups ?? []), ...(row.kind === "categorical-distribution" ? row.categories : [])].join(" "))
      .filter(w => !hits.includes(w));
    const context = match(populationLabel(row));
    const share = distribution && row.kind === "reported-percentage" && /\b(?:share|distribution|proportion)\b/i.test(row.endpoint);
    const incidence = row.kind === "incidence-rate" && /\b(?:how often|common|incidence|asi?r|new cases)\b/i.test(question);
    const outcome = row.kind === "relative-effect" && /\b(?:odds|risk|die sooner|mortality|more common)\b/i.test(question);
    const prevalence = /\b(?:prevalence|how common|percentage|proportion|fraction|share)\b/i.test(question) &&
      (row.kind === "observed-proportion" || row.kind === "reported-percentage");
    if (!hits.length && !groupHits.length && !ratio && !incidence && !outcome && !(prevalence && context.length)) return [];
    if (asked.has("survival") && !hits.includes("survival") && !ratio) return [];
    if (asked.has("survival") && time && !ratio && row.kind !== "landmark-rate" && !sameDuration(time, duration(row.endpoint))) return [];
    if (asked.has("median") && row.kind === "landmark-rate") return [];
    if (row.kind === "relative-effect" && !ratio && !outcome) return [];
    if (row.kind === "relative-effect" && /\badjusted\b/i.test(question) && row.adjustment !== "adjusted") return [];
    if (asked.has("distance") && !hits.includes("distance")) return [];
    if (asked.has("incidence") && !hits.includes("incidence") && !incidence && !prevalence && !outcome) return [];
    if (asked.has("litigation") && ![...hits, ...groupHits, ...context].includes("litigation")) return [];
    if ("groups" in row && row.groups && row.groups.length > 8) return [];
    const text = formatResult(row);
    if (!text) return [];
    let score = hits.length * 5 + groupHits.length * 3 + Math.min(4, context.length);
    if (row.analysis === "primary" || row.analysis === "co-primary") score += 3;
    if (row.subgroup) score += subgroupHits(question, row.subgroup.definition).length ? 4 : -2;
    if (row.kind === "reported-percentage" && /\b(?:percent|share|fraction|proportion|prevalence|percentage|how common)\b/i.test(question)) score += 3;
    if (row.kind === "relative-effect" && row.adjustment === "adjusted" && !asked.has("unadjusted")) score += 2;
    if (row.kind === "continuous-summary" && /\bhow (?:far|many|much)\b/i.test(question)) score += 4;
    if (incidence || outcome || ratio || share || (row.kind === "landmark-rate" && time)) score += 6;

    if (row.kind === "categorical-distribution" && /\b(?:distribution|stage|breakdown)\b/i.test(question)) score += 5;
    if (row.kind === "landmark-rate" && asked.has("survival")) score += 4;
    if (row.kind === "continuous-summary" && row.groups?.some(g => g.summary.statistic && asked.has(g.summary.statistic))) score += 5;
    if (row.kind === "relative-change" && asked.has("change")) score += 6;
    if (/\b(?:all (?:cancer )?(?:sites|types)|overall|grand total)\b/i.test(row.endpoint)) score += 3;
    if (/\b(?:both sexes|total)\b/i.test(row.endpoint)) score++;
    if (distribution && /\b(?:other|miscellaneous)\b/i.test(row.endpoint)) score -= 5;
    return [{ row, text, score, hits: [...hits, ...groupHits], context }];
  }).sort((a, b) => b.score - a.score);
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
  const covered = new Set([...best.hits, ...best.context]);
  const second = candidates.find(c => c !== best && c.text !== best.text &&
    c.score >= best.score * 0.55 && (c.hits.some(w => !covered.has(w)) ||
      c.context.some(w => !covered.has(w) && /^(?:male|female|men|women|urban|rural|stage|\d{4})$/.test(w))));
  return second ? [best, second] : [best];
}
