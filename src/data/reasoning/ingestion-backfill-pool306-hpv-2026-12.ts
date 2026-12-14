import batch from "../paper-results-fulltext-pool306-hpv-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC12720246 JATS SHA-256 0328b54d424bb9a1aadf04c5bcb06da2735a0f0103e6997ceb3208496507fcbd
// PMC12865973 JATS SHA-256 df2ece6ff143498d2abc0981f8f6966a5d2c825687013e6812dbe3f2575d81a1
// Stakeholder interviews and a cross-sectional HPV survey compare no treatment options,
// so the results stay at paper level and no claim cites them.
export const pool306 = definePool({
  pool: 306, results: batch, additions: {}, readings: [],
});
