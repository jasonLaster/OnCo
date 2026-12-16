import batch from "../paper-results-fulltext-pool386-w54-2026-12.json";
import { definePool } from "./ingestion-pool";

// Nay Pyi Taw population-based cancer registry incidence and mortality in central
// Myanmar (PMID 35092400) and national radiotherapy capacity and geospatial
// accessibility in Ghana (PMID 35951324) are descriptive studies. Neither compares
// clinical treatment options.
export const pool386 = definePool({
  pool: 386,
  results: batch,
  additions: {},
  readings: [],
});
