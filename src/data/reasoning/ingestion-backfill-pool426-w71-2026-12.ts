import batch from "../paper-results-fulltext-pool426-w71-2026-12.json";
import { definePool } from "./ingestion-pool";

// Rural Bhutan careHPV self-sampling (PMID 28724543) is a cross-sectional screening study
// and Pan-Cancer Atlas alternative splicing (PMID 30078747) is a descriptive genomics and
// proteomics analysis. Neither paper compares clinical treatment options.
export const pool426 = definePool({
  pool: 426, results: batch, additions: {}, readings: [],
});
