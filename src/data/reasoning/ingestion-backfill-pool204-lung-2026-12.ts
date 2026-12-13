import batch from "../paper-results-fulltext-pool204-lung-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { definePool, type PoolDesign, type PoolReading } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC3563263 dc63a5146742ee069c10968ffb1bfb371b0c4e593851b345ff44fd1eff4a34f9
// PMC6764876 eb3fb24c0b5f74ec56eeed11534333904e621ac591ac4f8a1667bad23f9b2947

// BMS-936559 has no drug record. Identify the specific antibody within the blockade strategy.
const blockade = {
  intervention: [{ kind: "strategy" as const, id: "pd-l1-blockade", qualifier: "BMS-936559" }],
  regimen: "bms-936559", comparatorKind: "none" as const,
};
const lung: PoolDesign = { ...blockade, slice: "metastatic-nsclc", population: { cancer: "nsclc" } };
const designs = {
  lung,
  sq: { ...lung, population: { cancer: "nsclc", nsclcHistology: ["squamous"] } },
  nsq: { ...lung, population: { cancer: "nsclc", nsclcHistology: ["non-squamous"] } },
  mel: { ...blockade, slice: "melanoma-io", population: { cancer: "melanoma" } },
  rcc: { ...blockade, slice: "rcc-treatment", population: { cancer: "rcc" } },
  ov: { ...blockade, slice: "ovarian-recurrent", population: { cancer: "ovarian" } },
  pal: {
    slice: "metastatic-nsclc", intervention: ["palbociclib"], comparatorKind: "none",
    population: { cancer: "nsclc", clinicalStage: ["IV"], nsclcHistology: ["squamous"], phase: ["metastatic-later-line"] },
  },
} satisfies Record<string, PoolDesign>;

const limits = {
  response: "The early dose study counted only patients whose response could be evaluated. Tumour shrinkage cannot tell us whether people lived longer.",
  landmark: "This estimate combines doses in a small group with evaluable disease. It counts both progression and death as events.",
  renal: "This estimate comes from a small group at one dose. It counts both progression and death as events.",
  histology: "These patients are included in the lung cancer total. The study did not test whether treatment worked differently by tumour type.",
  stopped: "The study stopped enrolment at its interim review. Both responses occurred in people with CCND1 amplification, which cannot establish that this marker predicts response.",
  marker: "This small subgroup belongs to the overall trial population. The study cannot show whether extra copies of CCND1 predict benefit from palbociclib.",
  survival: "Only patients with selected cell cycle gene amplifications entered this study. The report does not specify when the survival clock started.",
  harms: "These patients had selected cell cycle gene amplifications. The table counts each patient by the highest grade of treatment-related side effect.",
  stop: "This count concerns patients with selected cell cycle gene amplifications. It does not identify which side effects caused them to stop.",
};

