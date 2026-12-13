import batch from "../paper-results-fulltext-pool237-registry-access-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the source files before parsing.
// PMC13083357          f24ee6262a851a97424ba51d4861881663677d2f35a95e031ec3c7bad8ac1961
// PMC12996735          a1a59434854a34f371a7cad22df2b25f5426f02e9ba7ceff6606c32af8249dda
// IJC-158-2684-s001.pdf 3b92481fac9b87c9062a4e55ee27ceeab5ba76c0aae71be38fa23aeb0cf56123

// The Cotonou estimates span stages and treatments. The survey describes
// access across cancer types, including caregiver reports. No treatment
// slice represents either population or a comparison of treatment effects.
export const pool237 = definePool({
  pool: 237, results: batch, additions: {}, readings: [],
});
