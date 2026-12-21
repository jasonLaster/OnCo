import batch from "../paper-results-fulltext-pool682-breast-mri-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// External validation of 3D automated vs 2D manual preoperative breast MRI tumour-to-NAC distance
// for predicting occult nipple involvement at mastectomy pathology (PMID 31388834). Diagnostic
// accuracy, ROC discrimination, and technical segmentation/prevalence results are kept at paper
// level because no exact decision endpoint in mastectomy-type matches occult NAC pathology detection.
export const pool682 = definePool({
  pool: 682,
  results: batch,
  additions: {},
  readings: [],
});
