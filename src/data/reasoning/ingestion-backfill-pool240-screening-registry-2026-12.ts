import batch from "../paper-results-fulltext-pool240-screening-registry-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC3884088   91be2385a0862562eeeb7e5e0ed4ea502cb6e72d6c9a8844fa37b905786f7806
// PMC12945709  a8288a312c4a9904327cacf399a9101527d4875cf4ccce6003050e0fa56aebc9

// Neither screening triage in women living with HIV nor ascertainment of HIV
// status in a cancer registry fits a treatment slice. The papers carry the
// nested cohorts and sample flow. Each result names its own assessment group.
export const pool240 = definePool({
  pool: 240, results: batch, additions: {}, readings: [],
});
