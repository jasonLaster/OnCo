import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { EntityInput } from "@/lib/schema";
import batch from "../paper-results-fulltext-pool143-floor-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { HIGH_VOLUME, LOW_VOLUME, MHSPC, PSMA_AFTER_TAXANE } from "./metastatic-prostate/situations";
import { MAINTENANCE } from "./pancreatic-first/situations";

// SHA-256 of the NCBI PMC efetch JATS manuscripts before parsing.
// PMC4562797 d7b8fdb62be4b64af435eadd90374ee495da10fece285912635a9c8ef2a62d4d
// PMC6810605 3382ca48fc6aed0b808f1bbd1eef1466c800bc721bfd126df5150d8d558fbe13
// PMC8446332 d74bfeeaedc9996a31363fce7337b45901c1c6540ad08f6d49f0846c69c580a4
// PMC9844551 cbf09af723fb9ea524b64dc9bfebbdab013594bce60617174e6ef043755aaf6e

// Both manuscripts report the primary randomised comparison. The subsequent
// volume and quality-of-life reports are secondary analyses of these trials.
// Preserve the link to PSMAfore, which VISION discusses as an ongoing study
// of earlier treatment (PMC8446332, Discussion), outside the trials it reports.
export function registerPool143Reports(inputs: readonly EntityInput[]) {
  for (const paper of inputs) {
    if (paper.kind !== "paper") continue;
    if (paper.pmid === "35179323" && paper.trials?.includes("arasens")) paper.studyRole ??= "primary-report";
    if (paper.pmid !== "34161051" || !paper.trials?.includes("vision")) continue;
    paper.studyRole ??= "primary-report";
    if (!paper.trials.includes("psmafore")) continue;
    paper.trials = paper.trials.filter(id => id !== "psmafore");
    paper.related = [...new Set([...(paper.related ?? []), "psmafore"])];
    paper.relatedTrials = [...(paper.relatedTrials ?? []), {
      trialId: "psmafore", registration: "NCT04689828", relation: "contextual-comparison",
      note: "VISION required prior taxane treatment. Its discussion cites PSMAfore as an ongoing trial in patients who had not received a taxane.",
    }];
  }
}

// Registry definitions confirm the randomisation clocks for skeletal events
// (VISION NCT03511664 and ARASENS NCT02799602) and POLO survival (NCT02184195).
const primary = "panc-polo-pfs-hr";
const later: Record<string, string> = {
  "p143-po-os-hr": "panc-polo-os-hr",
  "p143-po-os-median": "panc-polo-os-median",
};

export function supplementPool143(byPmid: Record<string, unknown[]>) {
  type Prior = { id?: string; kind: string; cohort?: string; estimate?: number; supersedes?: string };
  for (const [pmid, records] of Object.entries(batch)) {
    const rows = byPmid[pmid] as Prior[];
    for (const r of records) {
      // Keep POLO's original binding, claim and limitation. The full text adds the test and endpoint definition.
      if (r.id === primary) {
        const prior = rows.filter(x => x.id === primary && x.kind === r.kind && x.cohort === r.cohort);
        if (prior.length !== 1 || !("estimate" in r) || prior[0].estimate !== r.estimate) throw new Error("Check POLO primary result");
        Object.assign(prior[0], r);
        continue;
      }
      rows.push(r);
      if (later[r.id]) {
        const final = (byPmid["35834777"] as Prior[]).filter(x => x.id === later[r.id] && x.kind === r.kind && x.cohort === r.cohort);
        if (final.length !== 1 || final[0].supersedes) throw new Error("Check POLO survival update " + r.id);
        final[0].supersedes = r.id;
      }
    }
  }
}

