import batch from "../paper-results-fulltext-pool321-ye-melanoma-2026-12.json";
import { definePool } from "./ingestion-pool";

// A single self-treated melanoma case and a single-centre description of leukaemia diagnosis compare no
// treatment options. Keep both at paper level.
export const pool321 = definePool({
  pool: 321, results: batch, additions: {}, readings: [],
});
