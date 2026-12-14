import batch from "../paper-results-fulltext-pool358-w50-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC11256708: JATS, four tables. Age-specific curves and the trend figure are figures only; the appendix lists
// registries and standard-population weights. Where Trend 1 spans 2000 to 2018 it equals the average and is not repeated.
// PMC11321301: JATS, four tables and a DOCX appendix. Appendix figures are not transcribed. Four rows of
// Supplementary Table 5 do not add up, and one Supplementary Table 3 rate is misprinted and left out.
// Neither study compares treatment options, so both stay at paper level.
export const pool358 = definePool({
  pool: 358, results: batch, additions: {}, readings: [],
});
