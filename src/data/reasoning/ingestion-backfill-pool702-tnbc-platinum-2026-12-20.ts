import batch from "../paper-results-fulltext-pool702-tnbc-platinum-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// Cochrane systematic review and meta-analysis of neoadjuvant and adjuvant platinum chemotherapy
// in early TNBC (Mason et al., 2023; PMID 37681577). No early-TNBC reasoning slice exists yet
// (current TNBC slices cover metastatic-tnbc and tnbc-residual only), so results remain unbound.
export const pool702 = definePool({
  pool: 702,
  results: batch,
  additions: {},
  readings: [],
});
