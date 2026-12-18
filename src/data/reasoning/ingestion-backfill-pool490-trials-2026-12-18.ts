import batch from "../paper-results-fulltext-pool490-trials-2026-12-18.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const ovarian = {
  cancer: "ovarian", clinicalStage: ["III", "IV"], firstLineBevacizumab: ["given"],
  platinumResponse: ["complete-or-partial", "no-evidence-of-disease"],
} as const;
const maintenance = {
  slice: "ovarian-maintenance", population: ovarian, intervention: ["olaparib", "bevacizumab"],
  comparator: ["bevacizumab"], comparatorKind: "active", regimen: "First-line maintenance with olaparib or placebo alongside bevacizumab",
} as const;
const designs = {
  lung: {
    slice: "metastatic-nsclc",
    population: { cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-first-line"], driverAlteration: ["egfr-sensitizing"],
      cnsMetastasisStatus: ["stable-treated", "active-untreated", "leptomeningeal"] },
    intervention: [{ kind: "strategy", id: "first-line-rezivertinib" }], comparator: ["gefitinib"], comparatorKind: "active",
    regimen: "First-line rezivertinib versus gefitinib in people with stable, asymptomatic central nervous system metastases",
  },
  aml: {
    slice: "aml-mds-treatment", population: { cancer: "aml", amlSetting: ["newly-diagnosed"], flt3Status: ["itd-positive"] },
    intervention: ["quizartinib", "cytarabine-7-3"], comparator: ["cytarabine-7-3"], comparatorKind: "active",
    regimen: "Quizartinib or placebo alongside induction chemotherapy and then continued into maintenance among those who reached it",
  },
  cooling: {
    slice: "breast-survivorship",
    population: { cancer: "breast-cancer", clinicalStage: ["I", "II", "III"], phase: ["neoadjuvant", "adjuvant-after-primary-surgery"] },
    intervention: [{ kind: "procedure", id: "chemical-cooling-cap" }], comparator: [{ kind: "procedure", id: "machine-scalp-cooling" }],
    comparatorKind: "active", regimen: "Cooling during anthracycline then taxane chemotherapy",
  },
  maintenance,
  positive: { ...maintenance, population: { ...ovarian, hrdStatus: ["hrd-positive"] } },
  negative: { ...maintenance, population: { ...ovarian, hrdStatus: ["hrd-negative"] } },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "metastatic-nsclc": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p490-rez-all", trial: "rezor", description: "REZOR, all randomised participants", n: 369 },
    { id: "p490-rez", trial: "rezor", description: "Central nervous system metastases at baseline", n: 159, containedIn: "p490-rez-all" },
    { id: "p490-rez-none", trial: "rezor", description: "No central nervous system metastases at baseline", n: 210, containedIn: "p490-rez-all" },
    { id: "p490-rez-meas", trial: "rezor", description: "Measurable central nervous system lesions at baseline", n: 25, containedIn: "p490-rez" },
  ] },
  "aml-mds-treatment": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p490-q", trial: "quantum-first", description: "QuANTUM-First maintenance recipients", n: 208, containedIn: "aml-quantum-first" },
    { id: "p490-q-cr", description: "Complete remission by the end of induction", n: 166, containedIn: "p490-q" },
    { id: "p490-q-hct", description: "Allogeneic transplant before maintenance", n: 119, containedIn: "p490-q" },
    { id: "p490-q-no", description: "No allogeneic transplant before maintenance", n: 89, containedIn: "p490-q" },
    { id: "p490-q-young", description: "Under 60 years", n: 127, containedIn: "p490-q" },
    { id: "p490-q-older", description: "Aged 60 years or older", n: 81, containedIn: "p490-q" },
    { id: "p490-q-tested", description: "Tested for residual disease before maintenance", n: 170, containedIn: "p490-q" },
    { id: "p490-q-neg", description: "Undetectable residual disease before maintenance", n: 137, containedIn: "p490-q-tested" },
    { id: "p490-q-pos", description: "Detectable residual disease before maintenance", n: 33, containedIn: "p490-q-tested" },
    { id: "p490-q-no-neg", description: "Undetectable residual disease without prior transplant", containedIn: ["p490-q-neg", "p490-q-no"] },
    { id: "p490-q-crc-neg", description: "Composite complete remission with undetectable residual disease", n: 134, containedIn: "p490-q-neg" },
    { id: "p490-q-crc-pos", description: "Composite complete remission with detectable residual disease", n: 29, containedIn: "p490-q-pos" },
  ] },
  "breast-survivorship": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p490-hair", trial: "nct03711877", description: "COHAIR randomised women", n: 152 },
    { id: "p490-hair-main", description: "Hair loss analysis excluding six women after randomisation", n: 146, containedIn: "p490-hair" },
    { id: "p490-hair-pp", description: "Women who completed observation", n: 117, containedIn: "p490-hair-main" },
  ] },
  "ovarian-maintenance": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p490-pa", trial: "paola-1", description: "PAOLA-1 with baseline and follow-up questionnaire scores", n: 770, containedIn: "paola-itt" },
    { id: "p490-pa-pos", description: "Questionnaire respondents with homologous recombination deficiency", n: 376, containedIn: "p490-pa" },
    { id: "p490-pa-neg", description: "Questionnaire respondents without homologous recombination deficiency", n: 260, containedIn: "p490-pa" },
    { id: "p490-pa-progress", description: "Questionnaires available after progression", n: 103, containedIn: "p490-pa" },
  ] },
} as const satisfies SliceAdditions;