const additions: Record<string, SliceAddition> = {
  "metastatic-prostate": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p143-ch-treated", trial: "chaarted", containedIn: "chaarted-itt", n: 390, description: "CHAARTED participants who received the docetaxel regimen and had follow-up data in Table 3." },
      { id: "p143-vi-treated", trial: "vision", containedIn: "vision-itt", description: "VISION safety analysis by treatment received, with 529 patients on lutetium plus standard care and 205 on standard care alone." },
      { id: "p143-ar-full", trial: "arasens", containedIn: "arasens-itt", n: 1305, description: "ARASENS full analysis set reported in Results, with 651 assigned darolutamide and 654 assigned placebo." },
      { id: "p143-ar-treated", trial: "arasens", containedIn: "arasens-itt", n: 1302, description: "ARASENS safety analysis by treatment received, with 652 on darolutamide and 650 on placebo." },
    ],
  },
  "pancreatic-first": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p143-po-measurable", trial: "polo", containedIn: "panc-polo", description: "POLO participants with measurable disease at baseline, 78 assigned olaparib and 52 assigned placebo." },
      { id: "p143-po-treated", trial: "polo", containedIn: "panc-polo", n: 151, description: "POLO participants who received at least one dose of olaparib or placebo." },
    ],
  },
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen"> & {
  slice: string;
  population: Situation;
};
const prostate = "metastatic-prostate";
const ch: Design = { slice: prostate, population: MHSPC, intervention: ["docetaxel"], comparatorKind: "active" };
const designs = {
  ch,
  high: { ...ch, population: HIGH_VOLUME },
  low: { ...ch, population: LOW_VOLUME, regimen: "docetaxel-for-low-volume-metastatic-disease" },
  treated: { ...ch, comparatorKind: "none" },
  po: { slice: "pancreatic-first", population: MAINTENANCE, intervention: ["olaparib"], comparatorKind: "placebo" },
  vi: { slice: prostate, population: PSMA_AFTER_TAXANE, intervention: ["pluvicto"], comparatorKind: "active", regimen: "lu-psma-plus-standard-care-vs-standard-care" },
  ar: { slice: prostate, population: MHSPC, intervention: ["darolutamide", "docetaxel"], comparator: ["docetaxel"], comparatorKind: "placebo" },
} satisfies Record<string, Design>;

