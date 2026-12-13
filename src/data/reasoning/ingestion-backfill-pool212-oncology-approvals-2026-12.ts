import batch from "../paper-results-fulltext-pool212-oncology-approvals-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC6503493  588be73ad6b8a589a6ea0bfdc8f870159f79d87c53f9d830668f267f93708fdc
// PMC5627352  d7cfa51079a6082e1b63c70d23e2f49a65fe39c5f739199a3a5a858cb7bb9576

// Haslam models eligibility and possible response across cancers. The annual
// estimates assume immediate access and cannot measure benefit among treated patients.
// Davis counts approvals with evidence of benefit and describes their pivotal trials.
// Neither population maps to a treatment comparison in a disease-specific slice.
export const pool212 = definePool({
  pool: 212, results: batch, additions: {}, readings: [],
});
