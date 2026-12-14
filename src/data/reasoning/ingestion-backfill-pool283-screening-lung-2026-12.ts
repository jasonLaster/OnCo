import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool283-screening-lung-2026-12.json";
import { definePool } from "./ingestion-pool";

// JATS SHA-256 before parsing
// PMC7352838  739d91185fb96292349cd51ef2073d5817a40cc7ed4adf63eafb2422a3bf69bd
// PMC7641983  2e8b5978bba14e0647b99a04b7f3819901e021d948bda50166242b3411b9693e
// cancers-12-01442-s001.pdf  675d06274704e4bac43098276568f4e9fa95ab633df9cd5d5265df50ac21b8e3

// Screening performance stays with the paper. The lung comparisons below span all
// three classes. The treated versus untreated estimate is restricted to altered
// tumours, a population the situation vocabulary cannot identify.
const slice = "metastatic-nsclc";
const population: Situation = { cancer: "nsclc", clinicalStage: ["IV"] };

export const pool283 = definePool({
  pool: 283, results: batch, prefix: "p283-",
  additions: {
    [slice]: {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p283-seq", n: 4813, description: "Patients with non-small-cell lung cancer who had tumour sequencing at Memorial Sloan Kettering" },
        { id: "p283-altered", n: 407, containedIn: "p283-seq", description: "Patients whose tumours had a SMARCA4 alteration" },
        { id: "p283-ihc", n: 86, containedIn: "p283-altered", description: "Altered tumours with enough tissue for protein staining" },
        { id: "p283-advanced", containedIn: "p283-seq", description: "Metastatic cases with altered SMARCA4 and a random sample of wild-type cases tested over the same period" },
        { id: "p283-advanced-altered", containedIn: ["p283-advanced", "p283-altered"], description: "Metastatic cases with altered SMARCA4" },
        { id: "p283-kras", n: 374, containedIn: "p283-advanced", description: "Metastatic cases with a KRAS mutation" },
        { id: "p283-ici", n: 570, containedIn: "p283-advanced", description: "Patients who received a checkpoint inhibitor" },
        { id: "p283-response", n: 445, containedIn: "p283-ici", description: "Checkpoint inhibitor recipients with a response assessment" },
      ],
    },
  },
  designs: {
    metastatic: { slice, population, regimen: "SMARCA4 class in metastatic disease" },
    treated: { slice, population, regimen: "SMARCA4 class among checkpoint inhibitor recipients" },
  },
  rules: { kind: () => "prognosis", inference: () => "prognostic-association" },
  limits: {
    prognosis: "This retrospective study at one centre sampled patients without an alteration for comparison. Other differences between groups may have affected survival.",
    response: "Only some recipients had a response assessment. This comparison did not adjust for other differences between the groups or test whether treatment benefit varied by gene status.",
    treated: "The comparison included only people who received checkpoint inhibitors. It cannot establish equal outcomes or whether treatment benefit varies by gene status.",
  },
  readings: [
    ["prognosis", "metastatic", "overall-survival", "prognosis", "In metastatic non-small-cell lung cancer, survival from metastatic diagnosis was shorter with either class of SMARCA4 alteration than with wild-type SMARCA4."],
    ["response", "treated", "objective-response", "response", "Among checkpoint inhibitor recipients with a response assessment, the response rate was highest in SMARCA4 class 1 in the unadjusted analysis."],
    ["ici-pfs", "treated", "progression-free-survival", "treated", "Among checkpoint inhibitor recipients, the study found no clear difference in progression-free survival from treatment start by SMARCA4 status."],
    ["ici-os", "treated", "overall-survival", "treated", "Among checkpoint inhibitor recipients, the study found no clear difference in overall survival from treatment start by SMARCA4 status."],
  ],
});
