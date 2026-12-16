import batch from "../paper-results-fulltext-pool404-w60-2026-12.json";
import { definePool } from "./ingestion-pool";

// Merino et al. (2020) is an in silico TMB panel harmonization study on TCGA exomes
// and Medhin et al. (2020) is a descriptive prostate cancer incidence study in Eritrea.
// Neither study compares treatment options or maps to an existing clinical decision slice.
export const pool404 = definePool({
  pool: 404, results: batch, additions: {}, readings: [],
});