const limits = {
  lung: "This analysis concerns stable, asymptomatic metastases in the central nervous system. Follow-up differed between arms. The trial enrolled people in China.",
  small: "The subgroup with measurable lesions sits inside the broader group with central nervous system metastases. Its small size leaves the comparison uncertain.",
  selected: "People entered maintenance after earlier treatment. Different proportions reached it in each arm and researchers did not randomise them again. The exploratory comparison cannot isolate the effect of maintenance.",
  hair: "The trial recruited fewer women than planned. The main analysis excluded six women after randomisation and counted later withdrawals as failures. The table omits arm denominators.",
  survival: "The study enrolled fewer people than planned. Follow-up was shorter than the time point shown for many women. The paper does not give the number in this analysis.",
  symptoms: "The study reports episodes per cycle. The same woman could report a headache during several cycles. The table gives no severity grades.",
  completed: "This comparison includes women who completed observation. More women completed it with the chemical cap. Selection may have affected the comparison.",
  global: "The analysis required questionnaires before and after starting treatment. Average differences varied over time and can hide individual symptoms.",
  outcome: "The outcome includes death. It also counts worsening without a subsequent clinically meaningful improvement. People needed baseline and follow-up questionnaires.",
  subgroup: "Researchers examined this subgroup after the trial was under way. The result cannot establish whether DNA repair status changes the treatment effect.",
};

