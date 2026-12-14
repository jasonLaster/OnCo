import batch from "../paper-results-fulltext-pool372-w51-2026-12.json";
import { definePool } from "./ingestion-pool";

// National reimbursement of cancer medicines in Czechia, Hungary, Poland and Slovakia. It describes access
// decisions and compares no treatments, so no claim is wired. The pool's other paper, on protein design with
// RFdiffusion, reports laboratory design experiments and no cancer result.
export const pool372 = definePool({
  pool: 372, results: batch, additions: {}, readings: [],
});
