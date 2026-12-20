import type { ClaimInput, Endpoint, EvidenceLine } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool597-clinical-oa-2026-12-20.json";
import {
  definePool,
  type PoolDesign,
  type PoolReading,
  type PoolRow,
  type SliceAdditions,
} from "./ingestion-pool";

// Wave 2026-12-w90 Pool 597 (Obsidian Tier 3 clinical OA papers — all 4 non-randomised trials):
// - PMID 42259988 (PMC13309285, NCT03742102): BEGONIA arm 6 — 1L durvalumab + T-DXd in HR-/HER2-low advanced breast cancer
// - PMID 42223513 (PMC13335097, NCT04939610): LuMIERE phase I — [177Lu]Lu-FAP-2286 in advanced solid tumours
// - PMID 41698899 (PMC13021909, NCT03802604): SOLTI-1503 PROMETEO — preoperative T-VEC + atezolizumab in HER2- residual breast cancer
// - PMID 40908353 (PMC12532567, NCT04965766): ICARUS-BREAST01 — patritumab deruxtecan in HR+/HER2- advanced breast cancer

const additions = {
  "metastatic-tnbc": {
    cohorts: [
      { id: "p597-begonia-arm6", trial: "nct03742102", description: "BEGONIA arm 6 (NCT03742102) locally advanced unresectable or metastatic HR-negative, locally assessed HER2-low breast cancer treated with first-line durvalumab plus trastuzumab deruxtecan", n: 58 },
      { id: "p597-begonia-arm6-pdl1-pos", trial: "nct03742102", description: "BEGONIA arm 6 PD-L1-positive subgroup (TAP >=10% by VENTANA SP263)", n: 7, containedIn: ["p597-begonia-arm6"] },
      { id: "p597-begonia-arm6-pdl1-neg", trial: "nct03742102", description: "BEGONIA arm 6 PD-L1-negative subgroup (TAP <10% by VENTANA SP263)", n: 46, containedIn: ["p597-begonia-arm6"] },
      { id: "p597-begonia-arm6-responders", trial: "nct03742102", description: "BEGONIA arm 6 participants with confirmed objective response", n: 36, containedIn: ["p597-begonia-arm6"] },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "cup-treatment": {
    cohorts: [
      { id: "p597-lumiere-imaged", trial: "nct04939610", description: "LuMIERE phase I (NCT04939610) patients with advanced solid tumours imaged with [68Ga]Ga-FAP-2286 PET/CT", n: 35 },
      { id: "p597-lumiere-treated", trial: "nct04939610", description: "LuMIERE phase I safety and efficacy set treated with [177Lu]Lu-FAP-2286 across escalating activity levels", n: 27, containedIn: ["p597-lumiere-imaged"] },
      { id: "p597-lumiere-recist", trial: "nct04939610", description: "LuMIERE phase I treated patients with post-baseline RECIST v1.1 assessments", n: 25, containedIn: ["p597-lumiere-treated"] },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "tnbc-residual": {
    cohorts: [
      { id: "p597-prometeo-itt", description: "SOLTI-1503 PROMETEO (NCT03802604) enrolled patients with early HER2-negative breast cancer and residual disease after neoadjuvant chemotherapy", n: 28 },
      { id: "p597-prometeo-eval", description: "SOLTI-1503 PROMETEO patients evaluable for the primary residual cancer burden endpoint at surgery", n: 26, containedIn: ["p597-prometeo-itt"] },
      { id: "p597-prometeo-hrpos", description: "SOLTI-1503 PROMETEO HR-positive/HER2-negative breast cancer subgroup", n: 20, containedIn: ["p597-prometeo-itt"] },
      { id: "p597-prometeo-tnbc", description: "SOLTI-1503 PROMETEO triple-negative breast cancer subgroup", n: 8, containedIn: ["p597-prometeo-itt"] },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-hrpos": {
    cohorts: [
      { id: "p597-icarus-itt", description: "ICARUS-BREAST01 (NCT04965766) full analysis and safety set with HR-positive, HER2-negative unresectable locally advanced or metastatic breast cancer after CDK4/6 inhibition and chemotherapy", n: 99 },
      { id: "p597-icarus-responders", description: "ICARUS-BREAST01 patients with confirmed complete or partial response", containedIn: ["p597-icarus-itt"] },
      { id: "p597-icarus-her2-low", description: "ICARUS-BREAST01 central baseline HER2-low (IHC 1+ or 2+) subgroup", containedIn: ["p597-icarus-itt"] },
      { id: "p597-icarus-her2-0", description: "ICARUS-BREAST01 central baseline HER2-0 subgroup", n: 39, containedIn: ["p597-icarus-itt"] },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const begoniaPop = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
  her2Expression: ["low"],
} as const satisfies Situation;

const begoniaPdl1PosPop = {
  ...begoniaPop,
  pdl1Assay: ["sp263"],
} as const satisfies Situation;

const begoniaPdl1NegPop = {
  ...begoniaPop,
  pdl1Assay: ["sp263"],
} as const satisfies Situation;

const solidTumourPop = {
  cancer: "metastatic-cancer",
  disease: ["solid-tumours"],
} as const satisfies Situation;

const prometeoPop = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative", "hr-positive-her2-negative"],
  clinicalStage: ["II", "III"],
  phase: ["neoadjuvant"],
} as const satisfies Situation;

const prometeoHrPosPop = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["II", "III"],
  phase: ["neoadjuvant"],
} as const satisfies Situation;

const prometeoTnbcPop = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  clinicalStage: ["II", "III"],
  phase: ["neoadjuvant"],
} as const satisfies Situation;

const icarusPop = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
} as const satisfies Situation;

const icarusHer2LowPop = {
  ...icarusPop,
  her2LowStatus: ["her2-low"],
} as const satisfies Situation;

const icarusHer2ZeroPop = {
  ...icarusPop,
  her2LowStatus: ["her2-zero"],
} as const satisfies Situation;

const designs = {
  begonia: {
    slice: "metastatic-tnbc",
    population: begoniaPop,
    intervention: ["durvalumab", "trastuzumab-deruxtecan"],
    comparator: [],
    comparatorKind: "none",
    regimen: "First-line durvalumab plus trastuzumab deruxtecan every three weeks",
  },
  begoniaPdl1Pos: {
    slice: "metastatic-tnbc",
    population: begoniaPdl1PosPop,
    intervention: ["durvalumab", "trastuzumab-deruxtecan"],
    comparator: [],
    comparatorKind: "none",
    regimen: "First-line durvalumab plus trastuzumab deruxtecan every three weeks",
  },
  begoniaPdl1Neg: {
    slice: "metastatic-tnbc",
    population: begoniaPdl1NegPop,
    intervention: ["durvalumab", "trastuzumab-deruxtecan"],
    comparator: [],
    comparatorKind: "none",
    regimen: "First-line durvalumab plus trastuzumab deruxtecan every three weeks",
  },
  lumiere: {
    slice: "cup-treatment",
    population: solidTumourPop,
    intervention: ["fap-2286"],
    comparator: [],
    comparatorKind: "none",
    regimen: "[177Lu]Lu-FAP-2286 dose escalation every six weeks",
  },
  lumiereImaging: {
    slice: "cup-treatment",
    population: solidTumourPop,
    intervention: ["fap-2286"],
    comparator: [],
    comparatorKind: "none",
    regimen: "[68Ga]Ga-FAP-2286 PET/CT screening",
  },
  prometeo: {
    slice: "tnbc-residual",
    population: prometeoPop,
    intervention: ["talimogene-laherparepvec", "atezolizumab"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Preoperative intratumoral talimogene laherparepvec plus intravenous atezolizumab after neoadjuvant chemotherapy",
  },
  prometeoHrPos: {
    slice: "tnbc-residual",
    population: prometeoHrPosPop,
    intervention: ["talimogene-laherparepvec", "atezolizumab"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Preoperative intratumoral talimogene laherparepvec plus intravenous atezolizumab after neoadjuvant chemotherapy",
  },
  prometeoTnbc: {
    slice: "tnbc-residual",
    population: prometeoTnbcPop,
    intervention: ["talimogene-laherparepvec", "atezolizumab"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Preoperative intratumoral talimogene laherparepvec plus intravenous atezolizumab after neoadjuvant chemotherapy",
  },
  icarus: {
    slice: "metastatic-hrpos",
    population: icarusPop,
    intervention: ["patritumab-deruxtecan"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Patritumab deruxtecan every three weeks",
  },
  icarusHer2Low: {
    slice: "metastatic-hrpos",
    population: icarusHer2LowPop,
    intervention: ["patritumab-deruxtecan"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Patritumab deruxtecan every three weeks",
  },
  icarusHer2Zero: {
    slice: "metastatic-hrpos",
    population: icarusHer2ZeroPop,
    intervention: ["patritumab-deruxtecan"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Patritumab deruxtecan every three weeks",
  },
} as const satisfies Record<string, PoolDesign>;

type DesignKey = keyof typeof designs;

const limits = {
  begoniaPrimary: "Participants were allocated non-randomly to arm 6 on local HER2-low testing, and the cohort missed its protocol-specified primary objective response threshold.",
  begoniaSecondary: "BEGONIA arm 6 missed its protocol-specified primary objective response threshold, and these secondary efficacy outcomes come from a small non-randomised cohort without a control arm.",
  begoniaSubgroup: "BEGONIA arm 6 missed its protocol-specified primary objective response threshold, and this exploratory PD-L1 subgroup analysis is small, untested for interaction, and uncontrolled.",
  begoniaSafety: "Safety outcomes come from an open-label, non-randomised cohort without a concurrent comparator arm.",
  lumiereSafety: "Phase I dose escalation enrolled a small, heavily pretreated, mixed solid-tumour cohort with no control group, and most patients received only one cycle.",
  lumiereEfficacy: "Preliminary efficacy comes from a small, non-randomised phase I dose-escalation cohort mixing many solid tumour types across activity levels, so it cannot establish a response rate for any single cancer.",
  prometeoPrimary: "Small single-arm window-of-opportunity trial in early HER2-negative breast cancer with no control group; the abstract uses the surgery-evaluable denominator while Results uses all enrolled patients.",
  prometeoSubgroup: "Small, uncontrolled subgroup analysis from a single-arm phase II trial with wide confidence intervals and no formal comparison between hormone-receptor subtypes.",
  prometeoSafety: "Safety data come from a small, open-label, single-arm preoperative cohort without a concurrent comparator.",
  prometeoDfs: "Post-hoc exploratory disease-free survival analysis grouped patients by post-treatment pathologic response without a control arm, with few events and no stated time origin.",
  icarusPrimary: "Single-arm phase 2 trial in France with no concurrent control arm; initial enrolment selected for high HER3 expression before a protocol amendment removed that requirement.",
  icarusSecondary: "Secondary efficacy outcome from a single-arm phase 2 trial without a concurrent comparator; overall survival was immature at data cut-off.",
  icarusSubgroup: "Post-hoc central HER2 subgroup analysis from a single-arm phase 2 trial with small subgroup sizes and no concurrent control arm.",
  icarusSafety: "Safety data come from a single-arm, open-label phase 2 trial without a concurrent comparator.",
} as const;

type LimitKey = keyof typeof limits;

const readings: readonly PoolReading<DesignKey, LimitKey>[] = [
  // BEGONIA arm 6 (PMID 42259988)
  [
    "42259988-orr",
    "begonia",
    "objective-response",
    "begoniaPrimary",
    "In BEGONIA arm 6 for first-line HR-negative, HER2-low advanced breast cancer, durvalumab plus trastuzumab deruxtecan achieved a confirmed objective response rate of 62.1% (36 of 58; 95% confidence interval 48.4 to 74.5%), missing the protocol-specified objective of 38 of 57 (66.6%).",
  ],
  [
    "42259988-cr",
    "begonia",
    "complete-response",
    "begoniaPrimary",
    "In BEGONIA arm 6 for first-line HR-negative, HER2-low advanced breast cancer, 1 of 58 participants (1.7%) achieved a complete response with durvalumab plus trastuzumab deruxtecan.",
  ],
  [
    "42259988-orr-pdl1-pos",
    "begoniaPdl1Pos",
    "objective-response",
    "begoniaSubgroup",
    "In the BEGONIA arm 6 PD-L1-positive subgroup with first-line HR-negative, HER2-low advanced breast cancer, the objective response rate with durvalumab plus trastuzumab deruxtecan was 57.1% (4 of 7).",
  ],
  [
    "42259988-orr-pdl1-neg",
    "begoniaPdl1Neg",
    "objective-response",
    "begoniaSubgroup",
    "In the BEGONIA arm 6 PD-L1-negative subgroup with first-line HR-negative, HER2-low advanced breast cancer, the objective response rate with durvalumab plus trastuzumab deruxtecan was 65.2% (30 of 46).",
  ],
  [
    "42259988-pfs-median",
    "begonia",
    "progression-free-survival",
    "begoniaSecondary",
    "In BEGONIA arm 6 for first-line HR-negative, HER2-low advanced breast cancer, median progression-free survival with durvalumab plus trastuzumab deruxtecan was 12.6 months (95% confidence interval 8.4 to 16.3 months; 39 events among 58 participants at 20.6 months median follow-up).",
  ],
  [
    "42259988-pfs-12m",
    "begonia",
    "progression-free-survival",
    "begoniaSecondary",
    "In BEGONIA arm 6 for first-line HR-negative, HER2-low advanced breast cancer, the 12-month progression-free survival rate with durvalumab plus trastuzumab deruxtecan was 50.1% (95% confidence interval 36.4 to 62.3%) among 58 participants.",
  ],
  [
    "42259988-os-median",
    "begonia",
    "overall-survival",
    "begoniaSecondary",
    "In BEGONIA arm 6 for first-line HR-negative, HER2-low advanced breast cancer, median overall survival with durvalumab plus trastuzumab deruxtecan was 30.3 months (95% confidence interval 18.8 months to not calculable; 22 deaths among 58 participants at 20.6 months median follow-up).",
  ],
  [
    "42259988-os-24m",
    "begonia",
    "overall-survival",
    "begoniaSecondary",
    "In BEGONIA arm 6 for first-line HR-negative, HER2-low advanced breast cancer, the 24-month overall survival rate with durvalumab plus trastuzumab deruxtecan was 64.1% (95% confidence interval 48.5 to 76.1%) among 58 participants.",
  ],
  [
    "42259988-ae-grade34",
    "begonia",
    "adverse-event",
    "begoniaSafety",
    "In BEGONIA arm 6 for first-line HR-negative, HER2-low advanced breast cancer, 28 of 58 participants (48.3%) experienced a maximum grade 3 or 4 adverse event with durvalumab plus trastuzumab deruxtecan.",
  ],
  [
    "42259988-ae-sae",
    "begonia",
    "adverse-event",
    "begoniaSafety",
    "In BEGONIA arm 6 for first-line HR-negative, HER2-low advanced breast cancer, 16 of 58 participants (27.6%) experienced a serious adverse event with durvalumab plus trastuzumab deruxtecan.",
  ],
  [
    "42259988-ae-death",
    "begonia",
    "adverse-event",
    "begoniaSafety",
    "In BEGONIA arm 6 for first-line HR-negative, HER2-low advanced breast cancer, 2 of 58 participants (3.4%) experienced an adverse event leading to death during durvalumab plus trastuzumab deruxtecan treatment.",
  ],
  [
    "42259988-ae-disc-durva",
    "begonia",
    "treatment-discontinuation",
    "begoniaSafety",
    "In BEGONIA arm 6 for first-line HR-negative, HER2-low advanced breast cancer, 9 of 58 participants (15.5%) discontinued durvalumab because of an adverse event.",
  ],
  [
    "42259988-ae-disc-tdxd",
    "begonia",
    "treatment-discontinuation",
    "begoniaSafety",
    "In BEGONIA arm 6 for first-line HR-negative, HER2-low advanced breast cancer, 15 of 58 participants (25.9%) discontinued trastuzumab deruxtecan because of an adverse event.",
  ],
  [
    "42259988-ae-ild",
    "begonia",
    "adverse-event",
    "begoniaSafety",
    "In BEGONIA arm 6 for first-line HR-negative, HER2-low advanced breast cancer, adjudicated treatment-related interstitial lung disease or pneumonitis occurred in 12 of 58 participants (20.7%), including 1 grade 5 event (1.7%).",
  ],
  [
    "42259988-ae-imae-g34",
    "begonia",
    "adverse-event",
    "begoniaSafety",
    "In BEGONIA arm 6 for first-line HR-negative, HER2-low advanced breast cancer, 3 of 58 participants (5.2%) had an immune-mediated adverse event of maximum grade 3 or 4 with durvalumab plus trastuzumab deruxtecan.",
  ],
  [
    "42259988-ae-neutropenia-g34",
    "begonia",
    "adverse-event",
    "begoniaSafety",
    "In BEGONIA arm 6 for first-line HR-negative, HER2-low advanced breast cancer, 13 of 58 participants (22.4%) experienced maximum grade 3 or 4 neutropenia with durvalumab plus trastuzumab deruxtecan.",
  ],

  // LuMIERE phase I (PMID 42223513)
  [
    "42223513-dlt",
    "lumiere",
    "adverse-event",
    "lumiereSafety",
    "In phase I of LuMIERE for heavily pretreated advanced solid tumours, 2 dose-limiting toxicities occurred among 27 patients treated with [177Lu]Lu-FAP-2286 (grade 4 lymphopenia at 5.55 GBq and grade 3 hemoptysis at 9.25 GBq), and 9.25 GBq was selected as the recommended phase II activity.",
  ],
  [
    "42223513-teae-g3",
    "lumiere",
    "adverse-event",
    "lumiereSafety",
    "In phase I of LuMIERE for advanced solid tumours, 11 of 27 patients (40.7%) treated with FAP-2286 radioligand therapy experienced an all-cause grade 3 or higher treatment-emergent adverse event.",
  ],
  [
    "42223513-trae-g3",
    "lumiere",
    "adverse-event",
    "lumiereSafety",
    "In phase I of LuMIERE for advanced solid tumours, 2 of 27 patients (7.4%) treated with FAP-2286 radioligand therapy experienced a treatment-related grade 3 or higher adverse event.",
  ],
  [
    "42223513-sae",
    "lumiere",
    "adverse-event",
    "lumiereSafety",
    "In phase I of LuMIERE for advanced solid tumours, 7 of 27 patients (25.9%) treated with FAP-2286 radioligand therapy experienced a serious adverse event, including 1 (3.7%) judged treatment-related.",
  ],
  [
    "42223513-orr",
    "lumiere",
    "objective-response",
    "lumiereEfficacy",
    "In phase I of LuMIERE for heavily pretreated advanced solid tumours, 1 of 25 RECIST-assessed patients achieved a partial response with [177Lu]Lu-FAP-2286.",
  ],
  [
    "42223513-ga68-ae",
    "lumiereImaging",
    "adverse-event",
    "lumiereSafety",
    "In phase I of LuMIERE for advanced solid tumours, 1 of 35 patients (2.9%) imaged with [68Ga]Ga-FAP-2286 had a treatment-emergent adverse event within 2 days, which was judged unrelated to study treatment.",
  ],

  // SOLTI-1503 PROMETEO (PMID 41698899)
  [
    "41698899-rcb01-pcr",
    "prometeo",
    "pathologic-complete-response",
    "prometeoPrimary",
    "In SOLTI-1503 PROMETEO for early HER2-negative breast cancer with residual disease after neoadjuvant chemotherapy, preoperative talimogene laherparepvec plus atezolizumab achieved residual cancer burden 0/I (all pathologic complete responses) in 7 of 28 enrolled patients (25.0%; 95% confidence interval 10.7 to 44.9%) in Results, whereas the abstract used the 26 surgery-evaluable patients as denominator.",
  ],
  [
    "41698899-pcr-hrpos",
    "prometeoHrPos",
    "pathologic-complete-response",
    "prometeoSubgroup",
    "In the SOLTI-1503 PROMETEO HR-positive, HER2-negative residual breast cancer subgroup, preoperative talimogene laherparepvec plus atezolizumab achieved pathologic complete response in 6 of 20 patients (30.0%; 95% confidence interval 11.9 to 54.3%).",
  ],
  [
    "41698899-pcr-tnbc",
    "prometeoTnbc",
    "pathologic-complete-response",
    "prometeoSubgroup",
    "In the SOLTI-1503 PROMETEO triple-negative residual breast cancer subgroup, preoperative talimogene laherparepvec plus atezolizumab achieved pathologic complete response in 1 of 8 patients (12.5%; 95% confidence interval 0.3 to 52.7%).",
  ],
  [
    "41698899-ae-any",
    "prometeo",
    "adverse-event",
    "prometeoSafety",
    "In SOLTI-1503 PROMETEO for early HER2-negative residual breast cancer, 26 of 28 patients (92.9%) experienced an adverse event of any grade with preoperative talimogene laherparepvec plus atezolizumab.",
  ],
  [
    "41698899-ae-grade3",
    "prometeo",
    "adverse-event",
    "prometeoSafety",
    "In SOLTI-1503 PROMETEO for early HER2-negative residual breast cancer, 1 of 28 patients (3.6%) experienced a grade 3 adverse event with preoperative talimogene laherparepvec plus atezolizumab.",
  ],
  [
    "41698899-dfs-4y",
    "prometeo",
    "disease-free-survival",
    "prometeoDfs",
    "In a post-hoc exploratory analysis of SOLTI-1503 PROMETEO at 44.6 months median follow-up, 4-year disease-free survival was 100% among patients with pathologic complete response and 77.4% among patients with residual cancer burden II or III.",
  ],

  // ICARUS-BREAST01 (PMID 40908353)
  [
    "40908353-orr",
    "icarus",
    "objective-response",
    "icarusPrimary",
    "In ICARUS-BREAST01 for HR-positive, HER2-negative advanced breast cancer after CDK4/6 inhibition and chemotherapy, investigator-assessed confirmed objective response rate with patritumab deruxtecan was 53.5% (90% confidence interval 44.8 to 62.1%; 2 complete and 51 partial responses among 99 patients).",
  ],
  [
    "40908353-orr-icr",
    "icarus",
    "objective-response",
    "icarusSecondary",
    "In ICARUS-BREAST01 for HR-positive, HER2-negative advanced breast cancer, retrospective independent central review confirmed an objective response rate of 55.6% (95% confidence interval 45.2 to 65.5%) with patritumab deruxtecan.",
  ],
  [
    "40908353-pfs-median",
    "icarus",
    "progression-free-survival",
    "icarusSecondary",
    "In ICARUS-BREAST01 for HR-positive, HER2-negative advanced breast cancer, median progression-free survival with patritumab deruxtecan was 9.2 months (95% confidence interval 8.0 to 12.8 months; 62 events among 99 patients at 15.3 months median follow-up).",
  ],
  [
    "40908353-orr-her2-low",
    "icarusHer2Low",
    "objective-response",
    "icarusSubgroup",
    "In a post-hoc central HER2-low subgroup of ICARUS-BREAST01 for HR-positive advanced breast cancer, the objective response rate with patritumab deruxtecan was 60% (95% confidence interval 40.6 to 77.3%).",
  ],
  [
    "40908353-orr-her2-0",
    "icarusHer2Zero",
    "objective-response",
    "icarusSubgroup",
    "In a post-hoc central HER2-0 subgroup of ICARUS-BREAST01 for HR-positive advanced breast cancer, the objective response rate with patritumab deruxtecan was 48.7% (95% confidence interval 32.4 to 65.2%).",
  ],
  [
    "40908353-pfs-her2-low",
    "icarusHer2Low",
    "progression-free-survival",
    "icarusSubgroup",
    "In a post-hoc central HER2-low subgroup of ICARUS-BREAST01 for HR-positive advanced breast cancer, median progression-free survival with patritumab deruxtecan was 12.8 months (95% confidence interval 8.11 months to not available).",
  ],
  [
    "40908353-pfs-her2-0",
    "icarusHer2Zero",
    "progression-free-survival",
    "icarusSubgroup",
    "In a post-hoc central HER2-0 subgroup of ICARUS-BREAST01 for HR-positive advanced breast cancer, median progression-free survival with patritumab deruxtecan was 9.1 months (95% confidence interval 6.7 months to not available) among 39 patients.",
  ],
  [
    "40908353-trae-any",
    "icarus",
    "adverse-event",
    "icarusSafety",
    "In ICARUS-BREAST01 for HR-positive, HER2-negative advanced breast cancer, 97 of 99 patients (98.0%) experienced a treatment-related adverse event of any grade with patritumab deruxtecan.",
  ],
  [
    "40908353-trae-g3",
    "icarus",
    "adverse-event",
    "icarusSafety",
    "In ICARUS-BREAST01 for HR-positive, HER2-negative advanced breast cancer, grade 3 or higher treatment-related adverse events occurred in 50.1% of patients receiving patritumab deruxtecan.",
  ],
  [
    "40908353-trae-sae",
    "icarus",
    "adverse-event",
    "icarusSafety",
    "In ICARUS-BREAST01 for HR-positive, HER2-negative advanced breast cancer, serious treatment-related adverse events were reported in 18.2% of patients receiving patritumab deruxtecan.",
  ],
  [
    "40908353-trae-disc",
    "icarus",
    "treatment-discontinuation",
    "icarusSafety",
    "In ICARUS-BREAST01 for HR-positive, HER2-negative advanced breast cancer, 11 of 99 patients (11.1%) discontinued patritumab deruxtecan because of treatment-related adverse events.",
  ],
  [
    "40908353-ae-ild",
    "icarus",
    "adverse-event",
    "icarusSafety",
    "In ICARUS-BREAST01 for HR-positive, HER2-negative advanced breast cancer, adjudicated patritumab deruxtecan-related interstitial lung disease occurred in 8 of 99 patients (6 grade 1 and 2 grade 2).",
  ],
];

const safetyEndpoints = new Set<Endpoint>(["adverse-event", "treatment-discontinuation"]);

export const pool597 = definePool({
  pool: 597,
  results: batch,
  additions,
  designs,
  limits,
  readings,
  rules: {
    kind(_r: PoolRow, c): ClaimInput["kind"] {
      return safetyEndpoints.has(c.endpoint) ? "safety" : "rate";
    },
    inference(r: PoolRow): EvidenceLine["inference"] {
      if (r.groupBasis === "observed-outcome") return "prognostic-association";
      if (r.groupBasis === "measured-characteristic" || r.analysis === "post-hoc" || r.analysis === "exploratory") {
        return "rate-description";
      }
      return "single-arm";
    },
    applicability(r: PoolRow): Record<string, string> {
      const notes: Record<string, string> = {};
      if ("subgroup" in r && r.subgroup) {
        notes.subgroup = "Subgroup estimate from a non-randomised cohort.";
      }
      if (r.analysis === "post-hoc" || r.analysis === "exploratory") {
        notes.analysis = `${r.analysis === "post-hoc" ? "Post-hoc" : "Exploratory"} analysis without multiplicity adjustment.`;
      }
      return notes;
    },
    uncontrolled: {
      when: () => true,
      note: "No concurrent control arm.",
    },
  },
});
