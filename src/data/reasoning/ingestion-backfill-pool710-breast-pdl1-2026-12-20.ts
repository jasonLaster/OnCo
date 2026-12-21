import batch from "../paper-results-fulltext-pool710-breast-pdl1-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// Shamai et al. (PMID 36347854) evaluates H&E-based deep-learning prediction of PD-L1 and PD-1 IHC status
// and pathologist concordance in BCCA and MA31 breast cancer cohorts, with no treatment-outcome comparison.
export const pool710 = definePool({
  pool: 710,
  results: batch,
  additions: {},
  readings: [],
});
