import batch from "../paper-results-fulltext-pool327-ph-png-2026-12.json";
import { definePool } from "./ingestion-pool";

// Treatment delay in a Philippine registry and a service audit in Papua New Guinea are descriptive.
// Neither study compares treatment options, so no result carries a treatment claim.
export const pool327 = definePool({
  pool: 327, results: batch, additions: {}, readings: [],
});
