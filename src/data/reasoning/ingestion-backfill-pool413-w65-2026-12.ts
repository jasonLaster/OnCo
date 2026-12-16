import batch from "../paper-results-fulltext-pool413-w65-2026-12.json";
import { definePool } from "./ingestion-pool";

// Pool 413 (wave 2026-12-w65):
// - PMID 31011205 (PMC6599610): WINTHER prospective non-randomised pan-solid-tumour genomic (Arm A)
//   and transcriptomic (Arm B) therapy navigation trial (NCT01856296). No concurrent control arm
//   and no pan-tumour precision-navigation clinical slice exists in src/data/reasoning/.
// - PMID 30554720 (PMC6323553): Mavaddat et al. BCAC/UK Biobank breast cancer polygenic risk score
//   (PRS313) derivation and prospective risk prediction study in European-ancestry women. Population
//   risk stratification does not map to a breast cancer treatment slice.
// Both papers are kept unbound with full structured full-text results in the corpus.
export const pool413 = definePool({
  pool: 413,
  results: batch,
  additions: {},
  readings: [],
});
