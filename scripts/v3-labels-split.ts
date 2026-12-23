/**
 * Deterministic census and gap-vs-miss split for Schema v3 endpoint codes and subgroup family characteristics.
 *
 *   npx tsx scripts/v3-labels-split.ts [--out report.json] [--dump-coded coded.json] [--sample-from before.json sample.json]
 *
 * Run on Modal (onco-modal-runner): loads all published papers from the materialized edition.
 */
import { readFileSync, writeFileSync } from "node:fs";
import {
  CANONICAL_ENDPOINT_TABLE,
  EXPANDED_GROUP_CHARACTERISTICS,
  classifyGroupCharacteristic,
  normaliseLabel,
  type CanonicalCode,
  type ExpandedGroupCharacteristic,
} from "../src/lib/canonical-endpoints";
import { convexEdition } from "../src/lib/convex-edition";
import { parseEndpoint } from "../src/lib/paper-result-v2-migrate";
import type { PaperResultsV3 } from "../src/lib/paper-result-v3";
import { paperResultsV3Reader } from "../src/lib/paper-results-v3";

const VALID_CODES = new Set<string>(CANONICAL_ENDPOINT_TABLE.map(r => r.code));
const VALID_CHARS = new Set<string>(EXPANDED_GROUP_CHARACTERISTICS.filter(c => c !== "other"));

export type EndpointBucket =
  | { bucket: "miss"; code: CanonicalCode; reason: string }
  | { bucket: "gap"; reason: string };

export type SubgroupBucket =
  | { bucket: "miss"; characteristic: Exclude<ExpandedGroupCharacteristic, "other">; reason: string }
  | { bucket: "gap"; reason: string };

const DATASET_RE = /\bmutated alleles in\b|\b(gnomad|exac|tcga)\b/;

/**
 * Deterministic bucketing of an uncovered endpoint into `miss` (an existing canonical code applies)
 * or `gap` (no applicable code exists in CANONICAL_ENDPOINT_TABLE, or the label is ambiguous/mixed).
 */
