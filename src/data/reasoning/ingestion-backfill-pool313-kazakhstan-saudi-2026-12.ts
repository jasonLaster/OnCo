import batch from "../paper-results-fulltext-pool313-kazakhstan-saudi-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC13132213 JATS 1e2a79987e83034c612dbaabb4687f5262b9a2b21ddf2a187cfffafdb00fa791
// PMC13116918 JATS c6087feb54627aafa40ca7d9d8e77651e687e08b00ee51fb35a5b58955d20a9c
// An insurance survey and a screening programme's aggregate trends compare no
// treatment options. Keep both at paper level.
export const pool313 = definePool({
  pool: 313, results: batch, additions: {}, readings: [],
});
