import batch from "../paper-results-fulltext-pool310-cancer-statistics-2026-12.json";
import { definePool } from "./ingestion-pool";

// JATS SHA-256 before parsing
// PMC13093029 f48924de3fd7fd72350115ab0208cf61b642d192bed0cd0c283abae2819fb17a
// PMC13082853 ad768747333a30d5eaf6384238bc9e052432f51b6fcfc8afd77210b1b67b8b0c

// National registry statistics and projections compare no treatment options in
// any reasoning slice, so both papers are kept at paper level.
export const pool310 = definePool({
  pool: 310, results: batch, additions: {}, readings: [],
});
