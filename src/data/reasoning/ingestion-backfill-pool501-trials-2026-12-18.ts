import batch from "../paper-results-fulltext-pool501-trials-2026-12-18.json";
import { definePool, DEFAULT_RULES, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const endometrial = {
  cancer: "advanced-recurrent-endometrial-cancer", phase: ["metastatic-first-line"],
  endometrialHistory: ["untreated", "adjuvant-6-to-under-12m", "adjuvant-at-least-12m"],
} as const;
const previous = { ...endometrial, endometrialHistory: ["adjuvant-6-to-under-12m", "adjuvant-at-least-12m"] } as const;
const leap = {
  slice: "gynae-endometrial-cervical", population: endometrial, intervention: ["lenvatinib", "pembrolizumab"],
  comparator: ["paclitaxel", "carboplatin"], comparatorKind: "active",
} as const;
const designs = {
  preserve: {
    slice: "metastatic-colorectal",
    population: { cancer: "colorectal", phase: ["metastatic-first-line"], mismatchRepair: ["proficient"], performanceStatus: ["0-1"] },
    intervention: ["trilaciclib", "folfoxiri", "bevacizumab"], comparator: ["folfoxiri", "bevacizumab"], comparatorKind: "active",
  },
  all: leap,
  pmmr: { ...leap, population: { ...endometrial, mismatchRepair: ["proficient"] } },
  dmmr: { ...leap, population: { ...endometrial, mismatchRepair: ["deficient"] } },
  prior: { ...leap, population: previous },
  priorPmmr: { ...leap, population: { ...previous, mismatchRepair: ["proficient"] } },
  aspen: {
    slice: "waldenstrom-treatment", population: { cancer: "waldenstrom" },
    intervention: [{ kind: "strategy", id: "zanubrutinib-or-ibrutinib" }], comparator: [], comparatorKind: "none",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "metastatic-colorectal": {
    cohorts: [
      { id: "p501-preserve", trial: "preserve-1", description: "All participants randomly assigned in PRESERVE 1", n: 326 },
      { id: "p501-preserve-mitt", trial: "preserve-1", description: "Modified intention-to-treat population after disruption in Ukraine", n: 296, containedIn: "p501-preserve" },
      { id: "p501-preserve-response", trial: "preserve-1", description: "Participants evaluable for response", n: 277, containedIn: "p501-preserve-mitt" },
      { id: "p501-preserve-responders", trial: "preserve-1", description: "Confirmed responders", containedIn: "p501-preserve-response" },
      { id: "p501-preserve-safety", trial: "preserve-1", description: "Participants who received study treatment", n: 319, containedIn: "p501-preserve", overlapsWith: ["p501-preserve-mitt"] },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "gynae-endometrial-cervical": {
    cohorts: [
      { id: "p501-leap-all", trial: "leap-001", description: "All participants randomly assigned in LEAP-001", n: 842 },
      { id: "p501-leap-pmmr", trial: "leap-001", description: "Proficient mismatch repair", n: 642, containedIn: "p501-leap-all" },
      { id: "p501-leap-dmmr", trial: "leap-001", description: "Deficient mismatch repair", n: 200, containedIn: "p501-leap-all" },
      { id: "p501-leap-prior-all", trial: "leap-001", description: "Prior neoadjuvant or adjuvant chemotherapy", n: 121, containedIn: "p501-leap-all" },
      { id: "p501-leap-prior-pmmr", trial: "leap-001", description: "Proficient mismatch repair and previous perioperative chemotherapy", n: 104, containedIn: ["p501-leap-pmmr", "p501-leap-prior-all"] },
      { id: "p501-leap-treated", trial: "leap-001", description: "Participants who started treatment", n: 831, containedIn: "p501-leap-all" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "waldenstrom-treatment": {
    cohorts: [
      { id: "p501-aspen-pn", trial: "aspen-wm", description: "ASPEN participants with disease-related nerve symptoms at entry", n: 49, overlapsWith: ["wm-aspen-mutated", "wm-aspen-second"] },
      { id: "p501-aspen-mutated", trial: "aspen-wm", description: "Neuropathy in the randomised cohort", n: 46, containedIn: ["p501-aspen-pn", "wm-aspen-mutated"] },
      { id: "p501-aspen-responders", trial: "aspen-wm", description: "Major responders with neuropathy in the randomised cohort", n: 37, containedIn: "p501-aspen-mutated" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const limits = {
  marrow: "The main analysis excluded some people enrolled in Ukraine. Better blood counts did not translate into better cancer control.",
  early: "The study stopped early and there were too few deaths to assess overall survival. The report does not specify the starting point for this clock.",
  response: "Only people whose tumour response could be assessed contributed to these rates.",
  treated: "These figures describe people who received treatment. A side effect during treatment can have another cause.",
  progression: "This later analysis was descriptive. The formal test took place earlier and did not establish superiority in the mismatch repair-proficient group.",
  survival: "The trial did not establish non-inferiority. The confidence interval includes both longer and shorter survival.",
  all: "The trial was sized for the mismatch repair-proficient group. The overall population includes those same people.",
  exploratory: "This exploratory subgroup was small. The analysis cannot establish that the treatments work differently across subgroups.",
  exposure: "Median treatment duration was longer with the combination. These are rates among treated participants without adjustment for time on treatment.",
  quality: "The groups were defined by symptom relief after starting treatment. They already differed at baseline, so the comparison cannot establish cause.",
};

const preserve = "In PRESERVE1 for untreated metastatic colorectal cancer, with trilaciclib versus placebo before FOLFOXIRI and bevacizumab, ";
const all = "In LEAP-001 for advanced or recurrent endometrial cancer, with first-line lenvatinib and pembrolizumab versus paclitaxel and carboplatin, ";
const proficient = "In LEAP-001 for advanced or recurrent endometrial cancer with proficient mismatch repair, with first-line lenvatinib and pembrolizumab versus paclitaxel and carboplatin, ";
const deficient = "In the LEAP-001 subgroup with advanced or recurrent endometrial cancer and deficient mismatch repair, with first-line lenvatinib and pembrolizumab versus paclitaxel and carboplatin, ";
const aspen = "In ASPEN participants with Waldenström macroglobulinaemia and nerve symptoms at entry who took zanubrutinib or ibrutinib, ";

// Actinic keratosis has no disease slice. Symptom resolution in ASPEN is distinct from persistent symptoms.
export const pool501 = definePool({
  pool: 501, results: batch, additions, designs, limits,
  rules: {
    kind: (r, c) => r.subgroup || c.limit === limits.progression || c.limit === limits.response || c.design.slice === "waldenstrom-treatment"
      ? "rate" : DEFAULT_RULES.kind(r, c),
    inference: (r, c) => c.design.slice === "waldenstrom-treatment" ? "observational-comparison" : DEFAULT_RULES.inference(r, c),
  },
  readings: [
    ["39579142-duration", "preserve", "adverse-event", "marrow", preserve + "severe neutropenia lasted a mean of 0.1 versus 1.3 days in the first four cycles among 149 versus 147 participants."],
    ["39579142-severe", "preserve", "adverse-event", "marrow", preserve + "severe neutropenia during induction affected 2 of 149 versus 29 of 147 people."],
    ["39579142-severe-rr", "preserve", "adverse-event", "marrow", preserve + "the adjusted risk ratio for severe neutropenia during induction was 0.07 (96% confidence interval 0.0 to 0.3)."],
    ["39579142-orr", "preserve", "objective-response", "response", preserve + "41.6% of 137 versus 57.1% of 140 evaluable participants had a confirmed tumour response."],
    ["39579142-pfs-hr", "preserve", "progression-free-survival", "early", preserve + "the hazard ratio for progression or death was 1.94 (95% confidence interval 1.34 to 2.79)."],
    ["39579142-pfs", "preserve", "progression-free-survival", "early", preserve + "median progression-free survival was 10.3 versus 13.1 months among 149 versus 147 participants."],
    ["39579142-any", "preserve", "adverse-event", "treated", preserve + "157 of 159 versus 159 of 160 treated participants had an adverse event."],
    ["39579142-severe-ae", "preserve", "adverse-event", "treated", preserve + "103 of 159 versus 117 of 160 treated participants had a grade 3 or 4 adverse event."],
    ["39579142-neuro-stop", "preserve", "treatment-discontinuation", "treated", preserve + "1 of 159 versus 3 of 160 treated participants stopped treatment because of nerve toxicity."],
    ["39579142-neuro", "preserve", "adverse-event", "treated", preserve + "grade 3 nerve toxicity affected 1 of 159 versus 2 of 160 treated participants."],
    ["39579142-related", "preserve", "adverse-event", "treated", preserve + "109 of 159 versus 103 of 160 treated participants had a treatment-related adverse event."],
    ["39579142-related-severe", "preserve", "adverse-event", "treated", preserve + "17.6% of 159 versus 17.5% of 160 treated participants had a grade 3 or 4 treatment-related adverse event."],
    ["39579142-serious", "preserve", "adverse-event", "treated", preserve + "47 of 159 versus 47 of 160 treated participants had a serious adverse event."],
    ["39579142-fatal", "preserve", "adverse-event", "treated", preserve + "8 of 159 versus 3 of 160 treated participants died following an adverse event."],
    ["39591551-pmmr-pfs-hr", "pmmr", "progression-free-survival", "progression", proficient + "the later descriptive analysis gave a hazard ratio for progression or death of 0.99 (95% confidence interval 0.82 to 1.21)."],
    ["39591551-pmmr-pfs", "pmmr", "progression-free-survival", "progression", proficient + "in the later descriptive analysis, median progression-free survival was 9.6 versus 10.2 months among 642 participants."],
    ["39591551-pmmr-os-hr", "pmmr", "overall-survival", "survival", proficient + "the hazard ratio for death was 1.02 (95% confidence interval 0.83 to 1.26) and the trial did not establish non-inferiority."],
    ["39591551-pmmr-os", "pmmr", "overall-survival", "survival", proficient + "median overall survival was 30.9 versus 29.4 months among 642 participants."],
    ["39591551-pmmr-orr", "pmmr", "objective-response", "all", proficient + "51% versus 55% had an objective response among 642 participants."],
    ["39591551-all-pfs-hr", "all", "progression-free-survival", "progression", all + "the later descriptive analysis gave a hazard ratio for progression or death of 0.91 (95% confidence interval 0.76 to 1.09)."],
    ["39591551-all-pfs", "all", "progression-free-survival", "progression", all + "in the later descriptive analysis, median progression-free survival was 12.5 versus 10.2 months among 842 participants."],
    ["39591551-all-os-hr", "all", "overall-survival", "all", all + "the hazard ratio for death was 0.93 (95% confidence interval 0.77 to 1.12)."],
    ["39591551-all-os", "all", "overall-survival", "all", all + "median overall survival was 37.7 versus 32.1 months among 842 participants."],
    ["39591551-all-orr", "all", "objective-response", "all", all + "56% versus 55% had an objective response among 842 participants."],
    ["39591551-dmmr-pfs-hr", "dmmr", "progression-free-survival", "exploratory", deficient + "the hazard ratio for progression or death was 0.61 (95% confidence interval 0.4 to 0.92)."],
    ["39591551-dmmr-os-hr", "dmmr", "overall-survival", "exploratory", deficient + "the hazard ratio for death was 0.57 (95% confidence interval 0.36 to 0.91)."],
    ["39591551-dmmr-orr", "dmmr", "objective-response", "exploratory", deficient + "72% of 100 versus 58% of 100 had an objective response."],
    ["39591551-prior-pmmr-pfs-hr", "priorPmmr", "progression-free-survival", "exploratory", proficient + "among people who previously had chemotherapy around surgery, the hazard ratio for progression or death was 0.6 (95% confidence interval 0.37 to 0.97)."],
    ["39591551-prior-pmmr-os-hr", "priorPmmr", "overall-survival", "exploratory", proficient + "among people who previously had chemotherapy around surgery, the hazard ratio for death was 0.67 (95% confidence interval 0.41 to 1.11)."],
    ["39591551-prior-pmmr-orr", "priorPmmr", "objective-response", "exploratory", proficient + "among people who previously had chemotherapy around surgery, 60% of 53 versus 43% of 51 had an objective response."],
    ["39591551-prior-all-pfs-hr", "prior", "progression-free-survival", "exploratory", all + "among people who previously had chemotherapy around surgery, the hazard ratio for progression or death was 0.52 (95% confidence interval 0.33 to 0.82)."],
    ["39591551-prior-all-os-hr", "prior", "overall-survival", "exploratory", all + "among people who previously had chemotherapy around surgery, the hazard ratio for death was 0.64 (95% confidence interval 0.4 to 1.03)."],
    ["39591551-prior-all-orr", "prior", "objective-response", "exploratory", all + "among people who previously had chemotherapy around surgery, 63% of 63 versus 43% of 58 had an objective response."],
    ["39591551-any", "all", "adverse-event", "exposure", all + "411 of 420 versus 398 of 411 treated participants had a treatment-related adverse event."],
    ["39591551-severe", "all", "adverse-event", "exposure", all + "321 of 420 versus 272 of 411 treated participants had a grade 3 or 4 treatment-related adverse event."],
    ["39591551-fatal", "all", "adverse-event", "exposure", all + "10 of 420 versus 2 of 411 treated participants died from a treatment-related adverse event."],
    ["39591551-serious", "all", "adverse-event", "exposure", all + "120 of 420 versus 45 of 411 treated participants had a serious treatment-related adverse event."],
    ["39591551-stop", "all", "treatment-discontinuation", "exposure", all + "165 of 420 versus 70 of 411 treated participants stopped at least one drug because of a treatment-related adverse event."],
    ["39591551-high", "all", "adverse-event", "exposure", all + "331 of 420 versus 274 of 411 treated participants had a treatment-related adverse event of grade 3 or higher."],
    ["39591551-stop-all", "all", "treatment-discontinuation", "exposure", all + "199 of 420 versus 80 of 411 treated participants stopped at least one drug because of an adverse event of any cause."],
    ["39591551-interest", "all", "adverse-event", "exposure", all + "67 of 420 versus 19 of 411 treated participants had a severe or worse event of special interest for pembrolizumab."],
    ["39591551-significant", "all", "adverse-event", "exposure", all + "272 of 420 versus 60 of 411 treated participants had a severe or worse event of clinical significance for lenvatinib."],
    ["39626287-qol-5", "aspen", "quality-of-life", "quality", aspen + "the final median global health and quality of life score was 75 among 35 people whose symptoms resolved and 54.2 among 14 whose symptoms persisted."],
  ],
});
