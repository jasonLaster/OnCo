import batch from "../paper-results-fulltext-pool380-w53-2026-12.json";
import { definePool } from "./ingestion-pool";

// An observational diet cohort and a single self-treated case report. Neither compares
// treatment options, so no result is bound to a treatment claim.
export const pool380 = definePool({
  pool: 380, results: batch, additions: {}, readings: [],
});
