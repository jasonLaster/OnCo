import batch from "../paper-results-fulltext-pool352-fj-ml-2026-12.json";
import { definePool } from "./ingestion-pool";

// Cervical screening records from a clinic in Fiji and cancer survival from African registries are descriptive.
// Neither study compares treatment options.
export const pool352 = definePool({
  pool: 352, results: batch, additions: {}, readings: [],
});
