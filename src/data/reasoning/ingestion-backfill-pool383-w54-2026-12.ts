import batch from "../paper-results-fulltext-pool383-w54-2026-12.json";
import { definePool } from "./ingestion-pool";

// Farwell et al. 2022 (PMID 34413145) is a phase 1 first-in-humans CD8 PET imaging biodistribution,
// safety, and dosimetry study across mixed solid tumors; Ishiguro et al. 2022 (PMID 35265417) is an
// uncontrolled 3-patient clinic case series of dichloroacetate, omeprazole, tamoxifen, and ivermectin.
// Neither study compares treatment options in an existing oncology decision slice.
export const pool383 = definePool({
  pool: 383,
  results: batch,
  additions: {},
  readings: [],
});
