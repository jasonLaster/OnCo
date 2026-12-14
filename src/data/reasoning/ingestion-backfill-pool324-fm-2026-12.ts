import batch from "../paper-results-fulltext-pool324-foundation-models-2026-12.json";
import { definePool } from "./ingestion-pool";

// Two model development papers. They measure how well a model ranks variants, genomic positions or patients,
// and none compares what happens when care follows the model, so no result is wired to a treatment claim.
export const pool324 = definePool({
  pool: 324, results: batch, additions: {}, readings: [],
});
