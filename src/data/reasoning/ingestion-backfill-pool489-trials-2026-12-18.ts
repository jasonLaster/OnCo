import batch from "../paper-results-fulltext-pool489-trials-2026-12-18.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const additions = {
  "aml-mds-treatment": {
    cohorts: [
      { id: "p489-e2906", trial: "e2906", n: 727, description: "E2906, all randomised older adults fit for intensive induction" },
      { id: "p489-e2906-remission", trial: "e2906", containedIn: "p489-e2906", description: "E2906 patients reaching remission or a morphologic leukaemia-free state" },
      { id: "p489-e2906-mrd", trial: "e2906", containedIn: "p489-e2906-remission", n: 161, description: "E2906 patients in remission with evaluable flow cytometry" },
      { id: "p489-ae-ind", trial: "e2906", containedIn: "p489-e2906", n: 716, description: "E2906 induction safety table" },
      { id: "p489-ae-con", trial: "e2906", containedIn: "p489-e2906-remission", n: 318, description: "E2906 consolidation safety table" },
    ], bindings: [], claims: [], defeaters: [],
  },
  "oesophageal-treatment": {
    cohorts: [{ id: "p489-ji", trial: "zjch-e-e", n: 298, description: "Ji and colleagues, all randomised patients aged 70 to 85 with oesophageal cancer in China" }],
    bindings: [], claims: [], defeaters: [],
  },
  "metastatic-prostate": {
    cohorts: [
      { id: "p489-arches-rpd", trial: "arches", containedIn: "arches-itt", n: 267, description: "ARCHES patients with centrally confirmed radiographic progression" },
      { id: "p489-arches-landmark", trial: "arches", containedIn: "arches-itt", description: "ARCHES nine-month survival landmark" },
      { id: "p489-prosper", trial: "prosper", n: 1401, description: "PROSPER randomised population with non-metastatic castration-resistant disease" },
      { id: "p489-prosper-rpd", trial: "prosper", containedIn: "p489-prosper", n: 411, description: "PROSPER patients with centrally confirmed radiographic progression" },
      { id: "p489-prosper-landmark", trial: "prosper", containedIn: "p489-prosper", description: "PROSPER enzalutamide group at the twelve-month landmark" },
      { id: "p489-prosper-control-landmark", trial: "prosper", containedIn: "p489-prosper", description: "PROSPER placebo group at the twelve-month landmark" },
      { id: "p489-prosper-early", trial: "prosper", containedIn: "p489-prosper", description: "PROSPER enzalutamide group at the eight-month landmark" },
      { id: "p489-pain", overlapsWith: ["p489-arches-rpd", "p489-prosper-rpd"], description: "Patients with progression and pain assessments in the two prostate trials" },
    ], bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const aml = {
  slice: "aml-mds-treatment", population: { cancer: "aml", amlSetting: ["newly-diagnosed"], treatmentFitness: ["fit"] },
  intervention: ["clofarabine"], comparator: ["daunorubicin", "cytarabine"], comparatorKind: "active",
} as const;
const landmark = {
  slice: "metastatic-prostate", population: { cancer: "prostate", prostateDiseaseState: ["nmcrpc"] },
  comparator: [{ kind: "observation", id: "no-radiographic-progression" }], comparatorKind: "observation",
} as const;
const designs = {
  aml,
  denovo: { ...aml, population: { ...aml.population, amlOrigin: ["de-novo"] } },
  consolidation: { ...aml, population: { cancer: "aml", amlSetting: ["first-remission"] }, comparator: ["cytarabine"] },
  mrd: {
    slice: "aml-mds-treatment", population: { cancer: "aml", amlSetting: ["first-remission"] },
    intervention: [{ kind: "observation", id: "mrd-negative" }], comparator: [{ kind: "observation", id: "mrd-positive" }], comparatorKind: "observation",
  },
  ji: {
    slice: "oesophageal-treatment", population: { cancer: "esophageal", performanceStatus: ["0-1"], clinicalStage: ["I", "II", "III", "IV"] },
    intervention: ["tegafur-gimeracil-oteracil", { kind: "radiotherapy", id: "oesophageal-radiotherapy", qualifier: "54 Gy" }],
    comparator: [{ kind: "radiotherapy", id: "oesophageal-radiotherapy", qualifier: "60 Gy" }], comparatorKind: "active",
  },
  rise: { ...landmark, intervention: [{ kind: "observation", id: "radiographic-progression-with-psa-rise" }] },
  stable: { ...landmark, intervention: [{ kind: "observation", id: "radiographic-progression-without-psa-rise" }] },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  aml: "Recruitment stopped early and some patients switched treatment. The weighted analysis accounted for the later maintenance study. The trial enrolled older adults fit for intensive treatment.",
  adjusted: "These secondary models adjusted for other risk factors. Their intervals cross no effect and the paper does not give the fitted sample sizes.",
  age: "The Results give P = .05 for this subgroup. Figure 3A gives P = .01 for weighted Cox regression. The paper does not explain the difference.",
  origin: "The Results give P = .05 for this subgroup. Figure 3B gives P = .003 for weighted Cox regression. The paper does not explain the difference.",
  subgroup: "These subgroup estimates are less precise. A difference in statistical significance between groups does not establish a difference in treatment effect.",
  induction: "The protocol counted deaths from the first dose. Ten participants never started induction and the paper gives no separate denominator for this outcome.",
  safety: "The safety analysis covers patients assessed in that treatment phase. Only some patients reached consolidation.",
  remission: "Only patients who responded entered this analysis. The groups may differ after induction, and the paper does not give the exact analysis count.",
  mrd: "Remission samples were optional. Residual disease was measured after treatment and other differences could explain some of the association.",
  ji: "The long-term analysis was unplanned. The combined group received a lower radiation dose. Nearly all participants had squamous cell cancer and all were well enough for daily activities.",
  recurrence: "The authors accounted for competing risks. This unplanned follow-up cannot isolate the effect of the drug from the change in radiation dose.",
  landmark: "This post hoc comparison groups people by scan and blood test results during treatment. The estimate depends on when the groups were defined and cannot establish a treatment effect.",
};
const a = "In E2906, older adults with newly diagnosed acute myeloid leukaemia assigned to clofarabine versus daunorubicin and cytarabine";
const j = "In Ji and colleagues’ trial of older adults with oesophageal cancer, S-1 with radiotherapy versus radiotherapy alone";
const m = "Among 161 E2906 patients tested in remission after treatment for acute myeloid leukaemia, those with undetectable versus detectable residual disease";
const pr = "In PROSPER, among people taking enzalutamide for non-metastatic castration-resistant prostate cancer, progression on scans";

export const pool489 = definePool({
  pool: 489, prefix: "p489-", results: batch, additions, designs, limits,
  rules: {
    kind: (r, c) => c.design.comparatorKind === "observation" ? "prognosis"
      : r.endpointType === "safety" ? "safety"
      : r.subgroup || r.timeOrigin === "first-response" ? "rate" : "effect",
    inference: (r, c) => c.design.comparatorKind === "observation" ? "prognostic-association" : r.endpointType === "safety" ? "rate-description" : r.timeOrigin === "first-response" ? "observational-comparison" : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
  },
  readings: [
    ["aml-os", "aml", "overall-survival", "aml", `${a} had shorter survival in the primary weighted analysis (hazard ratio 1.22, 95% CI 1.10 to 1.47).`],
    ["aml-median", "aml", "overall-survival", "aml", `${a} had median survival of 10.4 versus 12.4 months among 727 participants.`],
    ["aml-os-1", "aml", "overall-survival", "aml", `${a} had estimated one-year survival of 44.7% versus 51.4% among 727 participants.`],
    ["aml-os-2", "aml", "overall-survival", "aml", `${a} had estimated two-year survival of 21.9% versus 33.5% among 727 participants.`],
    ["aml-os-5", "aml", "overall-survival", "aml", `${a} had estimated five-year survival of 11.9% versus 16.1% among 727 participants.`],
    ["aml-os-adjusted", "aml", "overall-survival", "adjusted", `${a} had an adjusted hazard ratio for death of 1.11 (95% CI 0.92 to 1.35).`],
    ["aml-os-hct", "aml", "overall-survival", "adjusted", `${a} had a hazard ratio for death of 1.077 (95% CI 0.901 to 1.288) after adjustment including transplantation.`],
    ["aml-os-denovo", "denovo", "overall-survival", "origin", `${a} had a hazard ratio for death of 1.27 (95% CI 1.0 to 1.6) in the de novo subgroup.`],
    ["aml-os-age", "aml", "overall-survival", "age", `${a} had a hazard ratio for death of 1.27 (95% CI 1.0 to 1.63) in the subgroup aged 60 to 69.`],
    ["aml-os-int", "aml", "overall-survival", "subgroup", `${a} had a hazard ratio for death of 1.4 (95% CI 1.1 to 1.8) in the intermediate cytogenetic risk group.`],
    ["aml-cr", "aml", "complete-response", "aml", `${a} had complete remission in 165 of 364 versus 162 of 363 cases.`],
    ["aml-im", "aml", "early-death", "induction", `${a} had the same reported mortality of 8.5% within 30 days of the first dose in both groups.`],
    ["aml-ae-ind", "aml", "adverse-event", "safety", "In E2906 for newly diagnosed acute myeloid leukaemia, grade 4 to 5 non-haematological toxicity during induction affected 18% of 360 receiving clofarabine versus 27% of 356 receiving daunorubicin and cytarabine."],
    ["aml-ae-con", "consolidation", "adverse-event", "safety", "In E2906 for acute myeloid leukaemia in remission, grade 4 to 5 non-haematological toxicity during consolidation affected 7% of 148 receiving clofarabine versus 21% of 170 receiving high-dose cytarabine."],
    ["aml-dfs-adjusted", "aml", "disease-free-survival", "remission", `${a} had an adjusted hazard ratio for relapse or death after response of 1.178 (95% CI 0.876 to 1.583).`],
    ["aml-mrd-os-5", "mrd", "overall-survival", "mrd", `${m} had estimated five-year survival of 48.8% versus 12.2% from remission.`],
    ["aml-mrd-dfs-5", "mrd", "disease-free-survival", "mrd", `${m} had estimated five-year disease-free survival of 36.5% versus 10.1% from remission.`],
    ["ji-os", "ji", "overall-survival", "ji", `${j} was associated with a hazard ratio for death of 0.69 (95% CI 0.53 to 0.90).`],
    ["ji-os-median", "ji", "overall-survival", "ji", `${j} gave median survival of 24.7 versus 15.1 months among 298 participants.`],
    ["ji-os-5", "ji", "overall-survival", "ji", `${j} gave estimated five-year survival of 33.5% versus 24.4% among 298 participants.`],
    ["ji-os-8", "ji", "overall-survival", "ji", `${j} gave estimated eight-year survival of 26.2% versus 16.1% among 298 participants.`],
    ["ji-os-adjusted", "ji", "overall-survival", "ji", `${j} had an adjusted hazard ratio for death of 0.68 (95% CI 0.52 to 0.88).`],
    ["ji-pfs", "ji", "progression-free-survival", "ji", `${j} had a hazard ratio for progression or death of 0.69 (95% CI 0.54 to 0.90).`],
    ["ji-pfs-median", "ji", "progression-free-survival", "ji", `${j} gave median progression-free survival of 18.7 versus 9.2 months among 298 participants.`],
    ["ji-pfs-5", "ji", "progression-free-survival", "ji", `${j} gave estimated five-year progression-free survival of 30.5% versus 23.4% among 298 participants.`],
    ["ji-pfs-8", "ji", "progression-free-survival", "ji", `${j} gave estimated eight-year progression-free survival of 23.9% versus 15.3% among 298 participants.`],
    ["ji-pfs-adjusted", "ji", "progression-free-survival", "ji", `${j} had an adjusted hazard ratio for progression or death of 0.69 (95% CI 0.53 to 0.90).`],
    ["ji-lower", "ji", "overall-survival", "subgroup", `${j} had a hazard ratio for death of 1.13 (95% CI 0.49 to 2.62) for lower thoracic tumours.`],
    ["ji-css", "ji", "disease-specific-survival", "ji", `${j} had a hazard ratio for cancer-specific survival of 0.64 (95% CI 0.48 to 0.85).`],
    ["ji-css-median", "ji", "disease-specific-survival", "ji", `${j} gave median cancer-specific survival of 33.7 versus 17.1 months among 298 participants.`],
    ["ji-ec", "ji", "disease-specific-survival", "recurrence", `${j} had a competing-risk hazard ratio for death from oesophageal cancer of 0.67 (95% CI 0.50 to 0.89).`],
    ["ji-ec-8", "ji", "disease-specific-survival", "ji", `${j} had an estimated eight-year risk of death from that cancer of 58.5% versus 72.9% among 298 participants.`],
    ["ji-local", "ji", "locoregional-recurrence", "recurrence", `${j} had a hazard ratio for isolated locoregional recurrence of 0.52 (95% CI 0.36 to 0.75).`],
    ["ji-distant", "ji", "distant-metastasis", "recurrence", `${j} had a hazard ratio for isolated distant spread of 1.00 (95% CI 0.57 to 1.73).`],
    ["ji-tox", "ji", "adverse-event", "ji", `${j} resulted in 3 treatment-related deaths among 149 patients versus 4 among 149.`],
    ["prosper-os-rise", "rise", "overall-survival", "landmark", `${pr} with a PSA rise versus no progression on scans was associated with a hazard ratio for death of 2.72 (95% CI 1.78 to 4.15).`],
    ["prosper-os-stable", "stable", "overall-survival", "landmark", `${pr} without a PSA rise versus no progression on scans was associated with a hazard ratio for death of 1.79 (95% CI 0.77 to 4.19).`],
  ],
});
