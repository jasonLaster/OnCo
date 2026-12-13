import batch from "../paper-results-fulltext-pool229-risk-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC8148035  bbd2ec881f598ed46999c42a28e7ccd85a590f60f80e5e1415101d3a241d4ff6
// PMC6744285  d8fc11c460ce33bdf9e984761977ad242ce64b7cf61c2e96a8fad2d65f8f899d

// Conti compares cases with controls and models susceptibility. Scott measures
// subtype at diagnosis among registry cases. Neither endpoint fits a treatment
// slice or measures the yield of screening. Cohort sizes live on the papers.
export const pool229 = definePool({
  pool: 229, results: batch, additions: {}, readings: [],
});
