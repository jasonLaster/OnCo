import batch from "../paper-results-fulltext-pool276-quito-burosumab-2026-12.json";
import { definePool } from "./ingestion-pool";

// JATS SHA-256 before parsing
// PMC9651078  58de1a9d81cce41ffc54a900481b023d14cafaa78327a4047e712a79ba3fff54
// PMC8247961  b163da5332eb12948266c180c395b0425d17559b4454b6c7e72de577920f69ac
// JBMR-36-627-s002.docx  0296d55d481efa68ce1efa41c97842cda9e456350cfc25994e6d8371caf71cf2

// The Quito population registry has no treatment comparison. No treatment
// slice covers tumour-induced osteomalacia in this single-arm study.
export const pool276 = definePool({
  pool: 276, results: batch, additions: {}, readings: [],
});
