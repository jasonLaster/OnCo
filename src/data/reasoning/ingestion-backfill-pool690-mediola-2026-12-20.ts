import batch from "../paper-results-fulltext-pool690-mediola-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// Neither gene signature activity nor its correlation measures clinical response.
export const pool690 = definePool({
  pool: 690, results: batch, additions: {}, readings: [],
});
