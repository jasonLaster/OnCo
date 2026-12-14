import batch from "../paper-results-fulltext-pool362-w51-2026-12.json";
import { definePool } from "./ingestion-pool";

// Medical evacuation of Ukrainian cancer patients, a descriptive cohort that compares no treatments.
// The pool's other paper, on non-state health providers in Myanmar, reports no cancer results.
export const pool362 = definePool({
  pool: 362, results: batch, additions: {}, readings: [],
});
