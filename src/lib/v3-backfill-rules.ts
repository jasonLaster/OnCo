/** Version 3 fields that follow from what a document already holds, with no model. Fill-only: a stored, reviewed or
 * inventory value is never changed. Each fill is reported so it can be listed in docs/ingestion/provenance.jsonl. */
import type { PaperResultsV3 } from "./paper-result-v3";

export const V3_RULES = "script:v3-rules-1";
export type RuleFill = { pmid: string; target: "analysis" | "subgroupFamily"; id: string; fields: string[] };

/** Traits fixed before anyone is treated. Stage, histology and biomarkers can be read after treatment, so they stay. */
const FIXED_TRAITS = new Set(["age", "sex", "geography-region", "demographics-social"]);
/** "Age at recurrence" or "hormone levels after surgery" is not a trait at entry. */
const LATER = /\b(after|during|following|post\w*|recurr\w*|relaps\w*|progress\w*|death|died|follow[- ]?up|response|toxicit\w*|adverse|second|subsequent|hormon\w*|change\w*|attained)\b/i;
/** A cancer type found later, a screening category or an amount of a behaviour is not a demographic at entry. */
const NOT_A_TRAIT = /\b(cancers?|tumou?r types?|screen\w*|dose|drink\w*)\b|\/day\b|\bper day\b/i;
/** Groups defined by a later sample run their clock from that sample, whatever the endpoint's definition says. */
const LATER_SAMPLE = /\b(ctdna|landmark|post[- ]?operative|(post|after)[- ]?(adjuvant|neoadjuvant|chemo\w*|treatment|therapy|surgery))\b/i;

const ORIGINS = [
  ["randomization", /\brandom(i[sz]ation|i[sz]ed|\s+assignment)\b|\brandom allocation\b/i],
  ["registration", /\b(registration|enrol(l)?ment|study entry|trial entry)\b/i],
  ["surgery", /\b(surgery|resection|operation|\w+ectomy)\b/i],
  ["diagnosis", /\bdiagnosis\b/i],
  ["start-of-treatment", /^(?=.*\b(start|initiation|commencement|first (dose|day|cycle|administration))\b)(?=.*\b(treatment|therapy|drug|dose|cycle|line|inhibitor|regimen|chemotherapy|chemoradio\w*|radiotherapy|administration)\b)/i],
] as const;

/**
 * The origin a definition names right after "from". The phrase ends at "to", "until" or punctuation, so the event
 * that stops the clock is never read as its start. Two origins, or one offered as an alternative, give nothing.
 */
export function originFromDefinition(definition: string) {
  const phrases = [...definition.matchAll(/\b(?:from|since)\s+(?!any\b)(.*?)(?=\s+(?:to|until|till|up to)\b|[,.;:()]|$)/gi)].map(m => m[1]);
  if (phrases.length !== 1 || /\b(or|and|neoadjuvant|adjuvant|random\w* phase)\b|\//i.test(phrases[0])) return;
  const hits = ORIGINS.flatMap(([origin, re]) => {
    const at = phrases[0].search(re);
    // The event has to open the phrase: in "death from cancer after diagnosis" the clock is not what "from" names.
    return at < 0 || at > 30 || /\bafter\b/i.test(phrases[0]) ? [] : [origin];
  });
  return hits.length === 1 ? hits[0] : undefined;
}

export function applyBackfillRules(d: PaperResultsV3): RuleFill[] {
  const fills: RuleFill[] = [];
  const reviewed = { analyses: new Set(d.inventory?.analyses), families: new Set(d.inventory?.families) };

  for (const [id, a] of Object.entries(d.analyses)) {
    if (reviewed.analyses.has(id) || a.timeOrigin || !a.endpoint) continue;
    const e = d.endpoints[a.endpoint];
    if (!e?.definition || (e.family !== "death" && e.family !== "event")) continue;
    const origin = originFromDefinition(e.definition);
    const measured = [e.label, a.population && d.populations[a.population]?.label, ...a.arms.map(k => d.groups[k]?.label)].join(" | ");
    if (!origin || LATER_SAMPLE.test(measured)) continue;
    a.timeOrigin = origin;
    fills.push({ pmid: d.pmid, target: "analysis", id, fields: ["timeOrigin"] });
  }
  // Read after the origins, so a clock from randomisation counts as the paper's own statement of its design.
  const randomised = Object.values(d.analyses).some(a => a.timeOrigin === "randomization" || a.selection === "randomized");

  // A result that states when its groups were formed speaks for its family.
  for (const [id, f] of Object.entries(d.subgroupFamilies)) {
    if (reviewed.families.has(id) || !FIXED_TRAITS.has(f.characteristic)) continue;
    // Outside a randomised study an age band is often age at the event being counted, and nothing was allocated.
    if (f.characteristic === "age" && !randomised) continue;
    if (f.timing.at !== "unknown" || f.timing.formedAt === "after-randomization" || f.timing.basis !== "unknown") continue;
    const words = [f.modifier, ...f.levels.map(l => l.definition)].join(" | ");
    if (LATER.test(words) || NOT_A_TRAIT.test(words)) continue;
    if (f.basis === "observed-outcome" || f.basis === "received-treatment") continue;
    const formed = randomised && f.timing.formedAt === "unknown";
    f.timing = { ...f.timing, at: "baseline-clinical", formedAt: formed ? "before-randomization" : f.timing.formedAt, basis: "inferred" };
    fills.push({ pmid: d.pmid, target: "subgroupFamily", id, fields: formed ? ["timing.at", "timing.formedAt"] : ["timing.at"] });
  }

  return fills;
}
