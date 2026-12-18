import batch from "../paper-results-fulltext-pool452-w81-2026-12.json";
import { definePool } from "./ingestion-pool";

// There is no multisystem LCH slice. The MRTX1719 safety population spans
// MTAP-deleted solid tumours, and selected cases cannot define that population.
// Keep both series at paper level until the situations can represent them.
export const pool452 = definePool({
  pool: 452, results: batch, additions: {}, readings: [],
  rules: {
    inference: () => "rate-description",
    uncontrolled: {
      when: () => true,
      note: "Neither study had a concurrent control group. ",
    },
  },
});