const volume = "The high-volume group overlaps the overall trial population. The early medians cannot establish a difference in treatment effect by disease volume. Longer follow-up is available.";
const progression = "The trial counted worsening bone symptoms, imaging progression or clinical deterioration. More frequent visits during chemotherapy could have affected detection.";
const fever = "The trial did not routinely record adverse events with hormone therapy alone. These counts cannot measure the excess risk from docetaxel.";
const interim = "The interim survival analysis was immature. Its interval included both benefit and harm. The later analysis follows the same patients and replaces these early estimates.";
const poSafety = "Only patients who started trial treatment contributed. Patients generally took olaparib for longer than placebo, which gave more time to record events.";
const subset = "After many patients in the control group withdrew, sites received extra training. The later enrolment group overlaps the full trial. Similar estimates cannot establish that withdrawal had no effect.";
const bone = "This secondary outcome counts death as well as symptomatic skeletal events. The analysis included only patients randomised after sites received extra training.";
const viSafety = "The safety analysis grouped patients by treatment received. Some patients assigned lutetium received only standard care. Treatment duration differed between groups.";
const arSafety = "Both groups received hormone therapy and docetaxel. The safety analysis followed treatment received and exposure was longer with darolutamide. The counts cannot isolate the cause of an event.";
const os = "overall-survival";
const ae = "adverse-event";
const readings: [string, keyof typeof designs, Endpoint, string, string][] = [
  ["ch-os", "ch", os, "In the initial CHAARTED report, median survival was 57.6 months with docetaxel plus hormone therapy and 44 months with hormone therapy alone.", "The monitoring committee released the results early. Later analyses followed the same patients for longer."],
  ["ch-deaths", "ch", "prostate-cancer-mortality", "CHAARTED recorded 85 prostate cancer deaths with added docetaxel and 114 with hormone therapy alone.", "These counts omit deaths from other causes and do not account for differences in observation time."],
  ["ch-high", "high", os, "In the early high-volume analysis, median survival was 49.2 months with added docetaxel and 32.2 months with hormone therapy alone.", volume],
  ["ch-low", "low", os, "In the early low-volume analysis, neither group had reached median survival.", "Follow-up was too short to estimate either median. This does not establish equal survival."],
  ["ch-volume", "ch", os, "The authors described a more apparent survival benefit in the high-volume subgroup than in the trial overall.", volume],
  ["ch-progression", "ch", "clinical-progression", "Median time to clinical progression was 33 months with added docetaxel and 19.8 months with hormone therapy alone.", progression],
  ["ch-progression-hr", "ch", "clinical-progression", "The hazard ratio for clinical progression was 0.61 with added docetaxel versus hormone therapy alone.", progression],
  ["ch-fever-3", "treated", ae, "Among participants treated with docetaxel, 15 (3.8%) had grade 3 febrile neutropenia.", fever],
  ["ch-fever-4", "treated", ae, "Among participants treated with docetaxel, 9 (2.3%) had grade 4 febrile neutropenia.", fever],

  ["po-investigator", "po", "progression-free-survival", "In POLO, the investigators’ assessment gave a hazard ratio of 0.51 for progression or death with maintenance olaparib versus placebo.", "This sensitivity analysis used the same patients as the primary central review. It provides no independent replication."],
  ["po-subgroups", "po", "progression-free-survival", "POLO found no clear difference in the progression-free survival benefit between people whose cancer responded to platinum and those with stable disease.", "The text gives no interaction estimate. Similar findings in these groups cannot establish the same benefit or extend to disease that progressed on platinum."],
  ["po-os-hr", "po", os, "At POLO’s interim analysis the hazard ratio for death was 0.91 with olaparib versus placebo. Neither the interim nor the later analysis established a survival advantage.", interim],
  ["po-os-median", "po", os, "POLO initially estimated median survival at 18.9 months with olaparib and 18.1 months with placebo. Longer follow-up revised these estimates.", interim],
  ["po-response", "po", "objective-response", "Among POLO participants with measurable disease, central review found responses in 18 of 78 with olaparib and 6 of 52 with placebo.", "This secondary analysis excludes people without measurable disease. The interval for the odds ratio includes no difference."],
  ["po-serious", "po", ae, "Serious adverse events occurred in 24% taking olaparib and 15% taking placebo.", poSafety],
  ["po-stop", "po", "treatment-discontinuation", "Adverse events led 5% taking olaparib and 2% taking placebo to stop trial treatment.", poSafety],

  ["vi-os", "vi", os, "In VISION, median survival was 15.3 months with lutetium plus standard care and 11.3 months with standard care alone.", "Standard care excluded chemotherapy. The comparison cannot establish how lutetium performs against a specific chemotherapy drug."],
  ["vi-consistency", "vi", os, "VISION investigators described similar survival effects in the full trial and the subset enrolled after extra site training.", subset],
  ["vi-subset", "vi", os, "Among the 581 participants enrolled after extra site training, the hazard ratio for death with added lutetium was 0.63.", subset],
  ["vi-rpfs", "vi", "radiographic-progression-free-survival", "In VISION’s imaging analysis, median time to progression or death was 8.7 months with added lutetium and 3.4 months with standard care alone.", subset],
  ["vi-skeletal-median", "vi", "event-free-survival", "Median time to a first symptomatic skeletal event or death was 11.5 months with added lutetium and 6.8 months with standard care alone.", bone],
  ["vi-skeletal-hr", "vi", "event-free-survival", "The hazard ratio for a first symptomatic skeletal event or death was 0.50 with added lutetium versus standard care alone.", bone],
  ["vi-anaemia", "vi", ae, "Grade 3 or higher anaemia occurred in 12.9% with lutetium plus standard care and 4.9% with standard care alone.", viSafety],
  ["vi-platelets", "vi", ae, "Grade 3 or higher thrombocytopenia occurred in 7.9% with lutetium plus standard care and 1% with standard care alone.", viSafety],
  ["vi-fatigue", "vi", ae, "Grade 3 or higher fatigue occurred in 5.9% with lutetium plus standard care and 1.5% with standard care alone.", viSafety],

  ["ar-os", "ar", os, "In ARASENS, estimated survival at four years was 62.7% with darolutamide and 50.4% with placebo, both with hormone therapy and docetaxel.", "Participants had good performance status. The trial provides limited information for people with recurrent or node-only metastases."],
  ["ar-deaths", "ar", os, "At the primary ARASENS analysis, 229 patients assigned darolutamide and 304 assigned placebo had died.", "These are counts at the analysis cutoff. They do not estimate survival at a fixed time."],
  ["ar-subgroups", "ar", os, "ARASENS investigators described a favourable survival effect of darolutamide in most prespecified subgroups.", "The intervals were not adjusted for multiple comparisons. This summary cannot determine the benefit for each subgroup."],
  ["ar-skeletal", "ar", "event-free-survival", "For symptomatic skeletal event-free survival, the hazard ratio was 0.61 with darolutamide versus placebo on top of hormone therapy and docetaxel.", "This secondary endpoint differs from time to a first symptomatic skeletal event. It cannot quantify the risk of a fracture alone."],
  ["ar-serious", "ar", ae, "Serious adverse events occurred in 44.8% with darolutamide and 42.3% with placebo.", arSafety],
  ["ar-stop", "ar", "treatment-discontinuation", "Adverse events led 13.5% to stop darolutamide and 10.6% to stop placebo.", arSafety],
  ["ar-fatal", "ar", ae, "Deaths due to adverse events occurred in 4.1% with darolutamide and 4% with placebo.", arSafety],
  ["ar-docetaxel", "ar", "treatment-received", "In ARASENS, 571 of 652 patients receiving darolutamide and 556 of 650 receiving placebo completed six cycles of docetaxel.", "Completion depended on events after treatment started. Comparing people who completed chemotherapy cannot establish its survival effect."],
];

