import batch from "../paper-results-fulltext-pool654-trials-2026-12-20.json";
import { definePool, type PoolDesign, type PoolRow, type PoolContext } from "./ingestion-pool";
import type { Situation } from "@/lib/reasoning/situation";

const real3Pop = { cancer: "gastric", phase: ["metastatic-first-line"], resectability: ["locally-advanced", "metastatic"] } as const satisfies Situation;
const kn042Tps50Pop = { cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-first-line"], driverAlteration: ["no-egfr-alk"], pdl1TumourCells: ["50-or-more"] } as const satisfies Situation;
const kn042PosPop = { cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-first-line"], driverAlteration: ["no-egfr-alk"], pdl1TumourCells: ["1-to-49", "50-or-more"] } as const satisfies Situation;
const kn042LowPop = { cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-first-line"], driverAlteration: ["no-egfr-alk"], pdl1TumourCells: ["1-to-49"] } as const satisfies Situation;
const allPhPosPop = { cancer: "all-leukemia", allSetting: ["relapsed-refractory"], allLineage: ["b-cell"], allPhStatus: ["ph-positive"], allAge: ["18-to-24", "25", "26-to-29", "30-to-31", "32-to-65", "66-to-70", "over-70"] } as const satisfies Situation;
const maiaPop = { cancer: "multiple-myeloma", myelomaSetting: ["newly-diagnosed"], myelomaTransplant: ["ineligible"] } as const satisfies Situation;

const designs = {
  real3Prog: { slice: "gastric-gej-treatment", population: real3Pop, intervention: ["epirubicin", "oxaliplatin", "capecitabine", "panitumumab"], comparator: [], comparatorKind: "none" },
  real3Arm: { slice: "gastric-gej-treatment", population: real3Pop, intervention: ["epirubicin", "oxaliplatin", "capecitabine", "panitumumab"], comparator: ["epirubicin", "oxaliplatin", "capecitabine"], comparatorKind: "active" },
  kn042Tps50: { slice: "metastatic-nsclc", population: kn042Tps50Pop, intervention: ["pembrolizumab"], comparator: ["carboplatin", "paclitaxel", "pemetrexed"], comparatorKind: "active" },
  kn042Pos: { slice: "metastatic-nsclc", population: kn042PosPop, intervention: ["pembrolizumab"], comparator: ["carboplatin", "paclitaxel", "pemetrexed"], comparatorKind: "active" },
  kn042Low: { slice: "metastatic-nsclc", population: kn042LowPop, intervention: ["pembrolizumab"], comparator: ["carboplatin", "paclitaxel", "pemetrexed"], comparatorKind: "active" },
  kn042Comp: { slice: "metastatic-nsclc", population: kn042PosPop, intervention: ["pembrolizumab"], comparator: [], comparatorKind: "none" },
  inovatePh: { slice: "all-treatment", population: allPhPosPop, intervention: ["inotuzumab-ozogamicin"], comparator: [{ kind: "strategy", id: "salvage-chemotherapy" }], comparatorKind: "active" },
  inovateSafety: { slice: "all-treatment", population: allPhPosPop, intervention: ["inotuzumab-ozogamicin"], comparator: [], comparatorKind: "none" },
  study1010Ph: { slice: "all-treatment", population: allPhPosPop, intervention: ["inotuzumab-ozogamicin"], comparator: [], comparatorKind: "none" },
  maiaPro: { slice: "myeloma-treatment", population: maiaPop, intervention: ["daratumumab", "lenalidomide", "dexamethasone"], comparator: ["lenalidomide", "dexamethasone"], comparatorKind: "active" },
} as const satisfies Record<string, PoolDesign>;

export const pool654 = definePool({
  pool: 654,
  results: batch,
  designs,
  additions: {
    "gastric-gej-treatment": {
      cohorts: [
        { id: "p654-real3-tissue-ddpcr", n: 250, description: "REAL3 participants with pretreatment tumour tissue tested by ddPCR for EGFR copy number", trial: "real3" },
        { id: "p654-real3-egfr-tested", n: 474, description: "REAL3 participants with EGFR copy number status from tissue or plasma cfDNA", trial: "real3" },
      ],
      bindings: [], claims: [], defeaters: [],
    },
    "metastatic-nsclc": {
      cohorts: [
        { id: "p654-kn042-china-itt", n: 262, description: "KEYNOTE-042 China ITT population with PD-L1 TPS >= 1%", trial: "keynote-042" },
        { id: "p654-kn042-china-tps50", n: 146, containedIn: "p654-kn042-china-itt", description: "KEYNOTE-042 China subgroup with PD-L1 TPS >= 50%", trial: "keynote-042" },
        { id: "p654-kn042-china-tps20", n: 204, containedIn: "p654-kn042-china-itt", description: "KEYNOTE-042 China subgroup with PD-L1 TPS >= 20%", trial: "keynote-042" },
        { id: "p654-kn042-china-safety", n: 253, containedIn: "p654-kn042-china-itt", description: "KEYNOTE-042 China as-treated safety population", trial: "keynote-042" },
        { id: "p654-kn042-china-35cycles", n: 22, containedIn: "p654-kn042-china-itt", description: "KEYNOTE-042 China participants who completed 35 cycles of pembrolizumab", trial: "keynote-042" },
      ],
      bindings: [], claims: [], defeaters: [],
    },
    "all-treatment": {
      cohorts: [
        { id: "p654-inovate-phpos", n: 49, containedIn: "all-inovate", description: "INO-VATE (Study 1022) Ph+ relapsed or refractory ALL subgroup", trial: "ino-vate" },
        { id: "p654-inovate-phpos-cr", n: 31, containedIn: "p654-inovate-phpos", description: "INO-VATE (Study 1022) Ph+ patients achieving CR/CRi", trial: "ino-vate" },
        { id: "p654-study1010-phpos", n: 16, description: "Study 1010 Ph+ relapsed or refractory ALL patients treated with inotuzumab ozogamicin" },
        { id: "p654-study1010-phpos-cr", n: 9, containedIn: "p654-study1010-phpos", description: "Study 1010 Ph+ patients achieving CR/CRi on inotuzumab ozogamicin" },
      ],
      bindings: [], claims: [], defeaters: [],
    },
    "myeloma-treatment": {
      cohorts: [
        { id: "p654-maia-itt", n: 737, containedIn: "mm-maia", description: "MAIA ITT population assessed for health-related quality of life", trial: "maia" },
      ],
      bindings: [], claims: [], defeaters: [],
    },
  },
  rules: {
    applicability: (r: PoolRow, c: PoolContext): Record<string, string> => {
      const notes: Record<string, string> = {};
      if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
        notes.imprecise = c.limit;
      }
      if (
        (r.analysis === "exploratory" || r.analysis === "post-hoc") &&
        (r.id.startsWith("33199443-egfr-amp-") ||
          r.id === "33231285-os-tps1-49" ||
          (r.id.startsWith("33231879-1022-") && r.id !== "33231879-1022-vod") ||
          r.id.startsWith("33326255-"))
      ) {
        notes.analysis = c.limit;
      }
      return notes;
    },
    kind: (r: PoolRow) => {
      if (r.endpointType === "safety") return "safety";
      if (r.id.startsWith("33199443-tissue-")) return "rate";
      if (r.id.startsWith("33199443-egfr-amp-")) return "rate";
      if (r.id === "33231285-35cycles-orr" || r.id === "33231285-os-tps1-49" || r.id.startsWith("33231285-pfs2-")) return "rate";
      if (r.id.startsWith("33231879-")) return "rate";
      if (r.id.startsWith("33326255-") && r.id !== "33326255-ghs-c3") return "rate";
      return "effect";
    },
    inference: (r: PoolRow) => {
      if (r.id.startsWith("33199443-tissue-")) return "prognostic-association";
      if (r.id.startsWith("33199443-egfr-amp-")) return "randomized-subgroup";
      if (r.id === "33231285-35cycles-orr") return "observational-rate";
      if (r.id.startsWith("33231879-1010-")) return "single-arm";
      if (r.id === "33231879-1022-vod") return "rate-description";
      if (r.id.startsWith("33231879-1022-")) return "randomized-subgroup";
      return "randomized-comparison";
    },
    uncontrolled: {
      when: (r: PoolRow) => r.id.startsWith("33231879-1010-") || r.id === "33231285-35cycles-orr" || r.id === "33231879-1022-vod",
      note: "This estimate comes from a single-arm or single-group analysis without a concurrent comparator.",
    },
  },
  limits: {
    real3Prog: "Only a subset of REAL3 participants had pretreatment tissue for ddPCR and few tumours were EGFR-amplified, so intervals are wide and cross no effect.",
    real3Arm: "This exploratory EGFR-amplified subgroup analysis is small, and the EOX plus panitumumab arm of REAL3 received reduced doses of oxaliplatin and capecitabine after a safety run-in.",
    kn042Main: "The KEYNOTE-042 China cohort was not powered for formal statistical testing; no alpha was allocated and no multiplicity adjustments were applied.",
    kn042Cross: "The KEYNOTE-042 China cohort had no alpha allocation or multiplicity adjustment, and the confidence interval crosses no effect.",
    kn042Comp: "Patients who completed 35 cycles of pembrolizumab are a post-randomisation completer subgroup selected by surviving and remaining on treatment.",
    inovateSub: "This post hoc Ph+ ALL subgroup of INO-VATE was small and not stratified at randomisation; concurrent TKIs were prohibited and more control patients received subsequent TKI therapy.",
    inovateCross: "This post hoc Ph+ ALL subgroup of INO-VATE was small and unstratified, and the confidence interval crosses no effect.",
    study1010: "The single-arm Stock and colleagues cohort came from an uncontrolled early-phase study with a small post hoc Ph+ ALL subgroup.",
    maiaPro: "MAIA was open label and quality-of-life analyses were not adjusted for multiplicity, so p values are nominal; a subsequent published erratum could not be read.",
  },
  readings: [
    ["33199443-tissue-pfs-median", "real3Prog", "progression-free-survival", "real3Prog", "In the REAL3 tissue ddPCR cohort of 250 people with advanced gastro-oesophageal adenocarcinoma, median progression-free survival was 4.57 months (95% CI 2.5 to 10.56) with EGFR amplification versus 6.41 months (95% CI 5.99 to 7.34) without amplification."],
    ["33199443-tissue-pfs-hr", "real3Prog", "progression-free-survival", "real3Prog", "In the REAL3 tissue ddPCR cohort of 250 people with advanced gastro-oesophageal adenocarcinoma, the hazard ratio for progression or death with EGFR amplification (ratio >= 2) versus non-amplified tumours was 1.30 (95% CI 0.78 to 2.16; p = 0.32)."],
    ["33199443-tissue-pfs-hr-cn5", "real3Prog", "progression-free-survival", "real3Prog", "In the REAL3 tissue ddPCR cohort of 250 people with advanced gastro-oesophageal adenocarcinoma, the hazard ratio for progression or death at the higher EGFR amplification threshold (ratio >= 5) was 1.70 (95% CI 0.92 to 3.12; p = 0.09)."],
    ["33199443-tissue-os-median", "real3Prog", "overall-survival", "real3Prog", "In the REAL3 tissue ddPCR cohort of 250 people with advanced gastro-oesophageal adenocarcinoma, median overall survival was 9.74 months (95% CI 3.68 to 11.35) with EGFR amplification versus 11.18 months (95% CI 8.78 to 13.16) without amplification."],
    ["33199443-tissue-os-hr", "real3Prog", "overall-survival", "real3Prog", "In the REAL3 tissue ddPCR cohort of 250 people with advanced gastro-oesophageal adenocarcinoma, the hazard ratio for death with EGFR amplification (ratio >= 2) versus non-amplified tumours was 1.28 (95% CI 0.77 to 2.13; p = 0.35)."],
    ["33199443-tissue-os-hr-cn5", "real3Prog", "overall-survival", "real3Prog", "In the REAL3 tissue ddPCR cohort of 250 people with advanced gastro-oesophageal adenocarcinoma, the hazard ratio for death at the higher EGFR amplification threshold (ratio >= 5) was 1.5 (95% CI 0.82 to 2.79; p = 0.47)."],
    ["33199443-egfr-amp-orr", "real3Arm", "objective-response", "real3Arm", "Among REAL3 participants with EGFR-amplified advanced gastro-oesophageal adenocarcinoma, overall response rate was 50% with EOX plus panitumumab versus 78% with EOX alone."],
    ["33199443-egfr-amp-pfs-6m", "real3Arm", "progression-free-survival", "real3Arm", "Among REAL3 participants with EGFR-amplified advanced gastro-oesophageal adenocarcinoma, 6-month progression-free survival was 39.8% (95% CI 24.1% to 65.9%) with EOX plus panitumumab versus 71.4% (95% CI 44.7% to 100%) with EOX alone."],

    ["33231285-os-tps50", "kn042Tps50", "overall-survival", "kn042Main", "In the KEYNOTE-042 China cohort for untreated PD-L1 TPS >= 50% locally advanced or metastatic NSCLC without EGFR or ALK alterations, the hazard ratio for death with pembrolizumab versus platinum chemotherapy was 0.63 (95% CI 0.43 to 0.94)."],
    ["33231285-os-tps20", "kn042Pos", "overall-survival", "kn042Main", "In the KEYNOTE-042 China cohort for untreated PD-L1 TPS >= 20% locally advanced or metastatic NSCLC without EGFR or ALK alterations, the hazard ratio for death with pembrolizumab versus platinum chemotherapy was 0.66 (95% CI 0.47 to 0.92)."],
    ["33231285-os-tps1", "kn042Pos", "overall-survival", "kn042Main", "In the KEYNOTE-042 China ITT population of 262 people with untreated PD-L1 TPS >= 1% locally advanced or metastatic NSCLC without EGFR or ALK alterations, the hazard ratio for death with pembrolizumab versus platinum chemotherapy was 0.67 (95% CI 0.50 to 0.89)."],
    ["33231285-os-tps1-49", "kn042Low", "overall-survival", "kn042Cross", "In the exploratory PD-L1 TPS 1% to 49% subgroup of KEYNOTE-042 China for untreated locally advanced or metastatic NSCLC, the hazard ratio for death with pembrolizumab versus platinum chemotherapy was 0.71 (95% CI 0.46 to 1.09)."],
    ["33231285-pfs-tps50", "kn042Tps50", "progression-free-survival", "kn042Cross", "In the KEYNOTE-042 China PD-L1 TPS >= 50% group for untreated locally advanced or metastatic NSCLC, the hazard ratio for progression or death with pembrolizumab versus platinum chemotherapy was 0.84 (95% CI 0.58 to 1.21)."],
    ["33231285-pfs-tps20", "kn042Pos", "progression-free-survival", "kn042Cross", "In the KEYNOTE-042 China PD-L1 TPS >= 20% group for untreated locally advanced or metastatic NSCLC, the hazard ratio for progression or death with pembrolizumab versus platinum chemotherapy was 0.95 (95% CI 0.69 to 1.29)."],
    ["33231285-pfs-tps1", "kn042Pos", "progression-free-survival", "kn042Cross", "In the KEYNOTE-042 China ITT population of 262 people with untreated PD-L1 TPS >= 1% locally advanced or metastatic NSCLC, the hazard ratio for progression or death with pembrolizumab versus platinum chemotherapy was 1.00 (95% CI 0.76 to 1.31)."],
    ["33231285-orr-tps50", "kn042Tps50", "objective-response", "kn042Main", "In the KEYNOTE-042 China PD-L1 TPS >= 50% group for untreated locally advanced or metastatic NSCLC, objective response rate was 40.3% with pembrolizumab versus 24.3% with platinum chemotherapy."],
    ["33231285-orr-tps20", "kn042Pos", "objective-response", "kn042Main", "In the KEYNOTE-042 China PD-L1 TPS >= 20% group for untreated locally advanced or metastatic NSCLC, objective response rate was 33.7% with pembrolizumab versus 24.3% with platinum chemotherapy."],
    ["33231285-orr-tps1", "kn042Pos", "objective-response", "kn042Main", "In the KEYNOTE-042 China ITT population with untreated PD-L1 TPS >= 1% locally advanced or metastatic NSCLC, objective response rate was 31.3% among 128 people assigned pembrolizumab versus 24.6% among 134 assigned platinum chemotherapy."],
    ["33231285-trae-grade3-5", "kn042Pos", "adverse-event", "kn042Main", "In the KEYNOTE-042 China as-treated population for untreated PD-L1-positive NSCLC, grade 3 to 5 treatment-related adverse events occurred in 25 of 128 people (19.5%) receiving pembrolizumab versus 86 of 125 (68.8%) receiving platinum chemotherapy."],
    ["33231285-trae-death", "kn042Pos", "adverse-event", "kn042Main", "In the KEYNOTE-042 China as-treated population for untreated PD-L1-positive NSCLC, treatment-related adverse events led to death in 7 of 128 people (5.5%) receiving pembrolizumab versus 4 of 125 (3.2%) receiving platinum chemotherapy."],
    ["33231285-imae-grade3-5", "kn042Pos", "adverse-event", "kn042Main", "In the KEYNOTE-042 China as-treated population for untreated PD-L1-positive NSCLC, grade 3 to 5 immune-mediated adverse events and infusion reactions occurred in 9 of 128 people (7.0%) receiving pembrolizumab versus 4 of 125 (3.2%) receiving platinum chemotherapy."],
    ["33231285-35cycles-orr", "kn042Comp", "objective-response", "kn042Comp", "Among the 22 KEYNOTE-042 China participants who completed 35 cycles of pembrolizumab for untreated PD-L1-positive NSCLC, objective response rate was 77%."],

    ["33231879-1022-crcri", "inovatePh", "complete-response", "inovateSub", "In the INO-VATE Ph+ relapsed or refractory ALL subgroup, complete remission or complete remission with incomplete haematologic recovery occurred in 16 of 22 people (72.7%, 95% CI 49.8% to 89.3%) assigned inotuzumab ozogamicin versus 15 of 27 (55.6%, 95% CI 35.3% to 74.5%) assigned standard chemotherapy (p = 0.1075)."],
    ["33231879-1022-cr", "inovatePh", "complete-response", "inovateSub", "In the INO-VATE Ph+ relapsed or refractory ALL subgroup, complete remission occurred in 10 of 22 people (45.5%, 95% CI 24.4% to 67.8%) assigned inotuzumab ozogamicin versus 8 of 27 (29.6%, 95% CI 13.8% to 50.2%) assigned standard chemotherapy (p = 0.1265)."],
    ["33231879-1022-mrd", "inovatePh", "mrd-negativity", "inovateSub", "Among INO-VATE Ph+ relapsed or refractory ALL patients achieving CR/CRi, MRD negativity was 13 of 16 (81.3%, 95% CI 54.4% to 96.0%) with inotuzumab ozogamicin versus 5 of 15 (33.3%, 95% CI 11.8% to 61.6%) with standard chemotherapy (p = 0.009)."],
    ["33231879-1022-os-median", "inovatePh", "overall-survival", "inovateSub", "In the INO-VATE Ph+ relapsed or refractory ALL subgroup, median overall survival was 8.7 months (95% CI 3.6 to 14.1) among 22 people assigned inotuzumab ozogamicin versus 8.4 months (95% CI 5.0 to 14.3) among 27 assigned standard chemotherapy."],
    ["33231879-1022-os-hr", "inovatePh", "overall-survival", "inovateCross", "In the INO-VATE Ph+ relapsed or refractory ALL subgroup, the hazard ratio for death with inotuzumab ozogamicin versus standard chemotherapy was 1.17 (95% CI 0.64 to 2.14; p = 0.6912)."],
    ["33231879-1022-pfs-median", "inovatePh", "progression-free-survival", "inovateSub", "In the INO-VATE Ph+ relapsed or refractory ALL subgroup, median progression-free survival was 3.9 months (95% CI 2.1 to 9.2) among 22 people assigned inotuzumab ozogamicin versus 3.1 months (95% CI 1.1 to 6.2) among 27 assigned standard chemotherapy."],
    ["33231879-1022-pfs-hr", "inovatePh", "progression-free-survival", "inovateCross", "In the INO-VATE Ph+ relapsed or refractory ALL subgroup, the hazard ratio for progression or death with inotuzumab ozogamicin versus standard chemotherapy was 0.65 (95% CI 0.34 to 1.25; p = 0.0963)."],
    ["33231879-1022-pfs-12m", "inovatePh", "progression-free-survival", "inovateSub", "In the INO-VATE Ph+ relapsed or refractory ALL subgroup, 12-month progression-free survival was 20.1% among 22 people assigned inotuzumab ozogamicin versus 4.8% among 27 assigned standard chemotherapy."],
    ["33231879-1022-hsct", "inovatePh", "treatment-received", "inovateSub", "In the INO-VATE Ph+ relapsed or refractory ALL subgroup, 9 of 22 people (41%) assigned inotuzumab ozogamicin versus 5 of 27 (19%) assigned standard chemotherapy proceeded to stem cell transplantation."],
    ["33231879-1022-vod", "inovateSafety", "adverse-event", "inovateSub", "In the INO-VATE Ph+ relapsed or refractory ALL subgroup, 2 of 22 people (9%) treated with inotuzumab ozogamicin developed veno-occlusive liver disease, both after stem cell transplantation."],
    ["33231879-1010-crcri", "study1010Ph", "complete-response", "study1010", "In the single-arm Stock and colleagues cohort for Ph+ relapsed or refractory ALL, 9 of 16 people (56.3%, 95% CI 29.9% to 80.3%) treated with inotuzumab ozogamicin achieved complete remission or complete remission with incomplete haematologic recovery."],
    ["33231879-1010-mrd", "study1010Ph", "mrd-negativity", "study1010", "In Study 1010 for Ph+ relapsed or refractory ALL, all 9 of 9 people (100.0%, 95% CI 66.4% to 100.0%) who achieved CR/CRi on inotuzumab ozogamicin reached MRD negativity."],
    ["33231879-1010-os-median", "study1010Ph", "overall-survival", "study1010", "In the single-arm Stock and colleagues cohort for Ph+ relapsed or refractory ALL, median overall survival among 16 people treated with inotuzumab ozogamicin was 7.4 months (95% CI 4.3 to 11.3)."],
    ["33231879-1010-pfs-median", "study1010Ph", "progression-free-survival", "study1010", "In the single-arm Stock and colleagues cohort for Ph+ relapsed or refractory ALL, median progression-free survival among 16 people treated with inotuzumab ozogamicin was 4.4 months (95% CI 1.8 to 5.9)."],

    ["33326255-ghs-c3", "maiaPro", "quality-of-life", "maiaPro", "In MAIA for 737 transplant-ineligible people with newly diagnosed multiple myeloma, least-squares mean change from baseline to cycle 3 in EORTC QLQ-C30 global health status score was 4.5 points (95% CI 2.4 to 6.6) with daratumumab plus lenalidomide and dexamethasone versus 1.5 points (95% CI -0.7 to 3.7) with lenalidomide and dexamethasone (p = 0.0454)."],
    ["33326255-ghs-ttimp", "maiaPro", "quality-of-life", "maiaPro", "In MAIA for transplant-ineligible newly diagnosed multiple myeloma, median time to EORTC QLQ-C30 global health status improvement was 2.1 months (range 1.8 to 27.4) among 368 people assigned daratumumab plus lenalidomide and dexamethasone versus 3.1 months (range 1.7 to 27.0) among 369 assigned lenalidomide and dexamethasone."],
    ["33326255-ghs-ttwors", "maiaPro", "quality-of-life", "maiaPro", "In MAIA for transplant-ineligible newly diagnosed multiple myeloma, median time to EORTC QLQ-C30 global health status worsening was 22.5 months (range 17.4 to 32.2) among 368 people assigned daratumumab plus lenalidomide and dexamethasone versus 21.1 months (range 10.9 to 24.3) among 369 assigned lenalidomide and dexamethasone."],
    ["33326255-pain-c3", "maiaPro", "quality-of-life", "maiaPro", "In MAIA for 737 transplant-ineligible people with newly diagnosed multiple myeloma, least-squares mean change from baseline to cycle 3 in EORTC QLQ-C30 pain score was -17.9 points (95% CI -20.7 to -15.0) with daratumumab plus lenalidomide and dexamethasone versus -11.0 points (95% CI -14.0 to -8.1) with lenalidomide and dexamethasone (p = 0.0007)."],
    ["33326255-fatigue-imp", "maiaPro", "quality-of-life", "maiaPro", "In MAIA for transplant-ineligible newly diagnosed multiple myeloma, meaningful improvement in EORTC QLQ-C30 fatigue score at any time during treatment was reported by 62.2% with daratumumab plus lenalidomide and dexamethasone versus 52% with lenalidomide and dexamethasone."],
    ["33326255-physfunc-imp", "maiaPro", "quality-of-life", "maiaPro", "In MAIA for transplant-ineligible newly diagnosed multiple myeloma, meaningful improvement in EORTC QLQ-C30 physical functioning score at any time during treatment was reported by 49.7% with daratumumab plus lenalidomide and dexamethasone versus 40.9% with lenalidomide and dexamethasone."],
    ["33326255-vas-c12", "maiaPro", "quality-of-life", "maiaPro", "In MAIA for 737 transplant-ineligible people with newly diagnosed multiple myeloma, least-squares mean change from baseline to cycle 12 in EQ-5D-5L visual analog scale score was 10.1 points (95% CI 8.1 to 12.1) with daratumumab plus lenalidomide and dexamethasone versus 4.9 points (95% CI 2.8 to 7.0) with lenalidomide and dexamethasone (p = 0.0002)."],
  ],
});
