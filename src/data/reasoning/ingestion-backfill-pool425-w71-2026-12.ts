import batch from "../paper-results-fulltext-pool425-w71-2026-12.json";
import { definePool } from "./ingestion-pool";

// Both papers are descriptive molecular/genomic studies (HPV genotype prevalence in
// cervical cancer and CIN lesions in Curaçao; human TAM and monocyte transcriptional
// landscapes and prognostic biomarker signatures in breast and endometrial cancer).
// Neither study compares clinical treatment options.
export const pool425 = definePool({
  pool: 425,
  results: batch,
  additions: {},
  readings: [],
});
