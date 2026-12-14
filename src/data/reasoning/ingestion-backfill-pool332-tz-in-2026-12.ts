import batch from "../paper-results-fulltext-pool332-tz-in-2026-12.json";
import { definePool } from "./ingestion-pool";

// Self-reported cervical screening in Tanzania and an electronic-record programme survey in India are descriptive.
// Neither study compares treatment options.
export const pool332 = definePool({
  pool: 332, results: batch, additions: {}, readings: [],
});
