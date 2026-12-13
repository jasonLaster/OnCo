import batch from "../paper-results-fulltext-pool232-pancreatic-2026-12.json";
import { definePool, type PoolDesign } from "./ingestion-pool";

// SHA-256 before parsing PMC JATS
// PMC5844844  87b7e4ad8e5fe7ad474e6e9fd5a2ac97e343380e39e679ae1233ae95400d3673
// PMC6859823  9d83f5e1ac254c9f7001093d776294fa133e1fb4326f404fc38ac5e3acbb64d3

// Qian included people treated before surgery as well as people who had surgery first.
const resected: PoolDesign = {
  slice: "pancreatic-first",
  population: { cancer: "pancreatic", phase: ["adjuvant-after-primary-surgery", "post-neoadjuvant"] },
  intervention: [], comparator: [], comparatorKind: "none",
};
const observation = (id: string) => ({ kind: "observation" as const, id });
const contrast = (marker: string, reference: string): PoolDesign => ({
  ...resected, intervention: [observation(marker)], comparator: [observation(reference)], comparatorKind: "active",
});

// Marker prevalence has no matching outcome in this slice. The paired assays and
// imaging in the case report describe one patient and cannot estimate response rates.
export const pool232 = definePool({
  pool: 232, prefix: "p232-", results: batch,
  additions: {
    "pancreatic-first": {
      bindings: [], claims: [], defeaters: [],
      // Totals are sums of mutually exclusive groups in Table 1. Neither
      // outcome's analysis set is assumed to be a subset of the other.
      cohorts: [
        { id: "p232-resected", n: 356, description: "Qian and colleagues, pancreatic ductal adenocarcinoma resected at three centres" },
        { id: "p232-dfs", n: 335, containedIn: "p232-resected", overlapsWith: ["p232-os"], description: "Qian, disease-free survival by tumour marker after surgery" },
        { id: "p232-os", n: 338, containedIn: "p232-resected", description: "Qian, overall survival by tumour marker after surgery" },
      ],
    },
  },
  designs: {
    all: resected,
    kras: contrast("kras-mutation", "wild-type-kras"),
    cdkn2a: contrast("loss-of-cdkn2a-staining", "intact-cdkn2a-staining"),
    smad4: contrast("loss-of-smad4-staining", "intact-smad4-staining"),
    tp53: contrast("altered-tp53", "wild-type-tp53"),
    g12v: contrast("kras-g12v", "kras-g12d"),
    g12r: contrast("kras-g12r", "kras-g12d"),
    other: contrast("other-kras-codon", "kras-g12d"),
    double: contrast("two-kras-codon-mutations", "kras-g12d"),
    wt: contrast("wild-type-kras", "kras-g12d"),
    three: contrast("three-altered-drivers", "zero-to-two-altered-drivers"),
    four: contrast("four-altered-drivers", "zero-to-two-altered-drivers"),
    kst: contrast("kras-smad4-and-tp53-alterations", "zero-to-two-altered-drivers"),
    kct: contrast("kras-cdkn2a-and-tp53-alterations", "zero-to-two-altered-drivers"),
    kcs: contrast("kras-cdkn2a-and-smad4-alterations", "zero-to-two-altered-drivers"),
  },
  limits: {
    series: "These medians describe people who had surgery at the participating centres. Treatment varied and the study did not compare treatment strategies.",
    observed: "These are unadjusted estimates for groups defined by tumour testing after resection. Other differences between the groups could explain some of the variation.",
    markers: "The researchers tested several markers. Adjustment for patient, tumour and treatment factors cannot rule out other differences or show which therapy works better.",
    small: "One group was small and the researchers tested several markers. This association after surgery cannot establish a treatment benefit.",
    uncertain: "The confidence interval includes no difference. The study cannot establish that the groups have the same outlook or identify which treatment would help.",
  },
  rules: {
    kind: r => r.groupBasis === "single-group" ? "rate" : "prognosis",
    inference: r => r.groupBasis === "single-group" ? "observational-rate" : "prognostic-association",
    applicability: () => ({}), // The default imprecision note applies to treatment effects only.
  },
  readings: [
    ["all-dfs", "all", "disease-free-survival", "series", "In this pancreatic cancer cohort, median time to recurrence after surgery was 13.1 months."],
    ["kras-dfs-hr", "kras", "disease-free-survival", "small", "After surgery for pancreatic cancer, the adjusted hazard ratio for recurrence was 1.72 comparing KRAS mutation with wild-type KRAS."],
    ["kras-dfs-median", "kras", "disease-free-survival", "observed", "After surgery for pancreatic cancer, median time to recurrence was 12.3 months with KRAS mutation and 16.2 months with wild-type KRAS."],
    ["kras-dfs-y2", "kras", "disease-free-survival", "observed", "At 2 years after surgery for pancreatic cancer, an estimated 27.5% with KRAS mutation and 30.2% with wild-type KRAS were free of recurrence."],
    ["kras-dfs-y5", "kras", "disease-free-survival", "observed", "At 5 years after surgery for pancreatic cancer, an estimated 12.4% with KRAS mutation and 20.2% with wild-type KRAS were free of recurrence."],
    ["cdkn2a-dfs-hr", "cdkn2a", "disease-free-survival", "markers", "After surgery for pancreatic cancer, the adjusted hazard ratio for recurrence was 1.62 comparing loss of CDKN2A staining with intact CDKN2A staining."],
    ["cdkn2a-dfs-median", "cdkn2a", "disease-free-survival", "observed", "After surgery for pancreatic cancer, median time to recurrence was 11.5 months with loss of CDKN2A staining and 14.8 months with intact CDKN2A staining."],
    ["cdkn2a-dfs-y2", "cdkn2a", "disease-free-survival", "observed", "At 2 years after surgery for pancreatic cancer, an estimated 26% with loss of CDKN2A staining and 31.2% with intact CDKN2A staining were free of recurrence."],
    ["cdkn2a-dfs-y5", "cdkn2a", "disease-free-survival", "observed", "At 5 years after surgery for pancreatic cancer, an estimated 11.5% with loss of CDKN2A staining and 16.9% with intact CDKN2A staining were free of recurrence."],
    ["smad4-dfs-hr", "smad4", "disease-free-survival", "uncertain", "After surgery for pancreatic cancer, the adjusted hazard ratio for recurrence was 1.18 comparing loss of SMAD4 staining with intact SMAD4 staining. The interval included no difference."],
    ["smad4-dfs-median", "smad4", "disease-free-survival", "observed", "After surgery for pancreatic cancer, median time to recurrence was 13.6 months with loss of SMAD4 staining and 11.5 months with intact SMAD4 staining."],
    ["smad4-dfs-y2", "smad4", "disease-free-survival", "observed", "At 2 years after surgery for pancreatic cancer, an estimated 28.4% with loss of SMAD4 staining and 27.1% with intact SMAD4 staining were free of recurrence."],
    ["smad4-dfs-y5", "smad4", "disease-free-survival", "observed", "At 5 years after surgery for pancreatic cancer, an estimated 12.3% with loss of SMAD4 staining and 14.4% with intact SMAD4 staining were free of recurrence."],
    ["tp53-dfs-hr", "tp53", "disease-free-survival", "markers", "After surgery for pancreatic cancer, the adjusted hazard ratio for recurrence was 1.33 comparing altered TP53 with wild-type TP53."],
    ["tp53-dfs-median", "tp53", "disease-free-survival", "observed", "After surgery for pancreatic cancer, median time to recurrence was 10.8 months with altered TP53 and 14.8 months with wild-type TP53."],
    ["tp53-dfs-y2", "tp53", "disease-free-survival", "observed", "At 2 years after surgery for pancreatic cancer, an estimated 25.7% with altered TP53 and 31.4% with wild-type TP53 were free of recurrence."],
    ["tp53-dfs-y5", "tp53", "disease-free-survival", "observed", "At 5 years after surgery for pancreatic cancer, an estimated 12.6% with altered TP53 and 13.9% with wild-type TP53 were free of recurrence."],
    ["g12v-dfs-hr", "g12v", "disease-free-survival", "markers", "After surgery for pancreatic cancer, the adjusted hazard ratio for recurrence was 0.57 comparing KRAS G12V with KRAS G12D."],
    ["g12r-dfs-hr", "g12r", "disease-free-survival", "uncertain", "After surgery for pancreatic cancer, the adjusted hazard ratio for recurrence was 0.67 comparing KRAS G12R with KRAS G12D. The interval included no difference."],
    ["other-dfs-hr", "other", "disease-free-survival", "uncertain", "After surgery for pancreatic cancer, the adjusted hazard ratio for recurrence was 0.63 comparing other KRAS codon with KRAS G12D. The interval included no difference."],
    ["double-dfs-hr", "double", "disease-free-survival", "small", "After surgery for pancreatic cancer, the adjusted hazard ratio for recurrence was 0.27 comparing two KRAS codon mutations with KRAS G12D."],
    ["wt-dfs-hr", "wt", "disease-free-survival", "small", "After surgery for pancreatic cancer, the adjusted hazard ratio for recurrence was 0.38 comparing wild-type KRAS with KRAS G12D."],
    ["three-dfs-hr", "three", "disease-free-survival", "markers", "After surgery for pancreatic cancer, the adjusted hazard ratio for recurrence was 1.37 comparing three altered drivers with zero to two altered drivers."],
    ["four-dfs-hr", "four", "disease-free-survival", "markers", "After surgery for pancreatic cancer, the adjusted hazard ratio for recurrence was 1.79 comparing four altered drivers with zero to two altered drivers."],
    ["kst-dfs-hr", "kst", "disease-free-survival", "uncertain", "After surgery for pancreatic cancer, the adjusted hazard ratio for recurrence was 1.16 comparing KRAS, SMAD4 and TP53 alterations with zero to two altered drivers. The interval included no difference."],
    ["kct-dfs-hr", "kct", "disease-free-survival", "markers", "After surgery for pancreatic cancer, the adjusted hazard ratio for recurrence was 1.51 comparing KRAS, CDKN2A and TP53 alterations with zero to two altered drivers."],
    ["kcs-dfs-hr", "kcs", "disease-free-survival", "uncertain", "After surgery for pancreatic cancer, the adjusted hazard ratio for recurrence was 1.27 comparing KRAS, CDKN2A and SMAD4 alterations with zero to two altered drivers. The interval included no difference."],
    ["all-os", "all", "overall-survival", "series", "In this pancreatic cancer cohort, median overall survival after surgery was 21.0 months."],
    ["kras-os-hr", "kras", "overall-survival", "uncertain", "After surgery for pancreatic cancer, the adjusted hazard ratio for death was 1.55 comparing KRAS mutation with wild-type KRAS. The interval included no difference."],
    ["kras-os-median", "kras", "overall-survival", "observed", "After surgery for pancreatic cancer, median overall survival was 20.3 months with KRAS mutation and 38.6 months with wild-type KRAS."],
    ["kras-os-y2", "kras", "overall-survival", "observed", "At 2 years after surgery for pancreatic cancer, an estimated 44.5% with KRAS mutation and 63% with wild-type KRAS were alive."],
    ["kras-os-y5", "kras", "overall-survival", "observed", "At 5 years after surgery for pancreatic cancer, an estimated 13% with KRAS mutation and 30.2% with wild-type KRAS were alive."],
    ["cdkn2a-os-hr", "cdkn2a", "overall-survival", "markers", "After surgery for pancreatic cancer, the adjusted hazard ratio for death was 1.44 comparing loss of CDKN2A staining with intact CDKN2A staining."],
    ["cdkn2a-os-median", "cdkn2a", "overall-survival", "observed", "After surgery for pancreatic cancer, median overall survival was 19.7 months with loss of CDKN2A staining and 24.6 months with intact CDKN2A staining."],
    ["cdkn2a-os-y2", "cdkn2a", "overall-survival", "observed", "At 2 years after surgery for pancreatic cancer, an estimated 42.3% with loss of CDKN2A staining and 53.8% with intact CDKN2A staining were alive."],
    ["cdkn2a-os-y5", "cdkn2a", "overall-survival", "observed", "At 5 years after surgery for pancreatic cancer, an estimated 11.9% with loss of CDKN2A staining and 19.5% with intact CDKN2A staining were alive."],
    ["smad4-os-hr", "smad4", "overall-survival", "uncertain", "After surgery for pancreatic cancer, the adjusted hazard ratio for death was 1.07 comparing loss of SMAD4 staining with intact SMAD4 staining. The interval included no difference."],
    ["smad4-os-median", "smad4", "overall-survival", "observed", "After surgery for pancreatic cancer, median overall survival was 20.5 months with loss of SMAD4 staining and 21.3 months with intact SMAD4 staining."],
    ["smad4-os-y2", "smad4", "overall-survival", "observed", "At 2 years after surgery for pancreatic cancer, an estimated 43% with loss of SMAD4 staining and 49.1% with intact SMAD4 staining were alive."],
    ["smad4-os-y5", "smad4", "overall-survival", "observed", "At 5 years after surgery for pancreatic cancer, an estimated 12.9% with loss of SMAD4 staining and 15.8% with intact SMAD4 staining were alive."],
    ["tp53-os-hr", "tp53", "overall-survival", "uncertain", "After surgery for pancreatic cancer, the adjusted hazard ratio for death was 1.18 comparing altered TP53 with wild-type TP53. The interval included no difference."],
    ["tp53-os-median", "tp53", "overall-survival", "observed", "After surgery for pancreatic cancer, median overall survival was 20.3 months with altered TP53 and 24.6 months with wild-type TP53."],
    ["tp53-os-y2", "tp53", "overall-survival", "observed", "At 2 years after surgery for pancreatic cancer, an estimated 43.5% with altered TP53 and 50.7% with wild-type TP53 were alive."],
    ["tp53-os-y5", "tp53", "overall-survival", "observed", "At 5 years after surgery for pancreatic cancer, an estimated 12.3% with altered TP53 and 18.7% with wild-type TP53 were alive."],
    ["g12v-os-hr", "g12v", "overall-survival", "markers", "After surgery for pancreatic cancer, the adjusted hazard ratio for death was 0.63 comparing KRAS G12V with KRAS G12D."],
    ["g12r-os-hr", "g12r", "overall-survival", "uncertain", "After surgery for pancreatic cancer, the adjusted hazard ratio for death was 0.82 comparing KRAS G12R with KRAS G12D. The interval included no difference."],
    ["other-os-hr", "other", "overall-survival", "uncertain", "After surgery for pancreatic cancer, the adjusted hazard ratio for death was 0.83 comparing other KRAS codon with KRAS G12D. The interval included no difference."],
    ["double-os-hr", "double", "overall-survival", "uncertain", "After surgery for pancreatic cancer, the adjusted hazard ratio for death was 0.55 comparing two KRAS codon mutations with KRAS G12D. The interval included no difference."],
    ["wt-os-hr", "wt", "overall-survival", "small", "After surgery for pancreatic cancer, the adjusted hazard ratio for death was 0.5 comparing wild-type KRAS with KRAS G12D."],
    ["three-os-hr", "three", "overall-survival", "uncertain", "After surgery for pancreatic cancer, the adjusted hazard ratio for death was 1.22 comparing three altered drivers with zero to two altered drivers. The interval included no difference."],
    ["three-os-y5", "three", "overall-survival", "observed", "Five years after surgery for pancreatic cancer, estimated survival was 14.1% with three altered drivers and 18.4% with zero to two."],
    ["four-os-hr", "four", "overall-survival", "uncertain", "After surgery for pancreatic cancer, the adjusted hazard ratio for death was 1.38 comparing four altered drivers with zero to two altered drivers. The interval included no difference."],
    ["four-os-y5", "four", "overall-survival", "observed", "Five years after surgery for pancreatic cancer, estimated survival was 8.2% with four altered drivers and 18.4% with zero to two."],
    ["kst-os-hr", "kst", "overall-survival", "uncertain", "After surgery for pancreatic cancer, the adjusted hazard ratio for death was 1.08 comparing KRAS, SMAD4 and TP53 alterations with zero to two altered drivers. The interval included no difference."],
    ["kct-os-hr", "kct", "overall-survival", "uncertain", "After surgery for pancreatic cancer, the adjusted hazard ratio for death was 1.38 comparing KRAS, CDKN2A and TP53 alterations with zero to two altered drivers. The interval included no difference."],
    ["kcs-os-hr", "kcs", "overall-survival", "uncertain", "After surgery for pancreatic cancer, the adjusted hazard ratio for death was 1.28 comparing KRAS, CDKN2A and SMAD4 alterations with zero to two altered drivers. The interval included no difference."],
  ],
});
