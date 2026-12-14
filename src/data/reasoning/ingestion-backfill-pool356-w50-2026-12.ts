import batch from "../paper-results-fulltext-pool356-w50-2026-12.json";
import { definePool } from "./ingestion-pool";

// Drug approval delays in Iran and a laboratory case series of oesophageal cancer in Eritrea.
// Neither study compares treatment options.
export const pool356 = definePool({
  pool: 356, results: batch, additions: {}, readings: [],
});
