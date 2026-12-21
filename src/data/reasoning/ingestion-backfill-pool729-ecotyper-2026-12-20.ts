import batch from "../paper-results-fulltext-pool729-ecotyper-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// Pan-cancer cell-state and carcinoma ecotype feature-level prognostic counts (16 TCGA carcinomas),
// TCGA-PRECOG z-score concordance correlation, and premalignant lung squamous lesion progression AUC
// do not map to a single treatment decision slice; keep unbound at paper level.
export const pool729 = definePool({
  pool: 729,
  results: batch,
  additions: {},
  readings: [],
});
