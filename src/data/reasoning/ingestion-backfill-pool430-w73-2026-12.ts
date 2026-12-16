import batch from "../paper-results-fulltext-pool430-w73-2026-12.json";
import { definePool } from "./ingestion-pool";

// Eritrea breast cancer pathology incidence (31355003) and German paediatric TSC surveillance (30016967)
// are descriptive epidemiology studies; neither compares clinical treatments.
export const pool430 = definePool({
  pool: 430, results: batch, additions: {}, readings: [],
});
