import batch from "../paper-results-fulltext-pool551-trials-2026-12-19.json";
import type { Situation } from "@/lib/reasoning/situation";
import {
  DEFAULT_RULES,
  definePool,
  descriptiveAnalysis,
  type PoolDesign,
  type PoolReading,
  type SliceAdditions,
} from "./ingestion-pool";

const RCC_ADJ_NCC = {
  cancer: "rcc",
  phase: ["adjuvant-after-primary-surgery"],
  rccHistology: ["non-clear-cell"],
} as const satisfies Situation;

const RCC_1L_CC = {
  cancer: "rcc",
  phase: ["metastatic-first-line"],
  rccHistology: ["clear-cell"],
} as const satisfies Situation;

const RCC_1L_FAV = {
  ...RCC_1L_CC,
  imdcRisk: ["favorable"],
} as const satisfies Situation;

const RCC_1L_IP = {
  ...RCC_1L_CC,
  imdcRisk: ["intermediate", "poor"],
} as const satisfies Situation;

const RCC_1L_INT = {
  ...RCC_1L_CC,
  imdcRisk: ["intermediate"],
} as const satisfies Situation;

const RCC_1L_POOR = {
  ...RCC_1L_CC,
  imdcRisk: ["poor"],
} as const satisfies Situation;

const MEL_CM238_ADJ = {
  cancer: "melanoma",
  clinicalStage: ["III", "IV"],
  melanomaPrimary: ["cutaneous", "unknown-primary", "mucosal"],
  phase: ["adjuvant-after-primary-surgery"],
} as const satisfies Situation;

const MEL_CM238_POSTREC = {
  cancer: "melanoma",
  clinicalStage: ["III", "IV"],
  melanomaPrimary: ["cutaneous", "unknown-primary", "mucosal"],
  phase: ["metastatic-first-line"],
} as const satisfies Situation;

const WM_ASPEN_MUT = {
  cancer: "waldenstrom",
  wmSetting: ["symptomatic-first-line", "relapsed-before-covalent-btk"],
  wmMyd88: ["l265p"],
} as const satisfies Situation;

