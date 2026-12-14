import batch from "../paper-results-fulltext-pool343-ge-attacks-2026-12.json";
import { definePool } from "./ingestion-pool";

// HPV vaccination and cervical screening in Georgia, and attacks on healthcare in five conflict areas, are
// descriptive. Neither study compares treatment options.
export const pool343 = definePool({
  pool: 343, results: batch, additions: {}, readings: [],
});
