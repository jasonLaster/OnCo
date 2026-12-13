import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool155-breast-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { cleo } from "./metastatic-her2/bindings";
import { firstClear } from "./metastatic-her2/situations";
import { advanced } from "./metastatic-hrpos/situations";

// NCBI PMC efetch JATS before parsing (SHA-256). Registry outcome definitions and the CAPItello-291 analysis plan (SAP_001.pdf)
// give the randomisation clocks for the corresponding trials.
// PMC13647293 NCT02364557 dc927c7db01b09045cf08e42ec4f38b2129983ed0d68f8d0f37bf2135e8472d6
// PMC11335038 NCT04305496 cccc80916f7080de72d9e0770dd547efb9b2969e48af23355c8a9e70e6892a8e
// PMC10561652 NCT03734029 29318b8ccb01062559d0de1223b9866d986c36c6c3dcf1eb9881c83e9622990b
// PMC4076842  NCT00567190 7cb9724c4452cceded1b981167c76ec20dfb01106684b3331b860aabc2f37d56

const additions: Record<string, SliceAddition> = {
  "metastatic-hrpos": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p155-cap-unaltered", trial: "capitello-291", containedIn: "mhrpos-capi", n: 313, description: "Sequencing confirmed no qualifying alteration in PIK3CA, AKT1 or PTEN." },
      { id: "p155-cap-safety", trial: "capitello-291", containedIn: "mhrpos-capi", description: "Patients who started treatment, 355 with capivasertib and 350 with placebo." },
    ],
  },
  "metastatic-tnbc": { bindings: [], claims: [], defeaters: [], cohorts: [] },
  "metastatic-her2": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p155-cleo-prior", trial: "cleopatra", containedIn: "mher2-cleo", n: 88, description: "Prior trastuzumab before or after surgery." },
      { id: "p155-cleo-safety", trial: "cleopatra", containedIn: "mher2-cleo", description: "CLEOPATRA safety population at the second interim survival analysis." },
    ],
  },
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen"> & {
  slice: string;
  population: Situation;
};
const cap: Design = {
  slice: "metastatic-hrpos", population: advanced, intervention: ["capivasertib", "fulvestrant"],
  comparatorKind: "placebo", comparator: ["fulvestrant"],
  regimen: "Capivasertib or placebo with fulvestrant after an aromatase inhibitor",
};
const low: Situation = { cancer: "breast-cancer", her2LowStatus: ["her2-low"] };
const db: Design = {
  slice: "metastatic-hrpos", population: low, intervention: ["trastuzumab-deruxtecan"],
  comparatorKind: "active", comparator: [{ kind: "strategy", id: "physician-choice-chemotherapy" }],
  regimen: "Trastuzumab deruxtecan versus physician’s choice of chemotherapy after previous chemotherapy",
};
const designs = {
  cap,
  altered: { ...cap, population: { ...advanced, pi3kAktPten: ["pik3ca-mutated", "akt1-or-pten-without-pik3ca"] } },
  unaltered: { ...cap, population: { ...advanced, pi3kAktPten: ["unaltered"] } },
  db,
  positive: { ...db, population: { ...low, receptorStatus: ["hr-positive-her2-negative"] } },
  negative: { ...db, slice: "metastatic-tnbc", population: { ...low, receptorStatus: ["triple-negative"] } },
  cleo: { ...cleo, slice: "metastatic-her2", population: firstClear, comparatorKind: "placebo" },
} satisfies Record<string, Design>;

