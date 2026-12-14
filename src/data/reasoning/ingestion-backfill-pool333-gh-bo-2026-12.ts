import batch from "../paper-results-fulltext-pool333-gh-bo-2026-12.json";
import { definePool } from "./ingestion-pool";

// Cervical screening uptake in Ghana and recorded screening coverage in Bolivia.
// Screening uptake has no matching endpoint in the treatment graph, and neither study
// compares treatments, so both stay at paper level.
export const pool333 = definePool({
  pool: 333, results: batch, additions: {}, readings: [],
});
