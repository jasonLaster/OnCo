import batch from "../paper-results-fulltext-pool345-w49-2026-12.json";
import { definePool } from "./ingestion-pool";

// Poison centre exposure trends in California and a reanalysis of tumour types in NCI-MATCH.
// Neither compares treatment options, so both stay at paper level.
export const pool345 = definePool({
  pool: 345, results: batch, additions: {}, readings: [],
});
