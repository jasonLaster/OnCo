import batch from "../paper-results-fulltext-pool292-esophagus-lymphoma-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC6298579 JATS SHA-256 c480c05c284b7cae2d0d761aab5e859724a26ddb1fa134d56d384a034e8e9026
// PMC6342507 JATS SHA-256 7dcabc8e0a377cd558cbd013525981a7e4394bb6a49070bc3d0dd9cb8f86bfc0
// Normal tissue from organ donors has no treatment situation. The MYC cohort
// spans several histologies and the DLBCL slice cannot express MYC eligibility.
// Its subgroup comparisons describe prognosis on the same single-arm regimen.
export const pool292 = definePool({
  pool: 292, results: batch, additions: {}, readings: [],
});
