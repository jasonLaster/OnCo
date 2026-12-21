import batch from "../paper-results-fulltext-pool687-biomarkers-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// Tissue architecture and prognostic marker strata do not compare treatments.
export const pool687 = definePool({
  pool: 687, results: batch, additions: {}, readings: [],
});
