import batch from "../paper-results-fulltext-pool263-access-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the PMC JATS before parsing.
// PMC12829877  bc6dc29ed9ddf0ce0638646e380e9923a1045480b98ea72aa226f8f0763a94b7
// PMC12107913  a31aa93e1ba9478cb9adc601b3030a8388914f2806b67e44dd9fe910afef30e1

// Both studies describe access to care. The Benin cost scenarios come from
// interviews and observation. Neither study compares treatment outcomes.
export const pool263 = definePool({
  pool: 263, results: batch, additions: {}, readings: [],
});
