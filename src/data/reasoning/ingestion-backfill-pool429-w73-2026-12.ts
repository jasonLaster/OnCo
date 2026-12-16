import batch from "../paper-results-fulltext-pool429-w73-2026-12.json";
import { definePool } from "./ingestion-pool";

// Trinidad and Tobago registry rates (Warner et al., BMC Cancer 2018) and pan-cancer somatic
// selection analyses (Martincorena et al., Cell 2017) are descriptive observational studies;
// neither compares clinical treatment options.
export const pool429 = definePool({
  pool: 429,
  results: batch,
  additions: {},
  readings: [],
});
