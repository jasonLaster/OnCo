import batch from "../paper-results-fulltext-pool359-w50-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC11480595: JATS prose and tables. The figures are images and the supplement archive returned an error.
// PMC11320972: JATS tables and prose; the one supplement file is Figure 1, an image, read for checking only.
// Registry and hospital-return rates compare no treatment options, so both stay at paper level.
export const pool359 = definePool({
  pool: 359, results: batch, additions: {}, readings: [],
});
