import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool673-trials-2026-12-20.json";
import { definePool, descriptiveAnalysis, type PoolDesign, type PoolReading, type SliceAdditions } from "./ingestion-pool";

// Paper 1 (34380643): iNNOVATE substudy final analysis (single-arm ibrutinib in rituximab-refractory WM)
const wmRituxRefractory: Situation = {
  cancer: "waldenstrom",
  wmSetting: ["relapsed-before-covalent-btk"],
};
const wmRituxRefractoryMyd88: Situation = {
  cancer: "waldenstrom",
  wmSetting: ["relapsed-before-covalent-btk"],
  wmMyd88: ["l265p"],
};

// Paper 2 (34388698): PALOMA-2 post hoc analysis by baseline preexisting conditions
const paloma2Pop: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
  menopausalStatus: ["postmenopausal"],
};

// Paper 3 (34389273): CHRONOS-4 safety run-in (copanlisib + R-B or R-CHOP in relapsed indolent B-cell lymphoma)
const chronosNhlPop: Situation = {
  cancer: "non-hodgkin-lymphoma",
};
const chronosFlPop: Situation = {
  cancer: "follicular-lymphoma",
  flSetting: ["relapsed-after-one-line", "relapsed-after-two-or-more-lines"],
};
const copanlisibRbInt: InterventionItem[] = ["copanlisib", "rituximab", "bendamustine"];
const copanlisibRchopInt: InterventionItem[] = [
  "copanlisib",
  "rituximab",
  "cyclophosphamide",
  "doxorubicin",
  "vincristine",
  "prednisone",
];

// Paper 4 (34414532): CompLEEment-1 full population core phase (single-arm ribociclib + letrozole)
const compleementPop: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
};

type DesignKey =
  | "innovateSubAll"
  | "innovateSubMyd88"
  | "paloma2Sub"
  | "chronos4Rb"
  | "chronos4Rchop"
  | "compleementAll";

const designs: Record<DesignKey, PoolDesign> = {
  innovateSubAll: {
    slice: "waldenstrom-treatment",
    population: wmRituxRefractory,
    intervention: ["ibrutinib"],
    comparator: [],
    comparatorKind: "none",
    regimen: "ibrutinib-single-agent-rituximab-refractory-wm",
  },
  innovateSubMyd88: {
    slice: "waldenstrom-treatment",
    population: wmRituxRefractoryMyd88,
    intervention: ["ibrutinib"],
    comparator: [],
    comparatorKind: "none",
    regimen: "ibrutinib-single-agent-rituximab-refractory-wm",
  },
  paloma2Sub: {
    slice: "metastatic-hrpos",
    population: paloma2Pop,
    intervention: ["palbociclib", "letrozole"],
    comparator: ["letrozole"],
    comparatorKind: "placebo",
    regimen: "palbociclib-plus-letrozole-vs-placebo-plus-letrozole",
  },
  chronos4Rb: {
    slice: "indolent-mantle-lymphoma",
    population: chronosNhlPop,
    intervention: [...copanlisibRbInt],
    comparator: [],
    comparatorKind: "none",
    regimen: "copanlisib-plus-rituximab-bendamustine-sri",
  },
  chronos4Rchop: {
    slice: "indolent-mantle-lymphoma",
    population: chronosFlPop,
    intervention: [...copanlisibRchopInt],
    comparator: [],
    comparatorKind: "none",
    regimen: "copanlisib-plus-r-chop-sri",
  },
  compleementAll: {
    slice: "metastatic-hrpos",
    population: compleementPop,
    intervention: ["ribociclib", "letrozole"],
    comparator: [],
    comparatorKind: "none",
    regimen: "ribociclib-plus-letrozole-single-arm",
  },
};

