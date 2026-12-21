import batch from "../paper-results-fulltext-pool707-breast-ctc-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// Both ingested papers (PMID 36074219, PMID 32790691) are breast cancer CTC enrichment platform comparison studies
// reporting CTC / CTC-transcript detection positivity, concordance, and CTCs/mL; no matching treatment or ctDNA
// endpoint exists in ENDPOINTS, so results remain unbound at paper level.
export const pool707 = definePool({
  pool: 707,
  results: batch,
  additions: {},
  readings: [],
});