export function bucketUncoveredEndpoint(
  label: string,
  opts: { decision?: string; idFrom?: string; suggestedCode?: string },
): EndpointBucket {
  const norm = normaliseLabel(label);
  if (opts.decision === "unsure") return { bucket: "gap", reason: "reviewed-unsure" };
  if (parseEndpoint(label).mixed) return { bucket: "gap", reason: "mixed-multi-endpoint" };
  if (opts.suggestedCode && VALID_CODES.has(opts.suggestedCode)) {
    return { bucket: "miss", code: opts.suggestedCode as CanonicalCode, reason: "reviewed-none-with-v3-suggestion" };
  }

  // Clear misses against existing CANONICAL_ENDPOINT_TABLE codes (never inventing new codes).
  if (/\b(any[- ]grade|grade\s*[1-5](\s*(or|to|-|–)\s*[1-5]|\s*(or higher|or worse|\+))?)\b/.test(norm)) {
    if (/\b(adverse events?|aes?|toxicit(y|ies))\b/.test(norm)) {
      return { bucket: "miss", code: "adverse-events", reason: "graded-adverse-events" };
    }
    if (!/\b(survival|mortality|death|response|stage|gleason|histolog|cin|tumou?r|carcinoma|glioma|astrocytoma|sarcoma|lymphoma|biopsy|prostate cancer)\b/.test(norm)) {
      return { bucket: "miss", code: "adverse-event-term", reason: "single-named-adverse-event" };
    }
  }
  if (/^(treatment|drug)[- ]related\b/.test(norm) && !/\b(adverse events?|death|mortality|discontinu)\b/.test(norm)) {
    return { bucket: "miss", code: "adverse-event-term", reason: "single-named-adverse-event" };
  }
  if (/^(febrile )?(neutropenia|thrombocytopenia|ana?emia|leukopenia|lymphopenia|pneumonitis|diarrh(oe|e)a|nausea|fatigue|alopecia|neuropathy|stomatitis|mucositis|rash|hypertension|hepatotoxicity|colitis)\b/.test(norm) &&
    !/\b(score|scale|inventory|questionnaire|change|time to|baseline)\b/.test(norm)) {
    return { bucket: "miss", code: "adverse-event-term", reason: "single-named-adverse-event" };
  }
  if (/^(all[- ]cause )?(deaths?|mortality) (by|within|at) day (30|60|90)\b|^(30|60|90)[- ]day mortality\b|^early deaths?\b/.test(norm)) {
    return { bucket: "miss", code: "early-death", reason: "early-window-death" };
  }
  if (/^cumulative incidence of (relapse|recurrence)\b|^recurrent disease\b/.test(norm)) {
    return { bucket: "miss", code: "recurrence", reason: "relapse-or-recurrence-phrasing" };
  }
  if (/^(breast[- ]conserving surgery|mastectomy|underwent surgery|definitive surgery|receipt of (matched )?therapy)\b/.test(norm)) {
    return { bucket: "miss", code: "treatment-received", reason: "named-procedure-or-therapy-receipt" };
  }
  if (/^(at least one )?pregnanc(y|ies)\b/.test(norm)) {
    return { bucket: "miss", code: "pregnancy-rate", reason: "pregnancy-phrasing" };
  }

  // Gaps: no applicable code exists in CANONICAL_ENDPOINT_TABLE.
  if (/\b(free[- ]survival|free interval|survival|time to (next|second|symptomatic|initiation|deterioration|degradation|improvement|worsening|clinical))\b/.test(norm)) {
    return { bucket: "gap", reason: "non-canonical-survival-or-time-to-event" };
  }
  if (/\b(mutation|amplification|expression|methylation|fusion|deletion|copy number|variant|allele|biomarker|ctdna|mrd|dna|rna|mrna|protein|concentration|cmax|auc|clearance|half-life|pharmacokinetic|titer|antibody|cell count|infiltration|density|signature|sequencing|depth|chromothripsis|splicing|dn\/ds|immunogenicity|microbiome|abundance|positivity|status by)\b/.test(norm)) {
    return { bucket: "gap", reason: "molecular-biomarker-or-pk" };
  }
  if (/\b(quality of life|qol|qlq|fact|eq-5d|sf-36|epic|pedsql|skindex|functioning|symptom|pain|fatigue|nausea|vomiting|diarrh|constipation|insomnia|dyspn|appetite|anxiety|depression|distress|hot flash|sleep|body image|incontinence|erectile|erection|sexual|bowel|urinary|stool|pad|diaper|cosmetic|satisfaction)\b/.test(norm)) {
    return { bucket: "gap", reason: "non-canonical-pro-or-symptom" };
  }
  if (/\b(registry|registrations?|share of|attributed to|attributable|cost|spending|out-of-pocket|approval time|health care|healthcare|prescribers|self-medication|travel|aware|awareness|knowledge|screened|screening|triage|incidence|prevalence|mortality|deaths?|hpv|cin[1-3]|ain[1-3])\b/.test(norm)) {
    return { bucket: "gap", reason: "epidemiology-registry-burden-or-cost" };
  }
  if (/\b(histopatholog|biopsy|colposcopy|sensitivity|specificity|accuracy|concordance|agreement|diagnos|detection|imaging|radiotracer|avidity|prostatectomy specimen|stage|grade group|extent)\b/.test(norm)) {
    return { bucket: "gap", reason: "diagnostic-screening-or-pathology" };
  }
  if (/\b(surgery|resection|r0|hospital|length of stay|readmission|complication|thrombotic|infection|bleeding|cycle|doses? administered|dose modification|follow-up duration|not evaluable|response|progression|failure|control|regrowth)\b/.test(norm)) {
    return { bucket: "gap", reason: "non-canonical-clinical-care-or-outcome" };
  }
  if (/\b(age|sex|gender|race|ethnicity|bmi|body mass|underweight|overweight|obese|smoking|smoker|tobacco|alcohol|opium|marital|education|income|insurance|diabetes|hiv|history of|comorbid|baseline)\b/.test(norm)) {
    return { bucket: "gap", reason: "non-canonical-baseline-or-exposure" };
  }
  return { bucket: "gap", reason: "study-specific-no-canonical-code" };
}

