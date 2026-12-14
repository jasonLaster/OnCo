import batch from "../paper-results-fulltext-pool314-tsc-saotome-2026-12.json";
import { definePool } from "./ingestion-pool";

// A tuberous sclerosis cardiac-tumour series and a count of medical evacuations
// compare no treatment options. Keep both at paper level.
export const pool314 = definePool({
  pool: 314, results: batch, additions: {}, readings: [],
});
