import batch from "../paper-results-fulltext-pool268-models-2026-12.json";
import { definePool } from "./ingestion-pool";

// JATS SHA-256 before parsing
// PMC11168924 06755938a169cf7542f55cf4716bbad7076ad609fefd722f7c26cd36b8304b69
// PMC11247868 d82376fadce8b5926fb8dbdb2b29b6bf47ed2955bbea824342620412e3b79d3c
// PMC11247868 Additional file 1 (DOCX) cd9f3d2b426ecdcd0be3c9861c31aa2624b898803529b588fa57ca0a493a1b3f

// Structure benchmarks and case-control test performance support paper-level
// observations only. Neither study compared treatment or screening outcomes.
export const pool268 = definePool({
  pool: 268, results: batch, additions: {}, readings: [],
});
