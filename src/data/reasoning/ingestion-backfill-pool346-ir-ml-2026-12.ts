import batch from "../paper-results-fulltext-pool346-ir-ml-2026-12.json";
import { definePool } from "./ingestion-pool";

// Cancer registrations in Iran and interviews about access to breast cancer care in Mali.
// Neither compares treatments, so both stay at paper level.
export const pool346 = definePool({
  pool: 346, results: batch, additions: {}, readings: [],
});