/**
 * Deterministic bucketing of an uncovered subgroup family (`unknown` or `other`) into `miss`
 * (an existing characteristic in EXPANDED_GROUP_CHARACTERISTICS applies) or `gap` (no single
 * applicable characteristic exists, or the label is joint/ambiguous/uninformative).
 */
export function bucketUncoveredSubgroup(
  modifier: string,
  opts: { decision?: string },
): SubgroupBucket {
  const norm = normaliseLabel(modifier);
  if (opts.decision === "unsure") return { bucket: "gap", reason: "reviewed-unsure" };
  const reading = classifyGroupCharacteristic(modifier);
  if (reading.uninformative) return { bucket: "gap", reason: "uninformative-label" };
  if (DATASET_RE.test(norm)) return { bucket: "gap", reason: "dataset-or-reference-controls" };
  if (reading.matched.length > 1) return { bucket: "gap", reason: "joint-multi-characteristic" };

  // Clear misses against existing EXPANDED_GROUP_CHARACTERISTICS (excluding "other").
  if (/\barm\b|\bplacebo with\b|\bcombination arm\b|\bsequential arm\b|\banthracycline\b|\bcisplatin\b|\bpaclitaxel\b|\bcarboplatin\b|\bnivolumab\b|\bpembrolizumab\b|\bicotinib\b|\bmidostaurin\b|\btrastuzumab\b/.test(norm) &&
    !/\bstopped\b|\bdiscontinu/.test(norm)) {
    return { bucket: "miss", characteristic: "treatment-received", reason: "named-drug-or-arm" };
  }
  if (/\b(patients who died|died|stopped .* for (progression|toxicity)|early relapse|late relapse|responder|non-responder)\b/.test(norm)) {
    return { bucket: "miss", characteristic: "outcome", reason: "post-baseline-outcome-stratum" };
  }
  if (/\b(her2dx|glucose|insulin|leptin|homeostasis model assessment|actionable drivers?|pi3k pathway|pathway[- ](non-)?altered)\b/.test(norm)) {
    return { bucket: "miss", characteristic: "biomarker", reason: "unlisted-biomarker-or-lab" };
  }
  if (/\b(nodal status|sentinel node|measurable disease)\b/.test(norm)) {
    return { bucket: "miss", characteristic: "organ-site", reason: "anatomic-or-disease-site" };
  }

  // Gaps: ambiguous demonyms, follow-up/time windows, study cohorts/sample subsets, or other study-specific strata.
  if (/\b(japanese|chinese|korean|taiwanese|indian|british|french|german|italian|spanish|polish|dutch|swedish|norwegian|danish|finnish|russian|turkish|iranian|israeli|egyptian|nigerian|kenyan|mexican|brazilian|canadian|american|australian|european|arab|nordic|scandinavian)\b/.test(norm)) {
    return { bucket: "gap", reason: "ambiguous-demonym-or-nationality" };
  }
  if (/\b(time since|years since|months since|follow-up time|follow-up duration|duration of follow-up)\b/.test(norm)) {
    return { bucket: "gap", reason: "time-or-follow-up-window" };
  }
  if (/\b(cohort|stratum|strata|subgroup|subpopulation|population|samples?|specimens?|plasma|saliva|respondents?|volumetric|local diagnosis|intent-to-treat|itt|evaluable|safety|trial|study)\b/.test(norm)) {
    return { bucket: "gap", reason: "study-cohort-or-sample-subset" };
  }
  return { bucket: "gap", reason: "study-specific-no-applicable-characteristic" };
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleDeterministic<T>(items: readonly T[], seed: number): T[] {
  const arr = [...items];
  const rand = mulberry32(seed);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function inc(map: Record<string, number>, key: string) {
  map[key] = (map[key] ?? 0) + 1;
}

function sortCounts(map: Record<string, number>) {
  return Object.fromEntries(Object.entries(map).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])));
}

