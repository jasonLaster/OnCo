import batch from "../paper-results-fulltext-pool617-trials-2026-12-20.json";
import { definePool } from "./ingestion-pool";
import { unfit } from "./aml-mds-treatment/situations";

export const pool617 = definePool({
  pool: 617, results: batch,
  additions: {
    "breast-survivorship": { cohorts: [], bindings: [], claims: [], defeaters: [] },
    "ovarian-recurrent": { cohorts: [
      { id: "p617-treated", trial: "javelin-ovarian-200", description: "JAVELIN Ovarian 200 treated patients" },
      { id: "p617-scans", trial: "javelin-ovarian-200", description: "Paired on-treatment and baseline scans", n: 415, containedIn: "p617-treated" },
    ], bindings: [], claims: [], defeaters: [] },
    "aml-mds-treatment": { cohorts: [
      { id: "p617-aml", trial: "magrolimab-azacitidine-aml", description: "Daver treated leukaemia cohort", n: 87 },
      { id: "p617-mut", trial: "magrolimab-azacitidine-aml", description: "TP53 mutation", n: 72, containedIn: "p617-aml" },
      { id: "p617-wt", trial: "magrolimab-azacitidine-aml", description: "TP53 wild type", n: 15, containedIn: "p617-aml" },
    ], bindings: [], claims: [], defeaters: [] },
  },
  designs: {
    heart: { slice: "ovarian-recurrent", population: { cancer: "platinum-resistant-ovarian-cancer" }, intervention: [{ kind: "strategy", id: "avelumab-alone-or-with-pld" }], comparator: ["pegylated-liposomal-doxorubicin"], comparatorKind: "active" },
    ma: { slice: "breast-survivorship", population: { cancer: "breast-cancer" }, intervention: [{ kind: "strategy", id: "adjuvant-metformin" }], comparator: [], comparatorKind: "placebo" },
    aml: { slice: "aml-mds-treatment", population: unfit, intervention: ["magrolimab", "azacitidine"], comparator: [], comparatorKind: "none" },
  },
  limits: {
    heart: "The trial missed both primary survival endpoints. Heart monitoring excluded people with low pumping function at screening and some treated patients lacked paired scans.",
    ma: "The trial missed its primary invasive disease-free survival endpoint. Only the opposite-breast invasive cancer analysis was a planned secondary outcome here. The other new cancer analyses were exploratory.",
    aml: "The study enrolled people unable to receive intensive chemotherapy and most had a TP53 mutation.",
  },
  readings: [
    ["37665777-any", "heart", "cardiac-event", "heart", "In Bonaca’s JAVELIN Ovarian study of platinum-resistant or refractory ovarian cancer, cardiac disorders of any grade occurred during treatment in 15 of 187 patients on avelumab, 20 of 182 on avelumab plus pegylated liposomal doxorubicin and 13 of 177 on chemotherapy alone."],
    ["37665777-severe", "heart", "cardiac-event", "heart", "In Bonaca’s JAVELIN Ovarian study of platinum-resistant or refractory ovarian cancer, grade 3 or higher cardiac disorders occurred during treatment in 4 of 187 patients on avelumab, 1 of 182 on avelumab plus pegylated liposomal doxorubicin and 0 of 177 on chemotherapy alone."],
    ["37665777-lvef", "heart", "cardiac-event", "heart", "In Bonaca’s JAVELIN Ovarian study of platinum-resistant or refractory ovarian cancer, a fall in left ventricular ejection fraction of at least 10% to below the institutional lower limit of normal occurred during treatment in 1 of 129 patients on avelumab, 3 of 154 on avelumab plus pegylated liposomal doxorubicin and 2 of 132 on chemotherapy alone."],
    ["37695982-any", "ma", "second-primary", "ma", "In MA.32 for high-risk early breast cancer without diabetes, the hazard ratio for any new invasive cancer as the first event with metformin versus placebo was 1.25 (95% CI 0.94 to 1.68). The interval crosses no effect."],
    ["37695982-opposite", "ma", "second-primary", "ma", "In MA.32 for high-risk early breast cancer without diabetes, the hazard ratio for contralateral invasive breast cancer as the first event with metformin versus placebo was 1.29 (95% CI 0.72 to 2.27). The interval crosses no effect."],
    ["37695982-other", "ma", "second-primary", "ma", "In MA.32 for high-risk early breast cancer without diabetes, the hazard ratio for invasive nonbreast cancer as the first event with metformin versus placebo was 1.24 (95% CI 0.88 to 1.74). The interval crosses no effect."],
    ["37695982-obesity", "ma", "second-primary", "ma", "In MA.32 for high-risk early breast cancer without diabetes, the hazard ratio for an obesity-associated cancer as the first event with metformin versus placebo was 1.18 (95% CI 0.81 to 1.74). The interval crosses no effect."],
    ["37695982-nonobesity", "ma", "second-primary", "ma", "In MA.32 for high-risk early breast cancer without diabetes, the hazard ratio for a cancer outside the obesity-associated group as the first event with metformin versus placebo was 1.37 (95% CI 0.88 to 2.13). The interval crosses no effect."],
    ["37695982-tobacco", "ma", "second-primary", "ma", "In MA.32 for high-risk early breast cancer without diabetes, the hazard ratio for a tobacco-associated cancer as the first event with metformin versus placebo was 1.77 (95% CI 0.87 to 3.6). The interval crosses no effect."],
    ["37695982-nontobacco", "ma", "second-primary", "ma", "In MA.32 for high-risk early breast cancer without diabetes, the hazard ratio for a cancer outside the tobacco-associated group as the first event with metformin versus placebo was 1.18 (95% CI 0.85 to 1.62). The interval crosses no effect."],
    ["37695982-dcis-breast", "ma", "second-primary", "ma", "In MA.32 for high-risk early breast cancer without diabetes, the hazard ratio for opposite-breast cancer including ductal carcinoma in situ as the first event with metformin versus placebo was 1.35 (95% CI 0.77 to 2.37). The interval crosses no effect."],
    ["37695982-dcis-all", "ma", "second-primary", "ma", "In MA.32 for high-risk early breast cancer without diabetes, the hazard ratio for any new cancer including contralateral ductal carcinoma in situ as the first event with metformin versus placebo was 1.28 (95% CI 0.95 to 1.7). The interval crosses no effect."],
    ["37703506-cr", "aml", "complete-response", "aml", "In the Daver study of magrolimab plus azacitidine for untreated acute myeloid leukaemia in people unable to receive intensive chemotherapy, the rate of complete remission was 32.2% among 87 patients."],
    ["37703506-stop-mag", "aml", "treatment-discontinuation", "aml", "In the Daver study of magrolimab plus azacitidine for untreated acute myeloid leukaemia in people unable to receive intensive chemotherapy, the rate of stopping magrolimab because of adverse events was 29.9% among 87 patients."],
    ["37703506-stop-aza", "aml", "treatment-discontinuation", "aml", "In the Daver study of magrolimab plus azacitidine for untreated acute myeloid leukaemia in people unable to receive intensive chemotherapy, the rate of stopping azacitidine because of adverse events was 28.7% among 87 patients."],
    ["37703506-death", "aml", "adverse-event", "aml", "In the Daver study of magrolimab plus azacitidine for untreated acute myeloid leukaemia in people unable to receive intensive chemotherapy, the rate of death from adverse events judged unrelated to treatment was 20.7% among 87 patients."],
    ["37703506-platelets", "aml", "adverse-event", "aml", "In the Daver study of magrolimab plus azacitidine for untreated acute myeloid leukaemia in people unable to receive intensive chemotherapy, the rate of grade 3 or higher thrombocytopenia was 37.9% among 87 patients."],
    ["37703506-anaemia", "aml", "adverse-event", "aml", "In the Daver study of magrolimab plus azacitidine for untreated acute myeloid leukaemia in people unable to receive intensive chemotherapy, the rate of grade 3 or higher anaemia was 34.5% among 87 patients."],
    ["37703506-fever", "aml", "adverse-event", "aml", "In the Daver study of magrolimab plus azacitidine for untreated acute myeloid leukaemia in people unable to receive intensive chemotherapy, the rate of grade 3 or higher febrile neutropenia was 34.5% among 87 patients."],
    ["37703506-neutropenia", "aml", "adverse-event", "aml", "In the Daver study of magrolimab plus azacitidine for untreated acute myeloid leukaemia in people unable to receive intensive chemotherapy, the rate of grade 3 or higher neutropenia was 26.4% among 87 patients."],
    ["37703506-pneumonia", "aml", "adverse-event", "aml", "In the Daver study of magrolimab plus azacitidine for untreated acute myeloid leukaemia in people unable to receive intensive chemotherapy, the rate of grade 3 or higher pneumonia was 20.7% among 87 patients."]
  ],
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : r.id === "37695982-opposite" ? "effect" : "rate",
    inference: r => r.id.startsWith("37703506-") ? "single-arm" : r.endpointType === "safety" ? "rate-description" : "randomized-comparison",
    uncontrolled: { when: r => r.id.startsWith("37703506-"), note: "Everyone received both drugs, so the study cannot isolate the contribution of magrolimab." },
  },
});
