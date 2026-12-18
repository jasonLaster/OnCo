import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool456-ch-2026-12.json";
import { definePool } from "./ingestion-pool";

const breast: Situation = { cancer: "breast-cancer", clinicalStage: ["IV"] };
const lung: Situation = { cancer: "nsclc", clinicalStage: ["IV"] };
const prostate: Situation = { cancer: "prostate", clinicalStage: ["IV"], prostateDiseaseState: ["mcrpc"] };
const pooled = "31768066-detection";

// Only the person-level biopsy matches measure ctDNA detection. Blood cell
// clones, variant concordance and analytical sensitivity stay at paper level.
export const pool456 = definePool({
  pool: 456, results: batch,
  additions: {
    "metastatic-nsclc": {
      cohorts: [
        { id: "p456-all", n: 171, description: "Razavi, evaluable participants with and without cancer" },
        { id: "p456-controls", n: 47, containedIn: "p456-all", description: "Controls without cancer" },
        { id: "p456-cancer", n: 124, containedIn: "p456-all", description: "Metastatic cancers with paired biopsy and plasma" },
        { id: "p456-mbc", n: 39, containedIn: "p456-cancer", description: "Metastatic breast cancer" },
        { id: "p456-nsclc", n: 41, containedIn: "p456-cancer", description: "Metastatic non-small cell lung cancer" },
        { id: "p456-crpc", n: 44, containedIn: "p456-cancer", description: "Metastatic castration-resistant prostate cancer" },
        { id: "p456-high-tmb", n: 6, containedIn: "p456-cancer", description: "High tumour mutation burden in biopsy tissue" },
        { id: "p456-amplifications", n: 5, containedIn: "p456-cancer", description: "Actionable gene amplifications in biopsy tissue" },
        { id: "p456-fraction", n: 105, containedIn: "p456-cancer", description: "Evaluable circulating tumour DNA fraction" },
        { id: "p456-nonhyper", containedIn: "p456-cancer", description: "Non-hypermutated samples. The figure and text give different counts." },
        { id: "p456-wbc", containedIn: "p456-all", description: "Direct white blood cell analysis in Figure 5" },
        { id: "p456-wbc-cancer", n: 114, containedIn: ["p456-wbc", "p456-cancer"], description: "Cancer cases in the white blood cell analysis" },
        { id: "p456-wbc-history", description: "White blood cell analysis by prior chemotherapy or radiotherapy", containedIn: "p456-all" },
      ],
      // A binding can represent all three cancers together. The claim's
      // situation has one cancer, so spell out the pooled population twice.
      bindings: [{ result: pooled, population: [breast, lung, prostate], endpoint: "ctdna-detection", comparatorKind: "none" }],
      claims: [{
        id: pooled + "-claim", kind: "rate", situation: lung, outcome: { endpoint: "ctdna-detection" },
        statement: "In Razavi’s study of metastatic breast, non-small cell lung and castration-resistant prostate cancers, plasma sequencing detected at least one biopsy mutation in 104 of 124 patients (84%).",
        evidence: [{
          result: pooled, direction: "supports", inference: "observational-rate",
          applicability: { cancer: "The rate combines all three cancer groups. Lung cancer has a separate estimate." },
        }],
      }],
      defeaters: [{
        id: pooled + "-claim-no-control", target: { claim: pooled + "-claim" }, basis: { result: pooled },
        kind: "undercutting", status: "open",
        statement: "This uncontrolled detection rate applies to people with evaluable plasma and tumour samples. It cannot tell us whether testing improved treatment outcomes.",
      }],
    },
    "metastatic-prostate": { cohorts: [], bindings: [], claims: [], defeaters: [] },
  },
  designs: {
    // Keep the unselected breast subgroup with the mixed study. No receptor subtype was required.
    mbc: { slice: "metastatic-nsclc", population: breast, comparatorKind: "none" },
    nsclc: { slice: "metastatic-nsclc", population: lung, comparatorKind: "none" },
    crpc: { slice: "metastatic-prostate", population: prostate, comparatorKind: "none" },
  },
  rules: {
    kind: () => "rate", inference: () => "observational-rate",
    uncontrolled: { when: () => true, note: "This uncontrolled subgroup forms part of the pooled study. " },
  },
  readings: [
    ["31768066-detection-mbc", "mbc", "ctdna-detection",
      "The estimate combines breast cancer subtypes and applies to this research assay.",
      "In Razavi’s study, plasma sequencing detected at least one biopsy mutation in 95% of 39 patients with metastatic breast cancer."],
    ["31768066-detection-nsclc", "nsclc", "ctdna-detection",
      "The assay missed some known tumour mutations. A negative result cannot exclude cancer.",
      "In Razavi’s study, plasma sequencing detected at least one biopsy mutation in 76% of 41 patients with metastatic non-small cell lung cancer."],
    ["31768066-detection-crpc", "crpc", "ctdna-detection",
      "The estimate applies to patients with both a usable biopsy and a plasma sample.",
      "In Razavi’s study, plasma sequencing detected at least one biopsy mutation in 82% of 44 patients with metastatic castration-resistant prostate cancer."],
  ],
});