const results = new Map(Object.values(batch).flat().map(r => [r.id, r] as const));
results.delete(primary);
for (const [key, route, endpoint, statement, limit] of readings) {
  const result = "p143-" + key;
  const r = results.get(result);
  if (!r) throw new Error("Missing or repeated Pool 143 result " + result);
  results.delete(result);
  const { slice, population, comparatorKind, ...contrast }: Design = designs[route];
  const extra = additions[slice];
  const single = r.groupBasis === "single-group";
  const treated = r.groupBasis === "received-treatment";
  const descriptive = r.kind === "event-count" || r.kind === "observed-proportion";
  const inference = single ? "single-arm" : treated ? "observational-comparison" : descriptive ? "rate-description"
    : "subgroup" in r ? "randomized-subgroup" : "randomized-comparison";
  const evidence: ClaimInput["evidence"] = [{ result, direction: "supports", inference }];
  if (later[result]) {
    const imprecision: Record<string, string> = r.kind === "relative-effect" ? { imprecise: "The survival interval includes both benefit and harm." } : {};
    evidence[0].applicability = { immature: interim, superseded: interim, ...imprecision };
    evidence.push({
      result: later[result], direction: "supports", inference, applicability: imprecision,
      overlapNote: "The final POLO analysis updates survival in these same participants.",
    });
  }
  const id = result + "-claim";
  extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });
  extra.claims.push({
    id, situation: population, statement, ...contrast, outcome: { endpoint, timeOrigin: "timeOrigin" in r && r.timeOrigin === "randomization" ? "randomization" : undefined },
    kind: r.endpointType === "safety" ? "safety" : treated || descriptive ? "rate" : "effect", evidence,
  });
  extra.defeaters.push({
    id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
    kind: "undercutting", status: single ? "open" : "residual",
    statement: single ? "This analysis has no control group. " + limit : limit,
  });
}
if (results.size) throw new Error("Unwired Pool 143 results: " + [...results.keys()].join(", "));

export function appendPool143(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
