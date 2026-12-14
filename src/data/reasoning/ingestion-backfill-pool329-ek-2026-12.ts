import batch from "../paper-results-fulltext-pool329-ek-2026-12.json";
import { definePool } from "./ingestion-pool";

// A small accuracy study of a blood test and a survey of cervical screening uptake in Kuwait.
// Neither study compares treatment options.
export const pool329 = definePool({
  pool: 329, results: batch, additions: {}, readings: [],
});
