import batch from "../paper-results-fulltext-pool588-breast-2026-12-20.json";
import { definePool, descriptiveAnalysis, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const her2NegEarly = {
  cancer: "breast-cancer",
  clinicalStage: ["II", "III"],
  phase: ["neoadjuvant"],
  receptorStatus: ["triple-negative", "hr-positive-her2-negative"],
} as const;

const tnbcEarly = {
  cancer: "breast-cancer",
  clinicalStage: ["II", "III"],
  phase: ["neoadjuvant"],
  receptorStatus: ["triple-negative"],
} as const;

const hrPosEarly = {
  cancer: "breast-cancer",
  clinicalStage: ["II", "III"],
  phase: ["neoadjuvant"],
  receptorStatus: ["hr-positive-her2-negative"],
} as const;

const kn522Pcr = {
  ...tnbcEarly,
  phase: ["post-neoadjuvant"],
  pathologicResponse: ["pcr"],
} as const;

const kn522NonPcr = {
  ...tnbcEarly,
  phase: ["post-neoadjuvant"],
  pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"],
} as const;

const designs = {
  ispyDdBlockA: {
    slice: "tnbc-residual",
    population: her2NegEarly,
    intervention: ["datopotamab-deruxtecan", "durvalumab"],
    comparator: [],
    comparatorKind: "none",
  },
  ispyDdStratAll: {
    slice: "tnbc-residual",
    population: her2NegEarly,
    intervention: [{ kind: "strategy", id: "dato-dxd-durvalumab-first-ispy22" }],
    comparator: [],
    comparatorKind: "none",
  },
  ispyDdStratVsDc: {
    slice: "tnbc-residual",
    population: her2NegEarly,
    intervention: [{ kind: "strategy", id: "dato-dxd-durvalumab-first-ispy22" }],
    comparator: [{ kind: "strategy", id: "ispy-dynamic-control" }],
    comparatorKind: "active",
  },
  ispyDdStratTnbc: {
    slice: "tnbc-residual",
    population: tnbcEarly,
    intervention: [{ kind: "strategy", id: "dato-dxd-durvalumab-first-ispy22" }],
    comparator: [],
    comparatorKind: "none",
  },
  ispyDdStratTnbcVsDc: {
    slice: "tnbc-residual",
    population: tnbcEarly,
    intervention: [{ kind: "strategy", id: "dato-dxd-durvalumab-first-ispy22" }],
    comparator: [{ kind: "strategy", id: "ispy-dynamic-control" }],
    comparatorKind: "active",
  },
  ispyDdStratHrPos: {
    slice: "tnbc-residual",
    population: hrPosEarly,
    intervention: [{ kind: "strategy", id: "dato-dxd-durvalumab-first-ispy22" }],
    comparator: [],
    comparatorKind: "none",
  },
  ispyDatoBlockA: {
    slice: "tnbc-residual",
    population: her2NegEarly,
    intervention: ["datopotamab-deruxtecan"],
    comparator: [],
    comparatorKind: "none",
  },
  ispyDatoStratAll: {
    slice: "tnbc-residual",
    population: her2NegEarly,
    intervention: [{ kind: "strategy", id: "dato-dxd-first-ispy22" }],
    comparator: [],
    comparatorKind: "none",
  },
  ispyDatoStratVsDc: {
    slice: "tnbc-residual",
    population: her2NegEarly,
    intervention: [{ kind: "strategy", id: "dato-dxd-first-ispy22" }],
    comparator: [{ kind: "strategy", id: "ispy-dynamic-control" }],
    comparatorKind: "active",
  },
  ispyDatoStratTnbc: {
    slice: "tnbc-residual",
    population: tnbcEarly,
    intervention: [{ kind: "strategy", id: "dato-dxd-first-ispy22" }],
    comparator: [],
    comparatorKind: "none",
  },
  ispyDatoStratTnbcVsDc: {
    slice: "tnbc-residual",
    population: tnbcEarly,
    intervention: [{ kind: "strategy", id: "dato-dxd-first-ispy22" }],
    comparator: [{ kind: "strategy", id: "ispy-dynamic-control" }],
    comparatorKind: "active",
  },
  ispyDatoStratHrPos: {
    slice: "tnbc-residual",
    population: hrPosEarly,
    intervention: [{ kind: "strategy", id: "dato-dxd-first-ispy22" }],
    comparator: [],
    comparatorKind: "none",
  },
  ispyDatoStratHrPosVsDc: {
    slice: "tnbc-residual",
    population: hrPosEarly,
    intervention: [{ kind: "strategy", id: "dato-dxd-first-ispy22" }],
    comparator: [{ kind: "strategy", id: "ispy-dynamic-control" }],
    comparatorKind: "active",
  },
  kn522Japan: {
    slice: "tnbc-residual",
    population: tnbcEarly,
    intervention: ["pembrolizumab", "paclitaxel", "carboplatin"],
    comparator: ["paclitaxel", "carboplatin"],
    comparatorKind: "placebo",
  },
  kn522JapanPcr: {
    slice: "tnbc-residual",
    population: kn522Pcr,
    intervention: ["pembrolizumab", "paclitaxel", "carboplatin"],
    comparator: ["paclitaxel", "carboplatin"],
    comparatorKind: "placebo",
  },
  kn522JapanNonPcr: {
    slice: "tnbc-residual",
    population: kn522NonPcr,
    intervention: ["pembrolizumab", "paclitaxel", "carboplatin"],
    comparator: ["paclitaxel", "carboplatin"],
    comparatorKind: "placebo",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "tnbc-residual": {
    cohorts: [
      {
        id: "p588-39277672-mitt",
        trial: "i-spy-2-2",
        n: 106,
        description: "I-SPY2.2 modified intention-to-treat population receiving datopotamab deruxtecan plus durvalumab in Block A (two of 108 randomised patients declined treatment consent).",
      },
      {
        id: "p588-39277672-imm-pos",
        trial: "i-spy-2-2",
        n: 47,
        containedIn: "p588-39277672-mitt",
        description: "HER2-negative, immune-positive response-predictive subtype in the I-SPY2.2 datopotamab deruxtecan plus durvalumab arm.",
      },
      {
        id: "p588-39277672-hrneg-immneg-drdneg",
        trial: "i-spy-2-2",
        n: 23,
        containedIn: "p588-39277672-mitt",
        description: "Hormone receptor-negative, HER2-negative, immune-negative, DNA repair deficiency-negative subtype in the I-SPY2.2 datopotamab deruxtecan plus durvalumab arm.",
      },
      {
        id: "p588-39277672-hrpos-immneg-drdneg",
        trial: "i-spy-2-2",
        n: 25,
        containedIn: "p588-39277672-mitt",
        description: "Hormone receptor-positive, HER2-negative, immune-negative, DNA repair deficiency-negative subtype in the I-SPY2.2 datopotamab deruxtecan plus durvalumab arm.",
      },
      {
        id: "p588-39277672-immneg-drdpos",
        trial: "i-spy-2-2",
        n: 10,
        containedIn: "p588-39277672-mitt",
        description: "HER2-negative, immune-negative, DNA repair deficiency-positive subtype evaluated for strategy response in the I-SPY2.2 datopotamab deruxtecan plus durvalumab arm.",
      },
      {
        id: "p588-39277672-tnbc",
        trial: "i-spy-2-2",
        n: 63,
        containedIn: "p588-39277672-mitt",
        description: "Hormone receptor-negative, HER2-negative (triple-negative) participants treated consistently with the DD/TCPe/ACPe strategy in the I-SPY2.2 datopotamab deruxtecan plus durvalumab arm.",
      },
      {
        id: "p588-39277671-mitt",
        trial: "i-spy-2-2",
        n: 103,
        description: "I-SPY2.2 modified intention-to-treat population randomised to single-agent datopotamab deruxtecan in Block A.",
      },
      {
        id: "p588-39277671-imm-pos",
        trial: "i-spy-2-2",
        n: 46,
        containedIn: "p588-39277671-mitt",
        description: "HER2-negative, immune-positive response-predictive subtype in the I-SPY2.2 datopotamab deruxtecan monotherapy arm.",
      },
      {
        id: "p588-39277671-hrneg-immneg-drdneg",
        trial: "i-spy-2-2",
        n: 11,
        containedIn: "p588-39277671-mitt",
        description: "Hormone receptor-negative, HER2-negative, immune-negative, DNA repair deficiency-negative subtype in the I-SPY2.2 datopotamab deruxtecan monotherapy arm.",
      },
      {
        id: "p588-39277671-hrpos-immneg-drdneg",
        trial: "i-spy-2-2",
        n: 36,
        containedIn: "p588-39277671-mitt",
        description: "Hormone receptor-positive, HER2-negative, immune-negative, DNA repair deficiency-negative subtype in the I-SPY2.2 datopotamab deruxtecan monotherapy arm.",
      },
      {
        id: "p588-39277671-immneg-drdpos",
        trial: "i-spy-2-2",
        n: 10,
        containedIn: "p588-39277671-mitt",
        description: "HER2-negative, immune-negative, DNA repair deficiency-positive subtype in the I-SPY2.2 datopotamab deruxtecan monotherapy arm.",
      },
      {
        id: "p588-39277671-tnbc",
        trial: "i-spy-2-2",
        n: 46,
        containedIn: "p588-39277671-mitt",
        description: "Hormone receptor-negative, HER2-negative (triple-negative) participants evaluated for pathological complete response in the I-SPY2.2 datopotamab deruxtecan monotherapy arm.",
      },
      {
        id: "p588-41536071-itt",
        trial: "keynote-522",
        n: 76,
        description: "KEYNOTE-522 Japan subgroup intention-to-treat population (45 pembrolizumab plus chemotherapy, 31 placebo plus chemotherapy).",
      },
      {
        id: "p588-41536071-safety",
        trial: "keynote-522",
        n: 75,
        containedIn: "p588-41536071-itt",
        description: "KEYNOTE-522 Japan subgroup as-treated safety population (45 pembrolizumab plus chemotherapy, 30 placebo plus chemotherapy).",
      },
      {
        id: "p588-41536071-pcr",
        trial: "keynote-522",
        n: 39,
        containedIn: "p588-41536071-itt",
        description: "KEYNOTE-522 Japan subgroup participants who achieved a pathological complete response (formed after randomisation).",
      },
      {
        id: "p588-41536071-nonpcr",
        trial: "keynote-522",
        n: 37,
        containedIn: "p588-41536071-itt",
        description: "KEYNOTE-522 Japan subgroup participants who did not achieve a pathological complete response (formed after randomisation).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const limits = {
  ispyDdEff: "This phase two adaptive arm excluded patients who declined treatment consent, had small subtype samples, used a historical dynamic control rather than a concurrent control arm, had frequent early exit without meeting protocol response criteria, and has not reported event-free survival.",
  ispyDdSafety: "This phase two adaptive arm had no concurrent control arm, and adverse events across the full strategy include later chemotherapy and pembrolizumab blocks.",
  ispyDatoEff: "This phase two adaptive arm had small subtype samples, did not graduate after initial single-agent therapy in any subtype, used a historical dynamic control rather than a concurrent control arm, had frequent non-adherence to protocol surgery criteria, and has not reported event-free survival.",
  ispyDatoSafety: "This phase two adaptive arm had no concurrent control arm, and adverse events across the full strategy include later chemotherapy and pembrolizumab blocks.",
  kn522JapanEff: "This is a small exploratory regional subgroup from Japan with no alpha assigned and baseline imbalance in nodal status; confidence intervals are wide and cross no effect.",
  kn522JapanPostRand: "This subgroup is defined by pathological complete response status after randomisation, making it an observational comparison within a small exploratory regional subgroup with no alpha assigned.",
  kn522JapanSafety: "This is a small exploratory regional subgroup from Japan with no alpha assigned; both arms received the same multi-agent chemotherapy backbone.",
} as const;

export const pool588 = definePool({
  pool: 588,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    kind: (r) =>
      r.endpointType === "safety"
        ? "safety"
        : r.groupBasis === "single-group" ||
            r.groupBasis === "assigned-strategy" ||
            descriptiveAnalysis(r)
          ? "rate"
          : "effect",
    inference: (r) =>
      r.subgroup?.formedAt === "after-randomization"
        ? "observational-comparison"
        : r.groupBasis === "single-group"
          ? "single-arm"
          : r.groupBasis === "assigned-strategy"
            ? "observational-comparison"
            : r.endpointType === "safety"
              ? "rate-description"
              : r.subgroup
                ? "randomized-subgroup"
                : "randomized-comparison",
    uncontrolled: {
      when: (r) =>
        r.groupBasis === "single-group" ||
        r.groupBasis === "assigned-strategy" ||
        r.subgroup?.formedAt === "after-randomization",
      note: "This estimate has no concurrent randomised comparison.",
    },
  },
  readings: [
    // 39277672: I-SPY2.2 Dato-DXd + durvalumab
    [
      "39277672-pcr-overall",
      "ispyDdStratAll",
      "pathologic-complete-response",
      "ispyDdEff",
      "In I-SPY2.2 for high-risk early HER2-negative breast cancer, 53 of 106 patients (50%) starting with datopotamab deruxtecan plus durvalumab achieved a pathological complete response across all blocks.",
    ],
    [
      "39277672-blocka-imm-pos",
      "ispyDdBlockA",
      "pathologic-complete-response",
      "ispyDdEff",
      "In I-SPY2.2 for high-risk early HER2-negative, immune-positive breast cancer, datopotamab deruxtecan plus durvalumab alone had a modelled pathological complete response rate of 65% (interval 47% to 83%), exceeding the 40% graduation threshold.",
    ],
    [
      "39277672-blocka-imm-pos-obs",
      "ispyDdBlockA",
      "pathologic-complete-response",
      "ispyDdEff",
      "In I-SPY2.2 for high-risk early HER2-negative, immune-positive breast cancer, 20 of 47 patients achieved an observed pathological complete response after Block A datopotamab deruxtecan plus durvalumab.",
    ],
    [
      "39277672-strat-imm-pos",
      "ispyDdStratVsDc",
      "pathologic-complete-response",
      "ispyDdEff",
      "In I-SPY2.2 for high-risk early HER2-negative, immune-positive breast cancer, the modelled pathological complete response rate across all blocks was 77% (interval 65% to 89%) with the datopotamab deruxtecan plus durvalumab strategy versus 78% (interval 66% to 90%) with the dynamic control.",
    ],
    [
      "39277672-strat-imm-pos-obs",
      "ispyDdStratAll",
      "pathologic-complete-response",
      "ispyDdEff",
      "In I-SPY2.2 for high-risk early HER2-negative, immune-positive breast cancer, 37 of 47 patients (79%) achieved an observed pathological complete response across the datopotamab deruxtecan plus durvalumab strategy.",
    ],
    [
      "39277672-strat-hrneg-immneg-drdneg",
      "ispyDdStratTnbcVsDc",
      "pathologic-complete-response",
      "ispyDdEff",
      "In I-SPY2.2 for hormone receptor-negative, HER2-negative, immune-negative, DNA repair deficiency-negative early breast cancer, the modelled pathological complete response rate across all blocks was 44% (interval 24% to 64%) with the datopotamab deruxtecan plus durvalumab strategy versus 16% (interval 6% to 26%) with the dynamic control.",
    ],
    [
      "39277672-strat-hrneg-immneg-drdneg-obs",
      "ispyDdStratTnbc",
      "pathologic-complete-response",
      "ispyDdEff",
      "In I-SPY2.2 for hormone receptor-negative, HER2-negative, immune-negative, DNA repair deficiency-negative early breast cancer, 9 of 23 patients (39%) achieved a pathological complete response across the datopotamab deruxtecan plus durvalumab strategy.",
    ],
    [
      "39277672-strat-hrpos-immneg-drdneg-obs",
      "ispyDdStratHrPos",
      "pathologic-complete-response",
      "ispyDdEff",
      "In I-SPY2.2 for hormone receptor-positive, HER2-negative, immune-negative, DNA repair deficiency-negative early breast cancer, 2 of 25 patients (8%) achieved a pathological complete response across the datopotamab deruxtecan plus durvalumab strategy.",
    ],
    [
      "39277672-strat-immneg-drdpos-obs",
      "ispyDdStratAll",
      "pathologic-complete-response",
      "ispyDdEff",
      "In I-SPY2.2 for HER2-negative, immune-negative, DNA repair deficiency-positive early breast cancer, 5 of 10 patients (50%) achieved a pathological complete response across the datopotamab deruxtecan plus durvalumab strategy.",
    ],
    [
      "39277672-strat-tnbc",
      "ispyDdStratTnbcVsDc",
      "pathologic-complete-response",
      "ispyDdEff",
      "In I-SPY2.2 for triple-negative early breast cancer, the modelled pathological complete response rate across all blocks was 63% (interval 51% to 75%) with the datopotamab deruxtecan plus durvalumab strategy versus 65% (interval 56% to 74%) with the dynamic control.",
    ],
    [
      "39277672-strat-tnbc-obs",
      "ispyDdStratTnbc",
      "pathologic-complete-response",
      "ispyDdEff",
      "In I-SPY2.2 for triple-negative early breast cancer, 39 of 63 patients (62%) achieved a pathological complete response across the datopotamab deruxtecan plus durvalumab strategy.",
    ],
    [
      "39277672-ae-stomatitis-g3",
      "ispyDdBlockA",
      "adverse-event",
      "ispyDdSafety",
      "In I-SPY2.2 for high-risk early HER2-negative breast cancer, 5 of 106 patients (4.7%) experienced grade 3 stomatitis during Block A datopotamab deruxtecan plus durvalumab.",
    ],
    [
      "39277672-ae-stomatitis-g4",
      "ispyDdBlockA",
      "adverse-event",
      "ispyDdSafety",
      "In I-SPY2.2 for high-risk early HER2-negative breast cancer, 1 of 106 patients (1.0%) experienced persistent grade 4 stomatitis during Block A datopotamab deruxtecan plus durvalumab.",
    ],
    [
      "39277672-ae-disc-dato",
      "ispyDdBlockA",
      "treatment-discontinuation",
      "ispyDdSafety",
      "In I-SPY2.2 for high-risk early HER2-negative breast cancer, 2 of 106 patients (1.9%) discontinued datopotamab deruxtecan due to adverse events during Block A.",
    ],
    [
      "39277672-ae-disc-durva",
      "ispyDdBlockA",
      "treatment-discontinuation",
      "ispyDdSafety",
      "In I-SPY2.2 for high-risk early HER2-negative breast cancer, 5 of 106 patients (4.7%) discontinued durvalumab due to adverse events during Block A.",
    ],
    [
      "39277672-ae-neutropenia-g3",
      "ispyDdStratAll",
      "adverse-event",
      "ispyDdSafety",
      "In I-SPY2.2 for high-risk early HER2-negative breast cancer, grade 3 neutropenia occurred in 18.9% of patients across the datopotamab deruxtecan plus durvalumab treatment strategy.",
    ],
    [
      "39277672-ae-neutropenia-g4",
      "ispyDdStratAll",
      "adverse-event",
      "ispyDdSafety",
      "In I-SPY2.2 for high-risk early HER2-negative breast cancer, grade 4 neutropenia occurred in 0.9% of patients across the datopotamab deruxtecan plus durvalumab treatment strategy.",
    ],
    [
      "39277672-ae-adrenal",
      "ispyDdStratAll",
      "adverse-event",
      "ispyDdSafety",
      "In I-SPY2.2 for high-risk early HER2-negative breast cancer, 6 adjudicated adrenal insufficiency events occurred across the datopotamab deruxtecan plus durvalumab treatment strategy.",
    ],
    [
      "39277672-ae-pneumonitis",
      "ispyDdStratAll",
      "adverse-event",
      "ispyDdSafety",
      "In I-SPY2.2 for high-risk early HER2-negative breast cancer, 3 cases of pneumonitis occurred across the datopotamab deruxtecan plus durvalumab treatment strategy.",
    ],

    // 39277671: I-SPY2.2 Dato-DXd monotherapy
    [
      "39277671-pcr-overall",
      "ispyDatoStratAll",
      "pathologic-complete-response",
      "ispyDatoEff",
      "In I-SPY2.2 for high-risk early HER2-negative breast cancer, 37 pathological complete responses (38.1%) were observed across the complete treatment strategy starting with single-agent datopotamab deruxtecan.",
    ],
    [
      "39277671-strat-hrneg-immneg-drdneg",
      "ispyDatoStratTnbcVsDc",
      "pathologic-complete-response",
      "ispyDatoEff",
      "In I-SPY2.2 for hormone receptor-negative, HER2-negative, immune-negative, DNA repair deficiency-negative early breast cancer, the modelled pathological complete response rate across all blocks was 41% (interval 16% to 66%) with the datopotamab deruxtecan strategy versus 16% (interval 6% to 26%) with the dynamic control.",
    ],
    [
      "39277671-strat-hrneg-immneg-drdneg-obs",
      "ispyDatoStratTnbc",
      "pathologic-complete-response",
      "ispyDatoEff",
      "In I-SPY2.2 for hormone receptor-negative, HER2-negative, immune-negative, DNA repair deficiency-negative early breast cancer, 4 of 11 patients (36%) achieved a pathological complete response across the datopotamab deruxtecan strategy.",
    ],
    [
      "39277671-strat-imm-pos",
      "ispyDatoStratVsDc",
      "pathologic-complete-response",
      "ispyDatoEff",
      "In I-SPY2.2 for high-risk early HER2-negative, immune-positive breast cancer, the modelled pathological complete response rate across all blocks was 58% (interval 44% to 72%) with the datopotamab deruxtecan strategy versus 78% (interval 66% to 90%) with the dynamic control.",
    ],
    [
      "39277671-strat-imm-pos-obs",
      "ispyDatoStratAll",
      "pathologic-complete-response",
      "ispyDatoEff",
      "In I-SPY2.2 for high-risk early HER2-negative, immune-positive breast cancer, 27 of 46 patients (59%) achieved a pathological complete response across the datopotamab deruxtecan strategy.",
    ],
    [
      "39277671-strat-immneg-drdpos",
      "ispyDatoStratVsDc",
      "pathologic-complete-response",
      "ispyDatoEff",
      "In I-SPY2.2 for HER2-negative, immune-negative, DNA repair deficiency-positive early breast cancer, the modelled pathological complete response rate across all blocks was 37% (interval 10% to 64%) with the datopotamab deruxtecan strategy versus 72% (interval 52% to 92%) with the dynamic control.",
    ],
    [
      "39277671-strat-hrpos-immneg-drdneg",
      "ispyDatoStratHrPosVsDc",
      "pathologic-complete-response",
      "ispyDatoEff",
      "In I-SPY2.2 for hormone receptor-positive, HER2-negative, immune-negative, DNA repair deficiency-negative early breast cancer, the modelled pathological complete response rate across all blocks was 12% (interval 2% to 22%) with the datopotamab deruxtecan strategy versus 15% (interval 6% to 24%) with the dynamic control.",
    ],
    [
      "39277671-strat-hrpos-immneg-drdneg-obs",
      "ispyDatoStratHrPos",
      "pathologic-complete-response",
      "ispyDatoEff",
      "In I-SPY2.2 for hormone receptor-positive, HER2-negative, immune-negative, DNA repair deficiency-negative early breast cancer, 3 of 36 patients (8%) achieved a pathological complete response across the datopotamab deruxtecan strategy.",
    ],
    [
      "39277671-strat-tnbc",
      "ispyDatoStratTnbcVsDc",
      "pathologic-complete-response",
      "ispyDatoEff",
      "In I-SPY2.2 for triple-negative early breast cancer, the modelled pathological complete response rate across all blocks was 52% (interval 38% to 66%) with the datopotamab deruxtecan strategy versus 65% (interval 56% to 74%) with the dynamic control.",
    ],
    [
      "39277671-strat-tnbc-obs",
      "ispyDatoStratTnbc",
      "pathologic-complete-response",
      "ispyDatoEff",
      "In I-SPY2.2 for triple-negative early breast cancer, 25 of 46 patients (54%) achieved a pathological complete response across the datopotamab deruxtecan strategy.",
    ],
    [
      "39277671-ae-blocka-g3-nausea",
      "ispyDatoBlockA",
      "adverse-event",
      "ispyDatoSafety",
      "In I-SPY2.2 for high-risk early HER2-negative breast cancer, 3 cases (3%) of grade 3 nausea occurred during Block A single-agent datopotamab deruxtecan.",
    ],
    [
      "39277671-ae-blocka-g3-stomatitis",
      "ispyDatoBlockA",
      "adverse-event",
      "ispyDatoSafety",
      "In I-SPY2.2 for high-risk early HER2-negative breast cancer, 2 cases (2%) of grade 3 stomatitis occurred during Block A single-agent datopotamab deruxtecan.",
    ],
    [
      "39277671-ae-blocka-disc",
      "ispyDatoBlockA",
      "treatment-discontinuation",
      "ispyDatoSafety",
      "In I-SPY2.2 for high-risk early HER2-negative breast cancer, 0 of 103 patients discontinued datopotamab deruxtecan due to adverse events during Block A.",
    ],
    [
      "39277671-ae-strat-neutropenia-g3",
      "ispyDatoStratAll",
      "adverse-event",
      "ispyDatoSafety",
      "In I-SPY2.2 for high-risk early HER2-negative breast cancer, grade 3 neutropenia occurred in 11% of patients across the datopotamab deruxtecan treatment strategy.",
    ],
    [
      "39277671-ae-strat-neutropenia-g4",
      "ispyDatoStratAll",
      "adverse-event",
      "ispyDatoSafety",
      "In I-SPY2.2 for high-risk early HER2-negative breast cancer, grade 4 neutropenia occurred in 2% of patients across the datopotamab deruxtecan treatment strategy.",
    ],
    [
      "39277671-ae-adrenal",
      "ispyDatoStratAll",
      "adverse-event",
      "ispyDatoSafety",
      "In I-SPY2.2 for high-risk early HER2-negative breast cancer, adrenal insufficiency occurred in 4 patients across the datopotamab deruxtecan treatment strategy.",
    ],

    // 41536071: KEYNOTE-522 Japan subgroup
    [
      "41536071-pcr",
      "kn522Japan",
      "pathologic-complete-response",
      "kn522JapanEff",
      "In the KEYNOTE-522 Japan subgroup of early triple-negative breast cancer, pathological complete response (ypT0/Tis ypN0) occurred in 24 of 45 participants (53%) with pembrolizumab plus chemotherapy versus 15 of 31 (48%) with placebo plus chemotherapy (difference 4.9%, 95% CI -17.6% to 27.1%).",
    ],
    [
      "41536071-pcr-ypt0-ypn0",
      "kn522Japan",
      "pathologic-complete-response",
      "kn522JapanEff",
      "In the KEYNOTE-522 Japan subgroup of early triple-negative breast cancer, pathological complete response defined as ypT0 ypN0 occurred in 21 of 45 participants (47%) with pembrolizumab plus chemotherapy versus 12 of 31 (39%) with placebo plus chemotherapy (difference 8.0%, 95% CI -14.8% to 29.4%).",
    ],
    [
      "41536071-pcr-ypt0-tis",
      "kn522Japan",
      "pathologic-complete-response",
      "kn522JapanEff",
      "In the KEYNOTE-522 Japan subgroup of early triple-negative breast cancer, pathological complete response defined as ypT0/Tis occurred in 26 of 45 participants (58%) with pembrolizumab plus chemotherapy versus 16 of 31 (52%) with placebo plus chemotherapy (difference 6.2%, 95% CI -16.3% to 28.3%).",
    ],
    [
      "41536071-efs-hr",
      "kn522Japan",
      "event-free-survival",
      "kn522JapanEff",
      "In the KEYNOTE-522 Japan subgroup of 76 participants with early triple-negative breast cancer, the hazard ratio for event-free survival with pembrolizumab plus chemotherapy versus placebo plus chemotherapy was 0.54 (95% CI 0.20 to 1.50), crossing no effect.",
    ],
    [
      "41536071-efs-60m",
      "kn522Japan",
      "event-free-survival",
      "kn522JapanEff",
      "In the KEYNOTE-522 Japan subgroup of early triple-negative breast cancer, 60-month event-free survival was 84% (95% CI 70.1% to 92.3%) in 45 participants given pembrolizumab plus chemotherapy versus 73% (95% CI 53.4% to 85.6%) in 31 participants given placebo plus chemotherapy.",
    ],
    [
      "41536071-efs-nonpcr-hr",
      "kn522JapanNonPcr",
      "event-free-survival",
      "kn522JapanPostRand",
      "In the KEYNOTE-522 Japan subgroup among participants without pathological complete response, the event-free survival hazard ratio for pembrolizumab plus chemotherapy versus placebo plus chemotherapy was 0.47 (95% CI 0.16 to 1.36), crossing no effect.",
    ],
    [
      "41536071-efs-pcr-60m",
      "kn522JapanPcr",
      "event-free-survival",
      "kn522JapanPostRand",
      "In the KEYNOTE-522 Japan subgroup among participants with pathological complete response, 60-month event-free survival was 96% in 24 participants in the pembrolizumab arm versus 100% in 15 participants in the placebo arm.",
    ],
    [
      "41536071-os-hr",
      "kn522Japan",
      "overall-survival",
      "kn522JapanEff",
      "In the KEYNOTE-522 Japan subgroup of 76 participants with early triple-negative breast cancer, the overall survival hazard ratio for pembrolizumab plus chemotherapy versus placebo plus chemotherapy was 0.82 (95% CI 0.22 to 3.04), crossing no effect.",
    ],
    [
      "41536071-os-60m",
      "kn522Japan",
      "overall-survival",
      "kn522JapanEff",
      "In the KEYNOTE-522 Japan subgroup of early triple-negative breast cancer, 60-month overall survival was 89% (95% CI 75.3% to 95.2%) in 45 participants given pembrolizumab plus chemotherapy versus 87% (95% CI 67.9% to 94.7%) in 31 participants given placebo plus chemotherapy.",
    ],
    [
      "41536071-os-nonpcr-hr",
      "kn522JapanNonPcr",
      "overall-survival",
      "kn522JapanPostRand",
      "In the KEYNOTE-522 Japan subgroup among participants without pathological complete response, the overall survival hazard ratio for pembrolizumab plus chemotherapy versus placebo plus chemotherapy was 0.72 (95% CI 0.18 to 2.88), crossing no effect.",
    ],
    [
      "41536071-ae-tr-g34",
      "kn522Japan",
      "adverse-event",
      "kn522JapanSafety",
      "In the KEYNOTE-522 Japan subgroup, grade 3 or 4 treatment-related adverse events across combined neoadjuvant and adjuvant phases occurred in 37 of 45 participants (82%) with pembrolizumab plus chemotherapy versus 23 of 30 (77%) with placebo plus chemotherapy.",
    ],
    [
      "41536071-ae-tr-serious",
      "kn522Japan",
      "adverse-event",
      "kn522JapanSafety",
      "In the KEYNOTE-522 Japan subgroup, serious treatment-related adverse events across combined neoadjuvant and adjuvant phases occurred in 14 of 45 participants (31%) with pembrolizumab plus chemotherapy versus 3 of 30 (10%) with placebo plus chemotherapy.",
    ],
    [
      "41536071-ae-tr-disc",
      "kn522Japan",
      "treatment-discontinuation",
      "kn522JapanSafety",
      "In the KEYNOTE-522 Japan subgroup, treatment-related adverse events led to treatment discontinuation in 11 of 45 participants (24%) with pembrolizumab plus chemotherapy versus 5 of 30 (17%) with placebo plus chemotherapy.",
    ],
    [
      "41536071-ae-im-any",
      "kn522Japan",
      "adverse-event",
      "kn522JapanSafety",
      "In the KEYNOTE-522 Japan subgroup, any immune-mediated adverse event or infusion reaction across combined phases occurred in 24 of 45 participants (53%) with pembrolizumab plus chemotherapy versus 10 of 30 (33%) with placebo plus chemotherapy.",
    ],
    [
      "41536071-ae-im-g34",
      "kn522Japan",
      "adverse-event",
      "kn522JapanSafety",
      "In the KEYNOTE-522 Japan subgroup, grade 3 or 4 immune-mediated adverse events and infusion reactions across combined phases occurred in 9 of 45 participants (20%) with pembrolizumab plus chemotherapy versus 1 of 30 (3%) with placebo plus chemotherapy.",
    ],
    [
      "41536071-ae-im-disc",
      "kn522Japan",
      "treatment-discontinuation",
      "kn522JapanSafety",
      "In the KEYNOTE-522 Japan subgroup, immune-mediated adverse events and infusion reactions led to treatment discontinuation in 5 of 45 participants (11%) with pembrolizumab plus chemotherapy versus 1 of 30 (3%) with placebo plus chemotherapy.",
    ],
  ],
});
