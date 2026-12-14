import batch from "../paper-results-fulltext-pool319-lb-2026-12.json";
import { definePool } from "./ingestion-pool";

// Hospital activity in Lebanon and mortality trends in Kazakhstan are descriptive.
// Neither study compares treatment options.
export const pool319 = definePool({
  pool: 319, results: batch, additions: {}, readings: [],
});
