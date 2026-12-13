import batch from "../paper-results-fulltext-pool217-nrg1-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC11878197  0625228c89c98d89443ab4577eb439de5f899e8d654cb5f913e252352018dd14
// PMC7470623   54f616a4639e57aa8fd00580b72d5916b24efa1ae3179d419070af119a55d6be
//
// eNRGy selected for NRG1 fusions, which Situation cannot express. Its single-arm
// estimates would be misleading in an unselected treatment slice. Table S7
// (supplement PDF page 15) dates progression-free survival from treatment start.
// Jonna counted fusions in specimens sent for RNA testing. No treatment endpoint
// represents that denominator, and the small survival subset has no stated clock.
export const pool217 = definePool({
  pool: 217, results: batch, additions: {}, readings: [],
});
