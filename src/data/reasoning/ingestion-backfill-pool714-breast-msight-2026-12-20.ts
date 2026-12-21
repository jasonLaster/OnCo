import batch from "../paper-results-fulltext-pool714-breast-msight-2026-12-20.json";
import type { Situation } from "@/lib/reasoning/situation";
import { definePool, type PoolDesign, type PoolReading, type PoolRules, type SliceAdditions } from "./ingestion-pool";

const neoadjuvantBreastAll: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative", "hr-positive-her2-negative", "her2-positive"],
  phase: ["neoadjuvant"],
};

const designs = {
  neoadjBio: {
    slice: "tnbc-residual",
    population: neoadjuvantBreastAll,
    intervention: [],
    comparator: [],
    comparatorKind: "observation",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  neoadjModel:
    "Retrospective single-centre cohort of 218 breast cancer patients across all receptor subtypes treated predominantly with neoadjuvant chemotherapy without immunotherapy, without paired multiplex immunofluorescence or IHC ground truth in the neoadjuvant cohort, and with no survival endpoints.",
  cd8Conflict:
    "Retrospective single-centre cohort of 218 breast cancer patients across all receptor subtypes treated predominantly with neoadjuvant chemotherapy without immunotherapy, without paired multiplex immunofluorescence ground truth in the neoadjuvant cohort; Supplemental Table 7 prints a slightly higher lower confidence bound than the main text and abstract.",
  spatialExploratory:
    "Retrospective single-centre cohort of 218 breast cancer patients across all receptor subtypes treated predominantly with neoadjuvant chemotherapy without immunotherapy; directional spatial proximity metrics were fitted in separate logistic models without multiplicity correction and lacked paired multiplex immunofluorescence ground truth.",
  extremesExploratory:
    "Exploratory post-hoc percentile stratification of a retrospective single-centre cohort of 218 breast cancer patients across all receptor subtypes without subgroup denominators printed in the text.",
} as const;

const additions = {
  "tnbc-residual": {
    cohorts: [
      {
        id: "p714-msight-neoadjuvant",
        n: 218,
        description:
          "Li and colleagues retrospective University of Chicago cohort of 218 breast cancer patients across all receptor subtypes (753 pre-treatment H&E core-needle biopsy slides) treated with neoadjuvant chemotherapy (predominantly taxane plus anthracycline, with HER2-targeted therapy for HER2-positive disease; 2 received immunotherapy).",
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
    return r.kind === "relative-effect" ? "prognosis" : "rate";
  },
  inference(r) {
    return r.kind === "relative-effect" ? "prognostic-association" : "observational-rate";
  },
};

const readings: readonly PoolReading<keyof typeof designs, keyof typeof limits>[] = [
  [
    "41142474-neoadj-pcr-overall",
    "neoadjBio",
    "pathologic-complete-response",
    "neoadjModel",
    "In Li and colleagues' retrospective cohort of 218 breast cancer patients treated with neoadjuvant chemotherapy, 81 of 218 patients (37%) achieved pathologic complete response.",
  ],
  [
    "41142474-cd8-density-pcr-aor",
    "neoadjBio",
    "pathologic-complete-response",
    "cd8Conflict",
    "In Li and colleagues' retrospective cohort of 218 breast cancer patients treated with neoadjuvant chemotherapy, higher mSIGHT-predicted CD8+ T-cell density was associated with pathologic complete response with an adjusted odds ratio of 1.89 (95% CI 1.23 to 2.80, p = 0.002; Supplemental Table 7 prints a slightly higher lower confidence bound) after adjustment for other predicted immune cell densities, age, grade, tumor size, pathologist TIL annotations, and receptor status.",
  ],
  [
    "41142474-cd8-density-pcr-uor",
    "neoadjBio",
    "pathologic-complete-response",
    "neoadjModel",
    "In Li and colleagues' retrospective cohort of 218 breast cancer patients treated with neoadjuvant chemotherapy, higher mSIGHT-predicted CD8+ T-cell density had an unadjusted odds ratio of 1.37 (95% CI 1.03 to 1.83, p = 0.032) for pathologic complete response.",
  ],
  [
    "41142474-cd4-density-pcr-aor",
    "neoadjBio",
    "pathologic-complete-response",
    "neoadjModel",
    "In Li and colleagues' retrospective cohort of 218 breast cancer patients treated with neoadjuvant chemotherapy, mSIGHT-predicted CD4+ T-cell density had an adjusted odds ratio of 0.82 (95% CI 0.56 to 1.21, p = 0.32; crosses no effect) for pathologic complete response.",
  ],
  [
    "41142474-cd20-density-pcr-aor",
    "neoadjBio",
    "pathologic-complete-response",
    "neoadjModel",
    "In Li and colleagues' retrospective cohort of 218 breast cancer patients treated with neoadjuvant chemotherapy, mSIGHT-predicted CD20+ B-cell density had an adjusted odds ratio of 0.84 (95% CI 0.54 to 1.31, p = 0.441; crosses no effect) for pathologic complete response.",
  ],
  [
    "41142474-tils-pcr-aor",
    "neoadjBio",
    "pathologic-complete-response",
    "neoadjModel",
    "In Li and colleagues' retrospective cohort of 218 breast cancer patients treated with neoadjuvant chemotherapy, each 10% increase in pathologist-annotated TILs had an adjusted odds ratio of 1.25 (95% CI 1.10 to 1.41, p = 0.001) for pathologic complete response.",
  ],
  [
    "41142474-cd20-to-cd8-prox-pcr-aor",
    "neoadjBio",
    "pathologic-complete-response",
    "spatialExploratory",
    "In Li and colleagues' retrospective cohort of 218 breast cancer patients treated with neoadjuvant chemotherapy, higher mSIGHT-predicted spatial proximity of CD20+ B cells to CD8+ T cells had an adjusted odds ratio of 2.76 (95% CI 1.09 to 6.98, p = 0.032) for pathologic complete response.",
  ],
  [
    "41142474-tumor-to-cd8-prox-pcr-aor",
    "neoadjBio",
    "pathologic-complete-response",
    "spatialExploratory",
    "In Li and colleagues' retrospective cohort of 218 breast cancer patients treated with neoadjuvant chemotherapy, higher mSIGHT-predicted spatial proximity of tumor cells to CD8+ T cells had an adjusted odds ratio of 1.84 (95% CI 1.15 to 2.95, p = 0.012) for pathologic complete response.",
  ],
  [
    "41142474-cd8-to-tumor-prox-pcr-aor",
    "neoadjBio",
    "pathologic-complete-response",
    "spatialExploratory",
    "In Li and colleagues' retrospective cohort of 218 breast cancer patients treated with neoadjuvant chemotherapy, higher mSIGHT-predicted spatial proximity of CD8+ T cells to tumor cells had an adjusted odds ratio of 1.26 (95% CI 1.03 to 1.54, p = 0.026) for pathologic complete response.",
  ],
  [
    "41142474-cd4-to-cd8-prox-pcr-aor",
    "neoadjBio",
    "pathologic-complete-response",
    "spatialExploratory",
    "In Li and colleagues' retrospective cohort of 218 breast cancer patients treated with neoadjuvant chemotherapy, higher mSIGHT-predicted spatial proximity of CD4+ T cells to CD8+ T cells had an adjusted odds ratio of 1.56 (95% CI 1.01 to 2.41, p = 0.047) for pathologic complete response.",
  ],
  [
    "41142474-cd4-to-cd20-prox-pcr-aor",
    "neoadjBio",
    "pathologic-complete-response",
    "spatialExploratory",
    "In Li and colleagues' retrospective cohort of 218 breast cancer patients treated with neoadjuvant chemotherapy, mSIGHT-predicted spatial proximity of CD4+ T cells to CD20+ B cells had an adjusted odds ratio of 0.58 (95% CI 0.31 to 1.10, p = 0.097; crosses no effect) for pathologic complete response.",
  ],
  [
    "41142474-cd8-to-cd20-prox-pcr-aor",
    "neoadjBio",
    "pathologic-complete-response",
    "spatialExploratory",
    "In Li and colleagues' retrospective cohort of 218 breast cancer patients treated with neoadjuvant chemotherapy, mSIGHT-predicted spatial proximity of CD8+ T cells to CD20+ B cells had an adjusted odds ratio of 0.97 (95% CI 0.48 to 1.97, p = 0.932; crosses no effect) for pathologic complete response.",
  ],
  [
    "41142474-cd8-density-pcr-extremes",
    "neoadjBio",
    "pathologic-complete-response",
    "extremesExploratory",
    "In Li and colleagues' retrospective cohort of 218 breast cancer patients treated with neoadjuvant chemotherapy, pathologic complete response rates ranged from 23.8% in the lowest decile of mSIGHT-predicted CD8+ T-cell density to 63.6% in the top 5%.",
  ],
];

export const pool714 = definePool({
  pool: 714,
  results: batch,
  designs,
  limits,
  additions,
  rules,
  readings,
});
