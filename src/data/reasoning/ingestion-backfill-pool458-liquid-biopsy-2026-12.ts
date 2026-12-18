import results from "../paper-results-fulltext-pool458-liquid-biopsy-2026-12.json";
import { definePool } from "./ingestion-pool";

// Both studies evaluated classification against known cancer status. Keep the
// diagnostic results at paper level, without treatment or screening claims.
export const pool458 = definePool({
  pool: 458,
  results,
  additions: {},
  readings: [],
  rules: {
    uncontrolled: {
      when: () => true,
      note: "Neither study assigned people to screening or treatment strategies. ",
    },
  },
});
