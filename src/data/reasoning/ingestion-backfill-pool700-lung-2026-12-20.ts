import batch from "../paper-results-fulltext-pool700-lung-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// Individual clinical histories and cells from one metastasis have no matching treatment comparison.
export const pool700 = definePool({
  pool: 700, results: batch, additions: {}, readings: [],
});
