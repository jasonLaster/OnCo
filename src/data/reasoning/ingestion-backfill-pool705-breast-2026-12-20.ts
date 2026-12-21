import batch from "../paper-results-fulltext-pool705-breast-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// The imaging cohort precedes surgical response assessment. Neither its full
// population nor the molecular profiling cohorts match a treatment slice.
export const pool705 = definePool({
  pool: 705, results: batch, additions: {}, readings: [],
});
