import batch from "../paper-results-fulltext-pool223-prostate-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC6583915  1746edae9762cb2fcfc4212bcf9d0ef1dfbcaad9a591d8381a1e87db86b4b5e1
// PMC5690834  8396bb7a4374780d6f811aa86d742cf8924dd5be00b2a20b8db1edaca41e6341

// The paper records carry the assay cohorts and their units. A tissue site
// cannot place a patient in either prostate treatment slice. Neither series
// estimates treatment effects, and the endpoint vocabulary has no tissue
// biomarker frequency or assay concordance endpoint.
export const pool223 = definePool({
  pool: 223, results: batch, additions: {}, readings: [],
});
