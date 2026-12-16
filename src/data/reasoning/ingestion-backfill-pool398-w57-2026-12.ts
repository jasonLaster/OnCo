import batch from "../paper-results-fulltext-pool398-w57-2026-12.json";
import { definePool } from "./ingestion-pool";

// Uruguay colorectal cancer registry trends (PMID 34360522) and Sri Lanka
// hospital-based breast cancer registry characteristics and guideline concordance
// (PMID 34732162) are descriptive studies. Neither compares treatment options.
export const pool398 = definePool({
  pool: 398,
  results: batch,
  additions: {},
  readings: [],
});
