import batch from "../paper-results-fulltext-pool231-registry-care-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC12293140  196f38cb835f85d4ce0d5e0a948e2e624daa5e3dd5a11d03a22049c47088caef
// PMC10243772  7cff4950a87ce8e040627f585e2e735641e1c8fc327a318979234244d7a88cb4

// Botswana estimated population denominators by HIV status. Its calendar periods
// describe rollout of antiretroviral therapy, without individual treatment allocation.
// Belize measured care intervals in available charts, with a separate denominator
// for each clinical variable. Neither paper supports a treatment comparison.
export const pool231 = definePool({
  pool: 231, results: batch, additions: {}, readings: [],
});
