import batch from "../paper-results-fulltext-pool317-exvivo-cervix-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC13301710 JATS and supplement PDF; PMC13354808 JATS.
// A maker-run post-market survey of an ex vivo drug sensitivity test and a
// retrospective staging accuracy study compare no treatment options. Keep both
// at paper level.
export const pool317 = definePool({
  pool: 317, results: batch, additions: {}, readings: [],
});
