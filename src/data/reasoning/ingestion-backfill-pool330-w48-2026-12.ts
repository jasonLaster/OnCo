import batch from "../paper-results-fulltext-pool330-w48-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC11994980 JATS and supplement DOCX; PMC12007459 JATS and supplement DOCX.
// Both are registry studies of how many cancers were counted. Neither compares treatment options, so no claim is wired.
export const pool330 = definePool({
  pool: 330, results: batch, additions: {}, readings: [],
});
