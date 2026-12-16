import batch from "../paper-results-fulltext-pool409-w63-2026-12.json";
import { definePool } from "./ingestion-pool";

// Breast cancer awareness household survey in Niger (PMID 32642585) and unsupervised TAND
// clustering in tuberous sclerosis complex (PMID 32873244) are descriptive/observational studies.
// Neither compares oncology treatment options, so results stay unbound.
export const pool409 = definePool({
  pool: 409, results: batch, additions: {}, readings: [],
});
