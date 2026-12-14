import batch from "../paper-results-fulltext-pool271-access-2026-12.json";
import { definePool } from "./ingestion-pool";

// JATS SHA-256 before parsing
// PMC11607833  a6913b71d33ff601f4d31e902b0dc1474f544a04e686d9d0685025816a94548b
// PMC11727680  d7548166abf610d587e91da01cc5a6b67de42c7fc9dcf10476ae306772ef3f20
// Table S1, page 1 of medicina-60-01987-s001.zip/medicina-3282235-supplementary.pdf
// ZIP SHA-256 aacb457ca464d9514747fe8f855ec1d6568759f91178bea3f4746de99253b0ba
// SHA-256 99fe8043bddcd537a771d396ac1fb70c76d3d9cc0e05accd593789137a188a74.

// Interviews and area-level associations do not compare patient treatments.
// Keep them with the papers, outside the treatment decision slices.
export const pool271 = definePool({
  pool: 271, results: batch, additions: {}, readings: [],
});
