import batch from "../paper-results-fulltext-pool322-uz-eg-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC13694106 JATS and supplement DOCX; PMC13695269 JATS.
// A register description of cervical cancer in Tashkent and a model-based
// economic evaluation of Egypt's breast cancer initiative compare no treatment
// options. Keep both at paper level.
export const pool322 = definePool({
  pool: 322, results: batch, additions: {}, readings: [],
});
