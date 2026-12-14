import batch from "../paper-results-fulltext-pool355-w50-2026-12.json";
import { definePool } from "./ingestion-pool";

// Colorectal cancer incidence and screening in Guam and stomach cancer mortality in Nicaragua are
// descriptive registry and survey figures. Neither study compares treatment options.
export const pool355 = definePool({
  pool: 355, results: batch, additions: {}, readings: [],
});
