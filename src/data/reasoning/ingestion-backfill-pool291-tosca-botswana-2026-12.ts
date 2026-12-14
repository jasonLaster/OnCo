import batch from "../paper-results-fulltext-pool291-tosca-botswana-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC6131901 JATS SHA-256 672abff99fee257ffbe36f86495ea16084497a8b2f294e2f79da4cd46d28655d
// PMC6223417 JATS SHA-256 7c14f158253b59b7ec1e6bffcd88563539a65c31bee9cf1b98c41d2f8f714207
// Registry features at enrolment and medicine stocks at a central store
// provide no treatment comparison for a patient in a reasoning slice.
export const pool291 = definePool({
  pool: 291, results: batch, additions: {}, readings: [],
});
