import batch from "../paper-results-fulltext-pool261-access-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC12097610  b5bb2c355f7d603da06e2c2053410395640e05f50803150c41e5864ab714e01e
// PMC13560954  fdbc1323497870c6e1b2683e01f859d6e85efaa5c9f49b929e417fc679ab049b

// The registry compares monthly waits with forecasts. The survey compares
// patients across centres. Neither estimates the benefit of a cancer therapy.
export const pool261 = definePool({
  pool: 261, results: batch, additions: {}, readings: [],
});
