import batch from "../paper-results-fulltext-pool473-gastric-breast-2026-12.json";
import { arms } from "./gastric-gej-treatment/bindings";
import { belowOne, positive } from "./gastric-gej-treatment/situations";
import { DEFAULT_RULES, definePool, type PoolDesign } from "./ingestion-pool";

const gastric: PoolDesign = {
  slice: "gastric-gej-treatment", population: positive, ...arms.k811, comparatorKind: "placebo",
};
const ciboma: PoolDesign = {
  slice: "tnbc-residual",
  population: {
    cancer: "breast-cancer", receptorStatus: ["triple-negative"],
    phase: ["post-neoadjuvant", "adjuvant-after-primary-surgery"], neoadjuvantImmunotherapy: ["not-given"],
  },
  intervention: ["capecitabine"], comparator: [], comparatorKind: "observation",
};
const tissue = "Only participants with evaluable tissue entered this analysis. It included patients treated before or after surgery and did not require residual cancer.";

// The FDA review repeats the trial's overall interim PFS and final OS. Keep those
// estimates under their original reports. The positive CPS subgroup has a later
// cut too, so only the negative subgroup needs a new progression claim.
export const pool473 = definePool({
  pool: 473, results: batch, prefix: "p473-",
  additions: {
    "gastric-gej-treatment": {
      cohorts: [{ id: "p473-gas-first", containedIn: "gge-k811", trial: "keynote-811", n: 264,
        description: "First participants randomised in KEYNOTE-811, assessed for response at the first interim analysis." }],
      bindings: [], claims: [], defeaters: [],
    },
    "tnbc-residual": { cohorts: [], bindings: [], claims: [], defeaters: [] },
  },
  readings: [
    ["gas-low", { ...gastric, population: belowOne }, "progression-free-survival",
      "The interim subgroup comparison had limited power and no adjustment for multiple testing. The interval includes benefit and harm.",
      "In KEYNOTE-811 for untreated advanced HER2-positive gastric or junction cancer with PD-L1 CPS below one, the hazard ratio for progression or death was 1.17 (95% CI 0.73 to 1.89) with pembrolizumab versus placebo added to trastuzumab and chemotherapy."],
    ["gas-response", gastric, "objective-response",
      "The analysis included only the first participants randomised. Tumour shrinkage alone cannot establish a survival benefit.",
      "Among the first 264 participants in KEYNOTE-811 for untreated advanced HER2-positive gastric or junction cancer, 74.4% responded with pembrolizumab and 51.9% with placebo added to trastuzumab and chemotherapy."],
    ["gas-fatal", gastric, "adverse-event",
      "The review counted only deaths attributed to designated immune reactions. Few such deaths occurred.",
      "In KEYNOTE-811 for advanced HER2-positive gastric or junction cancer, immune reactions caused three deaths (0.9%) with pembrolizumab and one (0.3%) with placebo added to trastuzumab and chemotherapy."],
    ["gas-hold", gastric, "adverse-event",
      "An interruption could involve any drug in the combination and could be temporary.",
      "In KEYNOTE-811 for advanced HER2-positive gastric or junction cancer, adverse reactions interrupted at least one drug for 82% with pembrolizumab and 74% with placebo added to trastuzumab and chemotherapy."],
    ["gc-mast-drfs", ciboma, "distant-disease-free-survival", tissue,
      "In GEICAM/CIBOMA for early triple-negative breast cancer, the continuous mast cell score showed no clear difference in the effect of adjuvant capecitabine versus observation on distant recurrence-free survival (interaction P = 0.35)."],
    ["gc-mast-os", ciboma, "overall-survival", tissue,
      "In GEICAM/CIBOMA for early triple-negative breast cancer, the continuous mast cell score showed no clear difference in the effect of adjuvant capecitabine versus observation on overall survival (interaction P = 0.22)."],
    ["gc-stc", ciboma, "distant-disease-free-survival",
      "The investigators explored several genes and split expression at the study median. The result needs independent confirmation.",
      "In GEICAM/CIBOMA for early triple-negative breast cancer, the effect of adjuvant capecitabine versus observation on distant recurrence-free survival varied by STC1 expression in an exploratory analysis (interaction P = 0.01)."],
  ],
  rules: {
    inference: (row, context) => row.kind === "interaction-test" ? "randomized-subgroup" : DEFAULT_RULES.inference(row, context),
  },
});
