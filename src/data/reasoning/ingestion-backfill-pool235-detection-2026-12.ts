import batch from "../paper-results-fulltext-pool235-detection-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC13668646  04d09a836a7c37f5118571f5d05731125ebb8e3efffcc953262df904dc1810ac
// PMC11827191  b430558c4ac74d8dd54d128569bde23fc5e6013c39b01eebd27f95f747b2e40b

// These screening cohorts span cancer types. Keep the analysis sets and clocks
// on the papers. Neither study compared treatments or measured a survival benefit.
export const pool235 = definePool({
  pool: 235, results: batch, additions: {}, readings: [],
});
