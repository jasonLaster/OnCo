import batch from "../paper-results-fulltext-pool397-w57-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMID 34266848 (quasi-experimental interrupted time series evaluation of China's 2017
// national reimbursement-linked price negotiation across 15 targeted anticancer medications
// and 6 comparison medications) and PMID 34608324 (Enformer sequence-to-expression deep
// learning benchmark on human/mouse genomes, GTEx eQTLs, CRISPRi enhancers, and CAGI5 MPRAs)
// do not compare treatment options in an existing oncology treatment slice.
export const pool397 = definePool({
  pool: 397,
  results: batch,
  additions: {},
  readings: [],
});
