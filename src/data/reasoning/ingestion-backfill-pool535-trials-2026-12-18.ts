import batch from "../paper-results-fulltext-pool535-trials-2026-12-18.json";
import { definePool } from "./ingestion-pool";

// Results are unbound at paper level in this first pass.
export const pool535 = definePool({
  pool: 535, results: batch, additions: {}, readings: [],
});
