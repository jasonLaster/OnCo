import batch from "../paper-results-fulltext-pool350-sy-pathology-2026-12.json";
import { definePool } from "./ingestion-pool";

// Lung cancer outcomes during the war in Syria are an observational comparison of regions and years, and the
// CONCH paper scores a pathology image model on benchmark datasets. Neither compares treatment options.
export const pool350 = definePool({
  pool: 350, results: batch, additions: {}, readings: [],
});
