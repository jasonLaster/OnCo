import batch from "../paper-results-fulltext-pool656-trials-2026-12-20.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const designs = {
  oralcare: {
    slice: "metastatic-hrpos",
    population: {
      cancer: "breast-cancer",
      receptorStatus: ["hr-positive-her2-negative"],
      clinicalStage: ["IV"],
      menopausalStatus: ["postmenopausal"],
    },
    intervention: ["everolimus", "exemestane", { kind: "strategy", id: "professional-oral-care" }],
    comparator: ["everolimus", "exemestane", { kind: "strategy", id: "standard-oral-care" }],
    comparatorKind: "active",
  },
  oralcareSingle: {
    slice: "metastatic-hrpos",
    population: {
      cancer: "breast-cancer",
      receptorStatus: ["hr-positive-her2-negative"],
      clinicalStage: ["IV"],
      menopausalStatus: ["postmenopausal"],
    },
    intervention: ["everolimus", "exemestane"],
    comparator: [],
    comparatorKind: "none",
  },
  egcGc: {
    slice: "gastric-gej-treatment",
    population: {
      cancer: "gastric",
      phase: ["metastatic-first-line"],
      resectability: ["metastatic"],
    },
    intervention: [{ kind: "strategy", id: "early-interdisciplinary-supportive-care" }],
    comparator: [{ kind: "strategy", id: "standard-oncologic-care" }],
    comparatorKind: "active",
  },
  egcEc: {
    slice: "oesophageal-treatment",
    population: {
      cancer: "esophageal",
      phase: ["metastatic-first-line"],
      resectability: ["metastatic"],
      oesophagealHistology: ["squamous"],
    },
    intervention: [{ kind: "strategy", id: "early-interdisciplinary-supportive-care" }],
    comparator: [{ kind: "strategy", id: "standard-oncologic-care" }],
    comparatorKind: "active",
  },
  egcPooled: {
    slice: "metastatic-colorectal",
    population: {
      cancer: "metastatic-cancer",
      disease: ["solid-tumours"],
    },
    intervention: [{ kind: "strategy", id: "early-interdisciplinary-supportive-care" }],
    comparator: [{ kind: "strategy", id: "standard-oncologic-care" }],
    comparatorKind: "active",
  },
  prodige9: {
    slice: "metastatic-colorectal",
    population: {
      cancer: "colorectal",
      phase: ["metastatic-maintenance"],
    },
    intervention: ["bevacizumab"],
    comparator: [],
    comparatorKind: "observation",
  },
  cmPooled: {
    slice: "metastatic-nsclc",
    population: {
      cancer: "nsclc",
      clinicalStage: ["III", "IV"],
      phase: ["metastatic-later-line"],
    },
    intervention: ["nivolumab"],
    comparator: ["docetaxel"],
    comparatorKind: "active",
  },
  cmSq: {
    slice: "metastatic-nsclc",
    population: {
      cancer: "nsclc",
      clinicalStage: ["III", "IV"],
      phase: ["metastatic-later-line"],
      nsclcHistology: ["squamous"],
    },
    intervention: ["nivolumab"],
    comparator: ["docetaxel"],
    comparatorKind: "active",
  },
  cmNsq: {
    slice: "metastatic-nsclc",
    population: {
      cancer: "nsclc",
      clinicalStage: ["III", "IV"],
      phase: ["metastatic-later-line"],
      nsclcHistology: ["non-squamous"],
    },
    intervention: ["nivolumab"],
    comparator: ["docetaxel"],
    comparatorKind: "active",
  },
  cmPdl1Pos: {
    slice: "metastatic-nsclc",
    population: {
      cancer: "nsclc",
      clinicalStage: ["III", "IV"],
      phase: ["metastatic-later-line"],
      pdl1TumourCells: ["1-to-49", "50-or-more"],
    },
    intervention: ["nivolumab"],
    comparator: ["docetaxel"],
    comparatorKind: "active",
  },
  cmPdl1Neg: {
    slice: "metastatic-nsclc",
    population: {
      cancer: "nsclc",
      clinicalStage: ["III", "IV"],
      phase: ["metastatic-later-line"],
      pdl1TumourCells: ["below-1"],
    },
    intervention: ["nivolumab"],
    comparator: ["docetaxel"],
    comparatorKind: "active",
  },
  cmNivoSafety: {
    slice: "metastatic-nsclc",
    population: {
      cancer: "nsclc",
      clinicalStage: ["III", "IV"],
      phase: ["metastatic-later-line"],
    },
    intervention: ["nivolumab"],
    comparator: [],
    comparatorKind: "none",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "metastatic-hrpos": {
    cohorts: [
      {
        id: "p656-oralcare-bc-itt",
        n: 169,
        description: "Oral Care-BC participants who initiated everolimus plus exemestane protocol treatment",
      },
      {
        id: "p656-oralcare-bc-cox",
        n: 161,
        containedIn: "p656-oralcare-bc-itt",
        description: "Oral Care-BC participants with complete PgR and BMI data included in Cox models",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "gastric-gej-treatment": {
    cohorts: [
      {
        id: "p656-egc-esc-gc",
        description: "Metastatic gastric or gastroesophageal junction adenocarcinoma subgroup in the Peking University early supportive care trial",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "oesophageal-treatment": {
    cohorts: [
      {
        id: "p656-egc-esc-ec",
        description: "Metastatic esophageal squamous cell carcinoma subgroup in the Peking University early supportive care trial",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-colorectal": {
    cohorts: [
      {
        id: "p656-egc-esc-itt",
        n: 328,
        description: "Peking University early interdisciplinary supportive care phase III trial ITT population (metastatic esophageal squamous cell carcinoma and gastric/GEJ adenocarcinoma)",
      },
      {
        id: "p656-egc-esc-pp",
        n: 306,
        containedIn: "p656-egc-esc-itt",
        description: "Peking University early interdisciplinary supportive care phase III trial per-protocol population",
      },
      {
        id: "p656-prodige9-reanalysis",
        n: 382,
        description: "PRODIGE 9 participants surviving progression-free to six months after randomisation with complete covariates",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-nsclc": {
    cohorts: [
      {
        id: "p656-cm017-057-pooled",
        n: 854,
        description: "Pooled CheckMate 017 and CheckMate 057 randomly assigned population",
      },
      {
        id: "p656-cm017-sq",
        n: 272,
        containedIn: "p656-cm017-057-pooled",
        trial: "checkmate-017",
        description: "CheckMate 017 randomly assigned patients with previously treated advanced squamous NSCLC",
      },
      {
        id: "p656-cm057-nsq",
        n: 582,
        containedIn: "p656-cm017-057-pooled",
        trial: "checkmate-057",
        description: "CheckMate 057 randomly assigned patients with previously treated advanced non-squamous NSCLC",
      },
      {
        id: "p656-cm017-057-pdl1-pos",
        containedIn: "p656-cm017-057-pooled",
        description: "Pooled CheckMate 017 and CheckMate 057 patients with tumor PD-L1 expression >= 1%",
      },
      {
        id: "p656-cm017-057-pdl1-neg",
        containedIn: "p656-cm017-057-pooled",
        description: "Pooled CheckMate 017 and CheckMate 057 patients with tumor PD-L1 expression < 1%",
      },
      {
        id: "p656-cm017-057-landmark-2y",
        n: 49,
        containedIn: "p656-cm017-057-pooled",
        description: "Pooled CheckMate 017 and CheckMate 057 patients progression-free at two years",
      },
      {
        id: "p656-cm017-057-landmark-3y",
        n: 30,
        containedIn: "p656-cm017-057-pooled",
        description: "Pooled CheckMate 017 and CheckMate 057 patients progression-free at three years",
      },
      {
        id: "p656-cm017-057-nivo-safety",
        n: 418,
        containedIn: "p656-cm017-057-pooled",
        description: "Pooled CheckMate 017 and CheckMate 057 patients who received at least one dose of nivolumab",
      },
      {
        id: "p656-cm017-057-nivo-3to5y",
        n: 31,
        containedIn: "p656-cm017-057-nivo-safety",
        description: "Pooled CheckMate 017 and CheckMate 057 patients still receiving nivolumab between three and five years",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const limits = {
  oralcareRct: "Oral Care-BC was powered for oral mucositis rather than survival, and the survival interval crosses no effect.",
  oralcareProg: "Prognostic Cox models in Oral Care-BC excluded participants with missing covariates and cannot establish causal effects.",
  oralcarePostRand: "Grouping participants by early oral mucositis occurs after randomisation and cannot establish causal effects; the interval crosses no effect.",
  oralcareSafety: "The primary mucositis endpoint was evaluated over eight weeks in the modified intention-to-treat population.",
  egcPrimary: "This open-label trial enrolled only Chinese inpatients with mixed metastatic esophageal squamous cell carcinoma and gastric or gastroesophageal junction adenocarcinoma at a single centre.",
  egcSubgroup: "The prespecified primary tumour site analyses were exploratory, lacked formal interaction tests and had intervals crossing no effect.",
  egcPerProtocol: "Secondary endpoints in this open-label single-centre trial were analysed in the per-protocol population rather than all randomly assigned patients.",
  egcQol: "Quality-of-life scores were assessed in the per-protocol population with substantial week-nine non-compliance in an open-label single-centre trial.",
  prodige9Itt: "This post-hoc landmark re-analysis of PRODIGE 9 excluded participants who died, progressed early or lacked covariates, and the interval crosses no effect.",
  prodige9Obs: "Time-varying cumulative bevacizumab exposure models in PRODIGE 9 are post-hoc observational analyses that lose randomisation protection and are vulnerable to confounding by clinical state.",
  cmPooled: "This pooled five-year update combines two open-label phase III trials in which some docetaxel-arm patients crossed over to nivolumab or received subsequent immunotherapy.",
  cmSubgroup: "Subgroup estimates from the pooled CheckMate 017 and CheckMate 057 five-year update are exploratory or secondary without multiplicity adjustment.",
  cmLandmark: "Landmark survival analyses condition on remaining progression-free after randomisation and are exploratory post-randomisation comparisons.",
  cmSafety: "Updated five-year safety data are reported only for nivolumab-treated patients because no patients remained on docetaxel beyond two years.",
} as const;

export const pool656 = definePool({
  pool: 656,
  results: batch,
  designs,
  additions,
  limits,
  rules: {
    applicability: (r, c): Record<string, string> => {
      const notes: Record<string, string> = {};
      if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
        notes.imprecise = c.limit;
      }
      if (r.subgroup && !r.subgroup.prespecified) {
        notes.subgroup = c.limit;
      }
      if (r.analysis === "exploratory" && (r.groupBasis === "assigned-treatment" || r.groupBasis === "assigned-strategy")) {
        notes.analysis = c.limit;
      }
      if (r.analysis === "post-hoc" && r.groupBasis === "assigned-treatment") {
        notes.analysis = c.limit;
      }
      return notes;
    },
    kind: (r) => {
      if (r.endpointType === "safety") return "safety";
      if (r.subgroup || r.analysis === "exploratory" || r.analysis === "post-hoc" || r.analysisSet === "per-protocol" || r.groupBasis === "measured-characteristic" || r.groupBasis === "observed-outcome" || r.groupBasis === "single-group" || (r.id.startsWith("33413212") && r.groupBasis === "received-treatment")) {
        return "rate";
      }
      return "effect";
    },
    inference: (r) => {
      if (r.id.startsWith("33422006")) {
        return r.groupBasis === "assigned-treatment" ? "randomized-comparison" : "observational-comparison";
      }
      if (r.groupBasis === "single-group") return "single-arm";
      if (r.groupBasis === "measured-characteristic" || r.groupBasis === "observed-outcome" || (r.id.startsWith("33413212") && r.groupBasis === "received-treatment")) {
        return "prognostic-association";
      }
      if (r.subgroup) return "randomized-subgroup";
      return "randomized-comparison";
    },
    uncontrolled: {
      when: (r) => r.groupBasis === "single-group",
      note: "Single-arm estimate without a concurrent comparator in this analysis.",
    },
  },
  readings: [
    // 33413212 — Oral Care-BC
    ["33413212-pfs-hr", "oralcare", "progression-free-survival", "oralcareRct", "In Oral Care-BC for postmenopausal hormone-receptor-positive HER2-negative metastatic breast cancer on everolimus plus exemestane, the hazard ratio for progression or death with professional oral care versus control was 0.95 (95% CI 0.63 to 1.42; P = 0.801; n = 169)."],
    ["33413212-pfs-median", "oralcare", "progression-free-survival", "oralcareRct", "In Oral Care-BC for metastatic hormone-receptor-positive HER2-negative breast cancer on everolimus plus exemestane, median progression-free survival was 5.51 months (95% CI 4.23 to 8.07) with professional oral care versus 5.57 months (95% CI 4.03 to 6.52) with control (n = 169)."],
    ["33413212-pfs-median-all", "oralcareSingle", "progression-free-survival", "oralcareRct", "In Oral Care-BC for metastatic hormone-receptor-positive HER2-negative breast cancer on everolimus plus exemestane, overall median progression-free survival across all 169 treated patients was 5.57 months (95% CI 4.62 to 6.72)."],
    ["33413212-os-hr", "oralcare", "overall-survival", "oralcareRct", "In Oral Care-BC for postmenopausal hormone-receptor-positive HER2-negative metastatic breast cancer on everolimus plus exemestane, the hazard ratio for death with professional oral care versus control was 0.99 (95% CI 0.51 to 1.92; P = 0.971; n = 169)."],
    ["33413212-pfs-mucositis-2wk", "oralcareSingle", "progression-free-survival", "oralcarePostRand", "In Oral Care-BC on everolimus plus exemestane, the hazard ratio for progression or death with oral mucositis within 2 weeks versus none was 1.33 (95% CI 0.89 to 1.98; P = 0.170; n = 169)."],
    ["33413212-pfs-mv-bmi", "oralcareSingle", "progression-free-survival", "oralcareProg", "In Oral Care-BC multivariable Cox analysis on everolimus plus exemestane (n = 161), BMI of 25 or higher versus below 25 had a hazard ratio for progression or death of 1.84 (95% CI 1.11 to 3.04; P = 0.018)."],
    ["33413212-pfs-mv-visceral", "oralcareSingle", "progression-free-survival", "oralcareProg", "In Oral Care-BC multivariable Cox analysis on everolimus plus exemestane (n = 161), visceral versus non-visceral disease had a hazard ratio for progression or death of 2.13 (95% CI 1.31 to 3.49; P = 0.003)."],
    ["33413212-pfs-mv-bma", "oralcareSingle", "progression-free-survival", "oralcareProg", "In Oral Care-BC multivariable Cox analysis on everolimus plus exemestane (n = 161), bone-modifying agent use versus no use had a hazard ratio for progression or death of 1.71 (95% CI 1.06 to 2.77; P = 0.028)."],
    ["33413212-mucositis-8wk", "oralcare", "adverse-event", "oralcareSafety", "In Oral Care-BC on everolimus plus exemestane, oral mucositis within eight weeks occurred in 62 of 82 patients (75.6%, 95% CI 64.9 to 84.4) with professional oral care and 78 of 87 patients (89.7%, 95% CI 81.3 to 95.2) in the control group."],

    // 33417481 — Early Interdisciplinary Supportive Care in Metastatic EGC (Lu et al.)
    ["33417481-os-hr", "egcPooled", "overall-survival", "egcPrimary", "In Lu et al. for previously untreated metastatic esophagogastric cancer (n = 328), early interdisciplinary supportive care plus standard care versus standard care alone had an overall survival hazard ratio of 0.68 (95% CI 0.51 to 0.9; P = 0.021)."],
    ["33417481-os-median", "egcPooled", "overall-survival", "egcPrimary", "In Lu et al. for previously untreated metastatic esophagogastric cancer, median overall survival was 14.8 months (95% CI 13.3 to 16.3; n = 214) with early interdisciplinary supportive care versus 11.9 months (95% CI 9.6 to 13.6; n = 114) with standard care alone."],
    ["33417481-os-gc", "egcGc", "overall-survival", "egcSubgroup", "In the Lu et al. exploratory subgroup of previously untreated metastatic gastric or gastroesophageal junction adenocarcinoma, the overall survival hazard ratio for early interdisciplinary supportive care versus standard care was 0.76 (95% CI 0.55 to 1.04)."],
    ["33417481-os-ec", "egcEc", "overall-survival", "egcSubgroup", "In the Lu et al. exploratory subgroup of previously untreated metastatic esophageal squamous cell carcinoma, the overall survival hazard ratio for early interdisciplinary supportive care versus standard care was 0.61 (95% CI 0.34 to 1.09)."],
    ["33417481-pfs-hr", "egcPooled", "progression-free-survival", "egcPerProtocol", "In the Lu et al. per-protocol analysis of previously untreated metastatic esophagogastric cancer (n = 306), the progression-free survival hazard ratio for early interdisciplinary supportive care versus standard care was 0.8 (95% CI 0.62 to 1.04; P = 0.096)."],
    ["33417481-pfs-median", "egcPooled", "progression-free-survival", "egcPerProtocol", "In the Lu et al. per-protocol analysis of previously untreated metastatic esophagogastric cancer, median progression-free survival was 5.1 months (95% CI 4.7 to 6.4; n = 203) with early interdisciplinary supportive care versus 4.4 months (95% CI 3.5 to 5.5; n = 103) with standard care."],
    ["33417481-orr", "egcPooled", "objective-response", "egcPerProtocol", "In the Lu et al. per-protocol analysis of previously untreated metastatic esophagogastric cancer, objective response rate was 32% (95% CI 25.7 to 38.9; n = 203) with early interdisciplinary supportive care and 27% (95% CI 18.9 to 36.8; n = 103) with standard care."],
    ["33417481-ae-any", "egcPooled", "adverse-event", "egcPerProtocol", "In the Lu et al. per-protocol analysis of previously untreated metastatic esophagogastric cancer, any-grade adverse events occurred in 181 of 203 patients (89%) with early interdisciplinary supportive care and 89 of 103 patients (86%) with standard care."],
    ["33417481-qol-emotional", "egcPooled", "quality-of-life", "egcQol", "In Lu et al. for previously untreated metastatic esophagogastric cancer, the adjusted week-9 EORTC QLQ-C30 emotional functioning difference favouring early interdisciplinary supportive care over standard care was 5.87 points (95% CI 0.05 to 11.69; P = 0.048)."],
    ["33417481-qol-cognitive", "egcPooled", "quality-of-life", "egcQol", "In Lu et al. for previously untreated metastatic esophagogastric cancer, the adjusted week-9 EORTC QLQ-C30 cognitive functioning difference favouring early interdisciplinary supportive care over standard care was 5.77 points (95% CI 0.28 to 11.25; P = 0.039)."],

    // 33422006 — PRODIGE 9 time-varying bevacizumab exposure re-analysis
    ["33422006-os-itt", "prodige9", "overall-survival", "prodige9Itt", "In the Guilloteau et al. PRODIGE 9 six-month landmark re-analysis for unresectable metastatic colorectal cancer (n = 382, 320 deaths), intention-to-treat bevacizumab maintenance versus observation had a mortality hazard ratio of 1.14 (95% CI 0.90 to 1.44)."],
    ["33422006-os-cfi-t3", "prodige9", "overall-survival", "prodige9Obs", "In the Guilloteau et al. PRODIGE 9 re-analysis (n = 382, 320 deaths), the highest tertile of cumulative bevacizumab dose during chemotherapy-free intervals versus control had an adjusted mortality hazard ratio of 0.50 (95% CI 0.30 to 0.83)."],
    ["33422006-os-cfi-std", "prodige9", "overall-survival", "prodige9Obs", "In the Guilloteau et al. PRODIGE 9 re-analysis (n = 382, 320 deaths), higher standardized cumulative bevacizumab dose during chemotherapy-free intervals had an adjusted mortality hazard ratio of 0.69 (95% CI 0.58 to 0.83)."],
    ["33422006-os-overall-q4", "prodige9", "overall-survival", "prodige9Obs", "In the Guilloteau et al. PRODIGE 9 re-analysis (n = 382, 320 deaths), the highest quartile of overall cumulative bevacizumab dose versus the lowest quartile had an adjusted mortality hazard ratio of 0.50 (95% CI 0.32 to 0.78)."],
    ["33422006-os-tbc", "prodige9", "overall-survival", "prodige9Obs", "In the Guilloteau et al. PRODIGE 9 re-analysis (n = 382, 320 deaths), each 1 mg/kg increase in theoretical blood concentration of bevacizumab had an adjusted mortality hazard ratio of 0.77 (95% CI 0.72 to 0.82)."],

    // 33449799 — CheckMate 017 and 057 5-year outcomes
    ["33449799-os-hr", "cmPooled", "overall-survival", "cmPooled", "In the pooled CheckMate 017 and CheckMate 057 5-year update for previously treated advanced NSCLC (n = 854), overall survival favoured nivolumab over docetaxel with a hazard ratio of 0.68 (95% CI 0.59 to 0.78)."],
    ["33449799-os-5y", "cmPooled", "overall-survival", "cmPooled", "In the pooled CheckMate 017 and CheckMate 057 5-year update for previously treated advanced NSCLC (n = 854), 5-year overall survival was 13.4% (95% CI 10.4 to 16.9) with nivolumab versus 2.6% (95% CI 1.4 to 4.5) with docetaxel."],
    ["33449799-os-5y-sq", "cmSq", "overall-survival", "cmSubgroup", "In CheckMate 017 for previously treated advanced squamous NSCLC (n = 135 vs 137), 5-year overall survival was 12.3% (95% CI 7.4 to 18.5) with nivolumab versus 3.6% (95% CI 1.4 to 7.8) with docetaxel."],
    ["33449799-os-5y-nsq", "cmNsq", "overall-survival", "cmSubgroup", "In CheckMate 057 for previously treated advanced non-squamous NSCLC (n = 292 vs 290), 5-year overall survival was 14.0% (95% CI 10.2 to 18.3) with nivolumab versus 2.1% (95% CI 0.9 to 4.4) with docetaxel."],
    ["33449799-os-5y-pdl1-pos", "cmPdl1Pos", "overall-survival", "cmSubgroup", "In pooled CheckMate 017 and CheckMate 057 patients with PD-L1 expression of 1% or higher, 5-year overall survival was 18.3% (95% CI 13.0 to 24.2) with nivolumab versus 3.4% (95% CI 1.4 to 6.8) with docetaxel."],
    ["33449799-os-5y-pdl1-neg", "cmPdl1Neg", "overall-survival", "cmSubgroup", "In pooled CheckMate 017 and CheckMate 057 patients with PD-L1 expression below 1%, 5-year overall survival was 8.0% (95% CI 4.4 to 13.0) with nivolumab versus 2.0% (95% CI 0.5 to 5.3) with docetaxel."],
    ["33449799-pfs-5y", "cmPooled", "progression-free-survival", "cmPooled", "In the pooled CheckMate 017 and CheckMate 057 5-year update for previously treated advanced NSCLC (n = 854), 5-year progression-free survival was 8.0% (95% CI 5.4 to 11.2) with nivolumab versus 0% with docetaxel."],
    ["33449799-orr", "cmPooled", "objective-response", "cmPooled", "In the pooled CheckMate 017 and CheckMate 057 5-year update for previously treated advanced NSCLC (n = 854), objective response rate was 19.7% (95% CI 16.0 to 23.8) with nivolumab versus 11.2% (95% CI 8.4 to 14.6) with docetaxel."],
    ["33449799-landmark-os-2y", "cmPooled", "overall-survival", "cmLandmark", "In the pooled CheckMate 017 and CheckMate 057 exploratory landmark analysis of patients progression-free at 2 years, 5-year overall survival was 82.0% with nivolumab (n = 45) versus 0% with docetaxel (n = 4)."],
    ["33449799-trae-any-5y", "cmNivoSafety", "adverse-event", "cmSafety", "In pooled CheckMate 017 and CheckMate 057 nivolumab-treated patients through 5 years, any-grade treatment-related adverse events occurred in 284 of 418 patients (67.9%)."],
    ["33449799-trae-g34-5y", "cmNivoSafety", "adverse-event", "cmSafety", "In pooled CheckMate 017 and CheckMate 057 nivolumab-treated patients through 5 years, grade 3-4 treatment-related adverse events occurred in 45 of 418 patients (10.8%)."],
    ["33449799-trae-disc-5y", "cmNivoSafety", "treatment-discontinuation", "cmSafety", "In pooled CheckMate 017 and CheckMate 057 nivolumab-treated patients through 5 years, any-grade treatment-related adverse events led to discontinuation in 27 of 418 patients (6.5%)."],
    ["33449799-trae-3to5y", "cmNivoSafety", "adverse-event", "cmSafety", "In pooled CheckMate 017 and CheckMate 057 patients still receiving nivolumab between 3 and 5 years, treatment-related adverse events occurred in 8 of 31 patients (25.8%)."],
    ["33449799-trae-g3-3to5y", "cmNivoSafety", "adverse-event", "cmSafety", "In pooled CheckMate 017 and CheckMate 057 patients still receiving nivolumab between 3 and 5 years, a grade 3 treatment-related adverse event occurred in 1 of 31 patients (3.2%), with no grade 4 events."],
  ],
});