const designs = {
  everestNcc: {
    slice: "rcc-treatment",
    population: RCC_ADJ_NCC,
    intervention: ["everolimus"],
    comparator: [],
    comparatorKind: "placebo",
  },
  cm214Itt: {
    slice: "rcc-treatment",
    population: RCC_1L_CC,
    intervention: ["nivolumab", "ipilimumab"],
    comparator: ["sunitinib"],
    comparatorKind: "active",
  },
  cm214Fav: {
    slice: "rcc-treatment",
    population: RCC_1L_FAV,
    intervention: ["nivolumab", "ipilimumab"],
    comparator: ["sunitinib"],
    comparatorKind: "active",
  },
  cm214Ip: {
    slice: "rcc-treatment",
    population: RCC_1L_IP,
    intervention: ["nivolumab", "ipilimumab"],
    comparator: ["sunitinib"],
    comparatorKind: "active",
  },
  cm214Int: {
    slice: "rcc-treatment",
    population: RCC_1L_INT,
    intervention: ["nivolumab", "ipilimumab"],
    comparator: ["sunitinib"],
    comparatorKind: "active",
  },
  cm214Poor: {
    slice: "rcc-treatment",
    population: RCC_1L_POOR,
    intervention: ["nivolumab", "ipilimumab"],
    comparator: ["sunitinib"],
    comparatorKind: "active",
  },
  cm238Recurrence: {
    slice: "melanoma-io",
    population: MEL_CM238_ADJ,
    intervention: ["nivolumab"],
    comparator: ["ipilimumab"],
    comparatorKind: "active",
  },
  cm238PostRec: {
    slice: "melanoma-io",
    population: MEL_CM238_POSTREC,
    intervention: [],
    comparator: [],
    comparatorKind: "none",
  },
  aspenMut: {
    slice: "waldenstrom-treatment",
    population: WM_ASPEN_MUT,
    intervention: ["zanubrutinib"],
    comparator: ["ibrutinib"],
    comparatorKind: "active",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  everestSubgroup:
    "Prespecified secondary subgroup analysis of EVEREST that was not powered to show a survival difference and lacked central pathology review; wide confidence intervals cross no effect and do not prove equivalence.",
  everestSafety:
    "Combined non-clear-cell safety cohort of EVEREST; denominators and placebo adverse-event rates differ between the results text and Table 2.",
  everestDiscont:
    "Prespecified secondary subgroup analysis of EVEREST reporting early discontinuation before completing planned treatment for any reason, including adverse events, refusal, recurrence, or other reasons.",
  cm214Partition:
    "Secondary partitioned survival report of CheckMate 214 at a minimum follow-up of 60 months; later CheckMate 214 publications provide longer overall survival follow-up.",
  cm214Risk:
    "Risk-group subset from the 60-month CheckMate 214 partitioned survival report; IMDC favourable-risk, intermediate-risk, and poor-risk analyses are descriptive subsets and do not replace later overall survival updates.",
  cm214Discont:
    "Secondary treatment-disposition summary from the 60-month CheckMate 214 partitioned survival report; treatment discontinuation reasons reflect open-label clinical management.",
  cm238PostHoc:
    "Post hoc descriptive analysis of CheckMate 238 restricted to patients who developed unresectable recurrence; time starts at subsequent systemic therapy initiation rather than randomisation, and groups by recurrence timing or subsequent drug were not randomised.",
  cm238RecTiming:
    "Post hoc descriptive analysis of CheckMate 238 restricted to patients who developed unresectable recurrence (a post-randomisation subset), without formal statistical comparison.",
  aspenIttPro:
    "Exploratory patient-reported outcome from the open-label ASPEN trial with two-sided nominal p values and no multiplicity adjustment. Not every randomised patient completed the questionnaires, fewer did so at later cycles, and the number behind each score is not printed.",
  aspenIttVas:
    "Exploratory descriptive EQ-5D-5L visual analogue scale summary from the open-label ASPEN trial; only a subset of randomised patients completed both baseline and follow-up questionnaires.",
  aspenVgprPro:
    "Exploratory patient-reported outcome from the open-label ASPEN trial restricted to patients who reached very good partial response by Cycle 25, a small subgroup formed after randomisation, with nominal unadjusted p values.",
} as const;

type D = keyof typeof designs;
type L = keyof typeof limits;

const readings: readonly PoolReading<D, L>[] = [
  // 39106067 — EVEREST non-clear cell RCC (papillary & chromophobe separate cohorts)
  [
    "39106067-papillary-rfs-hr",
    "everestNcc",
    "recurrence-free-survival",
    "everestSubgroup",
    "In the EVEREST papillary renal cell carcinoma subgroup (109 patients: 57 everolimus, 52 placebo), the recurrence-free survival hazard ratio was 1.19 (95% CI 0.61 to 2.33; p = 0.61) at a median follow-up of 76 months; the interval crosses no effect and does not show a difference or prove equivalence.",
  ],
  [
    "39106067-papillary-rfs-5y",
    "everestNcc",
    "recurrence-free-survival",
    "everestSubgroup",
    "In the EVEREST papillary renal cell carcinoma subgroup (57 everolimus, 52 placebo), estimated five-year recurrence-free survival was 62% with adjuvant everolimus versus 70% with placebo (hazard ratio 1.19, 95% CI 0.61 to 2.33), which does not show a difference or prove equivalence.",
  ],
  [
    "39106067-chromophobe-rfs-hr",
    "everestNcc",
    "recurrence-free-survival",
    "everestSubgroup",
    "In the EVEREST chromophobe renal cell carcinoma subgroup (99 patients: 53 everolimus, 46 placebo), the recurrence-free survival hazard ratio was 0.89 (95% CI 0.37 to 2.13; p = 0.79) at a median follow-up of 76 months; the interval crosses no effect and with few events does not show a difference or prove equivalence.",
  ],
  [
    "39106067-chromophobe-rfs-5y",
    "everestNcc",
    "recurrence-free-survival",
    "everestSubgroup",
    "In the EVEREST chromophobe renal cell carcinoma subgroup (53 everolimus, 46 placebo), estimated five-year recurrence-free survival was 79% with adjuvant everolimus versus 77% with placebo (hazard ratio 0.89, 95% CI 0.37 to 2.13), which does not show a difference or prove equivalence.",
  ],
  [
    "39106067-papillary-os-hr",
    "everestNcc",
    "overall-survival",
    "everestSubgroup",
    "In the EVEREST papillary renal cell carcinoma subgroup (109 patients, 26 deaths), the overall survival hazard ratio for everolimus versus placebo was 1.47 (95% CI 0.67 to 3.24; p = 0.34); the interval crosses no effect and with 26 deaths neither shows a difference nor proves equivalence.",
  ],
  [
    "39106067-papillary-os-5y",
    "everestNcc",
    "overall-survival",
    "everestSubgroup",
    "In the EVEREST papillary renal cell carcinoma subgroup (57 everolimus, 52 placebo; 26 deaths), estimated five-year overall survival was 76% with adjuvant everolimus versus 82% with placebo (hazard ratio 1.47, 95% CI 0.67 to 3.24), which neither shows a difference nor proves equivalence.",
  ],
  [
    "39106067-chromophobe-os-hr",
    "everestNcc",
    "overall-survival",
    "everestSubgroup",
    "In the EVEREST chromophobe renal cell carcinoma subgroup (99 patients, 14 deaths), the overall survival hazard ratio for everolimus versus placebo was 0.93 (95% CI 0.33 to 2.65; p = 0.89); the interval crosses no effect and with 14 deaths neither shows a difference nor proves equivalence.",
  ],
  [
    "39106067-chromophobe-os-5y",
    "everestNcc",
    "overall-survival",
    "everestSubgroup",
    "In the EVEREST chromophobe renal cell carcinoma subgroup (53 everolimus, 46 placebo; 14 deaths), estimated five-year overall survival was 89% in both the everolimus and placebo groups (hazard ratio 0.93, 95% CI 0.33 to 2.65), which neither shows a difference nor proves equivalence.",
  ],
  [
    "39106067-ncc-trae-any",
    "everestNcc",
    "adverse-event",
    "everestSafety",
    "In the EVEREST combined papillary and chromophobe renal cell carcinoma safety cohort, treatment-related adverse events of any grade were reported in the results text in 97 of 101 patients (96%) receiving everolimus and 66 of 81 patients (81%) receiving placebo.",
  ],
  [
    "39106067-ncc-ae-grade3plus",
    "everestNcc",
    "adverse-event",
    "everestSafety",
    "In the EVEREST combined papillary and chromophobe renal cell carcinoma cohort, grade 3 or higher adverse events were reported in the results text in 48% of patients receiving everolimus and 9% receiving placebo.",
  ],
  [
    "39106067-papillary-discontinuation",
    "everestNcc",
    "treatment-discontinuation",
    "everestDiscont",
    "In the EVEREST papillary renal cell carcinoma subgroup, 31 of 57 patients (54%) assigned everolimus and 15 of 52 (29%) assigned placebo discontinued treatment before 54 weeks due to adverse events, refusal, recurrence, or other reasons.",
  ],
  [
    "39106067-chromophobe-discontinuation",
    "everestNcc",
    "treatment-discontinuation",
    "everestDiscont",
    "In the EVEREST chromophobe renal cell carcinoma subgroup, 27 of 53 patients (51%) assigned everolimus and 12 of 46 (26%) assigned placebo discontinued treatment before 54 weeks due to adverse events, refusal, recurrence, or other reasons.",
  ],

  // 39060019 — CheckMate 214 5-year partitioned survival (OS & discontinuations; TFS rows stay unbound at paper level)
  [
    "39060019-itt-os-mean",
    "cm214Itt",
    "overall-survival",
    "cm214Partition",
    "In the CheckMate 214 intent-to-treat population (550 nivolumab plus ipilimumab, 546 sunitinib; 636 deaths), 60-month restricted mean overall survival was 40.7 months (95% CI 38.9 to 42.6) with nivolumab plus ipilimumab versus 36.1 months (95% CI 34.1 to 38.0) with sunitinib.",
  ],
  [
    "39060019-itt-os-60m",
    "cm214Itt",
    "overall-survival",
    "cm214Partition",
    "In the CheckMate 214 intent-to-treat population (550 nivolumab plus ipilimumab, 546 sunitinib; 636 deaths), 60-month overall survival was 47.6% (95% CI 43.3 to 51.8) with nivolumab plus ipilimumab versus 36.7% (95% CI 32.5 to 40.9) with sunitinib.",
  ],
  [
    "39060019-fav-os-mean",
    "cm214Fav",
    "overall-survival",
    "cm214Risk",
    "In CheckMate 214 IMDC favourable-risk patients (125 nivolumab plus ipilimumab, 124 sunitinib), 60-month restricted mean overall survival was 47.9 months (95% CI 44.7 to 51.1) with nivolumab plus ipilimumab versus 49.2 months (95% CI 46.4 to 52.1) with sunitinib.",
  ],
  [
    "39060019-fav-os-60m",
    "cm214Fav",
    "overall-survival",
    "cm214Risk",
    "In CheckMate 214 IMDC favourable-risk patients (125 nivolumab plus ipilimumab, 124 sunitinib), 60-month overall survival was 63.4% (95% CI 54.1 to 71.3) with nivolumab plus ipilimumab versus 55.0% (95% CI 45.4 to 63.7) with sunitinib.",
  ],
  [
    "39060019-ip-os-mean",
    "cm214Ip",
    "overall-survival",
    "cm214Risk",
    "In CheckMate 214 IMDC intermediate or poor-risk patients (425 nivolumab plus ipilimumab, 422 sunitinib), 60-month restricted mean overall survival was 38.6 months (95% CI 36.4 to 40.8) with nivolumab plus ipilimumab versus 32.2 months (95% CI 30.1 to 34.4) with sunitinib.",
  ],
  [
    "39060019-ip-os-60m",
    "cm214Ip",
    "overall-survival",
    "cm214Risk",
    "In CheckMate 214 IMDC intermediate or poor-risk patients (425 nivolumab plus ipilimumab, 422 sunitinib), 60-month overall survival was 43.0% (95% CI 38.1 to 47.7) with nivolumab plus ipilimumab versus 31.3% (95% CI 26.8 to 35.9) with sunitinib.",
  ],
  [
    "39060019-int-os-mean",
    "cm214Int",
    "overall-survival",
    "cm214Risk",
    "In CheckMate 214 IMDC intermediate-risk patients (334 nivolumab plus ipilimumab, 333 sunitinib), 60-month restricted mean overall survival was 41.3 months with nivolumab plus ipilimumab versus 35.7 months with sunitinib.",
  ],
  [
    "39060019-poor-os-mean",
    "cm214Poor",
    "overall-survival",
    "cm214Risk",
    "In CheckMate 214 IMDC poor-risk patients (91 nivolumab plus ipilimumab, 89 sunitinib), 60-month restricted mean overall survival was 28.7 months with nivolumab plus ipilimumab versus 19.2 months with sunitinib.",
  ],
  [
    "39060019-itt-discont-any",
    "cm214Itt",
    "treatment-discontinuation",
    "cm214Discont",
    "In CheckMate 214 intent-to-treat patients, 513 of 550 assigned nivolumab plus ipilimumab and 526 of 546 assigned sunitinib discontinued protocol therapy for any reason.",
  ],
  [
    "39060019-itt-discont-tox",
    "cm214Itt",
    "treatment-discontinuation",
    "cm214Discont",
    "In CheckMate 214 intent-to-treat patients, 148 of 550 assigned nivolumab plus ipilimumab and 71 of 546 assigned sunitinib discontinued protocol therapy because of study drug toxicity.",
  ],
  [
    "39060019-itt-discont-unrelated-ae",
    "cm214Itt",
    "treatment-discontinuation",
    "cm214Discont",
    "In CheckMate 214 intent-to-treat patients, 40 of 550 assigned nivolumab plus ipilimumab and 35 of 546 assigned sunitinib discontinued protocol therapy because of an adverse event unrelated to study drug.",
  ],
  [
    "39060019-itt-discont-pd",
    "cm214Itt",
    "treatment-discontinuation",
    "cm214Discont",
    "In CheckMate 214 intent-to-treat patients, 266 of 550 assigned nivolumab plus ipilimumab and 358 of 546 assigned sunitinib discontinued protocol therapy because of disease progression.",
  ],
  [
    "39060019-fav-discont-tox",
    "cm214Fav",
    "treatment-discontinuation",
    "cm214Discont",
    "In CheckMate 214 IMDC favourable-risk patients, 39 of 125 assigned nivolumab plus ipilimumab and 19 of 124 assigned sunitinib discontinued protocol therapy because of study drug toxicity.",
  ],
  [
    "39060019-ip-discont-tox",
    "cm214Ip",
    "treatment-discontinuation",
    "cm214Discont",
    "In CheckMate 214 IMDC intermediate or poor-risk patients, 109 of 425 assigned nivolumab plus ipilimumab and 52 of 422 assigned sunitinib discontinued protocol therapy because of study drug toxicity.",
  ],

  // 39102624 — CheckMate 238 postrecurrence systemic therapy (descriptive only, time starts at SST initiation)
  [
    "39102624-time-to-recurrence",
    "cm238Recurrence",
    "time-to-recurrence",
    "cm238RecTiming",
    "Among CheckMate 238 patients who developed unresectable melanoma recurrence (198 after adjuvant nivolumab, 232 after adjuvant ipilimumab), median time from random assignment to recurrence was 8.2 months (95% CI 6.0 to 10.2) in the nivolumab group and 6.6 months (95% CI 5.6 to 8.2) in the ipilimumab group.",
  ],
  [
    "39102624-nivo-sst-receipt",
    "cm238PostRec",
    "treatment-received",
    "cm238PostHoc",
    "Among CheckMate 238 patients with unresectable melanoma recurrence after adjuvant nivolumab, subsequent systemic therapy was received by 89 of 122 (73%) with early recurrence (within twelve months of starting adjuvant treatment) and 54 of 76 (71%) with late recurrence.",
  ],
  [
    "39102624-ipi-sst-receipt",
    "cm238PostRec",
    "treatment-received",
    "cm238PostHoc",
    "Among CheckMate 238 patients with unresectable melanoma recurrence after adjuvant ipilimumab, subsequent systemic therapy was received by 123 of 160 (77%) with early recurrence (within twelve months of starting adjuvant treatment) and 52 of 72 (72%) with late recurrence.",
  ],
  [
    "39102624-postrec-pfs-24m",
    "cm238PostRec",
    "progression-free-survival",
    "cm238PostHoc",
    "In CheckMate 238 patients with unresectable melanoma recurrence who received subsequent systemic therapy, observed 24-month progression-free survival from subsequent therapy initiation was 21% in the prior nivolumab group and 22% in the prior ipilimumab group.",
  ],
  [
    "39102624-nivo-pfs-early-late-median",
    "cm238PostRec",
    "progression-free-survival",
    "cm238PostHoc",
    "In CheckMate 238 patients given subsequent systemic therapy after adjuvant nivolumab (89 with early recurrence, within twelve months of starting adjuvant treatment, and 54 with late recurrence), observed median progression-free survival from subsequent therapy initiation was 4.7 months after early recurrence and 12.4 months after late recurrence.",
  ],
  [
    "39102624-nivo-pfs-early-late-24m",
    "cm238PostRec",
    "progression-free-survival",
    "cm238PostHoc",
    "In CheckMate 238 patients given subsequent systemic therapy after adjuvant nivolumab (89 with early recurrence, within twelve months of starting adjuvant treatment, and 54 with late recurrence), observed 24-month progression-free survival from subsequent therapy initiation was 16% after early recurrence and 31% after late recurrence.",
  ],
  [
    "39102624-ipi-pfs-early-late-median",
    "cm238PostRec",
    "progression-free-survival",
    "cm238PostHoc",
    "In CheckMate 238 patients given subsequent systemic therapy after adjuvant ipilimumab (123 with early recurrence, within twelve months of starting adjuvant treatment, and 52 with late recurrence), observed median progression-free survival from subsequent therapy initiation was 7.2 months after early recurrence and 14.1 months after late recurrence.",
  ],
  [
    "39102624-ipi-pfs-early-late-24m",
    "cm238PostRec",
    "progression-free-survival",
    "cm238PostHoc",
    "In CheckMate 238 patients given subsequent systemic therapy after adjuvant ipilimumab (123 with early recurrence, within twelve months of starting adjuvant treatment, and 52 with late recurrence), observed 24-month progression-free survival from subsequent therapy initiation was 17% after early recurrence and 34% after late recurrence.",
  ],
  [
    "39102624-postrec-os-median",
    "cm238PostRec",
    "overall-survival",
    "cm238PostHoc",
    "In CheckMate 238 patients with unresectable melanoma recurrence who received subsequent systemic therapy, observed median overall survival from subsequent therapy initiation was 23.8 months in the prior nivolumab group and 37.4 months in the prior ipilimumab group.",
  ],
  [
    "39102624-postrec-os-24m",
    "cm238PostRec",
    "overall-survival",
    "cm238PostHoc",
    "In CheckMate 238 patients with unresectable melanoma recurrence who received subsequent systemic therapy, observed 24-month overall survival from subsequent therapy initiation was 49% in the prior nivolumab group and 61% in the prior ipilimumab group.",
  ],
  [
    "39102624-nivo-os-early-late-median",
    "cm238PostRec",
    "overall-survival",
    "cm238PostHoc",
    "In CheckMate 238 patients given subsequent systemic therapy after adjuvant nivolumab (89 with early recurrence, within twelve months of starting adjuvant treatment, and 54 with late recurrence), observed median overall survival from subsequent therapy initiation was 19.8 months after early recurrence and 42.8 months after late recurrence.",
  ],
  [
    "39102624-nivo-os-early-late-24m",
    "cm238PostRec",
    "overall-survival",
    "cm238PostHoc",
    "In CheckMate 238 patients given subsequent systemic therapy after adjuvant nivolumab (89 with early recurrence, within twelve months of starting adjuvant treatment, and 54 with late recurrence), observed 24-month overall survival from subsequent therapy initiation was 37% after early recurrence and 73% after late recurrence.",
  ],
  [
    "39102624-ipi-os-early-late-median",
    "cm238PostRec",
    "overall-survival",
    "cm238PostHoc",
    "In CheckMate 238 patients given subsequent systemic therapy after adjuvant ipilimumab (123 with early recurrence, within twelve months of starting adjuvant treatment, and 52 with late recurrence), observed median overall survival from subsequent therapy initiation was 29.7 months after early recurrence and 45.0 months after late recurrence.",
  ],
  [
    "39102624-ipi-os-early-late-24m",
    "cm238PostRec",
    "overall-survival",
    "cm238PostHoc",
    "In CheckMate 238 patients given subsequent systemic therapy after adjuvant ipilimumab (123 with early recurrence, within twelve months of starting adjuvant treatment, and 52 with late recurrence), observed 24-month overall survival from subsequent therapy initiation was 59% after early recurrence and 67% after late recurrence.",
  ],
  [
    "39102624-nivo-early-sst-class-pfs-24m",
    "cm238PostRec",
    "progression-free-survival",
    "cm238PostHoc",
    "In CheckMate 238 patients with early recurrence (within twelve months of starting adjuvant nivolumab) who received non-randomised subsequent systemic therapy, observed 24-month progression-free survival from subsequent therapy initiation was 26% with BRAF and MEK inhibitors and 8% with anti-PD-(L)1 agents.",
  ],
  [
    "39102624-nivo-antipd1-os-24m",
    "cm238PostRec",
    "overall-survival",
    "cm238PostHoc",
    "In CheckMate 238 patients who received subsequent anti-PD-(L)1 therapy after adjuvant nivolumab, observed 24-month overall survival from subsequent therapy initiation was 71% after late recurrence and 17% after early recurrence (within twelve months of starting adjuvant treatment).",
  ],

  // 39072392 — ASPEN exploratory HRQoL (open-label; VGPR subset formed after randomisation; meaningful-change threshold 5 points)
  [
    "39072392-itt-diarrhea-c4",
    "aspenMut",
    "quality-of-life",
    "aspenIttPro",
    "In the open-label ASPEN trial of MYD88 L265P Waldenström macroglobulinaemia (201 randomised: 102 zanubrutinib, 99 ibrutinib), the exploratory Cycle 4 EORTC QLQ-C30 diarrhoea score difference for zanubrutinib versus ibrutinib was -7.26 points (95% CI -12.62 to -1.90; nominal p = 0.01), exceeding the stated 5-point threshold for meaningful change.",
  ],
  [
    "39072392-itt-nausea-c4",
    "aspenMut",
    "quality-of-life",
    "aspenIttPro",
    "In the open-label ASPEN trial of MYD88 L265P Waldenström macroglobulinaemia (201 randomised: 102 zanubrutinib, 99 ibrutinib), the exploratory Cycle 4 EORTC QLQ-C30 nausea and vomiting score difference for zanubrutinib versus ibrutinib was -5.57 points (95% CI -9.49 to -1.66; nominal p = 0.01), exceeding the stated 5-point threshold for meaningful change.",
  ],
  [
    "39072392-itt-eq5d-vas-c4",
    "aspenMut",
    "quality-of-life",
    "aspenIttVas",
    "In the open-label ASPEN trial intent-to-treat population, mean Cycle 4 EQ-5D-5L visual analogue scale change from baseline was 9.3 points (SD 16.82, n = 53) with zanubrutinib versus 7.1 points (SD 17.55, n = 50) with ibrutinib.",
  ],
  [
    "39072392-itt-eq5d-vas-c13",
    "aspenMut",
    "quality-of-life",
    "aspenIttVas",
    "In the open-label ASPEN trial intent-to-treat population, mean Cycle 13 EQ-5D-5L visual analogue scale change from baseline was 13.7 points (SD 14.66, n = 49) with zanubrutinib versus 9.0 points (SD 17.90, n = 53) with ibrutinib.",
  ],
  [
    "39072392-itt-eq5d-vas-c25",
    "aspenMut",
    "quality-of-life",
    "aspenIttVas",
    "In the open-label ASPEN trial intent-to-treat population, mean Cycle 25 EQ-5D-5L visual analogue scale change from baseline was 11.6 points (SD 15.98, n = 45) with zanubrutinib versus 10.1 points (SD 16.44, n = 45) with ibrutinib.",
  ],
  [
    "39072392-itt-ghs-c25",
    "aspenMut",
    "quality-of-life",
    "aspenIttPro",
    "In the open-label ASPEN trial (102 randomised to zanubrutinib, 99 to ibrutinib), among patients who completed the questionnaire, the observed Cycle 25 EORTC QLQ-C30 global health status mean score was 76.19 (SD 15.654) with zanubrutinib versus 77.60 (SD 19.654) with ibrutinib.",
  ],
  [
    "39072392-itt-phys-c25",
    "aspenMut",
    "quality-of-life",
    "aspenIttPro",
    "In the open-label ASPEN trial (102 randomised to zanubrutinib, 99 to ibrutinib), among patients who completed the questionnaire, the observed Cycle 25 EORTC QLQ-C30 physical functioning mean score was 82.73 (SD 15.349) with zanubrutinib versus 87.08 (SD 23.409) with ibrutinib.",
  ],
  [
    "39072392-itt-fatigue-c25",
    "aspenMut",
    "quality-of-life",
    "aspenIttPro",
    "In the open-label ASPEN trial (102 randomised to zanubrutinib, 99 to ibrutinib), among patients who completed the questionnaire, the observed Cycle 25 EORTC QLQ-C30 fatigue mean score was 27.78 (SD 18.386) with zanubrutinib versus 25.16 (SD 29.796) with ibrutinib.",
  ],
  [
    "39072392-vgpr-diarrhea-c4",
    "aspenMut",
    "quality-of-life",
    "aspenVgprPro",
    "In ASPEN patients who reached very good partial response by Cycle 25 (31 zanubrutinib, 17 ibrutinib; a post-randomisation subgroup), the Cycle 4 EORTC QLQ-C30 diarrhoea score difference was -19.83 points (95% CI -33.43 to -6.24; nominal p = 0.0053) against the stated 5-point meaningful-change threshold.",
  ],
  [
    "39072392-vgpr-nausea-c4",
    "aspenMut",
    "quality-of-life",
    "aspenVgprPro",
    "In ASPEN patients who reached very good partial response by Cycle 25 (31 zanubrutinib, 17 ibrutinib; a post-randomisation subgroup), the Cycle 4 EORTC QLQ-C30 nausea and vomiting score difference was -10.98 points (95% CI -22.21 to 0.24; nominal p = 0.0549, crossing no effect) against the stated 5-point meaningful-change threshold.",
  ],
  [
    "39072392-vgpr-phys-c7",
    "aspenMut",
    "quality-of-life",
    "aspenVgprPro",
    "In ASPEN patients who reached very good partial response by Cycle 25 (31 zanubrutinib, 17 ibrutinib; a post-randomisation subgroup), the Cycle 7 EORTC QLQ-C30 physical functioning score difference was 10.42 points (95% CI 0.57 to 20.28; nominal p = 0.0387) against the stated 5-point meaningful-change threshold.",
  ],
  [
    "39072392-vgpr-fatigue-c7",
    "aspenMut",
    "quality-of-life",
    "aspenVgprPro",
    "In ASPEN patients who reached very good partial response by Cycle 25 (31 zanubrutinib, 17 ibrutinib; a post-randomisation subgroup), the Cycle 7 EORTC QLQ-C30 fatigue score difference was -11.76 points (95% CI -22.24 to -1.28; nominal p = 0.0288) against the stated 5-point meaningful-change threshold.",
  ],
  [
    "39072392-vgpr-phys-c25",
    "aspenMut",
    "quality-of-life",
    "aspenVgprPro",
    "In ASPEN patients who reached very good partial response by Cycle 25 (31 zanubrutinib, 17 ibrutinib; a post-randomisation subgroup), the Cycle 25 EORTC QLQ-C30 physical functioning score difference was 10.45 points (95% CI 0.12 to 20.79; nominal p = 0.0476) against the stated 5-point meaningful-change threshold.",
  ],
  [
    "39072392-vgpr-fatigue-c25",
    "aspenMut",
    "quality-of-life",
    "aspenVgprPro",
    "In ASPEN patients who reached very good partial response by Cycle 25 (31 zanubrutinib, 17 ibrutinib; a post-randomisation subgroup), the Cycle 25 EORTC QLQ-C30 fatigue score difference was -13.53 points (95% CI -25.00 to -2.06; nominal p = 0.0220) against the stated 5-point meaningful-change threshold.",
  ],
  [
    "39072392-vgpr-eq5d-vas-c4",
    "aspenMut",
    "quality-of-life",
    "aspenVgprPro",
    "In ASPEN patients who reached very good partial response by Cycle 25 (a post-randomisation subgroup), mean Cycle 4 EQ-5D-5L visual analogue scale change from baseline was 13.0 points (SD 10.99, n = 15) with zanubrutinib versus 8.5 points (SD 18.16, n = 11) with ibrutinib.",
  ],
  [
    "39072392-vgpr-eq5d-vas-c25",
    "aspenMut",
    "quality-of-life",
    "aspenVgprPro",
    "In ASPEN patients who reached very good partial response by Cycle 25 (a post-randomisation subgroup), mean Cycle 25 EQ-5D-5L visual analogue scale change from baseline was 15.7 points (SD 10.26, n = 15) with zanubrutinib versus 7.1 points (SD 18.58, n = 10) with ibrutinib.",
  ],
];

const additions = {
  "rcc-treatment": {
    cohorts: [
      {
        id: "p551-everest-itt",
        trial: "everest-s0931",
        n: 1545,
        description:
          "EVEREST (SWOG S0931) randomized population: adults with fully resected non-metastatic renal cell carcinoma at intermediate-high or very-high risk of recurrence assigned to 54 weeks of adjuvant everolimus or placebo.",
      },
      {
        id: "p551-everest-papillary",
        trial: "everest-s0931",
        containedIn: "p551-everest-itt",
        n: 109,
        description: "EVEREST prespecified papillary renal cell carcinoma subgroup (57 everolimus, 52 placebo).",
      },
      {
        id: "p551-everest-chromophobe",
        trial: "everest-s0931",
        containedIn: "p551-everest-itt",
        n: 99,
        description: "EVEREST prespecified chromophobe renal cell carcinoma subgroup (53 everolimus, 46 placebo).",
      },
      {
        id: "p551-everest-ncc-safety",
        trial: "everest-s0931",
        containedIn: "p551-everest-itt",
        n: 205,
        description:
          "EVEREST combined papillary (108) and chromophobe (97) safety cohort in Table 2 (110 everolimus, 95 placebo; text denominators 101 and 81 for any-grade treatment-related adverse events).",
      },
      {
        id: "p551-cm214-intermediate",
        trial: "checkmate-214",
        containedIn: "cm214-intermediate-poor",
        n: 667,
        description: "CheckMate 214 IMDC intermediate-risk subgroup (334 nivolumab plus ipilimumab, 333 sunitinib).",
      },
      {
        id: "p551-cm214-poor",
        trial: "checkmate-214",
        containedIn: "cm214-intermediate-poor",
        n: 180,
        description: "CheckMate 214 IMDC poor-risk subgroup (91 nivolumab plus ipilimumab, 89 sunitinib).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "melanoma-io": {
    cohorts: [
      {
        id: "p551-cm238-unresectable",
        trial: "checkmate-238",
        containedIn: "checkmate-238-itt",
        n: 430,
        description:
          "CheckMate 238 patients with unresectable melanoma recurrence (198 adjuvant nivolumab, 232 adjuvant ipilimumab).",
      },
      {
        id: "p551-cm238-nivo-rec",
        trial: "checkmate-238",
        containedIn: "p551-cm238-unresectable",
        n: 198,
        description:
          "CheckMate 238 adjuvant nivolumab patients with unresectable melanoma recurrence (122 early <=12 months, 76 late >12 months).",
      },
      {
        id: "p551-cm238-ipi-rec",
        trial: "checkmate-238",
        containedIn: "p551-cm238-unresectable",
        n: 232,
        description:
          "CheckMate 238 adjuvant ipilimumab patients with unresectable melanoma recurrence (160 early <=12 months, 72 late >12 months).",
      },
      {
        id: "p551-cm238-sst",
        trial: "checkmate-238",
        containedIn: "p551-cm238-unresectable",
        description:
          "CheckMate 238 patients with unresectable melanoma recurrence who received subsequent systemic therapy.",
      },
      {
        id: "p551-cm238-nivo-sst",
        trial: "checkmate-238",
        containedIn: "p551-cm238-nivo-rec",
        description:
          "CheckMate 238 adjuvant nivolumab patients with unresectable recurrence who received subsequent systemic therapy (89 early, 54 late).",
      },
      {
        id: "p551-cm238-ipi-sst",
        trial: "checkmate-238",
        containedIn: "p551-cm238-ipi-rec",
        description:
          "CheckMate 238 adjuvant ipilimumab patients with unresectable recurrence who received subsequent systemic therapy (123 early, 52 late).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "waldenstrom-treatment": {
    cohorts: [
      {
        id: "p551-aspen-vgpr-c25",
        trial: "aspen-wm",
        containedIn: "wm-aspen-mutated",
        n: 48,
        description:
          "ASPEN Cohort 1 post-randomisation subset achieving very good partial response by Cycle 25 (31 zanubrutinib, 17 ibrutinib).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

export const pool551 = definePool({
  pool: 551,
  results: batch,
  additions,
  designs,
  limits,
  readings,
  rules: {
    kind: r => {
      if (r.endpointType === "safety") return "safety";
      if (r.id.startsWith("39060019-") || r.id.startsWith("39102624-")) return "rate";
      return descriptiveAnalysis(r) ? "rate" : "effect";
    },
    inference: (r, c) => {
      if (r.id.startsWith("39102624-")) return "observational-rate";
      return DEFAULT_RULES.inference(r, c);
    },
    uncontrolled: {
      when: r => r.id.startsWith("39102624-"),
      note: "Postrecurrence groups were not randomised by recurrence timing or subsequent systemic therapy, so these are descriptive observed rates rather than treatment effects.",
    },
  },
});
