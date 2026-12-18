import batch from "../paper-results-fulltext-pool451-w80-2026-12.json";
import { definePool } from "./ingestion-pool";

// Diet scores and HLA loss were measured, not assigned. Neither study compares treatment options.
// No slice represents lung cancer risk in people without cancer or survival across all stages by HLA loss,
// so the results stay at paper level.
export const pool451 = definePool({
  pool: 451,
  results: batch,
  additions: {},
  readings: [],
  rules: {
    uncontrolled: {
      when: () => true,
      note: "These observational cohorts cannot establish that diet or HLA loss causes the difference in outcome. ",
    },
    inference: () => "observational-comparison",
  },
});
