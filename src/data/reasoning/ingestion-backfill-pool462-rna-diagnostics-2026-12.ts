import batch from "../paper-results-fulltext-pool462-rna-diagnostics-2026-12.json";
import { definePool } from "./ingestion-pool";

// Both studies classify blood samples against known diagnoses. Neither
// estimates a treatment effect or the benefit of population screening.
export const pool462 = definePool({
  pool: 462, results: batch, additions: {}, readings: [],
  rules: {
    uncontrolled: {
      when: () => true,
      note: "Neither study compared outcomes for people offered the test with outcomes for people receiving usual care.",
    },
  },
});
