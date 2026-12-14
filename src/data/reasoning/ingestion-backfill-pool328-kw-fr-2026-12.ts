import batch from "../paper-results-fulltext-pool328-kw-fr-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC11873134 JATS; PMC11910791 JATS and supplementary appendix DOCX.
// A decision-tree model of bowel screening in Kuwait and an activity report from
// France's genome sequencing programme compare no treatment options. Keep both
// at paper level.
export const pool328 = definePool({
  pool: 328, results: batch, additions: {}, readings: [],
});
