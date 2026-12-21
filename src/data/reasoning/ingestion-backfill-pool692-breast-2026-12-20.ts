import batch from "../paper-results-fulltext-pool692-breast-2026-12-20.json";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import { definePool, type PoolDesign, type PoolReading, type PoolRules, type SliceAdditions } from "./ingestion-pool";

const usLcnb: InterventionItem = { kind: "procedure", id: "ultrasound-guided-core-needle-biopsy" };
const primaryChemo: InterventionItem = { kind: "strategy", id: "anthracycline-based-primary-chemotherapy" };

const pstat1Low: InterventionItem = { kind: "observation", id: "pstat1-low-expression" };
const pstat1High: InterventionItem = { kind: "observation", id: "pstat1-high-expression" };
const tnbcObs: InterventionItem = { kind: "observation", id: "triple-negative-breast-cancer" };
const her2Obs: InterventionItem = { kind: "observation", id: "her2-positive-breast-cancer" };
const erHer2NegObs: InterventionItem = { kind: "observation", id: "er-positive-her2-negative-breast-cancer" };
const stage1Obs: InterventionItem = { kind: "observation", id: "stage-i-breast-cancer" };
const stage2Obs: InterventionItem = { kind: "observation", id: "stage-ii-breast-cancer" };
const stage3Obs: InterventionItem = { kind: "observation", id: "stage-iii-breast-cancer" };
const grade1Obs: InterventionItem = { kind: "observation", id: "grade-i-breast-cancer" };
const grade3Obs: InterventionItem = { kind: "observation", id: "grade-iii-breast-cancer" };

const breastAll: Situation = { cancer: "breast-cancer" };
const breastNeo: Situation = { cancer: "breast-cancer", phase: ["neoadjuvant"] };
const breastEarly: Situation = { cancer: "breast-cancer", clinicalStage: ["I", "II", "III"] };