const limits = {
  decision: "The confidence interval includes benefit and harm. The trial stopped before phase III and excluded people with brain metastases.",
  medians: "The median describes one point on each curve. It cannot establish harm from ablation or answer whether local treatment relieves symptoms.",
  extended: "This unplanned follow-up used the same participants. The interval includes no effect and the later analysis cannot change the original decision to stop.",
  survival: "The trial stopped before the planned survival comparison. The interval includes benefit and harm. The abstract reports a different estimate from the extended analysis.",
  cells: "Only a subset provided evaluable blood samples. The interaction was exploratory and the study did not validate a rule for selecting patients for ablation.",
  toxicity: "Only eligible participants who began protocol treatment contributed. These counts exclude other grades and cannot establish a difference in late toxicity.",
  cap: "The overall comparison included tumours with and without pathway alterations and some with unknown status. It cannot establish the benefit in any one of those groups.",
  reread: "Central reviewers reassessed progression in the same participants. This analysis supports the investigator assessment but adds no independent patients.",
  capMedian: "The medians describe groups and cannot predict an individual gain or establish longer overall survival.",
  capEarly: "The trial assessed possible harm at this early analysis. Too few deaths had occurred to establish a survival advantage.",
  altered: "This prespecified population was part of the overall trial. The medians do not test whether benefit differs by alteration status.",
  alteredOs: "The early survival interval includes no effect. This subgroup comparison cannot establish a survival advantage or a difference by alteration status.",
  unaltered: "The exploratory comparison excluded unknown sequencing results. Its interval includes no effect and it cannot establish that absence of an alteration rules out benefit.",
  capSafety: "These descriptive rates cover patients who started treatment. Exposure lasted longer with capivasertib and both groups received fulvestrant.",
  dbPrimary: "The log-rank test compares the full progression curves. The primary comparison only covered hormone receptor-positive disease.",
  dbAll: "Most participants had hormone receptor-positive disease. The overall comparison cannot establish the size of the effect in the smaller hormone receptor-negative group.",
  dbOs: "The interim test crossed the stopping boundary. Follow-up was still short for estimating long-term survival and the estimate covers both hormone receptor groups.",
  response: "Central review measured tumour shrinkage. A response does not show how long it lasts or how long the patient will live.",
  negative: "The hormone receptor-negative cohort was small and exploratory. The wide interval leaves the effect size uncertain and this comparison does not test for interaction.",
  negativeOs: "Few patients contributed to the exploratory hormone receptor-negative comparison at this interim analysis. It cannot establish a survival difference between receptor groups.",
  dbSafety: "Safety included patients who started treatment. Exposure was longer with trastuzumab deruxtecan and the control group received several different drugs.",
  confirm: "The interim test crossed the planned boundary. It tested the survival curves and did not determine the final median or the size of the long-term benefit.",
  early: "At this interim analysis the median could not yet be estimated with pertuzumab. Later follow-up of the same patients provides longer-term estimates.",
  landmark: "The landmark was beyond the median follow-up. The trial tested the full survival curves and did not test a separate difference at this time.",
  investigator: "The investigators assessed progression for this descriptive update. Independent review supplied the original primary endpoint in the same participants.",
  prior: "Few patients had received trastuzumab before metastatic treatment. The exploratory interval includes benefit and harm and does not establish an interaction.",
  cleoSafety: "These rates include treatment with docetaxel. The pertuzumab arm had longer overall treatment exposure and both arms also received trastuzumab.",
};

const pfs = "progression-free-survival";
const os = "overall-survival";
const ae = "adverse-event";
const stop = "treatment-discontinuation";

