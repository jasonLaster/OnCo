import batch from "../paper-results-fulltext-pool689-breast-cfdna-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// Diagnostic cfDNA fragmentomics study (TuFEst, TuFEst-MS, TuFEst-LN) in breast cancer; no matching treatment slice.
export const pool689 = definePool({
  pool: 689,
  results: batch,
  additions: {},
  readings: [],
});
