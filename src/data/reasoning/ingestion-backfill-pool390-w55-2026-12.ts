import batch from "../paper-results-fulltext-pool390-w55-2026-12.json";
import { definePool } from "./ingestion-pool";

// Philippine cancer workforce geographic distribution (PMID 36332171) and China's
// 2018 national drug price negotiation policy (PMID 36527382) are health-system
// and policy evaluations rather than clinical treatment comparisons in an oncology slice.
export const pool390 = definePool({
  pool: 390, results: batch, additions: {}, readings: [],
});
