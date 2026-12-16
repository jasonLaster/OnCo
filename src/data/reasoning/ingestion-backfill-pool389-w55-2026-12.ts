import batch from "../paper-results-fulltext-pool389-w55-2026-12.json";
import { definePool } from "./ingestion-pool";

// Parental HPV vaccination survey in Tyrol, Austria (PMID 36251011) and the
// Hungarian Undiagnosed Lung Cancer (HULC) post-mortem retrospective database
// study (PMID 36505881) are descriptive/observational public-health studies.
// Neither compares clinical oncology treatment options.
export const pool389 = definePool({
  pool: 389,
  results: batch,
  additions: {},
  readings: [],
});
