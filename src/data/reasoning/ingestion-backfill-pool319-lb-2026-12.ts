import batch from "../paper-results-fulltext-pool319-lb-2026-12.json";
import { definePool } from "./ingestion-pool";

// A single-centre description of radiotherapy activity and staffing compares no
// treatment options. Keep it at paper level.
export const pool319 = definePool({
  pool: 319, results: batch, additions: {}, readings: [],
});
