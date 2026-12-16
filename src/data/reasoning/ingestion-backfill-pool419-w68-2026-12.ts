import batch from "../paper-results-fulltext-pool419-w68-2026-12.json";
import { definePool } from "./ingestion-pool";

// Population-based cancer registry incidence trends in Uruguay (2002 to 2015) and
// national cancer incidence estimates in Ethiopia (2015) are descriptive epidemiology.
// Neither study compares clinical treatments.
export const pool419 = definePool({
  pool: 419,
  results: batch,
  additions: {},
  readings: [],
});
