import batch from "../paper-results-fulltext-pool651-trials-2026-12-20.json";
import { definePool } from "./ingestion-pool";

const all = "p651-aall0433";
const aml = "p651-nilg-aml-02-06";
const empty = { bindings: [], claims: [], defeaters: [] };
const relapse = { cancer: "all-leukemia", allSetting: ["relapsed-refractory"], allLineage: ["b-cell"] } as const;

// MEDEA measured a composite of symptoms and rescue medication across cancers.
// No argument endpoint describes total antiemetic control.
export const pool651 = definePool({
  pool: 651, results: batch,
  additions: {
    "all-treatment": { ...empty, cohorts: [
      { id: all, trial: "aall0433", description: "Eligible patients with relapsed B-cell acute lymphoblastic leukaemia", n: 271 },
      { id: all+"-marrow", containedIn: all, description: "Late marrow or combined relapse" },
      { id: all+"-cns", containedIn: all, description: "Very early isolated central nervous system relapse", n: 29 },
      { id: all+"-cns-transplant", containedIn: all+"-cns", description: "Central nervous system relapse after the waiting-time exclusion" },
      { id: all+"-first", containedIn: all+"-marrow", description: "Standard dose with residual disease measured after first induction", n: 122 },
      { id: all+"-third", containedIn: all+"-first", description: "Residual disease measured after third induction", n: 70 },
      { id: all+"-both", containedIn: all+"-marrow", description: "Transplant analysis across both doses" },
      { id: all+"-standard", containedIn: all+"-marrow", description: "Standard-dose transplant analysis" },
      { id: all+"-low", containedIn: all+"-marrow", description: "Transplant analysis below the residual disease threshold" },
      { id: all+"-high", containedIn: all+"-marrow", description: "Transplant analysis above the residual disease threshold" },
      { id: all+"-interim", containedIn: all, description: "Interim randomised vincristine safety comparison" },
    ] },
    "aml-mds-treatment": { ...empty, cohorts: [
      { id: aml, trial: "nilg-aml-02-06", description: "Adults with genetic characterisation", n: 413 },
      { id: aml+"-cs", containedIn: aml, description: "Chromatin-spliceosome group", n: 55 },
      { id: aml+"-sensitivity", containedIn: aml, description: "Excluding RUNX1 or U2AF1 mutations" },
      { id: aml+"-remission", containedIn: aml, description: "Patients reaching complete remission" },
      { id: aml+"-graft-0", containedIn: aml+"-remission", description: "De novo disease in remission", n: 239 },
      { id: aml+"-graft-1", containedIn: [aml+"-remission", aml+"-cs"], description: "Chromatin-spliceosome disease in remission", n: 47 },
      { id: aml+"-graft-2", containedIn: aml+"-remission", description: "Secondary disease in remission", n: 59 },
    ] },
  },
  designs: {
    eligible: { slice: "all-treatment", population: relapse, intervention: ["vincristine"], comparatorKind: "none", regimen: "AALL0433 multiagent chemotherapy with or without subsequent transplant" },
    genetic: { slice: "aml-mds-treatment", population: { cancer: "aml", amlSetting: ["newly-diagnosed"] }, comparatorKind: "none", regimen: "Intensive induction across genetic categories" },
  },
  rules: {
    kind: () => "rate",
    inference: r => r.groupBasis === "single-group" ? "observational-rate" : "prognostic-association",
    uncontrolled: { when: r => r.groupBasis === "single-group", note: "The survival estimates pool both doses without a control group. " },
  },
  limits: {
    pooled: "Some patients went on to transplant and others continued chemotherapy.",
    genetics: "The groups differed in age and disease features. Only patients with genetic data entered this analysis.",
  },
  readings: [
    ["32001530-eligible-3-0", "eligible", "event-free-survival", "pooled", "In AALL0433, estimated event-free survival at 3 years was 63.6% among 271 eligible young people treated for relapsed B-cell acute lymphoblastic leukaemia with vincristine-based chemotherapy."],
    ["32001530-eligible-3-1", "eligible", "overall-survival", "pooled", "In AALL0433, estimated overall survival at 3 years was 72.3% among 271 eligible young people treated for relapsed B-cell acute lymphoblastic leukaemia with vincristine-based chemotherapy."],
    ["32855275-category-0", "genetic", "overall-survival", "genetics", "Among adults in Caprioli’s NILG study of intensive induction for newly diagnosed acute myeloid leukaemia, estimated overall survival at 5 years was 30% with chromatin-spliceosome mutations, 17% with secondary disease and 61% in the remaining de novo group."],
  ],
});
