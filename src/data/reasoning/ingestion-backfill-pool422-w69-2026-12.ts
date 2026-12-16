import batch from "../paper-results-fulltext-pool422-w69-2026-12.json";
import { definePool } from "./ingestion-pool";

// Breast cancer screening discrete choice preferences in Belarus (31675357) and
// constitutional court medication litigation in Costa Rica (30008554) are descriptive
// screening-preference and health-policy studies; neither compares clinical treatments.
export const pool422 = definePool({
  pool: 422, results: batch, additions: {}, readings: [],
});
