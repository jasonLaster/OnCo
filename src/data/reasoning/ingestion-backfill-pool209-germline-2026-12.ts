import batch from "../paper-results-fulltext-pool209-germline-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC4986616  2a1266e41849ae84b3fa9efd25954540fed813b12f9d63351036e2dddd5e0f04
// PMC6092184  55035a5b816de45fbbcb3e9c78aeb54d9847763a95e4a67386cce40196521c5c

// The graph has no endpoint for germline prevalence, family history, second
// alleles or case-control odds. Only the pancreatic survival analysis measures
// an outcome the graph can represent. Neither study assigned treatment.
export const pool209 = definePool({
  pool: 209, results: batch,
  additions: {
    "metastatic-prostate": {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p209-met", n: 692, description: "Pritchard, men with metastatic prostate cancer from seven US and UK series" },
        { id: "p209-series-1", n: 150, containedIn: "p209-met", description: "Stand Up To Cancer and Prostate Cancer Foundation discovery series" },
        { id: "p209-series-2", n: 84, containedIn: "p209-met", description: "Stand Up To Cancer and Prostate Cancer Foundation validation series" },
        { id: "p209-series-3", n: 131, containedIn: "p209-met", description: "Royal Marsden Hospital series" },
        { id: "p209-series-4", n: 91, containedIn: "p209-met", description: "University of Washington series" },
        { id: "p209-series-5", n: 69, containedIn: "p209-met", description: "Weill Cornell Medical College series" },
        { id: "p209-series-6", n: 43, containedIn: "p209-met", description: "University of Michigan series" },
        { id: "p209-series-7", n: 124, containedIn: "p209-met", description: "Memorial Sloan Kettering Cancer Center series" },
        { id: "p209-tested-561", n: 561, containedIn: "p209-met", description: "Men with sufficient sequencing coverage for BAP1, BARD1, BRIP1 or FAM175A" },
        { id: "p209-tested-437", n: 437, containedIn: "p209-met", description: "Men with sufficient sequencing coverage for GEN1" },
        { id: "p209-tested-534", n: 534, containedIn: "p209-met", description: "Men with sufficient sequencing coverage for CHEK2" },
        { id: "p209-gleason", containedIn: "p209-met", description: "Men with a recorded Gleason score" },
        { id: "p209-fh", n: 609, containedIn: "p209-met", description: "Men with family history data, including carriers and noncarriers" },
        { id: "p209-tumour", n: 61, containedIn: "p209-met", description: "Germline mutation carriers with tumour sequencing" },
        { id: "p209-met-tcga", description: "Metastatic series compared with men with localized prostate cancer in The Cancer Genome Atlas" },
        { id: "p209-met-low", containedIn: "p209-met-tcga", description: "Metastatic series compared with localized low to intermediate risk cases" },
        { id: "p209-met-high", containedIn: "p209-met-tcga", description: "Metastatic series compared with localized high risk cases" },
        { id: "p209-met-exac", description: "Metastatic series compared with ExAC excluding TCGA cancer cases, with coverage varying by variant" },
        { id: "p209-met-exac-sensitivity", containedIn: "p209-met-exac", description: "ExAC comparison excluding the metastatic discovery series" },
      ],
    },
    "prostate-localised": {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p209-tcga", n: 499, containedIn: "p209-met-tcga", description: "Pritchard, men with localized prostate cancer and germline exome data in The Cancer Genome Atlas" },
      ],
    },
    "pancreatic-first": {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p209-mayo", n: 3030, description: "Hu, Mayo Clinic registry participants with pancreatic ductal adenocarcinoma and usable sequencing data" },
        { id: "p209-prior", n: 495, containedIn: "p209-mayo", description: "Participants with a primary cancer before pancreatic cancer" },
        { id: "p209-staged", n: 3021, containedIn: "p209-mayo", description: "Participants with known stage at diagnosis" },
        { id: "p209-gnomad", description: "Hu, 2,999 cases with eligible race and ethnicity data compared with gnomAD controls. The control denominator varies by gene." },
        { id: "p209-mayo-exac", description: "Hu, sensitivity analysis comparing pancreatic cancer cases with ExAC controls excluding TCGA" },
        { id: "p209-survival", n: 2698, containedIn: "p209-mayo", description: "Participants diagnosed at Mayo within three months of their initial diagnosis" },
      ],
    },
  },
  designs: {
    survival: { slice: "pancreatic-first", population: { cancer: "pancreatic" }, intervention: [], comparator: [] },
  },
  limits: {
    median: "These medians describe people diagnosed at Mayo within three months of their first diagnosis. Differences in age or disease stage could affect the comparison.",
    adjusted: "The confidence interval includes no difference. The researchers accounted for age, sex and disease stage. They did not test whether carriers benefit more from any treatment.",
  },
  rules: {
    kind: () => "prognosis",
    inference: () => "prognostic-association",
    applicability: () => ({}),
  },
  readings: [
    ["p209-os-median", "survival", "overall-survival", "median",
      "In the Mayo pancreatic cancer study, median survival from diagnosis was 13.6 months for people with an inherited mutation in one of the six associated genes and 11.4 months for noncarriers."],
    ["p209-os-hr", "survival", "overall-survival", "adjusted",
      "The Mayo pancreatic cancer study found no clear link between carrying a mutation in one of the six associated genes and survival after diagnosis. The adjusted hazard ratio for death was 0.86 with a 95% confidence interval of 0.72 to 1.02."],
  ],
});
