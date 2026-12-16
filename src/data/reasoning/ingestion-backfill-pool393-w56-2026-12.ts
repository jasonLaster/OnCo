import batch from "../paper-results-fulltext-pool393-w56-2026-12.json";
import { definePool } from "./ingestion-pool";

// Household cost-of-illness for breast cancer at Korle Bu Teaching Hospital in Ghana (PMID 36962351)
// and urban versus rural cancer registry incidence in Nepal (PMID 34158833) are descriptive studies.
// Neither study compares oncology treatment options in a clinical slice.
export const pool393 = definePool({
  pool: 393,
  results: batch,
  additions: {},
  readings: [],
});
