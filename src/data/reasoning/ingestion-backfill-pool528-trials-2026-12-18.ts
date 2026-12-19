import batch from "../paper-results-fulltext-pool528-trials-2026-12-18.json";
import { definePool, type PoolDesign } from "./ingestion-pool";

const lung = "empower-lung-1";
const nutrition = "epa-head-neck";
const designs = {
  dual: {
    slice: "metastatic-nsclc",
    population: {
      cancer: "nsclc", phase: ["metastatic-first-line"], clinicalStage: ["III", "IV"],
      driverAlteration: ["no-egfr-alk"], pdl1TumourCells: ["50-or-more"],
    },
    intervention: ["cemiplimab"], comparator: [{ kind: "strategy", id: "platinum-doublet-chemotherapy" }], comparatorKind: "active",
  },
  epa: {
    slice: "hnscc-treatment", population: { cancer: "head-and-neck", hnsccPathway: ["definitive-radiotherapy"] },
    intervention: [{ kind: "strategy", id: "epa-supplementation" }], comparator: [], comparatorKind: "placebo",
  },
  pooled: {
    slice: "hnscc-treatment", population: { cancer: "head-and-neck", hnsccPathway: ["definitive-radiotherapy"] },
    intervention: [{ kind: "strategy", id: "epa-or-placebo" }], comparator: [], comparatorKind: "none",
  },
} as const satisfies Record<string, PoolDesign>;

// The Dako reference estimates repeat the earlier analysis. The sensitivity models include
// people who failed screening. Neither replaces the later follow-up of the trial cohort.
// The nutrition and body composition measures have no matching reasoning endpoint.
export const pool528 = definePool({
  pool: 528, results: batch, designs,
  additions: {
    "metastatic-nsclc": {
      cohorts: [
        { id: "p528-dako", description: "Original analysis with confirmed high PD-L1 by Dako 22C3", trial: lung, n: 563, containedIn: "p477-empower" },
        { id: "p528-dual", description: "Retested tumours with high PD-L1 on both assays", trial: lung, n: 324, containedIn: "p528-dako" },
        { id: "p528-paired", description: "Paired evaluable specimens from screening, including screen failures", trial: lung, n: 768 },
        { id: "p528-discordant", description: "Dako positive and SP263 negative specimens", trial: lung, n: 68, containedIn: "p528-paired" },
        { id: "p528-valid-model", description: "Sensitivity model for valid SP263 positives including screen failures", trial: lung },
        { id: "p528-imputed-model", description: "Sensitivity model including imputed SP263 status and screen failures", trial: lung },
        { id: "p528-imputed-input", description: "Dako positive group with observed or imputed positive SP263 status", trial: lung, containedIn: "p528-dako" },
      ], bindings: [], claims: [], defeaters: [],
    },
    "hnscc-treatment": {
      cohorts: [
        { id: "p528-itt", description: "Arribas trial, randomised to EPA or placebo", trial: nutrition, n: 54 },
        { id: "p528-pp", description: "Completed the assigned intervention", trial: nutrition, n: 33, containedIn: "p528-itt" },
        { id: "p528-t1", description: "Nutritional assessments after induction chemotherapy", trial: nutrition, n: 39, containedIn: "p528-itt" },
        { id: "p528-t2", description: "Nutritional assessments after radiotherapy", trial: nutrition, n: 33, containedIn: "p528-itt" },
        { id: "p528-induction", description: "Toxicity assessed after induction chemotherapy", trial: nutrition, containedIn: "p528-itt" },
      ], bindings: [], claims: [], defeaters: [],
    },
  },
  limits: {
    dual: "Only participants with stored samples that tested high on both assays entered this analysis. They also contributed to the parent trial. The paper does not say whether this subgroup was prespecified or when the survival clock started.",
    pooled: "The paper combines both arms, so this figure cannot tell us how often the supplement itself caused people to stop.",
    symptoms: "These counts include several digestive symptoms. People also received cancer treatment that could cause symptoms.",
    toxicity: "The trial was small and did not have enough statistical power to exclude important differences in toxicity.",
    response: "The printed response counts imply the opposite ordering from the reported percentages. The direction is uncertain.",
  },
  rules: {
    // The only randomised readings are for people positive on both PD-L1 tests, a subgroup of EMPOWER-Lung 1.
    kind: (r) => r.endpointType === "safety" ? "safety" : "rate",
    inference: (r) => r.cohort === "p528-dual" ? "randomized-subgroup" : "rate-description",
    uncontrolled: { when: (_, c) => c.design.comparatorKind === "none", note: "There is no separate comparison group for this count." },
  },
  readings: [
    ["40991883-dual-os-hr", "dual", "overall-survival", "dual", "In EMPOWER-Lung-1, among 324 people with untreated advanced non-small cell lung cancer and high PD-L1 on both tests, the hazard ratio for death with cemiplimab versus platinum doublet chemotherapy was 0.52 (95% confidence interval 0.34 to 0.80)."],
    ["40991883-dual-os-median", "dual", "overall-survival", "dual", "In EMPOWER-Lung-1, people with untreated advanced non-small cell lung cancer and high PD-L1 on both tests had median overall survival of 22.1 months with cemiplimab (164 people) and 15.5 months with platinum doublet chemotherapy (160 people)."],
    ["40991883-dual-pfs-hr", "dual", "progression-free-survival", "dual", "In EMPOWER-Lung-1, among 324 people with untreated advanced non-small cell lung cancer and high PD-L1 on both tests, the hazard ratio for progression or death with cemiplimab versus platinum doublet chemotherapy was 0.43 (95% confidence interval 0.32 to 0.59)."],
    ["40991883-dual-pfs-median", "dual", "progression-free-survival", "dual", "In EMPOWER-Lung-1, people with untreated advanced non-small cell lung cancer and high PD-L1 on both tests had median progression-free survival of 9.8 months with cemiplimab (164 people) and 5.4 months with platinum doublet chemotherapy (160 people)."],
    ["41013487-intolerance", "pooled", "treatment-discontinuation", "pooled", "In the Arribas trial during curative treatment for locally advanced head and neck cancer, 17 of 54 people stopped taking the fatty acid supplement or placebo because they could not tolerate it."],
    ["41013487-symptoms", "epa", "adverse-event", "symptoms", "In the Arribas trial of 54 people receiving curative treatment for locally advanced head and neck cancer, 9 people taking the fatty acid supplement and 8 taking placebo reported side effects."],
    ["41013487-toxicity", "epa", "adverse-event", "toxicity", "The Arribas trial during curative treatment for locally advanced head and neck cancer found no clear difference in the frequency or severity of side effects between the fatty acid supplement and placebo."],
    ["41013487-response", "epa", "complete-response", "response", "The Arribas trial during curative treatment for locally advanced head and neck cancer described similar complete response rates with the fatty acid supplement and placebo, but the reported counts and percentages disagree."],
  ],
});
