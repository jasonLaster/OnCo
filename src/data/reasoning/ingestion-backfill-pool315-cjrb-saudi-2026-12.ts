import batch from "../paper-results-fulltext-pool315-cjrb-saudi-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC13182499 JATS SHA-256 0abe6d80c8cffa9b7df4eb6d9fce306f96768b9f2fef773ace7dcc130d2c615c
// PMC13183114 JATS SHA-256 ab7e04a89dba4800cf4aff851d2fea3ecd58a7ebc2f6db0c23523d87902a297a
// An uncontrolled phase 1 study of a live biotherapeutic with pembrolizumab and a registry
// description of Saudi clinical studies compare no treatment options, so the results stay at
// paper level and no claim cites them.
export const pool315 = definePool({
  pool: 315, results: batch, additions: {}, readings: [],
});
