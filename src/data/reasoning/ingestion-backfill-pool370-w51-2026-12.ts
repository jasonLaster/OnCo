import batch from "../paper-results-fulltext-pool370-w51-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMID 37359996 measures HPV detection and genital warts after vaccination in Fiji. The treatment graph has no
// matching endpoint, so its results stay on the paper and no claim cites them. PMID 37258680 (a transcriptome
// model, tested on heart muscle disease) reports no cancer outcome and has no results.
export const pool370 = definePool({
  pool: 370, results: batch, additions: {}, readings: [],
});
