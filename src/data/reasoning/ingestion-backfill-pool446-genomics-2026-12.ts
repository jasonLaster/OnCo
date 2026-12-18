import batch from "../paper-results-fulltext-pool446-genomics-2026-12.json";
import { definePool } from "./ingestion-pool";

// The marker groups and prior exposures were observed. Neither paper tests a treatment choice.
export const pool446 = definePool({
  pool: 446, results: batch, additions: {}, readings: [],
  rules: {
    uncontrolled: { when: () => true, note: "Treatment was not randomly assigned. " },
    inference: () => "observational-comparison",
  },
});
