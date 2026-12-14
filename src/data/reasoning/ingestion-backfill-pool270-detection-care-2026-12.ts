import batch from "../paper-results-fulltext-pool270-detection-care-2026-12.json";
import { definePool } from "./ingestion-pool";

// JATS SHA-256 before parsing
// PMC11552060  3f8730cacb44f33da562c014e701c943298293ca2a9a328f9688a8d06c857a6d
// PMC11574562  15e6176ed158a8fec0d9f20f6dc1b57bcc22ae803564615458c1ea3ab7941324
// Cohort counts in supplementary Tables 2 and 3, CNR2-7-e70042-s005.docx
// SHA-256 fc13cf6b638d4da559448b74af7e0b3bf6a2791a4a5265165df926fb441653c4

// HIV care after a cervical diagnosis and diagnostic performance in selected
// serum samples have no corresponding treatment comparison in the slices.
export const pool270 = definePool({
  pool: 270, results: batch, additions: {}, readings: [],
});
