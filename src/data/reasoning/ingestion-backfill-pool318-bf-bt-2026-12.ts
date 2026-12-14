import batch from "../paper-results-fulltext-pool318-bf-bt-2026-12.json";
import { definePool } from "./ingestion-pool";

// A study of childhood cancer diagnostic delay in Burkina Faso and interviews about colorectal cancer care in Bhutan
// compare no treatment options. Keep both at paper level.
export const pool318 = definePool({
  pool: 318, results: batch, additions: {}, readings: [],
});
