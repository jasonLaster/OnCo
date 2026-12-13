import batch from "../paper-results-fulltext-pool236-tsc-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC13076030  cf8b56558f8c5f79269646b5ac4acaea07e3f11685b73c23b998cc28deceaf85
// PMC12051220  9905f928b433e33d35174c9e8d5c2504b3ad499f4b508de7dda2f0aad55a824d

// No treatment slice represents these TSC cohorts. OSCAR compares periods
// within patients and Bath describes deaths identified at one referral clinic.
// The renal event clock starts at first visit, which has no timeOrigin enum.
// Keep that clock in the endpoint and leave the structured origin unspecified.
export const pool236 = definePool({
  pool: 236, results: batch, additions: {}, readings: [],
});
