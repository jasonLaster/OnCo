import batch from "../paper-results-fulltext-pool688-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// Population BRCA1/2 genetic screening RCT (GCaPPS, PMID 25435541) and mixed-subtype breast cancer cfDNA
// diagnostic/longitudinal biomarker cohort (Solanki et al., PMID 41788987) do not map to an existing
// treatment decision slice; results are retained unbound at paper level.
export const pool688 = definePool({
  pool: 688,
  results: batch,
  additions: {},
  readings: [],
});
