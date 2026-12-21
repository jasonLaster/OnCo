import batch from "../paper-results-fulltext-pool695-biomarkers-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// DDR variant pathogenicity, spatial TME biomarkers and virtual spatial proteomics risk models do not compare treatments.
export const pool695 = definePool({
  pool: 695, results: batch, additions: {}, readings: [],
});
