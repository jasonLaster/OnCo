import batch from "../paper-results-fulltext-pool680-trials-2026-12-20.json";
import type { ClaimInput, EvidenceLine } from "@/lib/reasoning/argument-schema";
import { definePool, DEFAULT_RULES, descriptiveAnalysis, type PoolContext, type PoolDesign, type PoolRow } from "./ingestion-pool";

const emnPop = { cancer: "multiple-myeloma", myelomaSetting: ["newly-diagnosed"], myelomaTransplant: ["ineligible"] } as const;
const emnFitPop = { cancer: "multiple-myeloma", myelomaSetting: ["newly-diagnosed"], myelomaTransplant: ["ineligible"], myelomaFrailty: ["fit-or-intermediate"] } as const;
const tagsPop = { cancer: "gastric", phase: ["metastatic-later-line"], resectability: ["metastatic"] } as const;
const cm214IpPop = { cancer: "rcc", phase: ["metastatic-first-line"], rccHistology: ["clear-cell"], imdcRisk: ["intermediate", "poor"] } as const;
const cm214IttPop = { cancer: "rcc", phase: ["metastatic-first-line"], rccHistology: ["clear-cell"] } as const;
const amlPop = { cancer: "aml", amlSetting: ["newly-diagnosed"] } as const;

const designs = {
  emnMprCpr: { slice: "myeloma-treatment", population: emnPop, intervention: ["melphalan", "prednisone", "lenalidomide"], comparator: ["cyclophosphamide", "prednisone", "lenalidomide"], comparatorKind: "active" },
  emnMprRd: { slice: "myeloma-treatment", population: emnPop, intervention: ["melphalan", "prednisone", "lenalidomide"], comparator: ["lenalidomide", "dexamethasone"], comparatorKind: "active" },
  emnInd3: { slice: "myeloma-treatment", population: emnPop, intervention: ["melphalan", "prednisone", "lenalidomide"], comparator: ["lenalidomide", "dexamethasone"], comparatorKind: "active" },
  emnFitMprCpr: { slice: "myeloma-treatment", population: emnFitPop, intervention: ["melphalan", "prednisone", "lenalidomide"], comparator: ["cyclophosphamide", "prednisone", "lenalidomide"], comparatorKind: "active" },
  emnFitMprRd: { slice: "myeloma-treatment", population: emnFitPop, intervention: ["melphalan", "prednisone", "lenalidomide"], comparator: ["lenalidomide", "dexamethasone"], comparatorKind: "active" },
  emnMaint: { slice: "myeloma-treatment", population: emnPop, intervention: ["lenalidomide", "prednisone"], comparator: ["lenalidomide"], comparatorKind: "active" },
  emnMaintFit: { slice: "myeloma-treatment", population: emnFitPop, intervention: ["lenalidomide", "prednisone"], comparator: ["lenalidomide"], comparatorKind: "active" },
  tagsSub: { slice: "gastric-gej-treatment", population: tagsPop, intervention: ["trifluridine-tipiracil"], comparator: [], comparatorKind: "placebo" },
  cm214Ip: { slice: "rcc-treatment", population: cm214IpPop, intervention: ["nivolumab", "ipilimumab"], comparator: ["sunitinib"], comparatorKind: "active" },
  cm214Itt: { slice: "rcc-treatment", population: cm214IttPop, intervention: ["nivolumab", "ipilimumab"], comparator: ["sunitinib"], comparatorKind: "active" },
  amlProg: {
    slice: "aml-mds-treatment",
    population: amlPop,
    intervention: [{ kind: "observation", id: "high-plsc6-score" }],
    comparator: [{ kind: "observation", id: "low-plsc6-score" }],
    comparatorKind: "observation",
  },
  amlTx: {
    slice: "aml-mds-treatment",
    population: amlPop,
    intervention: [{ kind: "procedure", id: "stem-cell-transplant" }],
    comparator: [{ kind: "strategy", id: "standard-aml-chemotherapy" }],
    comparatorKind: "active",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  emnInd: "Updated EMN01 induction analysis after CPR dose amendment; pairwise comparisons among three arms were not adjusted for multiplicity.",
  emnFit: "Post hoc IMWG frailty subgroup analysis in EMN01 without prespecified alpha control or formal interaction testing.",
  emnMaint: "EMN01 maintenance randomisation was restricted to patients who completed assigned induction; survival confidence intervals cross no effect.",
  emnMaintSafety: "EMN01 maintenance safety analysis covers patients who completed induction and entered maintenance; detailed adverse event tables were embedded as images.",
  tagsSub: "Preplanned TAGS gastrectomy subgroup analysis was not powered for statistical significance, reported no p values or interaction tests, and had baseline imbalances in metastatic sites and prior adjuvant therapy.",
  cm214Jp: "Exploratory Japanese subgroup of CheckMate 214 was not powered for formal between-arm comparison, had small arm sizes with wide confidence intervals, and used investigator-assessed progression and response.",
  amlProgDiscovery: "Prognostic association from the AML02 discovery cohort where pLSC6 coefficients and recursive-partitioning cut-offs were derived.",
  amlProgValidation: "Retrospective prognostic validation in TARGET pediatric AML, which was enriched for poor-outcome patients and used RNA-seq with cohort-specific dichotomisation.",
  amlTxObs: "Non-randomised observational comparison of stem-cell transplant versus chemotherapy alone stratified by pLSC6 score, subject to confounding by indication and immortal-time bias.",
} as const;

const rules = {
  applicability(r: PoolRow, c: PoolContext): Record<string, string> {
    const out: Record<string, string> = {};
    if (r.subgroup) out.subgroup = r.subgroup.definition;
    if (r.analysis === "post-hoc") out.analysis = "Post hoc analysis without multiplicity adjustment.";
    else if (r.analysis === "exploratory") out.analysis = "Exploratory subgroup analysis not powered for inferential testing.";
    if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower <= 1 && r.confidenceInterval.upper >= 1 && !r.subgroup && c.design !== designs.amlProg && c.design !== designs.amlTx) {
      out.imprecise = "The confidence interval crosses no effect.";
    }
    return out;
  },
  kind(r: PoolRow, c: PoolContext): ClaimInput["kind"] {
    if (r.endpointType === "safety") return "safety";
    if (c.design === designs.amlProg) return "prognosis";
    if (c.design === designs.amlTx) return "rate";
    if (descriptiveAnalysis(r)) return "rate";
    if (r.kind === "relative-effect") return "effect";
    return DEFAULT_RULES.kind(r, c);
  },
  inference(r: PoolRow, c: PoolContext): EvidenceLine["inference"] {
    if (c.design === designs.amlProg) return "prognostic-association";
    if (c.design === designs.amlTx) return "observational-comparison";
    if (r.subgroup) return "randomized-subgroup";
    return DEFAULT_RULES.inference(r, c);
  },
};

