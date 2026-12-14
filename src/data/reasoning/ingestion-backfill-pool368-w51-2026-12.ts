import batch from "../paper-results-fulltext-pool368-w51-2026-12.json";
import { definePool } from "./ingestion-pool";

// Screening coverage in three US territories and a survey of ivermectin use in Loja, Ecuador.
// Both are descriptive and compare no treatments, so no claim is wired.
export const pool368 = definePool({
  pool: 368, results: batch, additions: {}, readings: [],
});
