import results from "../paper-results-fulltext-pool463-genomics-2026-12.json";
import { definePool } from "./ingestion-pool";

// The biomarker frequencies have no matching clinical endpoint. BRE09-146 pooled
// the treatment arms, so its survival comparisons describe prognosis only.
const study = "In Hancock’s study of triple-negative breast cancer remaining after preoperative chemotherapy";
const dna = "The researchers selected tumours with high tumour cell content and combined samples from before and after chemotherapy. These exploratory comparisons cannot show which treatment works.";
export const pool463 = definePool({
  pool: 463,
  results,
  additions: {
    "tnbc-residual": {
      cohorts: [
        { id: "p463-bre-dna", n: 75, trial: "nct01074970", overlapsWith: ["p56-bre-all"],
          description: "BRE09-146 patients with residual triple-negative breast cancer, tumour DNA and follow-up" },
        { id: "p463-bre-pairs", n: 18, trial: "nct01074970", containedIn: "p463-bre-dna",
          description: "Patients with DNA profiles at both diagnosis and surgery" },
        { id: "p463-bre-smad", n: 51, trial: "nct01074970", containedIn: "p463-bre-dna",
          description: "Patients in the residual tumour SMAD4 survival analysis" },
      ],
      bindings: [], claims: [], defeaters: [],
    },
  },
  designs: {
    marker: {
      slice: "tnbc-residual",
      population: {
        cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["post-neoadjuvant"],
        pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"],
      },
      comparatorKind: "none",
    },
  },
  rules: {
    kind: () => "prognosis",
    inference: () => "prognostic-association",
    uncontrolled: { when: () => true, note: "This was an uncontrolled analysis of tumour markers. " },
  },
  limits: {
    loss: dna + " The figure caption reverses the order of the group sizes.",
    uncertain: dna + " The caption reverses the group sizes and the interval crosses no effect despite the log-rank result.",
    dna,
    three: dna + " The test covers all three groups together.",
    smad: "The researchers screened many regions and tested survival in a small subset of the same study. The finding needs independent confirmation.",
  },
  readings: [
    ["31383035-loss-dfs", "marker", "disease-free-survival", "loss",
      `${study}, the disease-free survival hazard ratio for TP53 copy loss versus no loss was 2.07 (interval 1.03 to 4.17) among 75 patients.`],
    ["31383035-loss-os", "marker", "overall-survival", "uncertain",
      `${study}, the overall survival hazard ratio for TP53 copy loss versus no loss was 2.07 among 75 patients. The interval of 0.96 to 4.48 crosses no effect.`],
    ["31383035-compound-dfs", "marker", "disease-free-survival", "dna",
      `${study}, the disease-free survival hazard ratio for a compound TP53 mutation versus all other tumours was 2.30 (interval 1.26 to 4.20) among 75 patients.`],
    ["31383035-compound-os", "marker", "overall-survival", "dna",
      `${study}, the overall survival hazard ratio for a compound TP53 mutation versus all other tumours was 2.55 (interval 1.31 to 5.00) among 75 patients.`],
    ["31383035-tp53-three-dfs", "marker", "disease-free-survival", "three",
      `${study}, disease-free survival differed across the low, moderate and high risk groups defined by TP53 changes in 75 patients (log-rank p = 0.02).`],
    ["31383035-tp53-three-os", "marker", "overall-survival", "three",
      `${study}, overall survival differed across the low, moderate and high risk groups defined by TP53 changes in 75 patients (log-rank p = 0.02).`],
    ["31383035-smad4-dfs", "marker", "disease-free-survival", "smad",
      `${study}, the disease-free survival hazard ratio for extra copies of the SMAD4 region versus all other tumours was 2.30 (interval 1.08 to 4.87) among 51 patients.`],
  ],
});
