import results from "../paper-results-fulltext-pool725-glioblastoma-breast-2026-12-20.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const gbm = { slice: "glioblastoma-mgmt", population: { cancer: "glioblastoma" } } as const;
const strategy = (id: string) => ({ kind: "strategy" as const, id });

const designs = {
  ergoDiet: {
    ...gbm,
    intervention: [strategy("ketogenic-diet")],
    comparator: [],
    comparatorKind: "none",
  },
  ergoBevComp: {
    ...gbm,
    intervention: ["bevacizumab-glioma", strategy("ketogenic-diet")],
    comparator: ["bevacizumab-glioma"],
    comparatorKind: "active",
  },
  ergoBevSingle: {
    ...gbm,
    intervention: ["bevacizumab-glioma", strategy("ketogenic-diet")],
    comparator: [],
    comparatorKind: "none",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "glioblastoma-mgmt": {
    bindings: [],
    claims: [],
    defeaters: [],
    cohorts: [
      { id: "p725-ergo-enrolled", description: "ERGO pilot study, adults with recurrent glioblastoma starting an unrestricted ketogenic diet", n: 20 },
      { id: "p725-ergo-ketone-eval", containedIn: "p725-ergo-enrolled", description: "ERGO participants with regular urine ketone analyses during the ketogenic diet", n: 13 },
      { id: "p725-ergo-bev", containedIn: "p725-ergo-enrolled", description: "ERGO participants continuing the ketogenic diet with salvage bevacizumab (alone or with irinotecan)", n: 7 },
      { id: "p725-ergo-bev-comp", description: "ERGO salvage bevacizumab plus ketogenic diet participants compared with a concurrent institutional non-diet bevacizumab cohort", n: 35 },
    ],
  },
} as const satisfies SliceAdditions;

// PMID 30832597 (Narang et al. 2019, TCGA primary breast cancer neoepitope/TMB analysis) is kept unbound at paper level
// because it is a mixed-stage observational TCGA cohort without a specific treatment contrast or matching slice.
export const pool725 = definePool({
  pool: 725,
  results,
  designs,
  additions,
  limits: {
    ergo: "Small single-arm pilot study of 20 adults with recurrent glioblastoma, with no calorie restriction and frequent steroid use.",
    ketosis: "Exploratory subgroup analysis of 13 participants with regular urine ketone testing; ketosis stability was measured after starting the diet and the log-rank comparison did not reach statistical significance.",
    bevComp: "Exploratory non-randomised comparison of 7 self-selected patients who continued the diet with salvage bevacizumab (alone or with irinotecan) against an institutional cohort of 28 non-diet bevacizumab patients; neither response rate nor PFS differed significantly.",
    bevSingle: "Exploratory subset of 7 patients who continued the ketogenic diet with salvage bevacizumab (alone or with irinotecan) after progression on diet alone.",
  },
  rules: {
    kind: (r) => (r.endpointType === "safety" ? "safety" : "rate"),
    inference: (r) => {
      if (r.id === "24728273-pfs-ketosis") return "prognostic-association";
      if (r.id === "24728273-bev-orr" || r.id === "24728273-bev-pfs") return "observational-comparison";
      return "single-arm";
    },
    uncontrolled: {
      when: (_, c) => c.design.comparatorKind === "none",
      note: "There was no concurrent control group.",
    },
    applicability: (r): Record<string, string> => {
      if (r.id === "24728273-pfs-ketosis") {
        return { analysis: "Ketosis stability was an exploratory post-baseline subgroup in 13 evaluable patients." };
      }
      if (r.id === "24728273-bev-pfs6") {
        return { analysis: "Exploratory subset continuing diet with salvage bevacizumab after progression." };
      }
      return {};
    },
  },
  readings: [
    [
      "24728273-discontinuation",
      "ergoDiet",
      "treatment-discontinuation",
      "ergo",
      "In the ERGO pilot study of an unrestricted ketogenic diet in recurrent glioblastoma, 3 of 20 enrolled patients discontinued the diet after 2 to 3 weeks for poor tolerability.",
    ],
    [
      "24728273-grade3-leukocytopenia",
      "ergoDiet",
      "adverse-event",
      "ergo",
      "In the ERGO pilot study of an unrestricted ketogenic diet in recurrent glioblastoma, grade 3 leukocytopenia was present in 1 patient at follow-up (down from 2 at baseline), with no other grade 3 toxicity observed.",
    ],
    [
      "24728273-pfs",
      "ergoDiet",
      "progression-free-survival",
      "ergo",
      "In the ERGO pilot study of an unrestricted ketogenic diet in 20 patients with recurrent glioblastoma, median progression-free survival on the diet alone was 5 weeks (range 3 to 13 weeks).",
    ],
    [
      "24728273-pfs6",
      "ergoDiet",
      "progression-free-survival",
      "ergo",
      "In the ERGO pilot study of an unrestricted ketogenic diet in 20 patients with recurrent glioblastoma, progression-free survival at 6 months on the diet alone was 0%.",
    ],
    [
      "24728273-os",
      "ergoDiet",
      "overall-survival",
      "ergo",
      "In the ERGO pilot study of an unrestricted ketogenic diet in 20 patients with recurrent glioblastoma, median overall survival after starting the diet was 32 weeks.",
    ],
    [
      "24728273-pfs-ketosis",
      "ergoDiet",
      "progression-free-survival",
      "ketosis",
      "In the ERGO pilot study of recurrent glioblastoma, median progression-free survival was 6 weeks among 8 patients with stable urine ketosis versus 3 weeks among 5 patients without stable ketosis (log-rank p = 0.069).",
    ],
    [
      "24728273-bev-orr",
      "ergoBevComp",
      "objective-response",
      "bevComp",
      "In the ERGO pilot study of recurrent glioblastoma, objective response with salvage bevacizumab plus continued ketogenic diet was 6 of 7 versus 17 of 26 evaluable institutional patients on bevacizumab without the diet (Fisher's exact p = 0.4).",
    ],
    [
      "24728273-bev-pfs",
      "ergoBevComp",
      "progression-free-survival",
      "bevComp",
      "In the ERGO pilot study of recurrent glioblastoma, median progression-free survival from salvage bevacizumab was 20.1 weeks (range 12 to 124 weeks) among 7 patients continuing the ketogenic diet versus 16.1 weeks (95% CI 15 to 17 weeks) among 28 institutional patients on bevacizumab without the diet (log-rank p = 0.38).",
    ],
    [
      "24728273-bev-pfs6",
      "ergoBevSingle",
      "progression-free-survival",
      "bevSingle",
      "In the ERGO pilot study of recurrent glioblastoma, 6-month progression-free survival from salvage bevacizumab was 43% among 7 patients who continued the ketogenic diet.",
    ],
  ],
});
