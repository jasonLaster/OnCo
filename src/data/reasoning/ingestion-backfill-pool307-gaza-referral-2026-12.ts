import batch from "../paper-results-fulltext-pool307-gaza-referral-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC12781985. The paper describes referrals and compares no treatments, so the
// results stay at paper level and no claim cites them. The Ministry data (under 18)
// and the hospital data (under 13) are separate datasets; do not add them.
// PMC13106919. District-level incidence models and interaction tests are observational.
// The analysis excluding two cities overlaps the full registry.
export const pool307 = definePool({
  pool: 307, results: batch, additions: {}, readings: [],
});
