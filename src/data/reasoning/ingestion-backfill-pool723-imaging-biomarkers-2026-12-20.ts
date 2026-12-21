import batch from "../paper-results-fulltext-pool723-imaging-biomarkers-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// Dose agreement and tissue marker frequencies have no matching treatment contrast.
export const pool723 = definePool({
  pool: 723, results: batch, additions: {}, readings: [],
});
