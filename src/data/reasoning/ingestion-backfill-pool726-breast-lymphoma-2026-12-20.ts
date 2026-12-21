import batch from "../paper-results-fulltext-pool726-breast-lymphoma-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// Individual case observations and cell-state rankings do not estimate treatment effects.
export const pool726 = definePool({
  pool: 726, results: batch, additions: {}, readings: [],
});