const designs = {
  sauerBiopsy: {
    slice: "breast-surgery",
    population: breastAll,
    intervention: [usLcnb],
    comparator: [],
    comparatorKind: "none",
  },
  archerChemo: {
    slice: "breast-surgery",
    population: breastNeo,
    intervention: [primaryChemo],
    comparator: [],
    comparatorKind: "none",
  },
  chenPstat1: {
    slice: "breast-surgery",
    population: breastEarly,
    intervention: [pstat1Low],
    comparator: [pstat1High],
    comparatorKind: "observation",
  },
  chenTnbc: {
    slice: "breast-surgery",
    population: breastEarly,
    intervention: [tnbcObs],
    comparator: [erHer2NegObs],
    comparatorKind: "observation",
  },
  chenHer2: {
    slice: "breast-surgery",
    population: breastEarly,
    intervention: [her2Obs],
    comparator: [erHer2NegObs],
    comparatorKind: "observation",
  },
  chenStage2: {
    slice: "breast-surgery",
    population: breastEarly,
    intervention: [stage2Obs],
    comparator: [stage1Obs],
    comparatorKind: "observation",
  },
  chenStage3: {
    slice: "breast-surgery",
    population: breastEarly,
    intervention: [stage3Obs],
    comparator: [stage1Obs],
    comparatorKind: "observation",
  },
  chenGrade3: {
    slice: "breast-surgery",
    population: breastEarly,
    intervention: [grade3Obs],
    comparator: [grade1Obs],
    comparatorKind: "observation",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  sauerDiagnostic:
    "Single-institution observational diagnostic series without a concurrent comparator arm; patients with benign core biopsies who did not return for follow-up were excluded from statistical analysis.",
  sauerSurgical:
    "Single-institution observational series restricted to excised lesions with surgical follow-up; printed percentages differ slightly from exact arithmetic.",
  sauerSafety:
    "Single-institution observational diagnostic series; minor interstitial haemorrhage, ecchymosis, and self-limiting inflammation were not counted as clinically significant complications.",
  archerResponse:
    "Small single-centre observational biomarker cohort with heterogeneous primary chemotherapy regimens and no concurrent comparator arm; the response table prints slightly different percentages for complete and partial response than the Results text.",
  archerPcr:
    "Small single-centre observational cohort without a concurrent comparator arm; several patients with clinical complete remission received radiotherapy alone without surgery, lowering the pathological complete response rate.",
  archerSurvival:
    "Small single-centre observational cohort without a concurrent comparator arm, and time origin for survival was not stated.",
  chenUni:
    "Retrospective single-centre tissue microarray cohort excluding patients given neoadjuvant therapy or with two primary breast cancers; univariate hazard ratio is unadjusted for subtype, grade, and stage, event counts were not printed, and time origin was not stated.",
  chenMulti:
    "Retrospective single-centre tissue microarray cohort excluding patients given neoadjuvant therapy or with two primary breast cancers; event counts and per-group sizes were not printed, and time origin was not stated.",
} as const;

const additions = {
  "breast-surgery": {
    cohorts: [
      {
        id: "p692-sauer-patients",
        n: 906,
        description:
          "Sauer and colleagues, patients undergoing three-dimensional ultrasound-guided 14-gauge core needle biopsy of sonographically detectable breast lesions.",
      },
      {
        id: "p692-sauer-malignancies",
        n: 616,
        description:
          "Sauer and colleagues, malignant breast lesions among 962 sonographically detectable lesions analysed by three-dimensional ultrasound-guided core needle biopsy.",
      },
      {
        id: "p692-sauer-surgical",
        n: 659,
        description:
          "Sauer and colleagues, breast lesions with open surgical excision follow-up after three-dimensional ultrasound-guided core needle biopsy.",
      },
      {
        id: "p692-archer-all",
        n: 66,
        description:
          "Archer and colleagues, women with nonmetastatic primary breast cancer receiving primary chemotherapy who had sufficient invasive tissue in paired pretreatment and 24-hour core biopsies.",
      },
      {
        id: "p692-archer-evaluable",
        n: 65,
        containedIn: "p692-archer-all",
        description:
          "Archer and colleagues, response-evaluable subset after excluding one patient who died early on treatment.",
      },
      {
        id: "p692-chen-umcg-survival",
        n: 356,
        description:
          "Chen and colleagues, University Medical Center Groningen retrospective cohort of primary non-metastatic breast cancer patients included in breast cancer-specific survival analysis.",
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
    if (r.endpointType === "safety") return "safety";
    return "rate";
  },
  inference(r) {
    if (r.kind === "relative-effect") return "prognostic-association";
    return "observational-rate";
  },
  uncontrolled: {
    when: (_r, c) => c.design.comparatorKind === "none",
    note: "This observational cohort had no concurrent comparator arm.",
  },
};

const readings: readonly PoolReading<keyof typeof designs, keyof typeof limits>[] = [
  [
    "15611793-malignancy-detection",
    "sauerBiopsy",
    "breast-cancer-detection",
    "sauerDiagnostic",
    "In Sauer and colleagues' series of 962 breast lesions undergoing ultrasound-guided large-core needle biopsy, 603 of 616 malignancies (97.9%) were identified by core biopsy and immediately surgically excised.",
  ],
  [
    "15611793-surgical-complete-agreement",
    "sauerBiopsy",
    "breast-biopsy",
    "sauerSurgical",
    "In Sauer and colleagues' surgical follow-up cohort of 659 excised breast lesions after ultrasound-guided large-core needle biopsy, complete histological agreement with open surgical biopsy was observed in 635 of 659 lesions (96.2%).",
  ],
  [
    "15611793-surgical-clear-disagreement",
    "sauerBiopsy",
    "false-negative-rate",
    "sauerSurgical",
    "In Sauer and colleagues' surgical follow-up cohort of 659 excised breast lesions after ultrasound-guided large-core needle biopsy, clear histological disagreement (false-negative misses) occurred in 11 of 659 lesions (1.8%).",
  ],
  [
    "15611793-significant-complications",
    "sauerBiopsy",
    "adverse-event",
    "sauerSafety",
    "In Sauer and colleagues' series of 906 patients undergoing ultrasound-guided large-core needle biopsy of breast lesions, clinically significant complications requiring additional medical intervention occurred in 1 of 906 patients (0.1%).",
  ],
  [
    "12966422-orr",
    "archerChemo",
    "objective-response",
    "archerResponse",
    "In Archer and colleagues' cohort of patients with nonmetastatic primary breast cancer receiving primary chemotherapy, the overall clinical response rate was 57 of 65 evaluable patients (86%).",
  ],
  [
    "12966422-ccr",
    "archerChemo",
    "clinical-complete-response",
    "archerResponse",
    "In Archer and colleagues' cohort of patients with nonmetastatic primary breast cancer receiving primary chemotherapy, clinical complete remission was achieved in 16 of 65 evaluable patients (25%).",
  ],
  [
    "12966422-pcr",
    "archerChemo",
    "pathologic-complete-response",
    "archerPcr",
    "In Archer and colleagues' cohort of 66 patients with nonmetastatic primary breast cancer receiving primary chemotherapy, pathological complete response was 5 of 66 patients (7.5%).",
  ],
  [
    "12966422-pfs-1y",
    "archerChemo",
    "progression-free-survival",
    "archerSurvival",
    "In Archer and colleagues' cohort of 66 patients with nonmetastatic primary breast cancer receiving primary chemotherapy (median follow-up 36 months, 21 relapses), 1-year progression-free survival was 87%.",
  ],
  [
    "12966422-pfs-2y",
    "archerChemo",
    "progression-free-survival",
    "archerSurvival",
    "In Archer and colleagues' cohort of 66 patients with nonmetastatic primary breast cancer receiving primary chemotherapy (median follow-up 36 months, 21 relapses), 2-year progression-free survival was 74%.",
  ],
  [
    "12966422-pfs-3y",
    "archerChemo",
    "progression-free-survival",
    "archerSurvival",
    "In Archer and colleagues' cohort of 66 patients with nonmetastatic primary breast cancer receiving primary chemotherapy (median follow-up 36 months, 21 relapses), 3-year progression-free survival was 65%.",
  ],
  [
    "12966422-os-1y",
    "archerChemo",
    "overall-survival",
    "archerSurvival",
    "In Archer and colleagues' cohort of 66 patients with nonmetastatic primary breast cancer receiving primary chemotherapy (median follow-up 36 months, 15 deaths), 1-year overall survival was 93%.",
  ],
  [
    "12966422-os-2y",
    "archerChemo",
    "overall-survival",
    "archerSurvival",
    "In Archer and colleagues' cohort of 66 patients with nonmetastatic primary breast cancer receiving primary chemotherapy (median follow-up 36 months, 15 deaths), 2-year overall survival was 83%.",
  ],
  [
    "12966422-os-3y",
    "archerChemo",
    "overall-survival",
    "archerSurvival",
    "In Archer and colleagues' cohort of 66 patients with nonmetastatic primary breast cancer receiving primary chemotherapy (median follow-up 36 months, 15 deaths), 3-year overall survival was 77%.",
  ],
  [
    "38167507-bcss-pstat1-uni",
    "chenPstat1",
    "disease-specific-survival",
    "chenUni",
    "In Chen and colleagues' cohort of 356 patients with primary non-metastatic breast cancer (median follow-up 140.6 months), low versus high pSTAT1 expression had a univariate breast cancer-specific survival hazard ratio of 0.328 (95% CI 0.145 to 0.745; P = 0.008).",
  ],
  [
    "38167507-bcss-pstat1-multi",
    "chenPstat1",
    "disease-specific-survival",
    "chenMulti",
    "In Chen and colleagues' cohort of 356 patients with primary non-metastatic breast cancer (median follow-up 140.6 months), low versus high pSTAT1 expression had a multivariate breast cancer-specific survival hazard ratio of 0.644 (95% CI 0.244 to 1.702; P = 0.375), which crosses no effect.",
  ],
  [
    "38167507-bcss-tnbc-multi",
    "chenTnbc",
    "disease-specific-survival",
    "chenMulti",
    "In Chen and colleagues' cohort of 356 patients with primary non-metastatic breast cancer (median follow-up 140.6 months), triple-negative subtype versus ER-positive/HER2-negative had a multivariate breast cancer-specific survival hazard ratio of 4.131 (95% CI 1.089 to 15.676; P = 0.037).",
  ],
  [
    "38167507-bcss-her2-multi",
    "chenHer2",
    "disease-specific-survival",
    "chenMulti",
    "In Chen and colleagues' cohort of 356 patients with primary non-metastatic breast cancer (median follow-up 140.6 months), HER2-positive versus ER-positive/HER2-negative subtype had a multivariate breast cancer-specific survival hazard ratio of 1.961 (95% CI 0.569 to 6.761; P = 0.286), which crosses no effect.",
  ],
  [
    "38167507-bcss-stage2-multi",
    "chenStage2",
    "disease-specific-survival",
    "chenMulti",
    "In Chen and colleagues' cohort of 356 patients with primary non-metastatic breast cancer (median follow-up 140.6 months), stage II versus stage I disease had a multivariate breast cancer-specific survival hazard ratio of 3.862 (95% CI 1.217 to 12.256; P = 0.022).",
  ],
  [
    "38167507-bcss-stage3-multi",
    "chenStage3",
    "disease-specific-survival",
    "chenMulti",
    "In Chen and colleagues' cohort of 356 patients with primary non-metastatic breast cancer (median follow-up 140.6 months), stage III versus stage I disease had a multivariate breast cancer-specific survival hazard ratio of 3.846 (95% CI 1.256 to 11.782; P = 0.018).",
  ],
  [
    "38167507-bcss-grade3-multi",
    "chenGrade3",
    "disease-specific-survival",
    "chenMulti",
    "In Chen and colleagues' cohort of 356 patients with primary non-metastatic breast cancer (median follow-up 140.6 months), grade III versus grade I tumour had a multivariate breast cancer-specific survival hazard ratio of 5.225 (95% CI 0.977 to 27.960; P = 0.053), which crosses no effect.",
  ],
];

export const pool692 = definePool({
  pool: 692,
  results: batch,
  additions,
  designs,
  limits,
  rules,
  readings,
});
