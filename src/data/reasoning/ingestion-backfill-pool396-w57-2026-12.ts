import batch from "../paper-results-fulltext-pool396-w57-2026-12.json";
import { definePool } from "./ingestion-pool";

// Pool 396 (wave 2026-12-w57):
// - PMID 34261675 (PMC8563380): single-arm phase 2 cohort (n=20) of atezolizumab plus bevacizumab in
//   advanced malignant peritoneal mesothelioma (NCT03074513); no peritoneal-mesothelioma reasoning slice exists.
//   Uncached supplements (NIHMS1722947-supplement-1.pdf, NIHMS1722947-supplement-2.pdf; imRECIST Table S2,
//   TRAEs >=10% Table S3, clinical subgroup Figure S2) recorded as backfill gaps while Europe PMC is unreachable.
// - PMID 34413099 (PMC8378360): population-based cancer incidence study in Lahore, Pakistan, 2010 to 2019
//   (Punjab Cancer Registry, 58,394 malignancies); descriptive epidemiology with no treatment comparisons.
//   Uncached supplementary appendices (including appendix 3 age-specific rates by site) recorded as backfill gaps.
export const pool396 = definePool({
  pool: 396,
  results: batch,
  additions: {},
  readings: [],
});
