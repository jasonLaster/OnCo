import batch from "../paper-results-fulltext-pool388-w55-2026-12.json";
import { definePool } from "./ingestion-pool";

// Bamako district cancer registry liver cancer incidence trends in Mali
// (PMID 36185725) and Guam residents' knowledge and attitudes towards cancer
// clinical trials (PMID 36497991) are descriptive observational studies.
// Neither compares clinical treatment options.
export const pool388 = definePool({
  pool: 388,
  results: batch,
  additions: {},
  readings: [],
});
