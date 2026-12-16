import batch from "../paper-results-fulltext-pool420-w68-2026-12.json";
import { definePool } from "./ingestion-pool";

// Population-based cancer incidence/mortality trends in Quito, Ecuador (Corral Cordero et al., 2018)
// and registry-claims radiation therapy use after breast-conserving surgery in Puerto Rico
// (Chance et al., 2018) are descriptive/health-services studies with no clinical treatment comparison.
export const pool420 = definePool({
  pool: 420, results: batch, additions: {}, readings: [],
});