function endpointContext(doc: PaperResultsV3, epKey: string) {
  const ep = doc.endpoints[epKey];
  const analyses = Object.values(doc.analyses).filter(a => a.endpoint === epKey);
  const analysisKeys = new Set(Object.entries(doc.analyses).filter(([, a]) => a.endpoint === epKey).map(([k]) => k));
  const sampleResult = doc.results.find(r => r.analysis && analysisKeys.has(r.analysis));
  return {
    definition: ep.definition ?? null,
    decision: doc.decisions?.endpoints?.[ep.label]?.decision ?? null,
    analysesCount: analyses.length,
    sampleSourceText: sampleResult?.source?.text?.slice(0, 240) ?? null,
  };
}

function familyContext(doc: PaperResultsV3, famId: string) {
  const fam = doc.subgroupFamilies[famId];
  const analysis = fam.analysis ? doc.analyses[fam.analysis] : undefined;
  const endpointLabel = analysis?.endpoint ? doc.endpoints[analysis.endpoint]?.label ?? null : null;
  const levelKeys = new Set(fam.levels.map(l => l.key));
  const sampleResult = doc.results.find(r => r.family === famId || r.strata?.some(s => levelKeys.has(s)));
  return {
    endpointLabel,
    levels: fam.levels.map(l => l.definition).slice(0, 8),
    basis: fam.basis ?? null,
    selection: analysis?.selection ?? null,
    sampleSourceText: sampleResult?.source?.text?.slice(0, 240) ?? null,
  };
}

type CodedDump = {
  endpoints: Record<string, string>; // "pmid::epKey" -> "code:<c>" | "baseline:<c>" | "uncovered"
  families: Record<string, string>;  // "pmid::famId" -> characteristic
};

