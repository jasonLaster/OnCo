import batch from "../paper-results-fulltext-pool519-calgb-2026-12-18.json";
import { definePool } from "./ingestion-pool";

const trial = "calgb-40601";
const population = {
  cancer: "breast-cancer", receptorStatus: ["her2-positive"], phase: ["neoadjuvant"], clinicalStage: ["II", "III"],
} as const;
const measured = { slice: "her2-residual", population, comparatorKind: "none" } as const;

// The marker groups were measured across regimens. Protein and RNA levels by
// response are assay outcomes and stay on the paper, as do the external models.
export const pool519 = definePool({
  pool: 519, results: batch, prefix: "40480221-",
  additions: {
    "her2-residual": {
      cohorts: [
        { id: "p519-all", trial, description: "CALGB 40601 randomised population", n: 305 },
        { id: "p519-sampled", trial, description: "CALGB 40601 patients with frozen biopsies supplied", n: 117, containedIn: "p519-all" },
        { id: "p519-pg", trial, description: "CALGB 40601 patients with usable biopsies", n: 54, containedIn: ["p519-sampled", "p519-combined"] },
        { id: "p519-unamplified", trial, description: "No amplification of ERBB2 detected in the research samples", n: 4, containedIn: "p519-pg" },
        { id: "p519-combined", description: "Combined CALGB 40601 and DP1 proteogenomic series", n: 68 },
        { id: "p519-trast", trial, description: "Trastuzumab arms in the protein discovery analysis after exclusions", containedIn: "p519-pg" },
        { id: "p519-thl", trial, description: "Paclitaxel, trastuzumab and lapatinib discovery group", containedIn: "p519-trast" },
        { id: "p519-th", trial, description: "Paclitaxel and trastuzumab discovery group", containedIn: "p519-trast" },
        { id: "p519-rna", trial, description: "Larger CALGB 40601 RNA sequencing series", containedIn: "p519-all" },
        { id: "p519-external", description: "External RNA datasets from four neoadjuvant studies" },
      ],
      claims: [], bindings: [], defeaters: [],
    },
  },
  designs: {
    calgb: measured,
    combined: { ...measured, population: { cancer: "breast-cancer", receptorStatus: ["her2-positive"], phase: ["neoadjuvant"] } },
  },
  limits: {
    small: "This subgroup was very small. The research biopsy could differ from the sample used for diagnosis.",
    pooled: "The pooled analysis includes the same trial biopsies and a separate series with different treatment. It cannot establish which medicine works better.",
    survival: "The authors compared tumour measurements across treatments. Other tumour features could explain the association. The text gives no survival effect size, group sizes or follow-up duration.",
    null: "The text gives no estimate or interval. A difference could have gone undetected, and the marker groups were not randomly assigned.",
  },
  rules: {
    kind: r => r.kind === "observed-proportion" ? "rate" : "prognosis",
    inference: r => r.kind === "observed-proportion" ? "rate-description" : "prognostic-association",
  },
  readings: [
    ["non-pcr", "calgb", "pathologic-complete-response", "small",
      "In Jaehnig and colleagues’ study of clinically HER2-positive breast cancer treated with paclitaxel and targeted therapy before surgery, all four women without evidence of gene amplification in their research samples had residual disease."],
    ["pooled", "combined", "pathologic-complete-response", "pooled",
      "In Jaehnig and colleagues’ pooled study of clinically HER2-positive breast cancer treated before surgery, all five suspected false positives among 68 cases lacked a pathological complete response (Fisher’s exact p = 0.04)."],
    ["os-gprc5a", "calgb", "overall-survival", "survival",
      "In Jaehnig and colleagues’ study of HER2-positive breast cancer treated with paclitaxel and targeted therapy before surgery, overall survival was shorter in the highest quarter of tumour GPRC5A RNA levels than in the rest of the group (p = 0.0056)."],
    ["os-tpbg", "calgb", "overall-survival", "survival",
      "In Jaehnig and colleagues’ study of HER2-positive breast cancer treated with paclitaxel and targeted therapy before surgery, overall survival was shorter in the highest quarter of tumour TPBG RNA levels than in the rest of the group (p = 0.028)."],
    ["os-neu1", "calgb", "overall-survival", "null",
      "In Jaehnig and colleagues’ study of HER2-positive breast cancer treated with paclitaxel and targeted therapy before surgery, overall survival did not differ significantly between the highest quarter of tumour NEU1 RNA levels and the rest of the group."],
    ["os-sp140l", "calgb", "overall-survival", "null",
      "In Jaehnig and colleagues’ study of HER2-positive breast cancer treated with paclitaxel and targeted therapy before surgery, overall survival did not differ significantly between the highest quarter of tumour SP140L RNA levels and the rest of the group."],
  ],
});
