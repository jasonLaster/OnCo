import batch from "../paper-results-fulltext-pool277-population-2026-12.json";
import { definePool } from "./ingestion-pool";

// JATS SHA-256 before parsing
// PMC8081507  bf9d6b60ceb9da55eee97151e4ef6a63504d086d46b96d0f199a8677a1c38c3f
// PMC8027914  83ed1c6613980dd17f92977c8c54169c37a7ca78383be24b2d1cfba8adb71a39
// jamanetwopen-e214708-s001.pdf  686566912550578b390c0c60abfb127a751acdd927a511ac52a7446e6c58efb4

// Registry rates use a population denominator. The US model projects annual
// counts. Neither study compares treatments in a reasoning slice.
export const pool277 = definePool({
  pool: 277, results: batch, additions: {}, readings: [],
});
