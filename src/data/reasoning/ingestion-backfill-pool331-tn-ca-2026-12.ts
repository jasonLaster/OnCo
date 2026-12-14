import batch from "../paper-results-fulltext-pool331-tn-ca-2026-12.json";
import { definePool } from "./ingestion-pool";

// Cervical cancer incidence in northern Tunisia and drug-listing times in Canada are descriptive.
// Neither study compares treatment options.
export const pool331 = definePool({
  pool: 331, results: batch, additions: {}, readings: [],
});
