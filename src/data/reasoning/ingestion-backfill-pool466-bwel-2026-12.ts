import batch from "../paper-results-fulltext-pool466-bwel-2026-12.json";
import { definePool } from "./ingestion-pool";

// The design paper reports recruitment across both arms, with no treatment comparison.
export const pool466 = definePool({
  pool: 466, results: batch, additions: {}, readings: [],
});
