import batch from "../paper-results-fulltext-pool320-mongolia-saudi-2026-12.json";
import { definePool } from "./ingestion-pool";

// National cervical cancer incidence and mortality trends in Mongolia, and monthly
// cancer screening counts among insured people in Saudi Arabia. Neither compares
// treatment options, so both stay at paper level.
export const pool320 = definePool({
  pool: 320, results: batch, additions: {}, readings: [],
});
