import batch from "../paper-results-fulltext-pool453-diagnostics-2026-12.json";
import { definePool } from "./ingestion-pool";

// Prebiopsy risk assessment and multi-cancer detection have no matching treatment slice.
export const pool453 = definePool({
  pool: 453,
  results: batch,
  additions: {},
  readings: [],
  rules: {
    uncontrolled: {
      when: () => true,
      note: "These diagnostic studies did not compare clinical outcomes with and without testing. ",
    },
  },
});
