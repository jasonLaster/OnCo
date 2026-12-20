import batch from "../paper-results-fulltext-pool637-oncology-2026-12-20.json";
import { definePool, DEFAULT_RULES, descriptiveAnalysis, type PoolDesign } from "./ingestion-pool";

const designs = {
  transplant: {
    slice: "t-cell-lymphoma", population: { cancer: "peripheral-t-cell-lymphoma", tclSetting: ["first-consolidation"], tclCd30: ["positive"] },
    regimen: "Consolidative stem cell transplant versus no transplant after complete response", comparatorKind: "observation",
  },
  pancreatic: {
    slice: "pancreatic-first", population: { cancer: "pancreatic", resectability: ["metastatic"], phase: ["metastatic-later-line"] },
    regimen: "SM-88 with methoxsalen, phenytoin and sirolimus, both doses combined", comparatorKind: "none",
  },
  ascent: {
    slice: "metastatic-tnbc", population: { cancer: "breast-cancer", clinicalStage: ["IV"], receptorStatus: ["triple-negative"], phase: ["metastatic-later-line"] },
    intervention: ["sacituzumab-govitecan"], comparatorKind: "active", regimen: "Sacituzumab govitecan versus physician’s choice of single-agent chemotherapy",
  },
} as const satisfies Record<string, PoolDesign>;

