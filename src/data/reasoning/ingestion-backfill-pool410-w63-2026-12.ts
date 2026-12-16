import batch from "../paper-results-fulltext-pool410-w63-2026-12.json";
import { definePool } from "./ingestion-pool";

// Pool 410 covers Malaysia's NPRA 2017 regulatory approval timelines (Sani et al., 2020) and the TESLA neoantigen
// epitope immunogenicity consortium study (Wells et al., 2020). Neither compares clinical treatment options in a
// typed oncology decision slice; the 55-patient melanoma anti-PD-1 PRNA survival analysis in Wells et al. stratifies
// a single-treatment cohort by a tumour biomarker without reporting stage, treatment line, hazard ratio, or meeting
// its own p < 0.05 significance threshold (p = 0.063).
export const pool410 = definePool({
  pool: 410,
  results: batch,
  additions: {},
  readings: [],
});
