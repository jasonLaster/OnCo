import batch from "../paper-results-fulltext-pool414-w65-2026-12.json";
import { definePool } from "./ingestion-pool";

// Pool 414:
// - 31011206 (I-PREDICT, NCT02534675): non-randomized, histology-agnostic navigation trial across refractory
//   solid tumours; no matching pan-cancer slice exists in the reasoning graph.
// - 31246959 (Kasamatsu et al., Paraguay): cross-sectional population-based study of hrHPV prevalence and CIN2+
//   risk factors without a comparative treatment or screening-strategy intervention.
export const pool414 = definePool({
  pool: 414, results: batch, additions: {}, readings: [],
});
