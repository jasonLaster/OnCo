import batch from "../paper-results-fulltext-pool279-population-2026-12.json";
import { definePool } from "./ingestion-pool";

// JATS SHA-256 before parsing
// PMC8324483  6a665c7f48ad8ee079436364ebf35ffe7f2cf8f5f535f19c2cfb48457dab5a92
//   mmc1.pdf  52bfb1e687627fc3b0162bd08074fa996e2c8a6909220c7aa3d4acd972a1f639
// PMC8389877  15b18c560d27121ccd44ae38ca1a355adb82c2cfdb5e2d9471e56b9ab77f9ef2

// Population burden estimates and a public facility survey do not compare
// treatment options in any existing reasoning slice.
export const pool279 = definePool({
  pool: 279, results: batch, additions: {}, readings: [],
});
