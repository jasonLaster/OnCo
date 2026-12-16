import batch from "../paper-results-fulltext-pool427-w72-2026-12.json";
import { definePool } from "./ingestion-pool";

// VE-BASKET vemurafenib in BRAF V600-mutant ECD/LCH (NCT01524978, PMID 29188284) has no matching oncology slice,
// and the N'Djamena cervical HR-HPV cross-sectional prevalence survey (PMID 31158254) is descriptive epidemiology.
export const pool427 = definePool({
  pool: 427, results: batch, additions: {}, readings: [],
});
