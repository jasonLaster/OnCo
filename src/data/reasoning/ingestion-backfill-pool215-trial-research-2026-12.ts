import batch from "../paper-results-fulltext-pool215-trial-research-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC6409418  cb3f68f925f7901b9a717da21e7e01d7ede846818952938b34d14e2658acd108
// PMC4508873  241c3268e166164cd91d9f55ce9338e22f06552ea5577767954b1bc94d5907a4

// Wong estimates approval for drug-indication paths and completion for trials.
// Anderson counts trial records. The registry screen could include exempt trials.
// The Cox clock starts at primary trial completion, which has no timeOrigin enum
// value, so the endpoint states it explicitly. Neither paper estimates patient
// outcomes or compares treatment options in a clinical slice.
export const pool215 = definePool({
  pool: 215, results: batch, additions: {}, readings: [],
});
