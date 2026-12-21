import batch from "../paper-results-fulltext-pool696-brca-prevalence-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// Mortimer et al. 2025 (PMID 40952741, INSPIRE cohort) reports germline BRCA1 and BRCA2 variant prevalence across
// racial, ethnic, and age groups in an unselected cohort of women with breast cancer, with no treatment-arm comparison
// matching a clinical decision slice.
export const pool696 = definePool({
  pool: 696,
  results: batch,
  additions: {},
  readings: [],
});
