import batch from "../paper-results-fulltext-pool394-w56-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMID 32996712 (pan-cancer C-ETAC diagnostic triaging across TrueBlood, ProState,
// GlioLENS, and RESOLUTE) and PMID 34221116 (descriptive breast cancer diagnostic
// and surgical capacity-building programme in Kinshasa, DRC) do not compare
// treatment options in an existing oncology treatment slice.
export const pool394 = definePool({
  pool: 394,
  results: batch,
  additions: {},
  readings: [],
});
