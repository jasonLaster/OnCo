import batch from "../paper-results-fulltext-pool272-registries-screening-2026-12.json";
import { definePool } from "./ingestion-pool";

// JATS SHA-256 before parsing
// PMC11949594  2a01a6f8208e849b3c2df3c2d08088b3c0cd4f65d89a43d40b3ad7c6196c3f21
// PMC10267283  b19d11766458feba646d81e566c6ec2814b941cf95e1fc7fa6115e7b1eeec63e

// Nepal reports population rates and registry quality. Belize describes interviews
// about screening access. Neither study compares interventions in a treatment slice.
export const pool272 = definePool({
  pool: 272, results: batch, additions: {}, readings: [],
});
