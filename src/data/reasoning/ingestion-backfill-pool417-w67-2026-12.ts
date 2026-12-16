import batch from "../paper-results-fulltext-pool417-w67-2026-12.json";
import { definePool } from "./ingestion-pool";

// Bolton et al. (Nature Genetics 2020, PMID 33106634) is an observational pan-cancer clonal hematopoiesis
// genomic and therapy-related myeloid neoplasm study; Win et al. (CEBP 2017, PMID 27799157) is a
// population-based family segregation analysis of hereditary colorectal cancer susceptibility gene
// prevalence and penetrance. Neither study compares clinical oncology treatment options.
export const pool417 = definePool({
  pool: 417, results: batch, additions: {}, readings: [],
});