// Keep pooled safety on the paper. No single cancer describes all the patients treated.
// Stable disease, disease control and duration among responders are distinct from objective response.
const readings: PoolReading<keyof typeof designs, keyof typeof limits>[] = [
  ["bms-mel-orr", "mel", "objective-response", "response", "With BMS-936559, 9 of 52 people with previously treated advanced melanoma had a confirmed response."],
  ["bms-mel-pfs", "mel", "progression-free-survival", "landmark", "At 24 weeks, an estimated 42% of people with previously treated advanced melanoma were alive without progression on BMS-936559."],
  ["bms-lung-orr", "lung", "objective-response", "response", "With BMS-936559, 5 of 49 people with previously treated advanced non-small-cell lung cancer had a confirmed response."],
  ["bms-lung-pfs", "lung", "progression-free-survival", "landmark", "At 24 weeks, an estimated 31% of people with previously treated advanced non-small-cell lung cancer were alive without progression on BMS-936559."],
  ["bms-sq-orr", "sq", "objective-response", "histology", "With BMS-936559, 1 of 13 people with previously treated advanced squamous lung cancer had a confirmed response."],
  ["bms-sq-pfs", "sq", "progression-free-survival", "histology", "At 24 weeks, an estimated 43% of people with previously treated advanced squamous lung cancer were alive without progression on BMS-936559."],
  ["bms-nsq-orr", "nsq", "objective-response", "histology", "With BMS-936559, 4 of 36 people with previously treated advanced nonsquamous lung cancer had a confirmed response."],
  ["bms-nsq-pfs", "nsq", "progression-free-survival", "histology", "At 24 weeks, an estimated 26% of people with previously treated advanced nonsquamous lung cancer were alive without progression on BMS-936559."],
  ["bms-ov-orr", "ov", "objective-response", "response", "With BMS-936559, 1 of 17 people with previously treated advanced ovarian cancer had a confirmed response."],
  ["bms-ov-pfs", "ov", "progression-free-survival", "landmark", "At 24 weeks, an estimated 22% of people with previously treated advanced ovarian cancer were alive without progression on BMS-936559."],
  ["bms-rcc-orr", "rcc", "objective-response", "response", "With BMS-936559, 2 of 17 people with previously treated advanced kidney cancer had a confirmed response."],
  ["bms-rcc-pfs", "rcc", "progression-free-survival", "renal", "At 24 weeks, an estimated 53% of people with previously treated advanced kidney cancer were alive without progression on BMS-936559."],
  ["pal-orr", "pal", "objective-response", "stopped", "In the Lung-MAP study of previously treated squamous lung cancer with selected gene amplifications, 2 of 32 people on palbociclib had a confirmed partial response."],
  ["pal-ccnd1", "pal", "objective-response", "marker", "In Lung-MAP, both partial responses to palbociclib occurred among the 26 people whose tumours had extra copies of CCND1."],
  ["pal-pfs", "pal", "progression-free-survival", "survival", "In the Lung-MAP palbociclib group, median survival without progression was 1.7 months."],
  ["pal-os", "pal", "overall-survival", "survival", "In the Lung-MAP palbociclib group, median overall survival was 7.1 months."],
  ["pal-os-1y", "pal", "overall-survival", "survival", "Estimated survival at one year was 37.5% in the Lung-MAP palbociclib group."],
  ["pal-os-2y", "pal", "overall-survival", "survival", "Estimated survival at two years was 12.1% in the Lung-MAP palbociclib group."],
  ["pal-stop", "pal", "treatment-discontinuation", "stop", "In Lung-MAP, 3 of 32 people stopped palbociclib because of side effects."],
  ["pal-grade-3", "pal", "adverse-event", "harms", "In Lung-MAP, the most severe side effect attributed to palbociclib was grade 3 for 13 of 32 people."],
  ["pal-grade-4", "pal", "adverse-event", "harms", "In Lung-MAP, the most severe side effect attributed to palbociclib was grade 4 for 5 of 32 people."],
  ["pal-grade-5", "pal", "adverse-event", "harms", "In Lung-MAP, investigators attributed no deaths to palbociclib among the 32 patients assessed."],
];

const additions: Record<string, SliceAddition> = {
  "metastatic-nsclc": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p204-bms-treated", n: 207, description: "All patients treated with BMS-936559 across eight advanced cancers and all doses." },
    { id: "p204-bms-evaluable", n: 160, containedIn: "p204-bms-treated", description: "Patients who started BMS-936559 by the efficacy cutoff and could be evaluated for response." },
    { id: "p204-bms-lung", n: 49, containedIn: "p204-bms-evaluable", description: "Evaluable non-small-cell lung cancer across doses." },
    { id: "p204-bms-sq", n: 13, containedIn: "p204-bms-lung", description: "Squamous lung cancer." },
    { id: "p204-bms-nsq", n: 36, containedIn: "p204-bms-lung", description: "Nonsquamous lung cancer." },
    { id: "p204-bms-lung-responders", n: 5, containedIn: "p204-bms-lung", description: "Lung cancer patients with a confirmed response." },
    { id: "p204-pal-ccnd1", trial: "lung-map", n: 26, containedIn: "p204-pal", description: "Patients with CCND1 amplification in the palbociclib analysis." },
    { id: "p204-pal-enrolled", trial: "lung-map", n: 37, description: "Patients enrolled to palbociclib in S1400C, including a patient who re-registered after docetaxel." },
    { id: "p204-pal", trial: "lung-map", n: 32, containedIn: "p204-pal-enrolled", description: "Eligible patients treated with palbociclib for previously treated stage IV squamous lung cancer with CDK4 or CCND1, CCND2 or CCND3 amplification." },
  ] },
  "melanoma-io": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p204-bms-mel", n: 52, containedIn: "p204-bms-evaluable", description: "Evaluable melanoma across doses." },
    { id: "p204-bms-mel-responders", n: 9, containedIn: "p204-bms-mel", description: "Melanoma patients with a confirmed response." },
  ] },
  "rcc-treatment": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p204-bms-rcc", n: 17, containedIn: "p204-bms-evaluable", description: "Evaluable renal-cell cancer." },
  ] },
  "ovarian-recurrent": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p204-bms-ov", n: 17, containedIn: "p204-bms-evaluable", description: "Evaluable ovarian cancer." },
  ] },
};

export const pool204 = definePool({
  pool: 204, prefix: "p204-", results: batch, additions, designs, limits, readings,
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: () => "single-arm",
    uncontrolled: { when: () => true, note: "The analysis had no control group. " },
  },
});
