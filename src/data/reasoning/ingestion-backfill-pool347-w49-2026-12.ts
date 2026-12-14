import batch from "../paper-results-fulltext-pool347-w49-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC10803759: JATS and the supplementary PDF (image-segmentation benchmark tables).
// PMC11103405: author manuscript JATS only; its supplement is not open access.
// An outlining tool and a laboratory study with an unplanned interim look compare no treatment options,
// so both stay at paper level.
export const pool347 = definePool({
  pool: 347, results: batch, additions: {}, readings: [],
});
