import batch from "../paper-results-fulltext-pool391-w56-2026-12.json";
import { definePool } from "./ingestion-pool";

// Northwest Syria histopathology diagnoses (Atassi et al., PMID 36570430) and breast/cervical
// cancer stage distributions and incidence trends across ten former Soviet newly independent
// states (Ryzhov et al., PMID 33556324) are descriptive surveillance studies.
// Neither paper compares clinical treatment options in an oncology decision slice.
export const pool391 = definePool({
  pool: 391, results: batch, additions: {}, readings: [],
});
