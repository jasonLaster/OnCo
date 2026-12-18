import batch from "../paper-results-fulltext-pool461-mced-2026-12.json";
import { definePool } from "./ingestion-pool";

// Both studies compare known cancer cases with controls. Neither tests a screening strategy.
export const pool461 = definePool({
  pool: 461, results: batch, additions: {}, readings: [],
  rules: {
    uncontrolled: {
      when: () => true,
      note: "Neither study compared outcomes for people offered screening with outcomes for people receiving usual care.",
    },
  },
});
