import batch from "../paper-results-fulltext-pool379-w53-2026-12.json";
import { definePool } from "./ingestion-pool";

// A replication audit of preclinical cancer biology and a cross-sectional count of data sharing statements.
// Neither study compares treatment options, so no result is read into a claim.
export const pool379 = definePool({
  pool: 379, results: batch, additions: {}, readings: [],
});
