import batch from "../paper-results-fulltext-pool402-w59-2026-12.json";
import { definePool } from "./ingestion-pool";

// Pool 402 (wave 2026-12-w59).
// JATS SHA-256 before parsing:
// PMC7021511 (PMID 31996850) 44d1620d2c9c41643341b442c43ce66faeaaadf635b6fc9975dc3a3927064fce
// PMC7058534 (PMID 32025003) 9c0d89fcd7afc693e2e5c9cc4913e1d702e5c470265bda6c8e60745290912f0a
//
// - PMID 31996850 (PMC7021511): Yoshida et al., Nature 2020. Whole-genome sequencing of
//   632 single-cell-derived normal bronchial epithelial colonies from 16 individuals
//   (3 children, 4 adult never-smokers, 6 ex-smokers, 3 current smokers). Observational
//   somatic genomics study in normal airway epithelium without a clinical treatment
//   comparison; kept unbound in the JSON. Potential recruitment bias (clinically indicated
//   bronchoscopy; 5 ex-smokers had CIS or invasive SCC) and small patient count (n = 16).
//   Uncached Europe PMC supplements (Supplementary Tables 1-5 XLSX, Supplementary
//   Information DOCX, Supplementary Code ZIP, Extended Figures 1-10) remain backfill gaps.
// - PMID 32025003 (PMC7058534): Cortes-Ciriano et al., Nature Genetics 2020. PCAWG
//   pan-cancer whole-genome sequencing analysis of chromothripsis across 2,543 QC-passing
//   tumors from 37 cancer types (of 2,658 across 38 types). Pan-cancer descriptive and
//   genomic association study without treatment-arm comparisons and no single matching
//   oncology slice; kept unbound in the JSON. Uncached Europe PMC supplements (Supplementary
//   Information/Note PDFs including survival analyses, gene fusions, and epigenomic marks;
//   Supplementary Tables 1-3 XLSX; Supplementary Datasets 1-4 PDFs) remain backfill gaps.
export const pool402 = definePool({
  pool: 402,
  results: batch,
  additions: {},
  readings: [],
});
