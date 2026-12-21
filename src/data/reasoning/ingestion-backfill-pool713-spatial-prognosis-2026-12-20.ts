import batch from "../paper-results-fulltext-pool713-spatial-prognosis-2026-12-20.json";
import type { Situation } from "@/lib/reasoning/situation";
import { definePool, type PoolDesign, type PoolReading, type PoolRules, type SliceAdditions } from "./ingestion-pool";

const advancedGastricIci: Situation = {
  cancer: "gastric",
  phase: ["metastatic-first-line", "metastatic-later-line"],
  resectability: ["locally-advanced", "metastatic"],
};

const resectedGastric: Situation = {
  cancer: "gastric",
  resectability: ["resectable"],
};

const earlyTnbc: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  phase: ["adjuvant-after-primary-surgery"],
};

const neoadjuvantTnbc: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  phase: ["neoadjuvant"],
};

const designs = {
  gastricIci: {
    slice: "gastric-gej-treatment",
    population: advancedGastricIci,
    intervention: [],
    comparator: [],
    comparatorKind: "observation",
  },
  gastricResected: {
    slice: "gastric-gej-treatment",
    population: resectedGastric,
    intervention: [],
    comparator: [],
    comparatorKind: "observation",
  },
  tnbcEarly: {
    slice: "tnbc-residual",
    population: earlyTnbc,
    intervention: [],
    comparator: [],
    comparatorKind: "observation",
  },
  tnbcNeoadjuvant: {
    slice: "tnbc-residual",
    population: neoadjuvantTnbc,
    intervention: [],
    comparator: [],
    comparatorKind: "observation",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  liIci:
    "Retrospective biomarker cohort of advanced gastro-oesophageal cancer treated with immune checkpoint inhibitor monotherapy or chemo-immunotherapy across treatment lines without prospective biomarker-guided randomisation.",
  liTma:
    "Retrospective single-centre tissue microarray cohort of resected treatment-naive gastric cancer; confidence intervals and exact time origin for overall survival were not printed in the main text.",
  wangIspy2:
    "Exploratory retrospective biomarker analysis of public I-SPY2 gene-expression data; arm-level triple-negative breast cancer subgroups have small sample sizes and wide confidence intervals, and false-discovery-rate values did not reach statistical significance in individual TNBC arms.",
  wangMerged:
    "Retrospective pooled bulk RNA-seq validation across ST TNBC, METABRIC, and SCAN-B cohorts treated before routine neoadjuvant immunotherapy; spatial archetypes were projected from bulk expression rather than directly profiled by spatial transcriptomics.",
} as const;

const additions = {
  "gastric-gej-treatment": {
    cohorts: [
      {
        id: "p713-li-stanford-ge-ici",
        n: 98,
        description:
          "Li and colleagues Stanford University retrospective discovery cohort of 98 patients with advanced gastro-oesophageal cancer treated with immune checkpoint inhibitors.",
      },
      {
        id: "p713-li-smu-gastric-ici",
        n: 189,
        description:
          "Li and colleagues Southern Medical University external validation cohort of 189 patients with advanced gastric adenocarcinoma treated with immune checkpoint inhibitors.",
      },
      {
        id: "p713-li-smu-gastric-tma2",
        n: 112,
        description:
          "Li and colleagues Southern Medical University 2nd gastric tissue microarray external validation cohort of 112 treatment-naive patients who underwent surgical resection for gastric cancer.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "tnbc-residual": {
    cohorts: [
      {
        id: "p713-wang-jules-bordet-tnbc",
        n: 92,
        description:
          "Wang and colleagues Institut Jules Bordet retrospective spatial transcriptomics cohort of 92 early-stage triple-negative breast cancer patients undergoing primary surgery followed by adjuvant therapy.",
      },
      {
        id: "p713-wang-ispy2-tnbc",
        n: 363,
        description:
          "Wang and colleagues external validation subset of 363 triple-negative breast cancer patients from the neoadjuvant phase II I-SPY2 trial (GSE194040).",
      },
      {
        id: "p713-wang-ispy2-tnbc-pembro",
        description:
          "Wang and colleagues I-SPY2 neoadjuvant triple-negative breast cancer pembrolizumab arm subset.",
      },
      {
        id: "p713-wang-ispy2-tnbc-ctr",
        description:
          "Wang and colleagues I-SPY2 neoadjuvant triple-negative breast cancer control arm subset.",
      },
      {
        id: "p713-wang-ispy2-tnbc-vc",
        description:
          "Wang and colleagues I-SPY2 neoadjuvant triple-negative breast cancer veliparib plus carboplatin arm subset.",
      },
      {
        id: "p713-wang-merged-tnbc",
        n: 1101,
        description:
          "Wang and colleagues merged bulk RNA-seq early-stage triple-negative breast cancer validation cohort combining ST TNBC, METABRIC, and SCAN-B (N = 1,101).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const rules: PoolRules = {
  applicability() {
    return {};
  },
  kind(r) {
    return r.kind === "observed-proportion" ? "rate" : "prognosis";
  },
  inference(r) {
    return r.kind === "observed-proportion" ? "observational-rate" : "prognostic-association";
  },
};

const readings: readonly PoolReading<keyof typeof designs, keyof typeof limits>[] = [
  [
    "40624052-ici-discovery-pfs",
    "gastricIci",
    "progression-free-survival",
    "liIci",
    "In Li and colleagues' Stanford discovery cohort of 98 patients with advanced gastro-oesophageal cancer treated with immune checkpoint inhibitors, a higher H&E single-cell spatial biomarker value was associated with worse progression-free survival (HR 3.16, 95% CI 1.83 to 5.46; P < 0.001).",
  ],
  [
    "40624052-ici-validation-pfs",
    "gastricIci",
    "progression-free-survival",
    "liIci",
    "In Li and colleagues' Southern Medical University external validation cohort of 189 patients with advanced gastric adenocarcinoma treated with immune checkpoint inhibitors, spatial biomarker positive status was associated with worse progression-free survival (HR 2.32, 95% CI 1.54 to 3.49; P < 0.001).",
  ],
  [
    "40624052-ici-validation-manual-pfs",
    "gastricIci",
    "progression-free-survival",
    "liIci",
    "In Li and colleagues' Southern Medical University external validation cohort of 189 patients with advanced gastric adenocarcinoma treated with immune checkpoint inhibitors, the manual cell annotation comparator did not significantly stratify progression-free survival (HR 1.45, 95% CI 0.98 to 2.15, crosses no effect; P = 0.06).",
  ],
  [
    "40624052-tma2-ln-os",
    "gastricResected",
    "overall-survival",
    "liTma",
    "In Li and colleagues' Southern Medical University 2nd gastric tissue microarray cohort of 112 resected treatment-naive gastric cancer patients, higher lymphocyte-neutrophil spatial proximity from the proposed automated model had an overall survival HR of 2.69 (P = 0.003).",
  ],
  [
    "40624052-tma2-dinovit-os",
    "gastricResected",
    "overall-survival",
    "liTma",
    "In Li and colleagues' Southern Medical University 2nd gastric tissue microarray cohort of 112 resected treatment-naive gastric cancer patients, lymphocyte-neutrophil spatial proximity from the DINO+ViT comparator had an overall survival HR of 1.84 (P = 0.06).",
  ],
  [
    "39592577-ispy2-tnbc-tls-pcr",
    "tnbcNeoadjuvant",
    "pathologic-complete-response",
    "wangIspy2",
    "In Wang and colleagues' external validation in I-SPY2 neoadjuvant triple-negative breast cancer across all arms, a higher 30-gene TLS spatial transcriptomics signature was associated with pathological complete response (OR 2.0, 95% CI 1.3 to 3.1; P = 0.0016, FDR = 0.023).",
  ],
  [
    "39592577-ispy2-tnbc-pembro-tls-pcr",
    "tnbcNeoadjuvant",
    "pathologic-complete-response",
    "wangIspy2",
    "In Wang and colleagues' external validation in the I-SPY2 neoadjuvant triple-negative breast cancer pembrolizumab arm, a higher 30-gene TLS spatial transcriptomics signature had a pathological complete response OR of 6.9 (95% CI 1.1 to 42; P = 0.031, FDR = 0.088).",
  ],
  [
    "39592577-ispy2-tnbc-ctr-tls-pcr",
    "tnbcNeoadjuvant",
    "pathologic-complete-response",
    "wangIspy2",
    "In Wang and colleagues' external validation in the I-SPY2 neoadjuvant triple-negative breast cancer control arm, the 30-gene TLS spatial transcriptomics signature had a pathological complete response OR of 1.6 (95% CI 0.49 to 5, crosses no effect; P = 0.41, FDR = 0.61).",
  ],
  [
    "39592577-ispy2-tnbc-vc-tls-pcr",
    "tnbcNeoadjuvant",
    "pathologic-complete-response",
    "wangIspy2",
    "In Wang and colleagues' external validation in the I-SPY2 neoadjuvant triple-negative breast cancer veliparib plus carboplatin arm, a higher 30-gene TLS spatial transcriptomics signature had a pathological complete response OR of 5.2 (95% CI 1.1 to 25; P = 0.045, FDR = 0.10).",
  ],
  [
    "39592577-merged-sa8-drfs-uni",
    "tnbcEarly",
    "distant-disease-free-survival",
    "wangMerged",
    "In Wang and colleagues' merged ST TNBC, METABRIC, and SCAN-B cohort of 1,101 early-stage triple-negative breast cancer patients, spatial archetype SA8 had a univariable distant relapse-free survival HR of 1.8 (95% CI 1.3 to 2.6; P = 0.0015, FDR = 0.013).",
  ],
  [
    "39592577-merged-sa8-os-uni",
    "tnbcEarly",
    "overall-survival",
    "wangMerged",
    "In Wang and colleagues' merged ST TNBC, METABRIC, and SCAN-B cohort of 1,101 early-stage triple-negative breast cancer patients, spatial archetype SA8 had a univariable overall survival HR of 1.7 (95% CI 1.2 to 2.4; P = 0.0023, FDR = 0.021).",
  ],
  [
    "39592577-merged-sa8-ibcfs-multi",
    "tnbcEarly",
    "invasive-disease-free-survival",
    "wangMerged",
    "In Wang and colleagues' merged ST TNBC, METABRIC, and SCAN-B cohort of 1,101 early-stage triple-negative breast cancer patients, spatial archetype SA8 had an adjusted invasive breast cancer-free survival HR of 1.8 (95% CI 1.2 to 2.5; P = 0.0043, FDR = 0.039).",
  ],
  [
    "39592577-merged-sa8-drfs-multi",
    "tnbcEarly",
    "distant-disease-free-survival",
    "wangMerged",
    "In Wang and colleagues' merged ST TNBC, METABRIC, and SCAN-B cohort of 1,101 early-stage triple-negative breast cancer patients, spatial archetype SA8 had an adjusted distant relapse-free survival HR of 1.6 (95% CI 1.1 to 2.3; P = 0.012, FDR = 0.11).",
  ],
  [
    "39592577-merged-sa8-os-multi",
    "tnbcEarly",
    "overall-survival",
    "wangMerged",
    "In Wang and colleagues' merged ST TNBC, METABRIC, and SCAN-B cohort of 1,101 early-stage triple-negative breast cancer patients, spatial archetype SA8 had an adjusted overall survival HR of 1.5 (95% CI 1.1 to 2.2; P = 0.022, FDR = 0.19).",
  ],
];

export const pool713 = definePool({
  pool: 713,
  results: batch,
  designs,
  limits,
  additions,
  rules,
  readings,
});
