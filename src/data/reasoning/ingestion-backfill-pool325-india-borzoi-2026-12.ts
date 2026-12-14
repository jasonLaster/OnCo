import batch from "../paper-results-fulltext-pool325-india-borzoi-2026-12.json";
import { definePool } from "./ingestion-pool";

// An Indian hospital study of waits before cancer treatment and a computational benchmark of a DNA sequence model
// compare no treatment options. Keep both at paper level.
export const pool325 = definePool({
  pool: 325, results: batch, additions: {}, readings: [],
});
