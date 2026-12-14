import batch from "../paper-results-fulltext-pool335-vz-er-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC12144690 JATS; PMC12170230 JATS.
// A survey of living conditions in Venezuela and a laboratory count of leukaemia
// in Eritrea compare no treatment options. Keep both at paper level.
export const pool335 = definePool({
  pool: 335, results: batch, additions: {}, readings: [],
});
