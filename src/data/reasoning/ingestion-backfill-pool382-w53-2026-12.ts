import batch from "../paper-results-fulltext-pool382-w53-2026-12.json";
import { definePool } from "./ingestion-pool";

// Herbst et al. (2015) is the Lung-MAP (SWOG S1400) protocol design paper; its empirical data are
// baseline biomarker alteration prevalences and overlaps in squamous cell lung cancer (FMI vs TCGA).
// Zarmouh et al. (2022) is a descriptive city-wide cancer incidence survey in Misurata, Libya.
// Neither paper compares treatment options.
export const pool382 = definePool({
  pool: 382,
  results: batch,
  additions: {},
  readings: [],
});
