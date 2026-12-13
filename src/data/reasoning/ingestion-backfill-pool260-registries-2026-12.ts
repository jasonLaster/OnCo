import batch from "../paper-results-fulltext-pool260-registries-2026-12.json";
import { definePool } from "./ingestion-pool";

// JATS SHA-256 before parsing
// PMC11984040  c93e9c4cbad309e0f953547973edb425902daba3e2332bd8bef01bbf61270c09
// PMC12366449  91db6f41baae2e73afb9340f221a4c18418b2afd683792b2b578f8c4f3b61f41

// Screening attendance and population incidence describe registry populations.
// The treatment slices have no corresponding intervention or comparator.
export const pool260 = definePool({
  pool: 260, results: batch, additions: {}, readings: [],
});
