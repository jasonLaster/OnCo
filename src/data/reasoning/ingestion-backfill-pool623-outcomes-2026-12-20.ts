import batch from "../paper-results-fulltext-pool623-outcomes-2026-12-20.json";
import { definePool } from "./ingestion-pool";

export const pool623 = definePool({
  pool: 623,
  results: batch,
  additions: { "metastatic-hrpos": { cohorts: [
    { id: "p623-34860318", trial: "ipatunity130", description: "IPATunity130 cohort B, all randomised participants", n: 222 },
    { id: "p623-ipat-safety", trial: "ipatunity130", description: "Cohort B participants who received treatment", n: 220, containedIn: "p623-34860318" },
    { id: "p623-ipat-measurable", trial: "ipatunity130", description: "Cohort B with measurable disease at baseline", n: 219, containedIn: "p623-34860318" },
  ], claims: [], bindings: [], defeaters: [] } },
  designs: {
    ipat: {
      slice: "metastatic-hrpos",
      population: { cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], clinicalStage: ["III", "IV"], pi3kAktPten: ["pik3ca-mutated", "akt1-or-pten-without-pik3ca"] },
      intervention: ["ipatasertib", "paclitaxel"], comparator: ["paclitaxel"],
      comparatorKind: "active",
    },
  },
  readings: [
    ["34860318-os", "ipat", "overall-survival", "The primary progression-free survival endpoint was missed. Survival follow-up was immature and the interval includes effects in either direction.", "In IPATunity130 cohort B for pathway-altered, hormone receptor-positive, HER2-negative advanced breast cancer, the interim overall survival hazard ratio for ipatasertib plus paclitaxel versus placebo plus paclitaxel was 0.72 (95% CI 0.42 to 1.24)."],
    ["34860318-ae-1-severe", "ipat", "adverse-event", "The primary progression-free survival endpoint was missed. These safety counts cover only people who received treatment.", "In IPATunity130 cohort B for hormone receptor-positive, HER2-negative advanced breast cancer, grade 3 or worse diarrhoea occurred in 17 of 145 people receiving ipatasertib plus paclitaxel and 1 of 75 receiving placebo plus paclitaxel."],
    ["34860318-pfs", "ipat", "progression-free-survival", "Patients had to be unsuitable for endocrine therapy and eligible for a taxane. The interval includes effects in either direction.", "In IPATunity130 cohort B for pathway-altered, hormone receptor-positive, HER2-negative advanced breast cancer, the investigator-assessed progression-free survival hazard ratio for ipatasertib plus paclitaxel versus placebo plus paclitaxel was 1.00 (95% CI 0.71 to 1.40)."],
  ],
});