export const pool490 = definePool({
  pool: 490, prefix: "p490-", results: batch, additions, designs, limits,
  rules: {
    kind: r => r.endpointType === "safety" ? "safety"
      : r.subgroup || r.analysisSet === "per-protocol" ? "rate" : "effect",
    inference: (r, c) => r.endpointType === "safety" ? "rate-description"
      : c.design.slice === "aml-mds-treatment" || r.analysisSet === "per-protocol" ? "observational-comparison"
      : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
  },
  readings: [
    ["rez-pfs", "lung", "progression-free-survival", "lung", "In REZOR, among people with untreated EGFR-mutated lung cancer and central nervous system metastases, the hazard ratio for progression there or death with rezivertinib versus gefitinib was 0.58 (95% confidence interval 0.34 to 0.99)."],
    ["rez-median", "lung", "progression-free-survival", "lung", "In REZOR, among people with untreated EGFR-mutated lung cancer and central nervous system metastases, median time to progression there or death was 24.9 months with rezivertinib and 15.2 months with gefitinib."],
    ["rez-6", "lung", "progression-free-survival", "lung", "In REZOR, among people with untreated EGFR-mutated lung cancer and central nervous system metastases, an estimated 88.9% with rezivertinib and 77.4% with gefitinib were alive without progression there at 6 months."],
    ["rez-12", "lung", "progression-free-survival", "lung", "In REZOR, among people with untreated EGFR-mutated lung cancer and central nervous system metastases, an estimated 71.7% with rezivertinib and 60.3% with gefitinib were alive without progression there at 12 months."],
    ["rez-18", "lung", "progression-free-survival", "lung", "In REZOR, among people with untreated EGFR-mutated lung cancer and central nervous system metastases, an estimated 60.4% with rezivertinib and 41.3% with gefitinib were alive without progression there at 18 months."],
    ["rez-orr", "lung", "objective-response", "lung", "In REZOR, central nervous system metastases from untreated EGFR-mutated lung cancer responded in 31 of 81 people on rezivertinib and 20 of 78 on gefitinib."],
    ["rez-meas-orr", "lung", "objective-response", "small", "In REZOR, measurable central nervous system metastases from untreated EGFR-mutated lung cancer responded in 10 of 12 people on rezivertinib and 10 of 13 on gefitinib."],
    ["rez-severe", "lung", "adverse-event", "lung", "In REZOR, among people with EGFR-mutated lung cancer and central nervous system metastases, 39 of 81 on rezivertinib and 29 of 78 on gefitinib had adverse events of grade 3 or worse."],
    ["rez-stop-related", "lung", "treatment-discontinuation", "lung", "In REZOR, among people with EGFR-mutated lung cancer and central nervous system metastases, 5 of 81 stopped rezivertinib and 1 of 78 stopped gefitinib because of treatment-related adverse events."],
    ["q-os", "aml", "overall-survival", "selected", "In QuANTUM-First, among people with newly diagnosed FLT3-ITD-positive acute myeloid leukaemia who reached maintenance, the hazard ratio for death from randomisation with quizartinib versus placebo was 0.683 (95% confidence interval 0.395 to 1.183)."],
    ["q-efs", "aml", "event-free-survival", "selected", "In QuANTUM-First, among people with newly diagnosed FLT3-ITD-positive acute myeloid leukaemia who reached maintenance, the event-free survival hazard ratio with quizartinib versus placebo was 0.951 (95% confidence interval 0.658 to 1.375)."],
    ["q-severe", "aml", "adverse-event", "selected", "In QuANTUM-First, during maintenance for FLT3-ITD-positive acute myeloid leukaemia, 91 of 116 people on quizartinib and 53 of 92 on placebo had an adverse event of grade 3 or worse."],
    ["q-stop-tr", "aml", "treatment-discontinuation", "selected", "In QuANTUM-First, treatment-related adverse events led to stopping maintenance for FLT3-ITD-positive acute myeloid leukaemia in 12 of 116 people on quizartinib and 3 of 92 on placebo."],
    ["hair-main-success-end", "cooling", "cosmetic-outcome", "hair", "In COHAIR, 152 women with early breast cancer entered randomisation and the main analysis excluded 6. After chemotherapy, 66.2% with a chemical cap and 50.7% with machine cooling met the hair preservation goal (P = 0.057)."],
    ["hair-pp-success-end", "cooling", "cosmetic-outcome", "completed", "Among COHAIR participants who completed observation during chemotherapy for early breast cancer, 47 of 66 with a chemical cap and 38 of 51 with machine cooling met the hair preservation goal."],
    ["hair-5-6", "cooling", "quality-of-life", "completed", "In COHAIR, after chemotherapy for early breast cancer, the median global quality of life score was 75.0 with the chemical cap and 66.7 with machine cooling (P = 0.097)."],
    ["hair-dfs", "cooling", "disease-free-survival", "survival", "In COHAIR, estimated disease-free survival five years after starting chemotherapy for early breast cancer was 82.0% (95% confidence interval 70.0% to 94.0%) with a chemical cap and 88.4% (95% confidence interval 77.4% to 99.4%) with machine cooling."],
    ["hair-ae-2", "cooling", "adverse-event", "symptoms", "In COHAIR, women receiving chemotherapy for early breast cancer reported headaches at a rate of 3.4% per cycle with a chemical cap and 4.0% per cycle with machine cooling."],
    ["pa-7", "maintenance", "quality-of-life", "global", "In PAOLA-1, during first-line maintenance for advanced ovarian cancer, the adjusted difference in global health score change with olaparib plus bevacizumab versus placebo plus bevacizumab was 1.65 points (95% confidence interval −0.27 to 3.56)."],
    ["pa-deterioration-global", "maintenance", "quality-of-life", "outcome", "In PAOLA-1, during first-line maintenance for advanced ovarian cancer, the hazard ratio for lasting global health deterioration or death with olaparib plus bevacizumab versus placebo plus bevacizumab was 0.88 (95% confidence interval 0.72 to 1.07)."],
    ["pa-deterioration-appetite", "maintenance", "quality-of-life", "outcome", "In PAOLA-1, during first-line maintenance for advanced ovarian cancer, the hazard ratio for lasting appetite loss or death with olaparib plus bevacizumab versus placebo plus bevacizumab was 1.36 (95% confidence interval 1.10 to 1.67)."],
    ["pa-deterioration-nausea", "maintenance", "quality-of-life", "outcome", "In PAOLA-1, during first-line maintenance for advanced ovarian cancer, the hazard ratio for lasting worsening of nausea and vomiting or death with olaparib plus bevacizumab versus placebo plus bevacizumab was 1.63 (95% confidence interval 1.35 to 1.98)."],
    ["pa-pos-7", "positive", "quality-of-life", "subgroup", "In PAOLA-1, during maintenance for advanced ovarian cancer with homologous recombination deficiency, the adjusted difference in global health score change with olaparib plus bevacizumab versus placebo plus bevacizumab was 1.23 points (95% confidence interval −1.25 to 3.71)."],
    ["pa-neg-7", "negative", "quality-of-life", "subgroup", "In PAOLA-1, during maintenance for advanced ovarian cancer without homologous recombination deficiency, the adjusted difference in global health score change with olaparib plus bevacizumab versus placebo plus bevacizumab was 1.30 points (95% confidence interval −2.39 to 4.98)."],
    ["pa-pos-deterioration-global", "positive", "quality-of-life", "subgroup", "In PAOLA-1, during maintenance for advanced ovarian cancer with homologous recombination deficiency, the hazard ratio for lasting global health deterioration or death with olaparib plus bevacizumab versus placebo plus bevacizumab was 0.70 (95% confidence interval 0.52 to 0.93)."],
  ],
});
