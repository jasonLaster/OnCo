import batch from "../paper-results-fulltext-pool302-togo-malawi-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC3327635 JATS SHA-256 b5224517f3761b039de20432d7b6b0e55ebf81726e69163c516440d427db3f17
// PMC3189592 JATS SHA-256 81a35a21737af25baf9a542fdf9966ab6704c1de89eab676f9a636e481e41310
// Both papers count recorded cancers. Neither compares treatments or runs a hypothesis test,
// so the results stay at paper level and no claim cites them.
export const pool302 = definePool({
  pool: 302, results: batch, additions: {}, readings: [],
});