async function main() {
  const edition = convexEdition();
  if (!edition) throw new Error("Convex edition is unavailable");
  const cohorts = new Set<string>();
  for (const [, slice] of edition.graph.slices) {
    for (const c of (slice.cohorts ?? []) as { id?: string }[]) {
      if (c.id) cohorts.add(c.id);
    }
  }
  const reader = paperResultsV3Reader(cohorts);
  const all = reader.all();
  const pmids = Object.keys(all).sort();

  const epCounts = {
    papers: pmids.length,
    total: 0,
    coded: 0,
    codedByReview: 0,
    codedByLabel: 0,
    codedByRule: 0,
    baseline: 0,
    uncovered: 0,
    uncoveredMiss: 0,
    uncoveredGap: 0,
  };
  const sgCounts = {
    total: 0,
    coded: 0,
    unknown: 0,
    other: 0,
    uncovered: 0,
    uncoveredMiss: 0,
    uncoveredGap: 0,
  };

  const epMissByReason: Record<string, number> = {};
  const epMissByCode: Record<string, number> = {};
  const epGapByReason: Record<string, number> = {};
  const sgMissByReason: Record<string, number> = {};
  const sgMissByChar: Record<string, number> = {};
  const sgGapByReason: Record<string, number> = {};

  const dump: CodedDump = { endpoints: {}, families: {} };

  for (const pmid of pmids) {
    const doc = all[pmid];
    for (const [epKey, ep] of Object.entries(doc.endpoints)) {
      epCounts.total++;
      const stateKey = `${pmid}::${epKey}`;
      if (ep.code) {
        epCounts.coded++;
        if (ep.codeFrom === "review") epCounts.codedByReview++;
        else if (ep.codeFrom === "label") epCounts.codedByLabel++;
        else if (ep.codeFrom === "rule") epCounts.codedByRule++;
        dump.endpoints[stateKey] = `code:${ep.code}`;
      } else if (ep.baseline) {
        epCounts.baseline++;
        dump.endpoints[stateKey] = `baseline:${ep.baseline}`;
      } else {
        epCounts.uncovered++;
        dump.endpoints[stateKey] = "uncovered";
        const decision = doc.decisions?.endpoints?.[ep.label]?.decision;
        const b = bucketUncoveredEndpoint(ep.label, { decision, idFrom: ep.idFrom, suggestedCode: ep.suggestedCode });
        if (b.bucket === "miss") {
          if (!VALID_CODES.has(b.code)) throw new Error(`Invalid endpoint code in bucket: ${b.code}`);
          epCounts.uncoveredMiss++;
          inc(epMissByReason, b.reason);
          inc(epMissByCode, b.code);
        } else {
          epCounts.uncoveredGap++;
          inc(epGapByReason, b.reason);
        }
      }
    }

    for (const [famId, fam] of Object.entries(doc.subgroupFamilies)) {
      sgCounts.total++;
      const stateKey = `${pmid}::${famId}`;
      dump.families[stateKey] = fam.characteristic;
      if (fam.characteristic !== "unknown" && fam.characteristic !== "other") {
        sgCounts.coded++;
      } else {
        sgCounts.uncovered++;
        if (fam.characteristic === "unknown") sgCounts.unknown++;
        else sgCounts.other++;
        const decision = doc.decisions?.groups?.[fam.modifier]?.decision;
        const b = bucketUncoveredSubgroup(fam.modifier, { decision });
        if (b.bucket === "miss") {
          if (!VALID_CHARS.has(b.characteristic)) throw new Error(`Invalid characteristic in bucket: ${b.characteristic}`);
          sgCounts.uncoveredMiss++;
          inc(sgMissByReason, b.reason);
          inc(sgMissByChar, b.characteristic);
        } else {
          sgCounts.uncoveredGap++;
          inc(sgGapByReason, b.reason);
        }
      }
    }
  }

  if (epCounts.uncoveredMiss + epCounts.uncoveredGap !== epCounts.uncovered) {
    throw new Error("Endpoint miss + gap != uncovered");
  }
  if (sgCounts.uncoveredMiss + sgCounts.uncoveredGap !== sgCounts.uncovered) {
    throw new Error("Subgroup miss + gap != uncovered");
  }

  const report = {
    epCounts,
    sgCounts,
    problems: reader.problems().length,
    endpointsUncovered: {
      miss: { total: epCounts.uncoveredMiss, byReason: sortCounts(epMissByReason), byCode: sortCounts(epMissByCode) },
      gap: { total: epCounts.uncoveredGap, byReason: sortCounts(epGapByReason) },
    },
    subgroupsUncovered: {
      miss: { total: sgCounts.uncoveredMiss, byReason: sortCounts(sgMissByReason), byCharacteristic: sortCounts(sgMissByChar) },
      gap: { total: sgCounts.uncoveredGap, byReason: sortCounts(sgGapByReason) },
    },
  };

  console.log(JSON.stringify(report, null, 2));

  const outIdx = process.argv.indexOf("--out");
  if (outIdx > 0) writeFileSync(process.argv[outIdx + 1], JSON.stringify(report, null, 2));

  const dumpIdx = process.argv.indexOf("--dump-coded");
  if (dumpIdx > 0) writeFileSync(process.argv[dumpIdx + 1], JSON.stringify(dump));

  const sampleIdx = process.argv.indexOf("--sample-from");
  if (sampleIdx > 0) {
    const before: CodedDump = JSON.parse(readFileSync(process.argv[sampleIdx + 1], "utf8"));
    const sampleOut = process.argv[sampleIdx + 2];

    type NewlyCoded = {
      kind: "endpoint" | "endpoint-baseline" | "subgroupFamily";
      pmid: string;
      id: string;
      label: string;
      code: string;
      before: string;
      context: unknown;
    };

    const newlyCodedEndpoints: NewlyCoded[] = [];
    const newlyCodedBaselines: NewlyCoded[] = [];
    const newlyCodedFamilies: NewlyCoded[] = [];
    const changedFamilies: { pmid: string; label: string; before: string; after: string }[] = [];
    let epRegressions = 0;
    let sgRegressions = 0;

    for (const [key, afterVal] of Object.entries(dump.endpoints)) {
      const prevVal = before.endpoints[key];
      if (prevVal === "uncovered" && afterVal !== "uncovered") {
        const [pmid, epKey] = key.split("::");
        const doc = all[pmid];
        const ep = doc.endpoints[epKey];
        const isBaseline = afterVal.startsWith("baseline:");
        const item: NewlyCoded = {
          kind: isBaseline ? "endpoint-baseline" : "endpoint",
          pmid,
          id: epKey,
          label: ep.label,
          code: afterVal,
          before: prevVal,
          context: endpointContext(doc, epKey),
        };
        if (isBaseline) newlyCodedBaselines.push(item);
        else newlyCodedEndpoints.push(item);
      } else if (prevVal && prevVal !== "uncovered" && afterVal !== prevVal) {
        epRegressions++;
      }
    }

    for (const [key, afterVal] of Object.entries(dump.families)) {
      const prevVal = before.families[key];
      const wasUncovered = prevVal === "unknown" || prevVal === "other";
      const isCoded = afterVal !== "unknown" && afterVal !== "other";
      if (wasUncovered && isCoded) {
        const [pmid, famId] = key.split("::");
        const doc = all[pmid];
        const fam = doc.subgroupFamilies[famId];
        newlyCodedFamilies.push({
          kind: "subgroupFamily",
          pmid,
          id: famId,
          label: fam.modifier,
          code: afterVal,
          before: prevVal,
          context: familyContext(doc, famId),
        });
      } else if (prevVal && !wasUncovered && afterVal !== prevVal) {
        sgRegressions++;
        if (changedFamilies.length < 25) {
          const [pmid, famId] = key.split("::");
          changedFamilies.push({ pmid, label: all[pmid].subgroupFamilies[famId].modifier, before: prevVal, after: afterVal });
        }
      }
    }

    // Stratified deterministic random sample of 60 newly coded labels (seed 20261223):
    // Take up to 15 newly coded endpoints, up to 5 newly coded baselines, and fill the rest (to 60) from subgroup families.
    const epSample = shuffleDeterministic(newlyCodedEndpoints, 20261223).slice(0, Math.min(15, newlyCodedEndpoints.length));
    const baseSample = shuffleDeterministic(newlyCodedBaselines, 20261224).slice(0, Math.min(5, newlyCodedBaselines.length));
    const famNeed = 60 - epSample.length - baseSample.length;
    const famSample = shuffleDeterministic(newlyCodedFamilies, 20261225).slice(0, Math.min(famNeed, newlyCodedFamilies.length));
    const sample = [...epSample, ...baseSample, ...famSample];

    const payload = {
      seed: 20261223,
      generatedAt: new Date().toISOString(),
      totals: {
        newlyCodedEndpoints: newlyCodedEndpoints.length,
        newlyCodedBaselines: newlyCodedBaselines.length,
        newlyCodedFamilies: newlyCodedFamilies.length,
        totalNewlyCoded: newlyCodedEndpoints.length + newlyCodedBaselines.length + newlyCodedFamilies.length,
        epRegressions,
        sgRegressions,
      },
      sampleSize: sample.length,
      sample,
      changedFamiliesPreview: changedFamilies,
    };
    writeFileSync(sampleOut, JSON.stringify(payload, null, 2));
    console.log("Sample summary:", JSON.stringify(payload.totals));
  }
}

main();
