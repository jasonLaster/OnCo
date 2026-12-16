import batch from "../paper-results-fulltext-pool424-w70-2026-12.json";
import { definePool } from "./ingestion-pool";

// Curaçao HPV prevalence and risk factors (PMID 30005066) and eastern DRC single-visit
// cervical screen-and-treat implementation (PMID 30832697) are descriptive studies without
// a clinical treatment comparison.
export const pool424 = definePool({
  pool: 424,
  results: batch,
  additions: {},
  readings: [],
});