// The protocol decision and subsequent exploratory follow-up answer different
// questions. The latter cannot replace the prespecified phase II stopping test.
// The existing CLEOPATRA survival hazard ratio already belongs to a cut chain.
// Add the confirmatory test and absolute estimates without duplicating that ratio.
const readings: [string, keyof typeof designs, Endpoint, keyof typeof limits, string][] = [
  ["p155-cap-pfs", "cap", pfs, "cap", "Adding capivasertib to fulvestrant lowered the hazard of progression or death versus placebo in the overall population (hazard ratio 0.60)."],
  ["p155-cap-central", "cap", pfs, "reread", "Blinded central review gave a hazard ratio for progression or death of 0.61 with capivasertib versus placebo in the overall population."],
  ["p155-cap-median", "cap", pfs, "capMedian", "Median progression-free survival was 7.2 months with capivasertib and 3.6 months with placebo, both with fulvestrant."],
  ["p155-cap-os", "cap", os, "capEarly", "At the first survival assessment the hazard ratio for death with capivasertib versus placebo was 0.74."],
  ["p155-cap-altered-central", "altered", pfs, "reread", "In the AKT pathway-altered group, blinded central review gave a hazard ratio for progression or death of 0.51 with capivasertib versus placebo."],
  ["p155-cap-altered", "altered", pfs, "altered", "With an AKT pathway alteration, median progression-free survival was 7.3 months with capivasertib and 3.1 months with placebo, both with fulvestrant."],
  ["p155-cap-altered-os", "altered", os, "alteredOs", "In the AKT pathway-altered group the early hazard ratio for death with capivasertib versus placebo was 0.69."],
  ["p155-cap-unaltered", "unaltered", pfs, "unaltered", "Among patients with confirmed pathway-unaltered tumours, the hazard ratio for progression or death with capivasertib versus placebo was 0.79."],
  ["p155-cap-rash", "cap", ae, "capSafety", "Grade 3 or higher rash occurred in 12.1% with capivasertib and 0.3% with placebo."],
  ["p155-cap-diarrhoea", "cap", ae, "capSafety", "Grade 3 or higher diarrhoea occurred in 9.3% with capivasertib and 0.3% with placebo."],
  ["p155-cap-glucose", "cap", ae, "capSafety", "Grade 3 or higher hyperglycaemia occurred in 2.3% with capivasertib and 0.3% with placebo."],
  ["p155-cap-stop", "cap", stop, "capSafety", "Adverse events led to discontinuation in 13% with capivasertib and 2.3% with placebo."],

  ["p155-db-primary", "positive", pfs, "dbPrimary", "In hormone receptor-positive disease, median progression-free survival by central review was 10.1 months with trastuzumab deruxtecan and 5.4 months with chemotherapy."],
  ["p155-db-pfs", "db", pfs, "dbAll", "Across both hormone receptor groups, the hazard ratio for progression or death by central review was 0.50 with trastuzumab deruxtecan versus chemotherapy."],
  ["p155-db-os", "db", os, "dbOs", "Across both hormone receptor groups, the interim hazard ratio for death was 0.64 with trastuzumab deruxtecan versus chemotherapy."],
  ["p155-db-response", "db", "objective-response", "response", "Central review confirmed a response in 52.3% with trastuzumab deruxtecan and 16.3% with chemotherapy."],
  ["p155-db-negative-pfs", "negative", pfs, "negative", "In hormone receptor-negative disease, the hazard ratio for progression or death by central review was 0.46 with trastuzumab deruxtecan versus chemotherapy."],
  ["p155-db-negative-os", "negative", os, "negativeOs", "In hormone receptor-negative disease, the interim hazard ratio for death was 0.48 with trastuzumab deruxtecan versus chemotherapy."],
  ["p155-db-severe", "db", ae, "dbSafety", "At the primary analysis, grade 3 or higher adverse events occurred in 52.6% with trastuzumab deruxtecan and 67.4% with chemotherapy."],
  ["p155-db-neut", "db", ae, "dbSafety", "Grade 3 or higher neutropenia occurred in 13.7% with trastuzumab deruxtecan and 40.7% with chemotherapy."],
  ["p155-db-stop", "db", stop, "dbSafety", "At the primary analysis, adverse events accompanied treatment discontinuation in 16.2% with trastuzumab deruxtecan and 8.1% with chemotherapy."],

  ["p155-cleo-test", "cleo", os, "confirm", "The second interim survival test crossed the prespecified stopping boundary in favour of adding pertuzumab to trastuzumab and docetaxel (P = 0.0008)."],
  ["p155-cleo-os", "cleo", os, "early", "At the second interim analysis median overall survival had not been reached with pertuzumab and was 37.6 months with placebo, both with trastuzumab and docetaxel."],
  ["p155-cleo-3y", "cleo", os, "landmark", "At the second interim analysis estimated survival at 3 years was 65.8% with pertuzumab and 50.4% with placebo."],
  ["p155-cleo-pfs", "cleo", pfs, "investigator", "The updated investigator assessment gave a hazard ratio for progression or death of 0.69 with pertuzumab versus placebo."],
  ["p155-cleo-prior", "cleo", os, "prior", "Among patients who had received trastuzumab before or after surgery, the exploratory hazard ratio for death was 0.68 with pertuzumab versus placebo."],
  ["p155-cleo-neut", "cleo", ae, "cleoSafety", "Grade 3 or higher neutropenia occurred in 49% with pertuzumab and 46% with placebo."],
  ["p155-cleo-febrile", "cleo", ae, "cleoSafety", "Grade 3 or higher febrile neutropenia occurred in 13.7% with pertuzumab and 7.6% with placebo."],
  ["p155-cleo-diarrhoea", "cleo", ae, "cleoSafety", "Grade 3 or higher diarrhoea occurred in 9.1% with pertuzumab and 5.1% with placebo."],
];

const results = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && "endpointType" in r ? [[r.id, r] as const] : []));

for (const [result, route, endpoint, limitation, statement] of readings) {
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 155 result " + result);
  const { slice, population, comparatorKind, ...contrast }: Design = designs[route];
  const extra = additions[slice];
  const id = result + "-claim";
  const limit = limits[limitation];
  const safety = r.endpointType === "safety";
  const applicability: Record<string, string> = {};
  if (r.maturity?.final === false || r.analysis === "interim") applicability.immature = limit;
  if (r.analysis === "exploratory") applicability.analysis = limit;
  if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
  if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }
  extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });
  extra.claims.push({
    id, situation: population, statement, ...contrast, outcome: { endpoint, timeOrigin: r.timeOrigin },
    kind: safety ? "safety" : "effect",
    evidence: [{
      result, direction: "supports", applicability,
      inference: safety ? "rate-description" : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
    }],
  });
  extra.defeaters.push({
    id: id + "-limit", target: { claim: id }, basis: { result },
    kind: "undercutting", status: "residual", statement: limit,
  });
}

export function appendPool155(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
