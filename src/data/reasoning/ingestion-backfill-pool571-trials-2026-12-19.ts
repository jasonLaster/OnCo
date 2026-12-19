import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool571-trials-2026-12-19.json";
import { definePool, descriptiveAnalysis, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const cllOlderFirst: Situation = {
  cancer: "cll",
  cllLine: ["first-line"],
  cllFitness: ["older-or-comorbid"],
};
const cllOlderTp53: Situation = { ...cllOlderFirst, cllTp53Status: ["del17p-or-tp53-mutated"] };
const cllOlderUighv: Situation = { ...cllOlderFirst, cllIghvStatus: ["unmutated"] };

const endoAll: Situation = {
  cancer: "advanced-recurrent-endometrial-cancer",
  phase: ["metastatic-later-line"],
  endometrialHistory: ["progression-after-platinum-no-prior-pd-or-vegf"],
  performanceStatus: ["0-1"],
};
const endoPmmr: Situation = { ...endoAll, mismatchRepair: ["proficient"] };

const gbmRecurrent: Situation = { cancer: "glioblastoma" };

const ikemaPop: Situation = {
  cancer: "multiple-myeloma",
  myelomaSetting: ["relapsed-refractory"],
  priorMyelomaLines: ["one", "two", "three"],
};

const additions = {
  "cll-treatment": {
    cohorts: [
      { id: "p571-cll14-tp53", trial: "cll14", n: 49, containedIn: "cll-cll14", description: "CLL14 patients with del(17p) and/or TP53 mutation" },
      { id: "p571-cll14-uighv", trial: "cll14", n: 244, containedIn: "cll-cll14", description: "CLL14 patients with unmutated IGHV status" },
      { id: "p571-cll14-safety", trial: "cll14", n: 426, containedIn: "cll-cll14", description: "CLL14 safety population who received at least one dose of study treatment" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "gynae-endometrial-cervical": {
    cohorts: [
      { id: "p571-k775-pro", trial: "keynote-775", n: 752, containedIn: "gyn-k775", description: "KEYNOTE-775 all-comer HRQoL full analysis set who received treatment and completed at least one questionnaire" },
      { id: "p571-k775-pro-pmmr", trial: "keynote-775", containedIn: "p571-k775-pro", description: "KEYNOTE-775 mismatch repair-proficient HRQoL full analysis set" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "glioblastoma-mgmt": {
    cohorts: [
      { id: "p571-chemoid-itt", trial: "chemoid-rgbm", n: 78, description: "ChemoID trial randomised intention-to-treat population with recurrent glioblastoma undergoing resection or biopsy" },
      { id: "p571-chemoid-interim", trial: "chemoid-rgbm", n: 50, containedIn: "p571-chemoid-itt", description: "ChemoID prespecified interim efficacy per-protocol population" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "myeloma-treatment": {
    cohorts: [
      { id: "p571-ikema-safety", trial: "ikema", n: 299, containedIn: "p532-ikema", description: "IKEMA safety population of all treated patients" },
      { id: "p571-ikema-isakd", trial: "ikema", n: 179, containedIn: "p532-ikema", description: "IKEMA isatuximab plus carfilzomib and dexamethasone ITT arm" },
      { id: "p571-ikema-kd", trial: "ikema", n: 123, containedIn: "p532-ikema", description: "IKEMA carfilzomib and dexamethasone ITT arm" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const cll14Base = {
  slice: "cll-treatment",
  population: cllOlderFirst,
  intervention: ["venetoclax", "obinutuzumab"],
  comparator: ["chlorambucil", "obinutuzumab"],
  comparatorKind: "active",
} as const;

const k775Base = {
  slice: "gynae-endometrial-cervical",
  population: endoAll,
  intervention: ["lenvatinib", "pembrolizumab"],
  comparator: ["doxorubicin", "paclitaxel"],
  comparatorKind: "active",
  regimen: "versus-either-doxorubicin-or-paclitaxel",
} as const;

const ikemaBase = {
  slice: "myeloma-treatment",
  population: ikemaPop,
  intervention: ["isatuximab", "carfilzomib", "dexamethasone"],
  comparator: ["carfilzomib", "dexamethasone"],
  comparatorKind: "active",
} as const;

const designs = {
  cll14: cll14Base,
  cll14Tp53: { ...cll14Base, population: cllOlderTp53 },
  cll14Uighv: { ...cll14Base, population: cllOlderUighv },
  k775All: k775Base,
  k775Pmmr: { ...k775Base, population: endoPmmr },
  chemoid: {
    slice: "glioblastoma-mgmt",
    population: gbmRecurrent,
    intervention: [{ kind: "strategy", id: "chemoid-assay-guided-chemotherapy" }],
    comparator: [{ kind: "strategy", id: "physician-choice-chemotherapy" }],
    comparatorKind: "active",
    regimen: "Assay-guided chemotherapy versus physician-chosen chemotherapy from the same standard agent list after surgery or biopsy",
  },
  ikema: ikemaBase,
  ikemaMrdIsa: {
    slice: "myeloma-treatment",
    population: ikemaPop,
    intervention: [{ kind: "observation", id: "mrd-negative" }],
    comparator: [{ kind: "observation", id: "mrd-positive" }],
    comparatorKind: "observation",
    regimen: "MRD-negative versus MRD-positive status within the isatuximab plus carfilzomib and dexamethasone arm",
  },
  ikemaMrdKd: {
    slice: "myeloma-treatment",
    population: ikemaPop,
    intervention: [{ kind: "observation", id: "mrd-negative" }],
    comparator: [{ kind: "observation", id: "mrd-positive" }],
    comparatorKind: "observation",
    regimen: "MRD-negative versus MRD-positive status within the carfilzomib and dexamethasone arm",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  cll14Pfs: "The trial was open-label, used chlorambucil plus obinutuzumab as comparator, and all p values in this updated cut were exploratory without multiplicity adjustment. Later six-year CLL14 follow-up is also available.",
  cll14Sub: "This exploratory biomarker subgroup analysis had no multiplicity adjustment and no formal treatment-by-biomarker interaction test.",
  cll14Os: "Overall survival was a secondary endpoint with an interval compatible with no difference, and later six-year CLL14 follow-up is also available.",
  cll14Mrd: "Minimal residual disease is a biomarker endpoint and does not by itself establish an overall survival gain.",
  cll14Safety: "Adverse event reporting stopped once a next line of therapy began, except for treatment-related serious adverse events and second primary malignancies, which could reduce event reporting in the control arm.",
  k775Sec: "Only treated patients who completed at least one questionnaire were included, there was no formal hypothesis testing or multiplicity adjustment, and completion dropped sharply after week twelve in the chemotherapy arm.",
  k775Exp: "This exploratory patient-reported outcome was one of many unadjusted comparisons in the questionnaire subset, where completion fell sharply after week twelve in the chemotherapy arm.",
  chemoidIttOs: "The trial was small, stopped early at the first interim analysis, required surgery or biopsy for viable tumour tissue, did not state the survival time origin, and printed an intention-to-treat confidence interval and p value identical to the interim per-protocol analysis.",
  chemoidItt: "The trial was small, stopped early at the first interim analysis, required surgery or biopsy for viable tumour tissue, used the older histological classification, and did not state the time origin.",
  chemoidInterim: "This prespecified interim per-protocol analysis included only a subset of randomised patients, stopped enrolment early for efficacy, and did not state the time origin.",
  chemoidSafety: "The reported percentages use total grade three or four adverse events rather than patient counts as the denominator, and the trial was small.",
  ikemaPfs: "Progression-free survival is a surrogate endpoint and the trial was open-label, although disease assessments were reviewed by a blinded independent committee.",
  ikemaSens: "This sensitivity analysis used FDA censoring rules and is supportive rather than independent of the main progression-free survival analysis.",
  ikemaResp: "Response and minimal residual disease are surrogate or biomarker endpoints; additional complete responses partly reflected use of the Hydrashift assay on banked samples.",
  ikemaMrdObs: "Minimal residual disease status was determined after randomisation during treatment, so this within-arm comparison is observational and subject to immortal-time and selection bias.",
  ikemaOs: "Overall survival was descriptive and immature at this data cut-off, with final survival analysis planned later, and most control-arm patients who started subsequent therapy received an anti-CD38 agent.",
  ikemaSafety: "Median treatment duration was longer on the triplet than on the doublet, giving more time for adverse events to accumulate; exposure-adjusted rates narrowed the differences.",
};

export const pool571 = definePool({
  pool: 571,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    kind: r => r.endpointType === "safety" ? "safety"
      : ("groupBasis" in r && r.groupBasis === "observed-outcome")
        || r.kind === "reported-percentage"
        || descriptiveAnalysis(r)
        || r.id === "37156782-pfs-fda-hr"
        ? "rate" : "effect",
    inference: r => ("groupBasis" in r && r.groupBasis === "observed-outcome") ? "observational-comparison"
      : r.kind === "reported-percentage" ? "rate-description"
      : ("subgroup" in r && r.subgroup) ? "randomized-subgroup"
      : "randomized-comparison",
  },
  readings: [
    // CLL14 5-year (PMID 37072421)
    ["37072421-pfs-hr", "cll14", "progression-free-survival", "cll14Pfs",
      "In the CLL14 five-year update for previously untreated chronic lymphocytic leukaemia with coexisting conditions (432 randomised patients; median observation 65.4 months), venetoclax plus obinutuzumab gave a hazard ratio for progression or death of 0.35 (95% CI 0.26 to 0.46, p < 0.0001) versus chlorambucil plus obinutuzumab."],
    ["37072421-pfs-5y", "cll14", "progression-free-survival", "cll14Pfs",
      "In CLL14 for previously untreated chronic lymphocytic leukaemia with coexisting conditions (216 patients per arm), estimated 5-year progression-free survival from randomisation was 62.6% (95% CI 55.7 to 69.6) with venetoclax plus obinutuzumab versus 27.0% (95% CI 20.6 to 33.4) with chlorambucil plus obinutuzumab."],
    ["37072421-pfs-tp53", "cll14Tp53", "progression-free-survival", "cll14Sub",
      "In the CLL14 del(17p) and/or TP53 mutation subgroup (49 patients: 25 venetoclax plus obinutuzumab, 24 chlorambucil plus obinutuzumab), the hazard ratio for progression or death was 0.48 (95% CI 0.24 to 0.94), with 5-year progression-free survival of 40.6% versus 15.6%."],
    ["37072421-pfs-uighv", "cll14Uighv", "progression-free-survival", "cll14Sub",
      "In the CLL14 unmutated IGHV subgroup (244 patients: 121 venetoclax plus obinutuzumab, 123 chlorambucil plus obinutuzumab), the hazard ratio for progression or death was 0.27 (95% CI 0.19 to 0.38), with 5-year progression-free survival of 55.8% versus 12.5%."],
    ["37072421-os-hr", "cll14", "overall-survival", "cll14Os",
      "In the CLL14 five-year update for previously untreated chronic lymphocytic leukaemia (432 randomised patients; 40 deaths with venetoclax plus obinutuzumab vs 57 with chlorambucil plus obinutuzumab), overall survival showed no clear difference (hazard ratio 0.72, 95% CI 0.48 to 1.09)."],
    ["37072421-os-5y", "cll14", "overall-survival", "cll14Os",
      "In CLL14 for previously untreated chronic lymphocytic leukaemia (216 patients per arm), estimated 5-year overall survival from randomisation was 81.9% with venetoclax plus obinutuzumab versus 77.0% with chlorambucil plus obinutuzumab."],
    ["37072421-umrd-eot", "cll14", "mrd-negativity", "cll14Mrd",
      "In CLL14 for previously untreated chronic lymphocytic leukaemia (432 randomised patients), undetectable minimal residual disease in peripheral blood two months after treatment completion was 74.5% with venetoclax plus obinutuzumab versus 32.9% with chlorambucil plus obinutuzumab."],
    ["37072421-grade34-ae", "cll14", "adverse-event", "cll14Safety",
      "In the CLL14 safety population (212 venetoclax plus obinutuzumab, 214 chlorambucil plus obinutuzumab), grade 3 or 4 treatment-emergent adverse events occurred in 176 of 212 patients (83.0%) with venetoclax plus obinutuzumab versus 163 of 214 patients (76.2%) with chlorambucil plus obinutuzumab."],
    ["37072421-sae", "cll14", "adverse-event", "cll14Safety",
      "In the CLL14 safety population (212 venetoclax plus obinutuzumab, 214 chlorambucil plus obinutuzumab), serious adverse events occurred in 127 of 212 patients (59.9%) with venetoclax plus obinutuzumab versus 102 of 214 patients (47.7%) with chlorambucil plus obinutuzumab."],
    ["37072421-spm", "cll14", "second-primary", "cll14Safety",
      "In the CLL14 safety population (212 venetoclax plus obinutuzumab, 214 chlorambucil plus obinutuzumab), second primary malignancies occurred in 27 of 212 patients (12.7%) with venetoclax plus obinutuzumab versus 16 of 214 patients (7.5%) with chlorambucil plus obinutuzumab."],

    // KEYNOTE-775 HRQoL (PMID 37086595)
    ["37086595-ghs-w12", "k775All", "quality-of-life", "k775Sec",
      "In KEYNOTE-775 for advanced endometrial cancer after platinum chemotherapy (388 lenvatinib plus pembrolizumab, 364 physician-choice chemotherapy), the least-squares mean difference in EORTC QLQ-C30 global health status/quality of life change from baseline to week twelve was 1.01 points (95% CI -2.28 to 4.31, nominal P = 0.5460)."],
    ["37086595-pf-w12", "k775All", "quality-of-life", "k775Exp",
      "In KEYNOTE-775 for advanced endometrial cancer (388 lenvatinib plus pembrolizumab, 364 physician-choice chemotherapy), the least-squares mean difference in EORTC QLQ-C30 physical functioning change from baseline to week twelve was -0.09 points (95% CI -3.08 to 2.90, nominal P = 0.9537)."],
    ["37086595-uro-w12", "k775All", "quality-of-life", "k775Exp",
      "In KEYNOTE-775 for advanced endometrial cancer (388 lenvatinib plus pembrolizumab, 364 physician-choice chemotherapy), the least-squares mean difference in EORTC QLQ-EN24 urological symptoms change from baseline to week twelve was -2.29 points (95% CI -5.03 to 0.45, nominal P = 0.1014)."],
    ["37086595-vas-w12", "k775All", "quality-of-life", "k775Exp",
      "In KEYNOTE-775 for advanced endometrial cancer (388 lenvatinib plus pembrolizumab, 364 physician-choice chemotherapy), the least-squares mean difference in EQ-5D-5L visual analog scale change from baseline to week twelve was 2.35 points (95% CI -0.44 to 5.14, nominal P = 0.0991)."],
    ["37086595-pmmr-ghs-w12", "k775Pmmr", "quality-of-life", "k775Sec",
      "In the KEYNOTE-775 mismatch repair-proficient advanced endometrial cancer population, the least-squares mean difference in EORTC QLQ-C30 global health status/quality of life change from baseline to week twelve with lenvatinib plus pembrolizumab versus chemotherapy was 1.16 points (95% CI -2.49 to 4.81, nominal P = 0.5316)."],
    ["37086595-pmmr-pf-w12", "k775Pmmr", "quality-of-life", "k775Exp",
      "In the KEYNOTE-775 mismatch repair-proficient advanced endometrial cancer population, the least-squares mean difference in EORTC QLQ-C30 physical functioning change from baseline to week twelve with lenvatinib plus pembrolizumab versus chemotherapy was -1.74 points (95% CI -4.99 to 1.51, nominal P = 0.2931)."],
    ["37086595-pmmr-uro-w12", "k775Pmmr", "quality-of-life", "k775Exp",
      "In the KEYNOTE-775 mismatch repair-proficient advanced endometrial cancer population, the least-squares mean difference in EORTC QLQ-EN24 urological symptoms change from baseline to week twelve with lenvatinib plus pembrolizumab versus chemotherapy was -2.98 points (95% CI -5.96 to 0, nominal P = 0.0496)."],
    ["37086595-pmmr-vas-w12", "k775Pmmr", "quality-of-life", "k775Exp",
      "In the KEYNOTE-775 mismatch repair-proficient advanced endometrial cancer population, the least-squares mean difference in EQ-5D-5L visual analog scale change from baseline to week twelve with lenvatinib plus pembrolizumab versus chemotherapy was 2.06 points (95% CI -1.09 to 5.20, nominal P = 0.1992)."],

    // ChemoID recurrent GBM (PMID 37137304)
    ["37137304-os-hr-itt", "chemoid", "overall-survival", "chemoidIttOs",
      "In the ChemoID randomised trial for recurrent glioblastoma (78 patients: 30 of 43 deaths with ChemoID-guided chemotherapy vs 32 of 35 with physician-choice chemotherapy), the intention-to-treat hazard ratio for death was 0.52 (printed 95% CI 0.24 to 0.81, p = 0.008)."],
    ["37137304-os-median-itt", "chemoid", "overall-survival", "chemoidItt",
      "In the ChemoID randomised trial for recurrent glioblastoma (78 patients: 43 ChemoID-guided vs 35 physician-choice), intention-to-treat median overall survival was 12 months (95% CI 10.8 to 13.2) versus 7.5 months (95% CI 3.5 to 11.5; log-rank p = 0.009)."],
    ["37137304-pfs-hr-itt", "chemoid", "progression-free-survival", "chemoidItt",
      "In the ChemoID randomised trial for recurrent glioblastoma (78 patients), intention-to-treat progression-free survival gave a hazard ratio of 0.36 (95% CI 0.23 to 0.57, p < 0.001) for ChemoID-guided versus physician-choice chemotherapy."],
    ["37137304-pfs-median-itt", "chemoid", "progression-free-survival", "chemoidItt",
      "In the ChemoID randomised trial for recurrent glioblastoma (43 ChemoID-guided vs 35 physician-choice), intention-to-treat median progression-free survival was 6.5 months (95% CI 3.3 to 9.7) versus 3.3 months (95% CI 2.1 to 4.5)."],
    ["37137304-os-hr-interim", "chemoid", "overall-survival", "chemoidInterim",
      "In the ChemoID prespecified interim per-protocol analysis for recurrent glioblastoma (18 of 27 deaths with ChemoID-guided chemotherapy vs 20 of 23 with physician-choice), the hazard ratio for death was 0.44 (95% CI 0.24 to 0.81, p = 0.008)."],
    ["37137304-os-median-interim", "chemoid", "overall-survival", "chemoidInterim",
      "In the ChemoID prespecified interim per-protocol analysis for recurrent glioblastoma (27 ChemoID-guided vs 23 physician-choice), median overall survival was 12.5 months (95% CI 10.2 to 14.7) versus 9 months (95% CI 4.2 to 13.8; log-rank p = 0.010)."],
    ["37137304-pfs-hr-interim", "chemoid", "progression-free-survival", "chemoidInterim",
      "In the ChemoID prespecified interim per-protocol analysis for recurrent glioblastoma (27 ChemoID-guided vs 23 physician-choice), progression-free survival gave a hazard ratio of 0.25 (95% CI 0.14 to 0.44, p < 0.001), with median progression-free survival of 10.1 versus 3.5 months."],
    ["37137304-os-12m-itt", "chemoid", "overall-survival", "chemoidItt",
      "In the ChemoID intention-to-treat analysis for recurrent glioblastoma (78 patients), 12-month survival probability was 0.49 with ChemoID-guided chemotherapy versus 0.22 with physician-choice chemotherapy (odds ratio 3.37, 95% CI 1.16 to 9.82, p = 0.026)."],
    ["37137304-crae-grade34", "chemoid", "adverse-event", "chemoidSafety",
      "In the ChemoID trial for recurrent glioblastoma, 22 of 43 grade 3 or 4 adverse events (51%) in the ChemoID-guided group versus 33 of 42 grade 3 or 4 adverse events (79%) in the physician-choice group were chemotherapy-related, with no deaths due to chemotherapy-related adverse events in either arm."],

    // IKEMA updated results (PMID 37156782)
    ["37156782-pfs-hr", "ikema", "progression-free-survival", "ikemaPfs",
      "In the IKEMA updated analysis for relapsed or refractory multiple myeloma after one to three prior lines (179 isatuximab plus carfilzomib and dexamethasone vs 123 carfilzomib and dexamethasone; median follow-up 44 months), adding isatuximab gave a hazard ratio for progression or death of 0.58 (95.4% CI 0.42 to 0.79)."],
    ["37156782-pfs-median", "ikema", "progression-free-survival", "ikemaPfs",
      "In the IKEMA updated analysis for relapsed or refractory multiple myeloma (179 vs 123 patients), median progression-free survival was 35.7 months (95% CI 25.8 to 44.0) with isatuximab plus carfilzomib and dexamethasone versus 19.2 months (95% CI 15.8 to 25.0) with carfilzomib and dexamethasone."],
    ["37156782-pfs-fda-hr", "ikema", "progression-free-survival", "ikemaSens",
      "In IKEMA for relapsed or refractory multiple myeloma using FDA censoring rules (179 vs 123 patients), progression-free survival gave a hazard ratio of 0.59 (95.4% CI 0.42 to 0.83) with isatuximab plus carfilzomib and dexamethasone versus carfilzomib and dexamethasone."],
    ["37156782-cr-or", "ikema", "complete-response-or-better", "ikemaResp",
      "In the IKEMA updated analysis for relapsed or refractory multiple myeloma (179 vs 123 patients), stringent complete or complete response was 44.1% with isatuximab plus carfilzomib and dexamethasone versus 28.5% with carfilzomib and dexamethasone (odds ratio 2.09, 95% CI 1.26 to 3.48)."],
    ["37156782-cr-rate", "ikema", "complete-response-or-better", "ikemaResp",
      "In the IKEMA updated analysis for relapsed or refractory multiple myeloma (179 vs 123 patients), the stringent complete or complete response rate was 44.1% with isatuximab plus carfilzomib and dexamethasone versus 28.5% with carfilzomib and dexamethasone."],
    ["37156782-orr", "ikema", "objective-response", "ikemaResp",
      "In the IKEMA updated analysis for relapsed or refractory multiple myeloma (179 vs 123 patients), the overall response rate was 86.6% with isatuximab plus carfilzomib and dexamethasone versus 83.7% with carfilzomib and dexamethasone."],
    ["37156782-mrd-or", "ikema", "mrd-negativity", "ikemaResp",
      "In the IKEMA updated analysis for relapsed or refractory multiple myeloma (179 vs 123 patients), minimal residual disease negativity was 33.5% with isatuximab plus carfilzomib and dexamethasone versus 15.4% with carfilzomib and dexamethasone (odds ratio 2.78, 95% CI 1.55 to 4.99)."],
    ["37156782-mrd-cr-or", "ikema", "mrd-negative-complete-response", "ikemaResp",
      "In the IKEMA updated analysis for relapsed or refractory multiple myeloma (179 vs 123 patients), minimal residual disease-negative complete response was 26.3% with isatuximab plus carfilzomib and dexamethasone versus 12.2% with carfilzomib and dexamethasone (odds ratio 2.57, 95% CI 1.35 to 4.88)."],
    ["37156782-pfs-mrd-isakd", "ikemaMrdIsa", "progression-free-survival", "ikemaMrdObs",
      "Within the IKEMA isatuximab plus carfilzomib and dexamethasone arm (179 patients), minimal residual disease-negative status compared with positive status had a progression-free survival hazard ratio of 0.29 (95% CI 0.17 to 0.48)."],
    ["37156782-pfs-mrd-kd", "ikemaMrdKd", "progression-free-survival", "ikemaMrdObs",
      "Within the IKEMA carfilzomib and dexamethasone arm (123 patients), minimal residual disease-negative status compared with positive status had a progression-free survival hazard ratio of 0.19 (95% CI 0.08 to 0.47)."],
    ["37156782-os-hr", "ikema", "overall-survival", "ikemaOs",
      "In the IKEMA updated analysis for relapsed or refractory multiple myeloma (64 deaths with isatuximab plus carfilzomib and dexamethasone vs 54 with carfilzomib and dexamethasone), descriptive immature overall survival gave a hazard ratio of 0.78 (95% CI 0.54 to 1.12)."],
    ["37156782-grade3-teae", "ikema", "adverse-event", "ikemaSafety",
      "In the IKEMA safety population (177 vs 122 treated patients), grade 3 or higher treatment-emergent adverse events occurred in 148 of 177 patients (83.6%) with isatuximab plus carfilzomib and dexamethasone versus 89 of 122 patients (73.0%) with carfilzomib and dexamethasone."],
    ["37156782-serious-teae", "ikema", "adverse-event", "ikemaSafety",
      "In the IKEMA safety population (177 vs 122 treated patients), serious treatment-emergent adverse events occurred in 124 of 177 patients (70.1%) with isatuximab plus carfilzomib and dexamethasone versus 73 of 122 patients (59.8%) with carfilzomib and dexamethasone."],
    ["37156782-discont-ae", "ikema", "treatment-discontinuation", "ikemaSafety",
      "In the IKEMA safety population (177 vs 122 treated patients), treatment-emergent adverse events leading to definitive discontinuation occurred in 22 of 177 patients (12.4%) with isatuximab plus carfilzomib and dexamethasone versus 22 of 122 patients (18.0%) with carfilzomib and dexamethasone."],
    ["37156782-fatal-teae", "ikema", "adverse-event", "ikemaSafety",
      "In the IKEMA safety population (177 vs 122 treated patients), fatal treatment-emergent adverse events during study treatment occurred in 10 of 177 patients (5.6%) with isatuximab plus carfilzomib and dexamethasone versus 6 of 122 patients (4.9%) with carfilzomib and dexamethasone."],
    ["37156782-infusion-rxn", "ikema", "adverse-event", "ikemaSafety",
      "In the IKEMA safety population (177 vs 122 treated patients), infusion reactions of any grade occurred in 81 of 177 patients (45.8%) with isatuximab plus carfilzomib and dexamethasone versus 4 of 122 patients (3.3%) with carfilzomib and dexamethasone."],
    ["37156782-pneumonia-g3", "ikema", "adverse-event", "ikemaSafety",
      "In the IKEMA safety population (177 vs 122 treated patients), grade 3 or higher pneumonia occurred in 33 of 177 patients (18.6%) with isatuximab plus carfilzomib and dexamethasone versus 15 of 122 patients (12.3%) with carfilzomib and dexamethasone."],
    ["37156782-cardiac-failure", "ikema", "cardiac-event", "ikemaSafety",
      "In the IKEMA safety population (177 vs 122 treated patients), cardiac failure of any grade occurred in 15 of 177 patients (8.5%) with isatuximab plus carfilzomib and dexamethasone versus 9 of 122 patients (7.4%) with carfilzomib and dexamethasone."],
    ["37156782-spm", "ikema", "second-primary", "ikemaSafety",
      "In the IKEMA safety population (177 vs 122 treated patients), second primary malignancies occurred in 16 of 177 patients (9.0%) with isatuximab plus carfilzomib and dexamethasone versus 9 of 122 patients (7.4%) with carfilzomib and dexamethasone."],
  ],
});
