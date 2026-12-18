import batch from "../paper-results-fulltext-pool459-breast-cfdna-2026-12.json";
import { definePool } from "./ingestion-pool";

// Population estimates and assay agreement have no matching treatment situation.
// The 2040 projections hold 2020 rates constant. Paired exomes require sufficient tumour DNA.
export const pool459 = definePool({
  pool: 459, results: batch, additions: {}, readings: [],
  rules: {
    inference: () => "rate-description",
    uncontrolled: { when: () => true, note: "Neither study has a concurrent treatment control. " },
  },
});