// APHINITY included the wider adjuvant population, outside the residual disease slice.
export const pool637 = definePool({
  pool: 637, results: batch, designs,
  limits: {
    clock: "The methods give conflicting survival starting points, first dose and randomisation. Both dose groups received the study combination.",
    toxicity: "The authors followed everyone for toxicity but used the number reporting any event as the safety denominator here. These events could have any cause.",
    selected: "Transplant was discretionary. The groups formed after randomisation and recipients tended to be younger.",
    evaluable: "The response analysis excluded people who stopped before completing a cycle and included some without a follow-up scan.",
    subtype: "This post hoc subgroup analysis excluded people with known brain metastases. It cannot establish equal benefit across initial subtypes.",
    safety: "This post hoc comparison included treated participants with or without brain metastases. The events need not have been caused by treatment.",
  },
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.id.startsWith("35470385") ? "observational-comparison" : r.id.startsWith("35499204") ? "single-arm" : descriptiveAnalysis(r) ? "randomized-subgroup" : "randomized-comparison",
    applicability: (r, context) => r.id.startsWith("35545724") ? DEFAULT_RULES.applicability(r, context) : {},
    uncontrolled: { when: r => r.id.startsWith("35499204"), note: "Both dose groups received the combination." },
  },
  additions: {
    "t-cell-lymphoma": { bindings: [], claims: [], defeaters: [], cohorts: [
      { id: "p637-achp", trial: "echelon-2", n: 114, description: "ECHELON-2, CD30-positive peripheral T-cell lymphoma in complete response after A+CHP (ALK-negative systemic ALCL or non-ALCL)" },
      { id: "p637-alk", trial: "echelon-2", n: 76, containedIn: "p637-achp", description: "ECHELON-2, CD30-positive peripheral T-cell lymphoma in complete response after A+CHP (ALK-negative systemic ALCL or non-ALCL) restricted to ALK-negative systemic ALCL" },
      { id: "p637-other", trial: "echelon-2", n: 38, containedIn: "p637-achp", description: "ECHELON-2, CD30-positive peripheral T-cell lymphoma in complete response after A+CHP (ALK-negative systemic ALCL or non-ALCL) restricted to non-ALCL" },
      { id: "p637-chop", trial: "echelon-2", n: 97, description: "ECHELON-2, CD30-positive peripheral T-cell lymphoma in complete response after CHOP (ALK-negative systemic ALCL or non-ALCL)" },
    ] },
    "pancreatic-first": { bindings: [], claims: [], defeaters: [], cohorts: [
      { id: "p637-sm-eval", trial: "sm-88-pancreatic", n: 37, containedIn: "p637-sm-itt", description: "Previously treated metastatic pancreatic cancer, response-evaluable SM-88 combination recipients" },
      { id: "p637-sm-itt", trial: "sm-88-pancreatic", n: 49, description: "Previously treated metastatic pancreatic ductal adenocarcinoma, intention-to-treat patients on SM-88 plus methoxsalen, phenytoin and sirolimus" },
      { id: "p637-sm-safety", trial: "sm-88-pancreatic", n: 48, containedIn: "p637-sm-itt", description: "Previously treated metastatic pancreatic cancer on SM-88 combination therapy, safety population as labelled in Results" },
    ] },
    "metastatic-tnbc": { bindings: [], claims: [], defeaters: [], cohorts: [
      { id: "p637-changed", trial: "ascent", n: 146, description: "ASCENT, pretreated metastatic triple-negative breast cancer without known brain metastases, not triple-negative at initial diagnosis" },
      { id: "p637-changed-safety", trial: "ascent", n: 142, description: "ASCENT, pretreated metastatic triple-negative breast cancer treated with or without brain metastases, not triple-negative at initial diagnosis" },
      { id: "p637-initial", trial: "ascent", n: 322, description: "ASCENT, pretreated metastatic triple-negative breast cancer without known brain metastases, triple-negative at initial diagnosis" },
      { id: "p637-initial-safety", trial: "ascent", n: 340, description: "ASCENT, pretreated metastatic triple-negative breast cancer treated with or without brain metastases, triple-negative at initial diagnosis" },
      { id: "p637-prior-cdk", trial: "ascent", n: 41, containedIn: "p637-changed", description: "ASCENT, metastatic triple-negative breast cancer without known brain metastases, initially another subtype and previously treated with a CDK4/6 inhibitor" },
    ] },
  },
  readings: [
    ["35499204-sm-itt-os", "pancreatic", "overall-survival", "clock", "In Noel and colleagues’ study of previously treated metastatic pancreatic cancer, median overall survival among 49 people assigned to the SM-88 combination was 3.4 months (95% CI 2.7 to 4.9)."],
    ["35499204-sm-itt-pfs", "pancreatic", "progression-free-survival", "clock", "In Noel and colleagues’ study of previously treated metastatic pancreatic cancer, median progression-free survival with the SM-88 combination was 1.8 months (95% CI 1.7 to 2.0)."],
    ["35499204-severe", "pancreatic", "adverse-event", "toxicity", "In Noel and colleagues’ study of previously treated metastatic pancreatic cancer, 27 of 48 people in the reported safety population had a grade 3 or 4 event on the SM-88 combination."],
    ["35470385-achp-pfs", "transplant", "progression-free-survival", "selected", "In ECHELON-2, among people with peripheral T-cell lymphoma in complete response after brentuximab vedotin plus chemotherapy, the progression-free survival hazard ratio for transplant versus no transplant was 0.36 (95% CI 0.17 to 0.77)."],
    ["35470385-alk", "transplant", "progression-free-survival", "selected", "In ECHELON-2, among people with ALK-negative systemic anaplastic large cell lymphoma in complete response after brentuximab vedotin plus chemotherapy, the progression-free survival hazard ratio for transplant versus no transplant was 0.35 (95% CI 0.13 to 0.98)."],
    ["35470385-other", "transplant", "progression-free-survival", "selected", "In ECHELON-2, among people with non-anaplastic peripheral T-cell lymphoma in complete response after brentuximab vedotin plus chemotherapy, the progression-free survival hazard ratio for transplant versus no transplant was 0.46 (95% CI 0.15 to 1.41)."],
    ["35470385-chop-pfs", "transplant", "progression-free-survival", "selected", "In ECHELON-2, among people with peripheral T-cell lymphoma in complete response after CHOP, the progression-free survival hazard ratio for transplant versus no transplant was 0.63 (95% CI 0.32 to 1.24)."],
    ["35499204-orr", "pancreatic", "objective-response", "evaluable", "In Noel and colleagues’ study of previously treated metastatic pancreatic cancer, none of 37 evaluable participants had an objective response to SM-88 with methoxsalen, phenytoin and sirolimus."],
    ["35545724-changed-pfs", "ascent", "progression-free-survival", "subtype", "In ASCENT, for previously treated metastatic triple-negative breast cancer of another subtype at diagnosis, the progression-free survival hazard ratio was 0.48 (95% CI 0.32 to 0.72) with sacituzumab govitecan versus physician’s choice of chemotherapy."],
    ["35545724-changed-os", "ascent", "overall-survival", "subtype", "In ASCENT, for previously treated metastatic triple-negative breast cancer of another subtype at diagnosis, the overall survival hazard ratio was 0.44 (95% CI 0.30 to 0.64) with sacituzumab govitecan versus physician’s choice of chemotherapy."],
    ["35545724-changed-orr", "ascent", "objective-response", "subtype", "In ASCENT, for previously treated metastatic triple-negative breast cancer of another subtype at diagnosis, objective response occurred in 31% versus 4% with sacituzumab govitecan versus physician’s choice of chemotherapy."],
    ["35545724-changed-safety-stop", "ascent", "treatment-discontinuation", "safety", "In ASCENT, for previously treated metastatic triple-negative breast cancer of another subtype at diagnosis, discontinuation due to treatment-emergent adverse events occurred in 5% versus 7% with sacituzumab govitecan versus physician’s choice of chemotherapy."],
    ["35545724-initial-pfs", "ascent", "progression-free-survival", "subtype", "In ASCENT, for previously treated metastatic triple-negative breast cancer that was triple-negative at diagnosis, the progression-free survival hazard ratio was 0.38 (95% CI 0.29 to 0.51) with sacituzumab govitecan versus physician’s choice of chemotherapy."],
    ["35545724-initial-os", "ascent", "overall-survival", "subtype", "In ASCENT, for previously treated metastatic triple-negative breast cancer that was triple-negative at diagnosis, the overall survival hazard ratio was 0.50 (95% CI 0.38 to 0.65) with sacituzumab govitecan versus physician’s choice of chemotherapy."],
    ["35545724-initial-orr", "ascent", "objective-response", "subtype", "In ASCENT, for previously treated metastatic triple-negative breast cancer that was triple-negative at diagnosis, objective response occurred in 36% versus 5% with sacituzumab govitecan versus physician’s choice of chemotherapy."],
    ["35545724-initial-safety-stop", "ascent", "treatment-discontinuation", "safety", "In ASCENT, for previously treated metastatic triple-negative breast cancer that was triple-negative at diagnosis, discontinuation due to treatment-emergent adverse events occurred in 4% versus 4% with sacituzumab govitecan versus physician’s choice of chemotherapy."],
    ["35545724-cdk-orr", "ascent", "objective-response", "subtype", "In ASCENT, for previously treated metastatic triple-negative breast cancer of another subtype at diagnosis after prior CDK inhibitor use, objective response occurred in 21% versus 5% with sacituzumab govitecan versus physician’s choice of chemotherapy."],
  ],
});
