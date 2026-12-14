import batch from "../paper-results-fulltext-pool367-w51-2026-12.json";
import { definePool } from "./ingestion-pool";

// A survey of African medicines regulators (PMID 36793874) and an account of a new oncology unit in Solomon Islands
// (PMID 36862976). Both are descriptive and compare no treatment options, so neither has readings.
export const pool367 = definePool({
  pool: 367, results: batch, additions: {}, readings: [],
});
