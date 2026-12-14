import batch from "../paper-results-fulltext-pool351-w50-2026-12.json";
import { definePool } from "./ingestion-pool";

// An electronic health record forecasting model and a single case of liver injury.
// Neither study compares treatment options.
export const pool351 = definePool({
  pool: 351, results: batch, additions: {}, readings: [],
});
