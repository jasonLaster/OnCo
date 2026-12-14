import batch from "../paper-results-fulltext-pool338-ec-my-2026-12.json";
import { definePool } from "./ingestion-pool";

// Cancer research output in Ecuador and medicine approval times in Malaysia are descriptive.
// Neither study compares treatment options.
export const pool338 = definePool({
  pool: 338, results: batch, additions: {}, readings: [],
});
