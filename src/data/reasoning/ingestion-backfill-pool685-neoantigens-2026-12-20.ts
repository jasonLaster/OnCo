import batch from "../paper-results-fulltext-pool685-neoantigens-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// Individual case measurements and tumour assay comparisons have no matching treatment contrast.
export const pool685 = definePool({
  pool: 685, results: batch, additions: {}, readings: [],
});
