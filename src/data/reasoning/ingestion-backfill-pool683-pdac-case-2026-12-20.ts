import batch from "../paper-results-fulltext-pool683-pdac-case-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// Single-patient HER2-amplified metastatic PDAC case report (PMID 37079860) with retrospective
// PBMC intracellular cytokine staining and ex vivo organoid correlates; left unbound at paper level.
export const pool683 = definePool({
  pool: 683,
  results: batch,
  additions: {},
  readings: [],
});
