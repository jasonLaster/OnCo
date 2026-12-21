import batch from "../paper-results-fulltext-pool701-tnbc-ai-til-2026-12-20.json";
import type { Situation } from "@/lib/reasoning/situation";
import { definePool, type PoolDesign, type PoolReading, type PoolRules, type SliceAdditions } from "./ingestion-pool";

const adjuvantTnbc: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  phase: ["adjuvant-after-primary-surgery"],
  neoadjuvantImmunotherapy: ["not-given"],
};

const designs = {
  tilProg: {
    slice: "tnbc-residual",
    population: adjuvantTnbc,
    intervention: [],
    comparator: [],
    comparatorKind: "observation",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  singleTil:
    "Retrospective complete-case biomarker validation across seven historical adjuvant chemotherapy trials predating neoadjuvant chemo-immunotherapy; evaluates continuous TIL scores without validated clinical cut-offs and excludes patients without digitised slides or complete cTIL scores.",
  jointNull:
    "Retrospective complete-case biomarker validation across seven historical adjuvant chemotherapy trials predating neoadjuvant chemo-immunotherapy; in joint models adjusted for clinicopathological factors and pathologist sTIL, cTIL did not retain statistically significant additive prognostic value after Holm correction, and moderate collinearity between sTIL and cTIL may attenuate additive effects.",
} as const;

const additions = {
  "tnbc-residual": {
    cohorts: [
      {
        id: "p701-dixon-douglas-tnbc-clinical",
        n: 1356,
        description:
          "Dixon-Douglas and colleagues complete-case pooled clinical validation cohort of early-stage triple-negative breast cancer patients from seven randomised adjuvant chemotherapy trials (BIG 2-98, E1199, E2197, FinHER, IBCSG 22-00, PACS 01, PACS 04) with complete clinicopathological, pathologist sTIL, and cTIL scores.",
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
  kind() {
    return "prognosis";
  },
  inference() {
    return "prognostic-association";
  },
};

const readings: readonly PoolReading<keyof typeof designs, keyof typeof limits>[] = [
  [
    "42636839-t2-stil-ddfs",
    "tilProg",
    "distant-disease-free-survival",
    "singleTil",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), each one standard deviation increase in pathologist stromal TIL (sTIL) had an adjusted distant disease-free survival hazard ratio of 0.70 (95% CI 0.61 to 0.79; LRT p < 0.001, Holm q < 0.001).",
  ],
  [
    "42636839-t2-stil-idfs",
    "tilProg",
    "invasive-disease-free-survival",
    "singleTil",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), each one standard deviation increase in pathologist stromal TIL (sTIL) had an adjusted invasive disease-free survival hazard ratio of 0.73 (95% CI 0.66 to 0.82; LRT p < 0.001, Holm q < 0.001).",
  ],
  [
    "42636839-t2-stil-os",
    "tilProg",
    "overall-survival",
    "singleTil",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), each one standard deviation increase in pathologist stromal TIL (sTIL) had an adjusted overall survival hazard ratio of 0.72 (95% CI 0.63 to 0.82; LRT p < 0.001, Holm q < 0.001).",
  ],
  [
    "42636839-t2-aitil-ddfs",
    "tilProg",
    "distant-disease-free-survival",
    "singleTil",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), each one standard deviation increase in the AI-TILs ai_til score had an adjusted distant disease-free survival hazard ratio of 0.82 (95% CI 0.71 to 0.93; LRT p = 0.001, Holm q = 0.001).",
  ],
  [
    "42636839-t2-aitil-idfs",
    "tilProg",
    "invasive-disease-free-survival",
    "singleTil",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), each one standard deviation increase in the AI-TILs ai_til score had an adjusted invasive disease-free survival hazard ratio of 0.86 (95% CI 0.76 to 0.96; LRT p = 0.005, Holm q = 0.01).",
  ],
  [
    "42636839-t2-aitil-os",
    "tilProg",
    "overall-survival",
    "singleTil",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), each one standard deviation increase in the AI-TILs ai_til score had an adjusted overall survival hazard ratio of 0.87 (95% CI 0.76 to 0.99; LRT p = 0.02, Holm q = 0.02).",
  ],
  [
    "42636839-t2-pctlymph-ddfs",
    "tilProg",
    "distant-disease-free-survival",
    "singleTil",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), each one standard deviation increase in the AI-TILs percentage_lymphocyte score had an adjusted distant disease-free survival hazard ratio of 0.77 (95% CI 0.69 to 0.86; LRT p < 0.001, Holm q < 0.001).",
  ],
  [
    "42636839-t2-pctlymph-idfs",
    "tilProg",
    "invasive-disease-free-survival",
    "singleTil",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), each one standard deviation increase in the AI-TILs percentage_lymphocyte score had an adjusted invasive disease-free survival hazard ratio of 0.80 (95% CI 0.73 to 0.89; LRT p < 0.001, Holm q < 0.001).",
  ],
  [
    "42636839-t2-pctlymph-os",
    "tilProg",
    "overall-survival",
    "singleTil",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), each one standard deviation increase in the AI-TILs percentage_lymphocyte score had an adjusted overall survival hazard ratio of 0.79 (95% CI 0.70 to 0.88; LRT p < 0.001, Holm q < 0.001).",
  ],
  [
    "42636839-t2-itlr-ddfs",
    "tilProg",
    "distant-disease-free-survival",
    "singleTil",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), each one standard deviation increase in the AI-TILs ITLR score had an adjusted distant disease-free survival hazard ratio of 0.80 (95% CI 0.72 to 0.91; LRT p < 0.001, Holm q < 0.001).",
  ],
  [
    "42636839-t2-itlr-idfs",
    "tilProg",
    "invasive-disease-free-survival",
    "singleTil",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), each one standard deviation increase in the AI-TILs ITLR score had an adjusted invasive disease-free survival hazard ratio of 0.81 (95% CI 0.73 to 0.90; LRT p < 0.001, Holm q < 0.001).",
  ],
  [
    "42636839-t2-itlr-os",
    "tilProg",
    "overall-survival",
    "singleTil",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), each one standard deviation increase in the AI-TILs ITLR score had an adjusted overall survival hazard ratio of 0.80 (95% CI 0.71 to 0.91; LRT p < 0.001, Holm q = 0.001).",
  ],
  [
    "42636839-t2-anystroma-ddfs",
    "tilProg",
    "distant-disease-free-survival",
    "singleTil",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), each one standard deviation increase in the MuTILs calMeanAnyStroma score had an adjusted distant disease-free survival hazard ratio of 0.79 (95% CI 0.69 to 0.90; LRT p < 0.001, Holm q < 0.001).",
  ],
  [
    "42636839-t2-anystroma-idfs",
    "tilProg",
    "invasive-disease-free-survival",
    "singleTil",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), each one standard deviation increase in the MuTILs calMeanAnyStroma score had an adjusted invasive disease-free survival hazard ratio of 0.86 (95% CI 0.78 to 0.96; LRT p = 0.004, Holm q = 0.01).",
  ],
  [
    "42636839-t2-anystroma-os",
    "tilProg",
    "overall-survival",
    "singleTil",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), each one standard deviation increase in the MuTILs calMeanAnyStroma score had an adjusted overall survival hazard ratio of 0.82 (95% CI 0.72 to 0.94; LRT p = 0.001, Holm q = 0.004).",
  ],
  [
    "42636839-t2-allstroma-ddfs",
    "tilProg",
    "distant-disease-free-survival",
    "singleTil",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), each one standard deviation increase in the MuTILs calMeanAllStroma score had an adjusted distant disease-free survival hazard ratio of 0.80 (95% CI 0.72 to 0.90; LRT p < 0.001, Holm q < 0.001).",
  ],
  [
    "42636839-t2-allstroma-idfs",
    "tilProg",
    "invasive-disease-free-survival",
    "singleTil",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), each one standard deviation increase in the MuTILs calMeanAllStroma score had an adjusted invasive disease-free survival hazard ratio of 0.86 (95% CI 0.77 to 0.95; LRT p = 0.002, Holm q = 0.005).",
  ],
  [
    "42636839-t2-allstroma-os",
    "tilProg",
    "overall-survival",
    "singleTil",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), each one standard deviation increase in the MuTILs calMeanAllStroma score had an adjusted overall survival hazard ratio of 0.83 (95% CI 0.74 to 0.94; LRT p = 0.002, Holm q = 0.004).",
  ],
  [
    "42636839-t3-aitil-beyond-stil-ddfs",
    "tilProg",
    "distant-disease-free-survival",
    "jointNull",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), after adjusting for clinicopathological factors and pathologist sTIL, each one standard deviation increase in AI-TILs AI_TIL had a distant disease-free survival hazard ratio of 0.96 (95% CI 0.84 to 1.09; LRT p = 0.51, Holm q = 0.51), which crosses no effect.",
  ],
  [
    "42636839-t3-pctlymph-beyond-stil-ddfs",
    "tilProg",
    "distant-disease-free-survival",
    "jointNull",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), after adjusting for clinicopathological factors and pathologist sTIL, each one standard deviation increase in AI-TILs percentage_lymphocyte had a distant disease-free survival hazard ratio of 0.87 (95% CI 0.77 to 0.98; LRT p = 0.02, Holm q = 0.10), not statistically significant after Holm correction.",
  ],
  [
    "42636839-t3-itlr-beyond-stil-ddfs",
    "tilProg",
    "distant-disease-free-survival",
    "jointNull",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), after adjusting for clinicopathological factors and pathologist sTIL, each one standard deviation increase in AI-TILs ITLR had a distant disease-free survival hazard ratio of 0.91 (95% CI 0.80 to 1.03; LRT p = 0.12, Holm q = 0.49), which crosses no effect.",
  ],
  [
    "42636839-t3-anystroma-beyond-stil-ddfs",
    "tilProg",
    "distant-disease-free-survival",
    "jointNull",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), after adjusting for clinicopathological factors and pathologist sTIL, each one standard deviation increase in MuTILs calMeanAnyStroma had a distant disease-free survival hazard ratio of 0.90 (95% CI 0.79 to 1.04; LRT p = 0.15, Holm q = 0.49), which crosses no effect.",
  ],
  [
    "42636839-t3-allstroma-beyond-stil-ddfs",
    "tilProg",
    "distant-disease-free-survival",
    "jointNull",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), after adjusting for clinicopathological factors and pathologist sTIL, each one standard deviation increase in MuTILs calMeanAllStroma had a distant disease-free survival hazard ratio of 0.91 (95% CI 0.81 to 1.04; LRT p = 0.17, Holm q = 0.49), which crosses no effect.",
  ],
  [
    "42636839-t3-aitil-beyond-stil-idfs",
    "tilProg",
    "invasive-disease-free-survival",
    "jointNull",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), after adjusting for clinicopathological factors and pathologist sTIL, each one standard deviation increase in AI-TILs AI_TIL had an invasive disease-free survival hazard ratio of 0.99 (95% CI 0.88 to 1.10; LRT p = 0.82, Holm q = 1.00), which crosses no effect.",
  ],
  [
    "42636839-t3-pctlymph-beyond-stil-idfs",
    "tilProg",
    "invasive-disease-free-survival",
    "jointNull",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), after adjusting for clinicopathological factors and pathologist sTIL, each one standard deviation increase in AI-TILs percentage_lymphocyte had an invasive disease-free survival hazard ratio of 0.89 (95% CI 0.80 to 1.00; LRT p = 0.05, Holm q = 0.24), which crosses no effect.",
  ],
  [
    "42636839-t3-itlr-beyond-stil-idfs",
    "tilProg",
    "invasive-disease-free-survival",
    "jointNull",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), after adjusting for clinicopathological factors and pathologist sTIL, each one standard deviation increase in AI-TILs ITLR had an invasive disease-free survival hazard ratio of 0.90 (95% CI 0.80 to 1.01; LRT p = 0.06, Holm q = 0.24), which crosses no effect.",
  ],
  [
    "42636839-t3-anystroma-beyond-stil-idfs",
    "tilProg",
    "invasive-disease-free-survival",
    "jointNull",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), after adjusting for clinicopathological factors and pathologist sTIL, each one standard deviation increase in MuTILs calMeanAnyStroma had an invasive disease-free survival hazard ratio of 0.98 (95% CI 0.87 to 1.09; LRT p = 0.69, Holm q = 1.00), which crosses no effect.",
  ],
  [
    "42636839-t3-allstroma-beyond-stil-idfs",
    "tilProg",
    "invasive-disease-free-survival",
    "jointNull",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), after adjusting for clinicopathological factors and pathologist sTIL, each one standard deviation increase in MuTILs calMeanAllStroma had an invasive disease-free survival hazard ratio of 0.96 (95% CI 0.86 to 1.07; LRT p = 0.51, Holm q = 1.00), which crosses no effect.",
  ],
  [
    "42636839-t3-aitil-beyond-stil-os",
    "tilProg",
    "overall-survival",
    "jointNull",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), after adjusting for clinicopathological factors and pathologist sTIL, each one standard deviation increase in AI-TILs AI_TIL had an overall survival hazard ratio of 1.00 (95% CI 0.88 to 1.14; LRT p = 0.98, Holm q = 0.98), which crosses no effect.",
  ],
  [
    "42636839-t3-pctlymph-beyond-stil-os",
    "tilProg",
    "overall-survival",
    "jointNull",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), after adjusting for clinicopathological factors and pathologist sTIL, each one standard deviation increase in AI-TILs percentage_lymphocyte had an overall survival hazard ratio of 0.88 (95% CI 0.77 to 0.99; LRT p = 0.04, Holm q = 0.19), not statistically significant after Holm correction.",
  ],
  [
    "42636839-t3-itlr-beyond-stil-os",
    "tilProg",
    "overall-survival",
    "jointNull",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), after adjusting for clinicopathological factors and pathologist sTIL, each one standard deviation increase in AI-TILs ITLR had an overall survival hazard ratio of 0.89 (95% CI 0.78 to 1.02; LRT p = 0.09, Holm q = 0.34), which crosses no effect.",
  ],
  [
    "42636839-t3-anystroma-beyond-stil-os",
    "tilProg",
    "overall-survival",
    "jointNull",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), after adjusting for clinicopathological factors and pathologist sTIL, each one standard deviation increase in MuTILs calMeanAnyStroma had an overall survival hazard ratio of 0.92 (95% CI 0.81 to 1.06; LRT p = 0.23, Holm q = 0.71), which crosses no effect.",
  ],
  [
    "42636839-t3-allstroma-beyond-stil-os",
    "tilProg",
    "overall-survival",
    "jointNull",
    "In Dixon-Douglas and colleagues' pooled validation cohort of 1356 early-stage triple-negative breast cancer patients (median follow-up 7.4 years, IQR 4.3 to 9.7), after adjusting for clinicopathological factors and pathologist sTIL, each one standard deviation increase in MuTILs calMeanAllStroma had an overall survival hazard ratio of 0.93 (95% CI 0.82 to 1.06; LRT p = 0.27, Holm q = 0.71), which crosses no effect.",
  ],
];

export const pool701 = definePool({
  pool: 701,
  results: batch,
  additions,
  designs,
  limits,
  rules,
  readings,
});