const limits = {
  innovateSub:
    "Single-arm, open-label substudy with small sample size, descriptive analyses only, and unstated time-to-event clock origin.",
  innovateGenotype:
    "Small exploratory genotype subgroup within a single-arm substudy; mutational data were missing for some enrolled patients and no formal between-genotype test was performed.",
  paloma2PostHoc:
    "Post hoc subgroup analysis of PALOMA-2 with overlapping baseline comorbidity groups, no treatment-by-subgroup interaction test, and no multiplicity adjustment; PALOMA-2 did not show a statistically significant overall survival benefit at final analysis.",
  chronos4Sri:
    "Small, open-label, non-randomised safety run-in without a control arm or stated median follow-up; the subsequent randomised phase 3 CHRONOS-4 trial missed its primary progression-free survival endpoint with higher serious and fatal toxicity, and copanlisib was later withdrawn.",
  compleementSafety:
    "Open-label, single-arm phase 3b safety study with no comparator arm; end-of-treatment disposition and adverse-event summary tables report slightly different all-cause discontinuation percentages.",
  compleementEfficacy:
    "Open-label, single-arm phase 3b study with no comparator arm, substantial censoring in time-to-event follow-up, and unstated time-to-event clock origin.",
} as const;

type LimitKey = keyof typeof limits;

