import batch from "../paper-results-fulltext-pool373-w52-2026-12.json";
import { definePool } from "./ingestion-pool";

// A nine-country survey of screening policy and coverage is descriptive.
// It compares no treatment options. The interview study in this pool reports no quantitative cancer result.
export const pool373 = definePool({
  pool: 373, results: batch, additions: {}, readings: [],
});
