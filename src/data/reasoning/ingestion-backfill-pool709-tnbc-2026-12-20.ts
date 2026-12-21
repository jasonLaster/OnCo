import batch from "../paper-results-fulltext-pool709-tnbc-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// Retrospective digital-pathology diagnostic accuracy and discrimination study (Fisher et al., BCR 2024;
// PMID 38238771) with unspecified neoadjuvant chemotherapy regimens and no treatment comparison; results stay unbound.
export const pool709 = definePool({
  pool: 709,
  results: batch,
  additions: {},
  readings: [],
});