const additions: SliceAdditions = {
  "waldenstrom-treatment": {
    cohorts: [
      {
        id: "p673-innovate-substudy",
        trial: "innovate-wm",
        n: 31,
        description:
          "iNNOVATE open-label single-arm substudy of single-agent ibrutinib in rituximab-refractory Waldenström macroglobulinaemia.",
      },
      {
        id: "p673-innovate-sub-myd88-cxcr4wt",
        trial: "innovate-wm",
        n: 17,
        containedIn: "p673-innovate-substudy",
        description: "iNNOVATE substudy patients with MYD88 L265P and wild-type CXCR4 genotype.",
      },
      {
        id: "p673-innovate-sub-myd88-cxcr4whim",
        trial: "innovate-wm",
        n: 7,
        containedIn: "p673-innovate-substudy",
        description: "iNNOVATE substudy patients with MYD88 L265P and CXCR4 WHIM genotype.",
      },
      {
        id: "p673-innovate-sub-low-hgb",
        trial: "innovate-wm",
        n: 21,
        containedIn: "p673-innovate-substudy",
        description: "iNNOVATE substudy patients with baseline haemoglobin 11.0 g/dL or less.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-hrpos": {
    cohorts: [
      {
        id: "p673-pal2-gi",
        trial: "paloma-2",
        n: 276,
        containedIn: "mhrpos-pal2",
        description: "PALOMA-2 patients with baseline preexisting gastrointestinal disorders (176 palbociclib plus letrozole, 100 placebo plus letrozole).",
      },
      {
        id: "p673-pal2-msk",
        trial: "paloma-2",
        n: 390,
        containedIn: "mhrpos-pal2",
        description: "PALOMA-2 patients with baseline preexisting musculoskeletal disorders (252 palbociclib plus letrozole, 138 placebo plus letrozole).",
      },
      {
        id: "p673-pal2-metab",
        trial: "paloma-2",
        n: 259,
        containedIn: "mhrpos-pal2",
        description: "PALOMA-2 patients with baseline preexisting metabolic disorders (186 palbociclib plus letrozole, 73 placebo plus letrozole).",
      },
      {
        id: "p673-pal2-vasc-card",
        trial: "paloma-2",
        n: 382,
        containedIn: "mhrpos-pal2",
        description: "PALOMA-2 patients with baseline preexisting vascular or cardiac disorders (254 palbociclib plus letrozole, 128 placebo plus letrozole).",
      },
      {
        id: "p673-pal2-4plus",
        trial: "paloma-2",
        n: 85,
        containedIn: "mhrpos-pal2",
        description: "PALOMA-2 patients with four or more baseline preexisting conditions (51 palbociclib plus letrozole, 34 placebo plus letrozole).",
      },
      {
        id: "p673-compleement1-all",
        trial: "compleement-1",
        n: 3246,
        description:
          "CompLEEment-1 core phase full and safety analysis set of HR-positive, HER2-negative advanced breast cancer treated with ribociclib plus letrozole.",
      },
      {
        id: "p673-compleement1-measurable",
        trial: "compleement-1",
        n: 2079,
        containedIn: "p673-compleement1-all",
        description: "CompLEEment-1 core phase patients with measurable disease at baseline.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "indolent-mantle-lymphoma": {
    cohorts: [
      {
        id: "p673-chronos4-sri-rb",
        trial: "chronos-4",
        n: 10,
        description:
          "CHRONOS-4 safety run-in cohort of relapsed CD20-positive indolent B-cell lymphoma treated with copanlisib plus rituximab and bendamustine.",
      },
      {
        id: "p673-chronos4-sri-rchop",
        trial: "chronos-4",
        n: 11,
        description:
          "CHRONOS-4 safety run-in cohort of relapsed follicular lymphoma treated with copanlisib plus R-CHOP.",
      },
      {
        id: "p673-chronos4-sri-rchop-eff",
        trial: "chronos-4",
        n: 10,
        containedIn: "p673-chronos4-sri-rchop",
        description:
          "CHRONOS-4 R-CHOP safety run-in patients with a postbaseline tumour assessment before data cut-off.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
};

const readings: readonly PoolReading<DesignKey, LimitKey>[] = [
  // Paper 1 (34380643): iNNOVATE substudy final analysis (mrr-60m and hgb-improvement-low stay unbound at paper level)
  [
    "34380643-pfs-median",
    "innovateSubAll",
    "progression-free-survival",
    "innovateSub",
    "In the final analysis of the single-arm iNNOVATE substudy (N = 31) of single-agent ibrutinib for rituximab-refractory Waldenström macroglobulinaemia (median follow-up 58 months), median progression-free survival per independent review committee was 39 months (95% CI 25 to not evaluable; 18 events).",
  ],
  [
    "34380643-pfs-60m",
    "innovateSubAll",
    "progression-free-survival",
    "innovateSub",
    "In the final analysis of the single-arm iNNOVATE substudy (N = 31) of single-agent ibrutinib for rituximab-refractory Waldenström macroglobulinaemia, estimated 60-month progression-free survival per independent review committee was 40%.",
  ],
  [
    "34380643-pfs-cxcr4wt",
    "innovateSubMyd88",
    "progression-free-survival",
    "innovateGenotype",
    "In the iNNOVATE substudy of single-agent ibrutinib for rituximab-refractory Waldenström macroglobulinaemia, median progression-free survival in patients with MYD88 L265P and wild-type CXCR4 (n = 17) was not reached (95% CI 27 months to not evaluable).",
  ],
  [
    "34380643-pfs-cxcr4whim",
    "innovateSubMyd88",
    "progression-free-survival",
    "innovateGenotype",
    "In the iNNOVATE substudy of single-agent ibrutinib for rituximab-refractory Waldenström macroglobulinaemia, median progression-free survival in patients with MYD88 L265P and CXCR4 WHIM (n = 7) was 18 months (95% CI 3 to 28).",
  ],
  [
    "34380643-os-60m",
    "innovateSubAll",
    "overall-survival",
    "innovateSub",
    "In the final analysis of the single-arm iNNOVATE substudy (N = 31) of single-agent ibrutinib for rituximab-refractory Waldenström macroglobulinaemia, median overall survival was not reached and the estimated 60-month overall survival rate was 73%.",
  ],
  [
    "34380643-os-cxcr4whim",
    "innovateSubMyd88",
    "overall-survival",
    "innovateGenotype",
    "In the iNNOVATE substudy of single-agent ibrutinib for rituximab-refractory Waldenström macroglobulinaemia, median overall survival in patients with MYD88 L265P and CXCR4 WHIM (n = 7) was 50 months (95% CI 11 to not evaluable).",
  ],
  [
    "34380643-orr",
    "innovateSubAll",
    "objective-response",
    "innovateSub",
    "In the final analysis of the single-arm iNNOVATE substudy (N = 31) of single-agent ibrutinib for rituximab-refractory Waldenström macroglobulinaemia, overall response rate (minor response or better) per independent review committee was 87%.",
  ],
  [
    "34380643-teae-grade3plus",
    "innovateSubAll",
    "adverse-event",
    "innovateSub",
    "In the final analysis of the single-arm iNNOVATE substudy (N = 31) of single-agent ibrutinib for rituximab-refractory Waldenström macroglobulinaemia, Grade 3 or higher treatment-emergent adverse events occurred in 25 of 31 patients (81%).",
  ],
  [
    "34380643-teae-discontinuation",
    "innovateSubAll",
    "treatment-discontinuation",
    "innovateSub",
    "In the final analysis of the single-arm iNNOVATE substudy (N = 31) of single-agent ibrutinib for rituximab-refractory Waldenström macroglobulinaemia, 2 of 31 patients (6%) discontinued ibrutinib due to adverse events.",
  ],
  [
    "34380643-teae-fatal",
    "innovateSubAll",
    "adverse-event",
    "innovateSub",
    "In the final analysis of the single-arm iNNOVATE substudy (N = 31) of single-agent ibrutinib for rituximab-refractory Waldenström macroglobulinaemia, no deaths occurred due to treatment-emergent adverse events.",
  ],

  // Paper 2 (34388698): PALOMA-2 preexisting conditions post hoc analysis
  [
    "34388698-pfs-hr-gi",
    "paloma2Sub",
    "progression-free-survival",
    "paloma2PostHoc",
    "In a post hoc analysis of PALOMA-2 in postmenopausal ER-positive, HER2-negative advanced breast cancer with preexisting gastrointestinal disorders (n = 276; 176 palbociclib plus letrozole versus 100 placebo plus letrozole), the progression-free survival hazard ratio was 0.57 (95% CI 0.42 to 0.78).",
  ],
  [
    "34388698-pfs-med-gi",
    "paloma2Sub",
    "progression-free-survival",
    "paloma2PostHoc",
    "In a post hoc analysis of PALOMA-2 in postmenopausal ER-positive, HER2-negative advanced breast cancer with preexisting gastrointestinal disorders, median progression-free survival was 27.6 months (95% CI 17.5 to 33.1; n = 176) with palbociclib plus letrozole versus 13.6 months (95% CI 11.0 to 18.5; n = 100) with placebo plus letrozole.",
  ],
  [
    "34388698-pfs-hr-msk",
    "paloma2Sub",
    "progression-free-survival",
    "paloma2PostHoc",
    "In a post hoc analysis of PALOMA-2 in postmenopausal ER-positive, HER2-negative advanced breast cancer with preexisting musculoskeletal disorders (n = 390; 252 palbociclib plus letrozole versus 138 placebo plus letrozole), the progression-free survival hazard ratio was 0.53 (95% CI 0.41 to 0.69).",
  ],
  [
    "34388698-pfs-med-msk",
    "paloma2Sub",
    "progression-free-survival",
    "paloma2PostHoc",
    "In a post hoc analysis of PALOMA-2 in postmenopausal ER-positive, HER2-negative advanced breast cancer with preexisting musculoskeletal disorders, median progression-free survival was 27.6 months (95% CI 21.4 to 33.1; n = 252) with palbociclib plus letrozole versus 16.3 months (95% CI 11.2 to 19.1; n = 138) with placebo plus letrozole.",
  ],
  [
    "34388698-pfs-hr-metab",
    "paloma2Sub",
    "progression-free-survival",
    "paloma2PostHoc",
    "In a post hoc analysis of PALOMA-2 in postmenopausal ER-positive, HER2-negative advanced breast cancer with preexisting metabolic disorders (n = 259; 186 palbociclib plus letrozole versus 73 placebo plus letrozole), the progression-free survival hazard ratio was 0.62 (95% CI 0.44 to 0.87).",
  ],
  [
    "34388698-pfs-med-metab",
    "paloma2Sub",
    "progression-free-survival",
    "paloma2PostHoc",
    "In a post hoc analysis of PALOMA-2 in postmenopausal ER-positive, HER2-negative advanced breast cancer with preexisting metabolic disorders, median progression-free survival was 27.6 months (95% CI 19.3 to 30.6; n = 186) with palbociclib plus letrozole versus 13.8 months (95% CI 8.3 to 27.4; n = 73) with placebo plus letrozole.",
  ],
  [
    "34388698-pfs-hr-vasc-card",
    "paloma2Sub",
    "progression-free-survival",
    "paloma2PostHoc",
    "In a post hoc analysis of PALOMA-2 in postmenopausal ER-positive, HER2-negative advanced breast cancer with preexisting vascular or cardiac disorders (n = 382; 254 palbociclib plus letrozole versus 128 placebo plus letrozole), the progression-free survival hazard ratio was 0.51 (95% CI 0.39 to 0.66).",
  ],
  [
    "34388698-pfs-med-vasc-card",
    "paloma2Sub",
    "progression-free-survival",
    "paloma2PostHoc",
    "In a post hoc analysis of PALOMA-2 in postmenopausal ER-positive, HER2-negative advanced breast cancer with preexisting vascular or cardiac disorders, median progression-free survival was 30.4 months (95% CI 25.1 to 36.2; n = 254) with palbociclib plus letrozole versus 14.5 months (95% CI 11.0 to 18.5; n = 128) with placebo plus letrozole.",
  ],
  [
    "34388698-discont-ae-gi",
    "paloma2Sub",
    "treatment-discontinuation",
    "paloma2PostHoc",
    "In a post hoc analysis of PALOMA-2 in patients with preexisting gastrointestinal disorders, discontinuation due to adverse events occurred in 12.5% of patients (n = 176) on palbociclib plus letrozole versus 5.0% (n = 100) on placebo plus letrozole.",
  ],
  [
    "34388698-discont-ae-msk",
    "paloma2Sub",
    "treatment-discontinuation",
    "paloma2PostHoc",
    "In a post hoc analysis of PALOMA-2 in patients with preexisting musculoskeletal disorders, discontinuation due to adverse events occurred in 13.1% of patients (n = 252) on palbociclib plus letrozole versus 4.4% (n = 138) on placebo plus letrozole.",
  ],
  [
    "34388698-discont-ae-vasc-card",
    "paloma2Sub",
    "treatment-discontinuation",
    "paloma2PostHoc",
    "In a post hoc analysis of PALOMA-2 in patients with preexisting vascular or cardiac disorders, discontinuation due to adverse events occurred in 12.2% of patients (n = 254) on palbociclib plus letrozole versus 5.5% (n = 128) on placebo plus letrozole.",
  ],
  [
    "34388698-discont-ae-4plus",
    "paloma2Sub",
    "treatment-discontinuation",
    "paloma2PostHoc",
    "In a post hoc analysis of PALOMA-2 in patients with four or more preexisting conditions, discontinuation due to adverse events occurred in 19.6% of patients (n = 51) on palbociclib plus letrozole versus 2.9% (n = 34) on placebo plus letrozole.",
  ],

  // Paper 3 (34389273): CHRONOS-4 safety run-in
  [
    "34389273-dlt-rb",
    "chronos4Rb",
    "adverse-event",
    "chronos4Sri",
    "In the CHRONOS-4 safety run-in for relapsed indolent B-cell lymphoma receiving copanlisib (45 or 60 mg) plus rituximab and bendamustine (n = 10), no dose-limiting toxicities were reported and the recommended phase 3 dose was 60 mg.",
  ],
  [
    "34389273-dlt-rchop",
    "chronos4Rchop",
    "adverse-event",
    "chronos4Sri",
    "In the CHRONOS-4 safety run-in for relapsed follicular lymphoma receiving copanlisib (45 or 60 mg) plus R-CHOP (n = 11), no dose-limiting toxicities were reported and the recommended phase 3 dose was 60 mg.",
  ],
  [
    "34389273-teae-grade3plus-rb",
    "chronos4Rb",
    "adverse-event",
    "chronos4Sri",
    "In the CHRONOS-4 safety run-in for relapsed indolent B-cell lymphoma receiving copanlisib plus rituximab and bendamustine, Grade 3 or higher treatment-emergent adverse events occurred in 7 of 10 patients (70.0%).",
  ],
  [
    "34389273-teae-grade3plus-rchop",
    "chronos4Rchop",
    "adverse-event",
    "chronos4Sri",
    "In the CHRONOS-4 safety run-in for relapsed follicular lymphoma receiving copanlisib plus R-CHOP, Grade 3 or higher treatment-emergent adverse events occurred in 10 of 11 patients (90.9%).",
  ],
  [
    "34389273-sae-rb",
    "chronos4Rb",
    "adverse-event",
    "chronos4Sri",
    "In the CHRONOS-4 safety run-in for relapsed indolent B-cell lymphoma receiving copanlisib plus rituximab and bendamustine, serious treatment-emergent adverse events occurred in 2 of 10 patients (20.0%).",
  ],
  [
    "34389273-sae-rchop",
    "chronos4Rchop",
    "adverse-event",
    "chronos4Sri",
    "In the CHRONOS-4 safety run-in for relapsed follicular lymphoma receiving copanlisib plus R-CHOP, serious treatment-emergent adverse events occurred in 8 of 11 patients (72.7%).",
  ],
  [
    "34389273-discont-rb",
    "chronos4Rb",
    "treatment-discontinuation",
    "chronos4Sri",
    "In the CHRONOS-4 safety run-in for relapsed indolent B-cell lymphoma receiving copanlisib plus rituximab and bendamustine, 4 of 10 patients experienced treatment-emergent adverse events leading to discontinuation of copanlisib.",
  ],
  [
    "34389273-discont-rchop",
    "chronos4Rchop",
    "treatment-discontinuation",
    "chronos4Sri",
    "In the CHRONOS-4 safety run-in for relapsed follicular lymphoma receiving copanlisib plus R-CHOP, 5 of 11 patients experienced treatment-emergent adverse events leading to discontinuation of copanlisib.",
  ],
  [
    "34389273-orr-rb",
    "chronos4Rb",
    "objective-response",
    "chronos4Sri",
    "In the CHRONOS-4 safety run-in for relapsed indolent B-cell lymphoma receiving copanlisib plus rituximab and bendamustine, investigator-assessed objective response rate was 9 of 10 patients (90.0%, 95% CI 55.5 to 99.7).",
  ],
  [
    "34389273-cr-rb",
    "chronos4Rb",
    "complete-response",
    "chronos4Sri",
    "In the CHRONOS-4 safety run-in for relapsed indolent B-cell lymphoma receiving copanlisib plus rituximab and bendamustine, investigator-assessed complete response rate was 5 of 10 patients (50.0%, 95% CI 18.7 to 81.3).",
  ],
  [
    "34389273-orr-rchop",
    "chronos4Rchop",
    "objective-response",
    "chronos4Sri",
    "In the CHRONOS-4 safety run-in for relapsed follicular lymphoma receiving copanlisib plus R-CHOP, investigator-assessed objective response rate among evaluable patients was 10 of 10 (100%, 95% CI 69.2 to 100).",
  ],
  [
    "34389273-cr-rchop",
    "chronos4Rchop",
    "complete-response",
    "chronos4Sri",
    "In the CHRONOS-4 safety run-in for relapsed follicular lymphoma receiving copanlisib plus R-CHOP, investigator-assessed complete response rate among evaluable patients was 3 of 10 (30.0%, 95% CI 6.7 to 65.2).",
  ],

  // Paper 4 (34414532): CompLEEment-1 full population core phase (ttp-median and ttp-24m stay unbound at paper level)
  [
    "34414532-ae-grade3plus",
    "compleementAll",
    "adverse-event",
    "compleementSafety",
    "In the CompLEEment-1 core phase (N = 3,246) of ribociclib plus letrozole for HR-positive, HER2-negative advanced breast cancer, all-cause Grade 3 or higher adverse events occurred in 2,461 of 3,246 patients (75.8%).",
  ],
  [
    "34414532-trae-grade3plus",
    "compleementAll",
    "adverse-event",
    "compleementSafety",
    "In the CompLEEment-1 core phase (N = 3,246) of ribociclib plus letrozole for HR-positive, HER2-negative advanced breast cancer, treatment-related Grade 3 or higher adverse events occurred in 2,192 of 3,246 patients (67.5%).",
  ],
  [
    "34414532-sae-all",
    "compleementAll",
    "adverse-event",
    "compleementSafety",
    "In the CompLEEment-1 core phase (N = 3,246) of ribociclib plus letrozole for HR-positive, HER2-negative advanced breast cancer, all-cause serious adverse events occurred in 702 of 3,246 patients (21.6%).",
  ],
  [
    "34414532-discont-ae-all",
    "compleementAll",
    "treatment-discontinuation",
    "compleementSafety",
    "In the CompLEEment-1 core phase (N = 3,246) of ribociclib plus letrozole for HR-positive, HER2-negative advanced breast cancer, all-cause adverse events led to discontinuation in 528 of 3,246 patients (16.3%).",
  ],
  [
    "34414532-discont-trae",
    "compleementAll",
    "treatment-discontinuation",
    "compleementSafety",
    "In the CompLEEment-1 core phase (N = 3,246) of ribociclib plus letrozole for HR-positive, HER2-negative advanced breast cancer, treatment-related adverse events led to discontinuation in 418 of 3,246 patients (12.9%).",
  ],
  [
    "34414532-fatal-trae",
    "compleementAll",
    "adverse-event",
    "compleementSafety",
    "In the CompLEEment-1 core phase (N = 3,246) of ribociclib plus letrozole for HR-positive, HER2-negative advanced breast cancer, treatment-related fatal serious adverse events occurred in 14 of 3,246 patients (0.4%).",
  ],
  [
    "34414532-neutropenia-g3plus",
    "compleementAll",
    "adverse-event",
    "compleementSafety",
    "In the CompLEEment-1 core phase (N = 3,246) of ribociclib plus letrozole for HR-positive, HER2-negative advanced breast cancer, Grade 3 or higher neutropenia occurred in 1,856 of 3,246 patients (57.2%).",
  ],
  [
    "34414532-qtcf-g3plus",
    "compleementAll",
    "adverse-event",
    "compleementSafety",
    "In the CompLEEment-1 core phase (N = 3,246) of ribociclib plus letrozole for HR-positive, HER2-negative advanced breast cancer, Grade 3 or higher QTcF prolongation occurred in 33 of 3,246 patients (1.0%).",
  ],
  [
    "34414532-pfs-median",
    "compleementAll",
    "progression-free-survival",
    "compleementEfficacy",
    "In the CompLEEment-1 core phase (N = 3,246) of ribociclib plus letrozole for HR-positive, HER2-negative advanced breast cancer (median follow-up 25.4 months), exploratory investigator-assessed median progression-free survival was 26.7 months (95% CI 24.8 to 30.1).",
  ],
  [
    "34414532-orr-all",
    "compleementAll",
    "objective-response",
    "compleementEfficacy",
    "In the CompLEEment-1 core phase (N = 3,246) of ribociclib plus letrozole for HR-positive, HER2-negative advanced breast cancer, investigator-assessed overall response rate was 950 of 3,246 patients (29.3%, 95% CI 27.7 to 30.9).",
  ],
  [
    "34414532-orr-measurable",
    "compleementAll",
    "objective-response",
    "compleementEfficacy",
    "In the CompLEEment-1 core phase of ribociclib plus letrozole for HR-positive, HER2-negative advanced breast cancer with measurable disease at baseline (n = 2,079), investigator-assessed overall response rate was 907 of 2,079 patients (43.6%, 95% CI 41.5 to 45.8).",
  ],
];

export const pool673 = definePool({
  pool: 673,
  results: batch,
  designs,
  limits,
  additions,
  readings,
  rules: {
    applicability(r) {
      const notes: Record<string, string> = {};
      if (r.id.startsWith("34380643-")) {
        if ("subgroup" in r && r.subgroup) {
          notes.subgroup = "Small exploratory genotype subgroup within the single-arm iNNOVATE substudy.";
        }
        if (r.analysis === "exploratory") {
          notes.analysis = "Descriptive exploratory analysis without formal hypothesis testing.";
        }
      } else if (r.id.startsWith("34388698-")) {
        notes.subgroup = "Post hoc baseline preexisting-condition subgroup from PALOMA-2 with overlapping comorbidity categories.";
        notes.analysis = "Post hoc subgroup analysis without interaction testing or multiplicity adjustment.";
      } else if (r.id.startsWith("34389273-")) {
        notes.imprecise = "Small open-label safety run-in cohort with wide confidence intervals.";
      } else if (r.id.startsWith("34414532-")) {
        if (r.analysis === "exploratory") {
          notes.analysis = "Exploratory post hoc progression-free survival analysis in a single-arm phase 3b study.";
        }
        if ("subgroup" in r && r.subgroup) {
          notes.subgroup = "Subgroup with measurable disease at baseline within CompLEEment-1.";
        }
      }
      return notes;
    },
    kind(r, c) {
      if (r.endpointType === "safety" || c.endpoint === "treatment-discontinuation") {
        return "safety";
      }
      if (r.id.startsWith("34380643-") || r.id.startsWith("34388698-") || r.id.startsWith("34389273-") || r.id.startsWith("34414532-")) {
        return "rate";
      }
      if (descriptiveAnalysis(r)) return "rate";
      return "effect";
    },
    inference(r) {
      if (r.id.startsWith("34388698-")) return "randomized-subgroup";
      return "single-arm";
    },
    uncontrolled: {
      when: (r) => r.id.startsWith("34380643-") || r.id.startsWith("34389273-") || r.id.startsWith("34414532-"),
      note: "No concurrent control arm in this single-arm or safety run-in study.",
    },
  },
});
