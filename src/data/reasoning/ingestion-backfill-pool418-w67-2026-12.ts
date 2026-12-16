import batch from "../paper-results-fulltext-pool418-w67-2026-12.json";
import { definePool } from "./ingestion-pool";

// Bielski et al. (30013179) is a pan-cancer genomic and prognostic cohort study of whole-genome doubling,
// and Alawadhi et al. (31662756) is a population-based Kuwait Cancer Registry stage and net-survival study.
// Neither study compares treatment options.
export const pool418 = definePool({
  pool: 418,
  results: batch,
  additions: {},
  readings: [],
});
