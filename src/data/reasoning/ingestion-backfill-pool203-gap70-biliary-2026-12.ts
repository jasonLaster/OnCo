import batch from "../paper-results-fulltext-pool203-gap70-biliary-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC8647163  19f197c0f465d8020c1b98aabea102861b06d6083a587bcec1d0ebd7ea53d7f6
// PMC5385197  9f6e3aeb6ebe013a13c12b798080d942e2f5eea11f6684b385ef6573cb490bda

// GAP70+ randomised practices across cancers to geriatric management strategies.
// No treatment slice represents that population and allocation. The biliary review
// measured marker prevalence, with overlapping site and assay groups and no drug comparison.
export const pool203 = definePool({
  pool: 203, results: batch, additions: {}, readings: [],
});