export const pool680 = definePool({
  pool: 680,
  results: batch,
  designs,
  limits,
  rules,
  additions: {
    "myeloma-treatment": {
      cohorts: [
        { id: "p680-emn01-ind", n: 654, description: "EMN01 newly diagnosed transplant-ineligible multiple myeloma patients randomised to Rd, MPR or CPR induction", trial: "trial-emn01" },
        { id: "p680-emn01-ind-fit", n: 284, description: "EMN01 IMWG fit subgroup in induction analysis (post hoc)", containedIn: "p680-emn01-ind", trial: "trial-emn01" },
        { id: "p680-emn01-maint", n: 402, description: "EMN01 patients completing induction and randomised to RP or R maintenance", containedIn: "p680-emn01-ind", trial: "trial-emn01" },
        { id: "p680-emn01-maint-fit", description: "EMN01 IMWG fit subgroup in maintenance analysis (post hoc)", containedIn: "p680-emn01-maint", trial: "trial-emn01" },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
    "gastric-gej-treatment": {
      cohorts: [
        { id: "p680-tags-gastrectomy-itt", n: 221, description: "TAGS previously treated metastatic gastric or gastro-oesophageal junction cancer, prior gastrectomy subgroup (ITT)", containedIn: "p610-tags-itt", trial: "trial-tags" },
        { id: "p680-tags-nogastrectomy-itt", n: 286, description: "TAGS previously treated metastatic gastric or gastro-oesophageal junction cancer, no prior gastrectomy subgroup (ITT)", containedIn: "p610-tags-itt", trial: "trial-tags" },
        { id: "p680-tags-gastrectomy-safety", n: 218, description: "TAGS as-treated safety population, prior gastrectomy subgroup", containedIn: "p680-tags-gastrectomy-itt", trial: "trial-tags" },
        { id: "p680-tags-nogastrectomy-safety", n: 285, description: "TAGS as-treated safety population, no prior gastrectomy subgroup", containedIn: "p680-tags-nogastrectomy-itt", trial: "trial-tags" },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
    "rcc-treatment": {
      cohorts: [
        { id: "p680-cm214-jp-itt", n: 72, description: "CheckMate 214 Japanese intent-to-treat subgroup with untreated advanced clear-cell RCC", containedIn: "cm214-itt", trial: "checkmate-214" },
        { id: "p680-cm214-jp-ip", n: 60, description: "CheckMate 214 Japanese IMDC intermediate- or poor-risk subgroup with untreated advanced clear-cell RCC", containedIn: "cm214-intermediate-poor", trial: "checkmate-214" },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
    "aml-mds-treatment": {
      cohorts: [
        { id: "p680-aml02-lsc6", n: 163, description: "AML02 pediatric newly diagnosed AML discovery cohort with diagnostic bone marrow microarray data", trial: "nct00136084" },
        { id: "p680-target-lsc6", n: 205, description: "TARGET pediatric newly diagnosed AML validation cohort (COG AAML0531 and AAML03P1) with diagnostic RNA-seq data" },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
  },
  readings: [
    // 31582542 EMN01
    ["31582542-ind-pfs-mpr-vs-cpr", "emnMprCpr", "progression-free-survival", "emnInd",
      "In EMN01 newly diagnosed transplant-ineligible multiple myeloma induction (median follow-up 71 months), melphalan-prednisone-lenalidomide (MPR) versus cyclophosphamide-prednisone-lenalidomide (CPR) gave a progression-free survival hazard ratio of 0.78 (95% CI 0.63 to 0.96; P = 0.02)."],
    ["31582542-ind-pfs-mpr-vs-rd", "emnMprRd", "progression-free-survival", "emnInd",
      "In EMN01 newly diagnosed transplant-ineligible multiple myeloma induction (median follow-up 71 months), MPR versus lenalidomide-dexamethasone (Rd) gave a progression-free survival hazard ratio of 0.84 (95% CI 0.68 to 1.04; P = 0.11), crossing no effect."],
    ["31582542-ind-pfs-medians", "emnInd3", "progression-free-survival", "emnInd",
      "In EMN01 newly diagnosed transplant-ineligible multiple myeloma induction (654 patients), median progression-free survival was 18.6 months with Rd (n = 217), 22.2 months with MPR (n = 217) and 18.9 months with CPR (n = 220)."],
    ["31582542-ind-os-mpr-vs-cpr", "emnMprCpr", "overall-survival", "emnInd",
      "In EMN01 newly diagnosed transplant-ineligible multiple myeloma induction (median follow-up 71 months), MPR versus CPR gave an overall survival hazard ratio of 1.03 (95% CI 0.79 to 1.35; P = 0.83), crossing no effect."],
    ["31582542-ind-os-mpr-vs-rd", "emnMprRd", "overall-survival", "emnInd",
      "In EMN01 newly diagnosed transplant-ineligible multiple myeloma induction (median follow-up 71 months), MPR versus Rd gave an overall survival hazard ratio of 0.93 (95% CI 0.72 to 1.22; P = 0.61), crossing no effect."],
    ["31582542-ind-os-medians", "emnInd3", "overall-survival", "emnInd",
      "In EMN01 newly diagnosed transplant-ineligible multiple myeloma induction (654 patients), median overall survival was 61.5 months with Rd (n = 217), 65.2 months with MPR (n = 217) and 66.4 months with CPR (n = 220)."],
    ["31582542-ind-fit-pfs-mpr-vs-cpr", "emnFitMprCpr", "progression-free-survival", "emnFit",
      "In the post hoc EMN01 IMWG fit subgroup of newly diagnosed transplant-ineligible multiple myeloma, MPR versus CPR induction gave a progression-free survival hazard ratio of 0.72 (95% CI 0.52 to 1.00; P = 0.05)."],
    ["31582542-ind-fit-pfs-mpr-vs-rd", "emnFitMprRd", "progression-free-survival", "emnFit",
      "In the post hoc EMN01 IMWG fit subgroup of newly diagnosed transplant-ineligible multiple myeloma, MPR versus Rd induction gave a progression-free survival hazard ratio of 0.72 (95% CI 0.52 to 0.99; P = 0.04)."],
    ["31582542-ind-fit-os-mpr-vs-rd", "emnFitMprRd", "overall-survival", "emnFit",
      "In the post hoc EMN01 IMWG fit subgroup of newly diagnosed transplant-ineligible multiple myeloma, MPR versus Rd induction gave an overall survival hazard ratio of 0.75 (95% CI 0.50 to 1.12; P = 0.16), crossing no effect."],
    ["31582542-maint-pfs-hr", "emnMaint", "progression-free-survival", "emnMaint",
      "In EMN01 newly diagnosed transplant-ineligible multiple myeloma maintenance (402 patients; median follow-up 62 months), lenalidomide plus prednisone (RP) versus lenalidomide alone (R) gave a progression-free survival hazard ratio of 0.85 (95% CI 0.68 to 1.06; P = 0.14), crossing no effect."],
    ["31582542-maint-pfs-medians", "emnMaint", "progression-free-survival", "emnMaint",
      "In EMN01 multiple myeloma maintenance (402 patients), median progression-free survival from maintenance randomisation was 22.2 months with RP (n = 198) versus 18.6 months with R (n = 204)."],
    ["31582542-maint-os-hr", "emnMaint", "overall-survival", "emnMaint",
      "In EMN01 newly diagnosed transplant-ineligible multiple myeloma maintenance (402 patients; median follow-up 62 months), RP versus R gave an overall survival hazard ratio of 1.21 (95% CI 0.89 to 1.64; P = 0.22), crossing no effect."],
    ["31582542-maint-os-medians", "emnMaint", "overall-survival", "emnMaint",
      "In EMN01 multiple myeloma maintenance (402 patients), median overall survival from maintenance randomisation was 72.3 months with RP (n = 198) and not reached with R (n = 204)."],
    ["31582542-maint-fit-pfs-hr", "emnMaintFit", "progression-free-survival", "emnFit",
      "In the post hoc EMN01 IMWG fit maintenance subgroup, RP versus R gave a progression-free survival hazard ratio of 0.84 (95% CI 0.60 to 1.16; P = 0.29), crossing no effect."],
    ["31582542-ind-ae-heme-g3", "emnInd3", "adverse-event", "emnInd",
      "In EMN01 newly diagnosed transplant-ineligible multiple myeloma induction, at least one grade 3 or higher haematologic adverse event occurred in 29% with Rd, 68% with MPR and 32% with CPR (P < 0.001)."],
    ["31582542-ind-ae-disc", "emnInd3", "treatment-discontinuation", "emnInd",
      "In EMN01 newly diagnosed transplant-ineligible multiple myeloma induction, discontinuation due to adverse events occurred in 14% with Rd, 18% with MPR and 15% with CPR."],
    ["31582542-maint-neutropenia-g3", "emnMaint", "adverse-event", "emnMaintSafety",
      "In EMN01 multiple myeloma maintenance, grade 3 or higher neutropenia occurred in 10% of RP patients versus 21% of R patients (P = 0.001)."],
    ["31582542-maint-ae-disc", "emnMaint", "treatment-discontinuation", "emnMaintSafety",
      "In EMN01 multiple myeloma maintenance, dose discontinuation due to adverse events occurred in 21% of RP patients and 18% of R patients."],
    ["31582542-maint-spm", "emnMaint", "second-primary", "emnMaintSafety",
      "In EMN01 multiple myeloma maintenance (402 patients), second primary malignancies occurred in 6 of 198 patients (3%) with RP and 9 of 204 patients (4%) with R."],

    // 31600365 TAGS gastrectomy subgroup
    ["31600365-gastrectomy-os-hr", "tagsSub", "overall-survival", "tagsSub",
      "In the TAGS prior gastrectomy subgroup with previously treated metastatic gastric or gastro-oesophageal junction cancer (221 patients), trifluridine/tipiracil versus placebo gave an overall survival hazard ratio of 0.57 (95% CI 0.41 to 0.79)."],
    ["31600365-gastrectomy-os-median", "tagsSub", "overall-survival", "tagsSub",
      "In the TAGS prior gastrectomy subgroup with previously treated metastatic gastric or gastro-oesophageal junction cancer, median overall survival was 6.0 months (95% CI 4.6 to 7.0; n = 147) with trifluridine/tipiracil versus 3.4 months (95% CI 2.7 to 3.8; n = 74) with placebo."],
    ["31600365-nogastrectomy-os-hr", "tagsSub", "overall-survival", "tagsSub",
      "In the TAGS no prior gastrectomy subgroup with previously treated metastatic gastric or gastro-oesophageal junction cancer (286 patients), trifluridine/tipiracil versus placebo gave an overall survival hazard ratio of 0.80 (95% CI 0.60 to 1.06), crossing no effect."],
    ["31600365-nogastrectomy-os-median", "tagsSub", "overall-survival", "tagsSub",
      "In the TAGS no prior gastrectomy subgroup with previously treated metastatic gastric or gastro-oesophageal junction cancer, median overall survival was 5.6 months (95% CI 4.6 to 6.2; n = 190) with trifluridine/tipiracil versus 3.8 months (95% CI 3.1 to 5.9; n = 96) with placebo."],
    ["31600365-gastrectomy-pfs-hr", "tagsSub", "progression-free-survival", "tagsSub",
      "In the TAGS prior gastrectomy subgroup with previously treated metastatic gastric or gastro-oesophageal junction cancer (221 patients), trifluridine/tipiracil versus placebo gave a progression-free survival hazard ratio of 0.48 (95% CI 0.35 to 0.65)."],
    ["31600365-gastrectomy-pfs-median", "tagsSub", "progression-free-survival", "tagsSub",
      "In the TAGS prior gastrectomy subgroup with previously treated metastatic gastric or gastro-oesophageal junction cancer, median progression-free survival was 2.2 months (95% CI 1.9 to 3.0; n = 147) with trifluridine/tipiracil versus 1.8 months (95% CI 1.7 to 1.9; n = 74) with placebo."],
    ["31600365-nogastrectomy-pfs-hr", "tagsSub", "progression-free-survival", "tagsSub",
      "In the TAGS no prior gastrectomy subgroup with previously treated metastatic gastric or gastro-oesophageal junction cancer (286 patients), trifluridine/tipiracil versus placebo gave a progression-free survival hazard ratio of 0.65 (95% CI 0.49 to 0.85)."],
    ["31600365-nogastrectomy-pfs-median", "tagsSub", "progression-free-survival", "tagsSub",
      "In the TAGS no prior gastrectomy subgroup with previously treated metastatic gastric or gastro-oesophageal junction cancer, median progression-free survival was 1.9 months (95% CI 1.9 to 2.1; n = 190) with trifluridine/tipiracil versus 1.8 months (95% CI 1.7 to 1.9; n = 96) with placebo."],
    ["31600365-gastrectomy-os-12mo", "tagsSub", "overall-survival", "tagsSub",
      "In the TAGS prior gastrectomy subgroup with previously treated metastatic gastric or gastro-oesophageal junction cancer, 12-month overall survival was 20% (95% CI 12 to 28; n = 147) with trifluridine/tipiracil versus 9% (95% CI 3 to 19; n = 74) with placebo."],
    ["31600365-nogastrectomy-os-12mo", "tagsSub", "overall-survival", "tagsSub",
      "In the TAGS no prior gastrectomy subgroup with previously treated metastatic gastric or gastro-oesophageal junction cancer, 12-month overall survival was 22% (95% CI 16 to 30; n = 190) with trifluridine/tipiracil versus 16% (95% CI 8 to 26; n = 96) with placebo."],
    ["31600365-gastrectomy-ae-g3", "tagsSub", "adverse-event", "tagsSub",
      "In the TAGS prior gastrectomy safety subgroup, any-cause grade 3 or higher adverse events occurred in 122 of 145 patients (84.1%) with trifluridine/tipiracil versus 44 of 73 (60.3%) with placebo."],
    ["31600365-nogastrectomy-ae-g3", "tagsSub", "adverse-event", "tagsSub",
      "In the TAGS no prior gastrectomy safety subgroup, any-cause grade 3 or higher adverse events occurred in 145 of 190 patients (76.3%) with trifluridine/tipiracil versus 53 of 95 (55.8%) with placebo."],
    ["31600365-gastrectomy-ae-disc", "tagsSub", "treatment-discontinuation", "tagsSub",
      "In the TAGS prior gastrectomy safety subgroup, treatment discontinuation due to any-cause adverse events occurred in 15 of 145 patients (10.3%) with trifluridine/tipiracil versus 12 of 73 (16.4%) with placebo."],
    ["31600365-nogastrectomy-ae-disc", "tagsSub", "treatment-discontinuation", "tagsSub",
      "In the TAGS no prior gastrectomy safety subgroup, treatment discontinuation due to any-cause adverse events occurred in 28 of 190 patients (14.7%) with trifluridine/tipiracil versus 16 of 95 (16.8%) with placebo."],
    ["31600365-gastrectomy-neutropenia-g3", "tagsSub", "adverse-event", "tagsSub",
      "In the TAGS prior gastrectomy safety subgroup, grade 3 or higher neutropenia occurred in 64 of 145 patients (44.1%) with trifluridine/tipiracil versus 0 of 73 with placebo."],
    ["31600365-nogastrectomy-neutropenia-g3", "tagsSub", "adverse-event", "tagsSub",
      "In the TAGS no prior gastrectomy safety subgroup, grade 3 or higher neutropenia occurred in 50 of 190 patients (26.3%) with trifluridine/tipiracil versus 0 of 95 with placebo."],

    // 31633185 CheckMate 214 Japanese extended follow-up
    ["31633185-ip-os-hr", "cm214Ip", "overall-survival", "cm214Jp",
      "In CheckMate 214 Japanese IMDC intermediate- or poor-risk untreated advanced renal cell carcinoma (31 nivolumab plus ipilimumab, 29 sunitinib; median follow-up 32.4 months), the overall survival hazard ratio was 0.56 (95% CI 0.19 to 1.59; P = 0.2670), crossing no effect."],
    ["31633185-ip-os-median", "cm214Ip", "overall-survival", "cm214Jp",
      "In CheckMate 214 Japanese IMDC intermediate- or poor-risk untreated advanced renal cell carcinoma, median overall survival was not reached with nivolumab plus ipilimumab (n = 31) and 33.4 months with sunitinib (n = 29)."],
    ["31633185-ip-os-24mo", "cm214Ip", "overall-survival", "cm214Jp",
      "In CheckMate 214 Japanese IMDC intermediate- or poor-risk untreated advanced renal cell carcinoma, 24-month overall survival was 84% (95% CI 66 to 93; n = 31) with nivolumab plus ipilimumab versus 76% (95% CI 56 to 88; n = 29) with sunitinib."],
    ["31633185-ip-orr", "cm214Ip", "objective-response", "cm214Jp",
      "In CheckMate 214 Japanese IMDC intermediate- or poor-risk untreated advanced renal cell carcinoma, investigator-assessed confirmed objective response occurred in 12 of 31 patients (39%, 95% CI 22 to 58) with nivolumab plus ipilimumab versus 9 of 29 (31%, 95% CI 15 to 51) with sunitinib (P = 0.6968)."],
    ["31633185-ip-cr", "cm214Ip", "complete-response", "cm214Jp",
      "In CheckMate 214 Japanese IMDC intermediate- or poor-risk untreated advanced renal cell carcinoma, investigator-assessed complete response occurred in 2 of 31 patients (6%) with nivolumab plus ipilimumab versus 1 of 29 (3%) with sunitinib."],
    ["31633185-ip-pfs-hr", "cm214Ip", "progression-free-survival", "cm214Jp",
      "In CheckMate 214 Japanese IMDC intermediate- or poor-risk untreated advanced renal cell carcinoma (31 nivolumab plus ipilimumab, 29 sunitinib), investigator-assessed progression-free survival gave a hazard ratio of 1.17 (95% CI 0.62 to 2.20; P = 0.6220), crossing no effect."],
    ["31633185-ip-pfs-median", "cm214Ip", "progression-free-survival", "cm214Jp",
      "In CheckMate 214 Japanese IMDC intermediate- or poor-risk untreated advanced renal cell carcinoma, investigator-assessed median progression-free survival was 12.5 months (95% CI 5.2 to 22.2; n = 31) with nivolumab plus ipilimumab versus 15.2 months (95% CI 5.3 to 26.3; n = 29) with sunitinib."],
    ["31633185-itt-os-hr", "cm214Itt", "overall-survival", "cm214Jp",
      "In CheckMate 214 Japanese intent-to-treat untreated advanced renal cell carcinoma (38 nivolumab plus ipilimumab, 34 sunitinib; median follow-up 32.4 months), the overall survival hazard ratio was 0.65 (95% CI 0.24 to 1.76; P = 0.3885), crossing no effect."],
    ["31633185-itt-os-24mo", "cm214Itt", "overall-survival", "cm214Jp",
      "In CheckMate 214 Japanese intent-to-treat untreated advanced renal cell carcinoma, 24-month overall survival was 87% (95% CI 71 to 94; n = 38) with nivolumab plus ipilimumab versus 79% (95% CI 62 to 90; n = 34) with sunitinib."],
    ["31633185-itt-orr", "cm214Itt", "objective-response", "cm214Jp",
      "In CheckMate 214 Japanese intent-to-treat untreated advanced renal cell carcinoma, investigator-assessed confirmed objective response rate was 34% (95% CI 20 to 51; n = 38) with nivolumab plus ipilimumab versus 38% (95% CI 22 to 56; n = 34) with sunitinib (P = 0.6195)."],
    ["31633185-itt-pfs-hr", "cm214Itt", "progression-free-survival", "cm214Jp",
      "In CheckMate 214 Japanese intent-to-treat untreated advanced renal cell carcinoma (38 nivolumab plus ipilimumab, 34 sunitinib), investigator-assessed progression-free survival gave a hazard ratio of 1.33 (95% CI 0.74 to 2.38; P = 0.3406), crossing no effect."],
    ["31633185-itt-pfs-median", "cm214Itt", "progression-free-survival", "cm214Jp",
      "In CheckMate 214 Japanese intent-to-treat untreated advanced renal cell carcinoma, investigator-assessed median progression-free survival was 12.5 months (95% CI 8.1 to 20.8; n = 38) with nivolumab plus ipilimumab versus 17.9 months (95% CI 7.1 to 27.9; n = 34) with sunitinib."],
    ["31633185-itt-trae-g34", "cm214Itt", "adverse-event", "cm214Jp",
      "In CheckMate 214 Japanese intent-to-treat patients, grade 3 or 4 treatment-related adverse events occurred in 22 of 38 patients (58%) with nivolumab plus ipilimumab versus 31 of 34 (91%) with sunitinib."],
    ["31633185-itt-trae-disc", "cm214Itt", "treatment-discontinuation", "cm214Jp",
      "In CheckMate 214 Japanese intent-to-treat patients, treatment-related adverse events leading to discontinuation occurred in 12 of 38 patients (32%) with nivolumab plus ipilimumab versus 8 of 34 (24%) with sunitinib."],

    // 31645648 pLSC6 pediatric AML
    ["31645648-aml02-efs-5yr", "amlProg", "event-free-survival", "amlProgDiscovery",
      "In the AML02 pediatric acute myeloid leukaemia discovery cohort, five-year event-free survival was 78.3% (95% CI 70.5 to 86.9; n = 97) in the low-pLSC6 group versus 34.5% (95% CI 24.7 to 48.2; n = 66) in the high-pLSC6 group."],
    ["31645648-aml02-efs-hr", "amlProg", "event-free-survival", "amlProgDiscovery",
      "In the AML02 pediatric acute myeloid leukaemia discovery cohort (163 patients), high versus low pLSC6 score was associated with worse event-free survival (hazard ratio 4.14, 95% CI 2.46 to 6.98; P < 0.0001)."],
    ["31645648-aml02-os-hr", "amlProg", "overall-survival", "amlProgDiscovery",
      "In the AML02 pediatric acute myeloid leukaemia discovery cohort (163 patients), high versus low pLSC6 score was associated with worse overall survival (hazard ratio 5.18, 95% CI 2.67 to 10.1; P < 0.0001)."],
    ["31645648-target-efs-5yr", "amlProg", "event-free-survival", "amlProgValidation",
      "In the TARGET pediatric acute myeloid leukaemia validation cohort, five-year event-free survival was 49.2% (95% CI 41.1 to 58.9; n = 126) in the low-pLSC6 group versus 13.7% (95% CI 7.85 to 23.95; n = 79) in the high-pLSC6 group."],
    ["31645648-target-efs-hr", "amlProg", "event-free-survival", "amlProgValidation",
      "In the TARGET pediatric acute myeloid leukaemia validation cohort (205 patients), high versus low pLSC6 score was associated with worse event-free survival (hazard ratio 2.86, 95% CI 2.02 to 4.04; P < 0.0001)."],
    ["31645648-target-os-hr", "amlProg", "overall-survival", "amlProgValidation",
      "In the TARGET pediatric acute myeloid leukaemia validation cohort (205 patients), high versus low pLSC6 score was associated with worse overall survival (hazard ratio 2.81, 95% CI 1.85 to 4.28; P < 0.0001)."],
    ["31645648-aml02-efs-hr-mrd-adj", "amlProg", "event-free-survival", "amlProgDiscovery",
      "In AML02 pediatric acute myeloid leukaemia adjusted for minimal residual disease, high versus low pLSC6 score was associated with worse event-free survival (hazard ratio 2.67, 95% CI 1.48 to 4.81; P = 0.001)."],
    ["31645648-aml02-os-hr-mrd-adj", "amlProg", "overall-survival", "amlProgDiscovery",
      "In AML02 pediatric acute myeloid leukaemia adjusted for minimal residual disease, high versus low pLSC6 score was associated with worse overall survival (hazard ratio 3.31, 95% CI 1.58 to 6.97; P = 0.0015)."],
    ["31645648-target-efs-hr-mrd-adj", "amlProg", "event-free-survival", "amlProgValidation",
      "In TARGET pediatric acute myeloid leukaemia adjusted for minimal residual disease, high versus low pLSC6 score was associated with worse event-free survival (hazard ratio 2.38, 95% CI 1.64 to 3.46; P < 0.0001)."],
    ["31645648-target-os-hr-mrd-adj", "amlProg", "overall-survival", "amlProgValidation",
      "In TARGET pediatric acute myeloid leukaemia adjusted for minimal residual disease, high versus low pLSC6 score was associated with worse overall survival (hazard ratio 2.72, 95% CI 1.71 to 4.36; P < 0.0001)."],
    ["31645648-aml02-sr-efs-hr", "amlProg", "event-free-survival", "amlProgDiscovery",
      "In AML02 standard-risk pediatric acute myeloid leukaemia, high versus low pLSC6 score was associated with worse event-free survival (hazard ratio 2.86, 95% CI 1.29 to 6.33; P = 0.009)."],
    ["31645648-target-sr-efs-hr", "amlProg", "event-free-survival", "amlProgValidation",
      "In TARGET standard-risk pediatric acute myeloid leukaemia, high versus low pLSC6 score was associated with worse event-free survival (hazard ratio 2.04, 95% CI 1.28 to 3.24; P = 0.002)."],
    ["31645648-aml02-low-tx-efs-hr", "amlTx", "event-free-survival", "amlTxObs",
      "In AML02 standard- and high-risk pediatric acute myeloid leukaemia with low pLSC6 score, stem-cell transplant versus chemotherapy alone gave an event-free survival hazard ratio of 0.18 (95% CI 0.001 to 1.40; P = 0.12), crossing no effect."],
    ["31645648-target-low-tx-efs-hr", "amlTx", "event-free-survival", "amlTxObs",
      "In TARGET standard- and high-risk pediatric acute myeloid leukaemia with low pLSC6 score, stem-cell transplant versus chemotherapy alone gave an event-free survival hazard ratio of 0.14 (95% CI 0.015 to 0.54; P = 0.002)."],
    ["31645648-aml02-high-tx-efs-hr", "amlTx", "event-free-survival", "amlTxObs",
      "In AML02 standard- and high-risk pediatric acute myeloid leukaemia with high pLSC6 score, stem-cell transplant versus chemotherapy alone gave an event-free survival hazard ratio of 1.22 (95% CI 0.6 to 2.44; P = 0.56), crossing no effect."],
    ["31645648-target-high-tx-efs-hr", "amlTx", "event-free-survival", "amlTxObs",
      "In TARGET standard- and high-risk pediatric acute myeloid leukaemia with high pLSC6 score, stem-cell transplant versus chemotherapy alone gave an event-free survival hazard ratio of 1.08 (95% CI 0.50 to 2.14; P = 0.83), crossing no effect."],
  ],
});
