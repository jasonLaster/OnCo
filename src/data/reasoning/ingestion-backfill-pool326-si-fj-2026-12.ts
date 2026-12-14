import batch from "../paper-results-fulltext-pool326-si-fj-2026-12.json";
import { definePool } from "./ingestion-pool";

// Cervical screening results by birth cohort in Slovenia and recorded cancer counts in Fiji.
// Precancer incidence and screening indicators have no matching endpoint in the treatment
// graph, and neither study compares treatments, so both stay at paper level.
export const pool326 = definePool({
  pool: 326, results: batch, additions: {}, readings: [],
});
