import batch from "../paper-results-fulltext-pool403-w60-2026-12.json";
import { definePool } from "./ingestion-pool";

// Global retinoblastoma presentation by national income level (32105305) and
// HPV-based cervical cancer screening cascade in three Nicaraguan provinces
// (32295562) are observational/programmatic studies with no matching oncology
// treatment slice. Keep verified results unbound at paper level.
export const pool403 = definePool({
  pool: 403, results: batch, additions: {}, readings: [],
});
