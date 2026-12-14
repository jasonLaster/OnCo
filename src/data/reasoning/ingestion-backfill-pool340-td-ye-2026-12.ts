import batch from "../paper-results-fulltext-pool340-w49-2026-12.json";
import { definePool } from "./ingestion-pool";

// A survey of essential medicine supply in Chad and of cancer screening knowledge in Yemen.
// Neither compares treatments, and the Chad basket holds no anticancer medicine, so both
// stay at paper level.
export const pool340 = definePool({
  pool: 340, results: batch, additions: {}, readings: [],
});
