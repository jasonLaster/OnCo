import batch from "../paper-results-fulltext-pool450-biomarkers-2026-12.json";
import { definePool } from "./ingestion-pool";

// Age at diagnosis and tumour subtype were measured. Neither cohort assigned treatment.
// The slices do not represent microbial composition or reclassification by gene omission.
// Survival comparisons depend on those same marker groups, so keep them at paper level.
export const pool450 = definePool({
  pool: 450,
  results: batch,
  additions: {},
  readings: [],
  rules: {
    uncontrolled: {
      when: () => true,
      note: "These observational cohorts cannot establish whether a treatment improves outcomes.",
    },
    inference: () => "observational-comparison",
  },
});
