import batch from "../paper-results-fulltext-pool289-genitourinary-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC6524639 JATS SHA-256 9d5c7752589716f56c89e2f6da4a74a36422df99eb46ee08806271323803a2e4
// PMC6028240 JATS SHA-256 718cc9afdc77b7681f9ed10f111417c518320c18bf7e31963e455d32580953aa
// NIHMS933364-supplement-1.pdf SHA-256 edd93e23714684595cf8c1e7c6a1e82951ec720c52cfd6b69f8cd1c779db5d0d
// NIHMS933364-supplement-5.docx SHA-256 35c43a3e21480ba5d12a583a2f325c8669c2425c6a5eba3e5e60d225b0e5ab9f
// The prostate series compares inherited findings and pathology. IMvigor210
// compares biomarkers within a single treated cohort. Only mice received
// dual blockade. None supports a human treatment contrast in a clinical slice.
export const pool289 = definePool({
  pool: 289, results: batch, additions: {}, readings: [],
});
