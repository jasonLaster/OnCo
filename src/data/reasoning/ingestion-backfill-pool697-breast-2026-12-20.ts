import batch from "../paper-results-fulltext-pool697-breast-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// The tissue series spans stages. The mixed-subtype cohort pools several
// local procedures, with no matching subtype-specific treatment comparison.
export const pool697 = definePool({
  pool: 697, results: batch, additions: {}, readings: [],
});
