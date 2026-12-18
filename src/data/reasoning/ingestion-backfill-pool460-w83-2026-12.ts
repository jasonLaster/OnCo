import results from "../paper-results-fulltext-pool460-w83-2026-12.json";
import { definePool } from "./ingestion-pool";

// Morder 2025 compares immunotherapy outcomes by self-reported sweetener intake, which no slice offers as an option,
// and does not state the line of therapy. Durham 2019 is a sequencing series with three single-patient responses in
// histiocytic neoplasms, which have no slice. Both stay at paper level. Mouse and cell-line findings are not encoded.
export const pool460 = definePool({
  pool: 460,
  results,
  additions: {},
  readings: [],
  rules: {
    uncontrolled: {
      when: () => true,
      note: "Neither study assigned patients to a diet or a treatment. ",
    },
  },
});
