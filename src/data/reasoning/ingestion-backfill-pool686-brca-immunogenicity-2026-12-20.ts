import batch from "../paper-results-fulltext-pool686-brca-immunogenicity-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// Both ingested papers are human genomic and immunohistochemistry biomarker cohorts of BRCA1/2-altered breast cancer
// (Kraya et al. 2019, PMID 30914433; Wen and Leong 2019, PMID 31022191) without treatment-arm comparisons matching a clinical slice.
export const pool686 = definePool({
  pool: 686,
  results: batch,
  additions: {},
  readings: [],
});
