import batch from "../paper-results-fulltext-pool365-w51-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC12008349 and PMC11822355: JATS prose and tables. The figures are images and were not read, and the supplement
// archive returned an error for both papers. Registry and service-report figures compare no treatment options,
// so both stay at paper level.
export const pool365 = definePool({
  pool: 365, results: batch, additions: {}, readings: [],
});
