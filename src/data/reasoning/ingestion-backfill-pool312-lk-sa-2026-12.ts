import batch from "../paper-results-fulltext-pool312-lk-sa-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC13270623 JATS; PMC13110966 JATS.
// A household recall survey of chronic disease care during an economic crisis and a
// facility survey of radiotherapy capacity compare no treatment options. Keep both
// at paper level.
export const pool312 = definePool({
  pool: 312, results: batch, additions: {}, readings: [],
});
