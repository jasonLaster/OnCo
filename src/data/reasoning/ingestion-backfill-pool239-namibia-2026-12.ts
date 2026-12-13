import batch from "../paper-results-fulltext-pool239-namibia-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC10625043  530377f9fa9bab0434c50f1ad3b1219b90e0f52d108646786bf75a8ad1b5b827
// PMC10653541  440b3aaff6bd125268364518d39a5c9e3aa70b4ca3958a16fa2f42f066123457

// Both cohorts are selected at a referral hospital. No treatment slice represents
// differences by self-reported ethnicity or region, or the mix of paediatric
// admissions. The papers and Namibia cards carry the denominators and limits.
export const pool239 = definePool({
  pool: 239, results: batch, additions: {}, readings: [],
});
