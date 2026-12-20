import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool670-trials-2026-12-20.json";
import { DEFAULT_RULES, definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

// Caravaggio (34260816) reports supportive-care anticoagulation outcomes (recurrent VTE, major bleeding,
// CRNMB, and all-cause death) across mixed cancer types with no matching treatment slice or VTE endpoint;
// its 10 results stay unbound at paper level (matching pool 621).
// IMbrave150 depth-of-response % SLD change and 6-month CR duration of response (4 rows) and
// CPX-351 TWiST/TOX/REL component durations and post-CR relapse (4 rows) also stay unbound at paper level.

const hccSlice = "hcc-treatment";
const prostateSlice = "prostate-localised";
const amlSlice = "aml-mds-treatment";

const im150Pop = {
  cancer: "hcc",
  childPugh: ["a"],
  performanceStatus: ["0-1"],
  hccSetting: ["unresectable-first-line"],
  hccVarices: ["screened-and-managed"],
} as const satisfies Situation;

const prostatePop = {
  cancer: "prostate",
  prostateCpg: ["2", "3", "4", "5"],
} as const satisfies Situation;

const amlPop = {
  cancer: "aml",
  treatmentFitness: ["fit"],
  amlSetting: ["newly-diagnosed"],
  amlOrigin: ["high-risk-or-secondary"],
} as const satisfies Situation;

const designs = {
  im150: {
    slice: hccSlice,
    population: im150Pop,
    intervention: ["atezolizumab", "bevacizumab"],
    comparator: ["sorafenib"],
    comparatorKind: "active",
    regimen: "First-line atezolizumab plus bevacizumab versus sorafenib in unresectable hepatocellular carcinoma",
  },
  nct00116142: {
    slice: prostateSlice,
    population: prostatePop,
    intervention: ["docetaxel", { kind: "radiotherapy", id: "conventional-or-moderately-hypofractionated-radiotherapy" }],
    comparator: [{ kind: "radiotherapy", id: "conventional-or-moderately-hypofractionated-radiotherapy" }],
    comparatorKind: "active",
    regimen: "Six months of androgen deprivation therapy plus radiotherapy with or without docetaxel",
  },
  cpx351: {
    slice: amlSlice,
    population: amlPop,
    intervention: ["cpx-351"],
    comparator: ["cytarabine-7-3"],
    comparatorKind: "active",
    regimen: "CPX-351 liposomal daunorubicin-cytarabine versus conventional 7 + 3 chemotherapy",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  im150Secondary:
    "IMbrave150 was open-label and required pre-treatment endoscopy for oesophageal varices; this post hoc analysis reports updated objective response rates.",
  im150ExploratoryCr:
    "IMbrave150 was open-label, and this complete-response comparison comes from a post hoc analysis without formal alpha control.",
  im150SubgroupOr:
    "IMbrave150 was open-label, and this baseline liver lesion size subgroup odds ratio comes from a post hoc analysis without formal alpha control or a reported interaction test.",
  prostatePrimaryOs:
    "NCT00116142 missed its primary overall survival endpoint, used short-course hormone therapy in both arms, and showed non-proportional survival curves that merged over longer follow-up.",
  prostateSecondaryRtCancer:
    "NCT00116142 missed its primary overall survival endpoint, and the radiation-induced second-cancer comparison is based on very few events with a wide confidence interval.",
  prostateSecondaryOtherCancer:
    "NCT00116142 missed its primary overall survival endpoint, and the confidence interval for all other second cancers crosses no effect.",
  prostateSubgroupPsa:
    "NCT00116142 missed its primary overall survival endpoint, and this baseline PSA subgroup comparison is exploratory with small sample sizes and no formal multiplicity control.",
  prostateSafety:
    "NCT00116142 missed its primary overall survival endpoint, was open-label, and safety was analysed in the protocol-treated population.",
  cpx351QtwistItt:
    "This Q-TWiST evaluation of the phase 3 CPX-351 trial is a post hoc analysis of an open-label trial using literature-assigned health-state utility weights rather than directly collected patient-reported quality-of-life scores.",
  cpx351QtwistResponder:
    "This post hoc Q-TWiST analysis is restricted to a post-randomisation responder subgroup achieving complete remission or complete remission with incomplete recovery, breaking randomised balance, uses literature-assigned utility weights, and has a confidence interval that crosses no effect.",
} as const;

const additions = {
  [hccSlice]: {
    cohorts: [
      { id: "p670-im150-recist-itt", description: "IMbrave150 ITT patients with measurable disease at baseline per BICR RECIST 1.1", n: 485, containedIn: "hcc-im150" },
      { id: "p670-im150-mrecist-itt", description: "IMbrave150 ITT patients with measurable disease at baseline per BICR mRECIST", n: 483, containedIn: "hcc-im150" },
      { id: "p670-im150-recist-cr", description: "IMbrave150 patients achieving confirmed complete response per BICR RECIST 1.1", n: 26, containedIn: "p670-im150-recist-itt" },
      { id: "p670-im150-mrecist-cr", description: "IMbrave150 patients achieving confirmed complete response per BICR mRECIST", n: 43, containedIn: "p670-im150-mrecist-itt" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  [prostateSlice]: {
    cohorts: [
      { id: "p670-nct00116142-itt", description: "NCT00116142 ITT population of men with nonmetastatic unfavourable-risk prostate cancer", n: 350 },
      { id: "p670-nct00116142-safety", description: "NCT00116142 protocol-treated safety population", n: 345, containedIn: "p670-nct00116142-itt" },
      { id: "p670-nct00116142-psa-lt4", description: "NCT00116142 exploratory subgroup with baseline PSA below 4 ng/mL", n: 27, containedIn: "p670-nct00116142-itt" },
      { id: "p670-nct00116142-psa-gt20", description: "NCT00116142 exploratory subgroup with baseline PSA above 20 ng/mL", n: 94, containedIn: "p670-nct00116142-itt" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  [amlSlice]: {
    cohorts: [
      { id: "p670-cpx351-cr-cri", description: "CPX-351 Study 301 patients achieving CR or CRi", n: 125, containedIn: "aml-cpx-351" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const postRandResponderIds = new Set(["34256819-qtwist-cr-cri"]);

export const pool670 = definePool({
  pool: 670,
  results: batch,
  additions,
  designs,
  limits,
  readings: [
    // 34189869 — IMbrave150 response characterisation
    [
      "34189869-orr-recist-itt",
      "im150",
      "objective-response",
      "im150Secondary",
      "In IMbrave150, for unresectable hepatocellular carcinoma (updated analysis), blinded independent central review objective response rate per RECIST 1.1 was 30% (95% confidence interval 25% to 35%; n = 326) with atezolizumab plus bevacizumab versus 11% (95% confidence interval 7% to 17%; n = 159) with sorafenib.",
    ],
    [
      "34189869-orr-mrecist-itt",
      "im150",
      "objective-response",
      "im150Secondary",
      "In IMbrave150, for unresectable hepatocellular carcinoma (updated analysis), blinded independent central review objective response rate per mRECIST was 35% (95% confidence interval 30% to 41%; n = 325) with atezolizumab plus bevacizumab versus 14% (95% confidence interval 9% to 20%; n = 158) with sorafenib.",
    ],
    [
      "34189869-cr-recist-itt",
      "im150",
      "complete-response",
      "im150ExploratoryCr",
      "In IMbrave150, for unresectable hepatocellular carcinoma, complete response per RECIST 1.1 occurred in 25 of 326 patients (8%) with atezolizumab plus bevacizumab versus 1 of 159 patients (0.6%) with sorafenib.",
    ],
    [
      "34189869-cr-mrecist-itt",
      "im150",
      "complete-response",
      "im150ExploratoryCr",
      "In IMbrave150, for unresectable hepatocellular carcinoma, complete response per mRECIST occurred in 39 of 325 patients (12%) with atezolizumab plus bevacizumab versus 4 of 158 patients (3%) with sorafenib.",
    ],
    [
      "34189869-orr-lesion-3to5-recist",
      "im150",
      "objective-response",
      "im150SubgroupOr",
      "In IMbrave150, among patients with unresectable hepatocellular carcinoma and a baseline largest target liver lesion of 3 to under 5 cm, the exploratory RECIST 1.1 objective response odds ratio for atezolizumab plus bevacizumab versus sorafenib was 7.1 (95% confidence interval 1.5 to 33.3).",
    ],
    [
      "34189869-orr-lesion-5to7-recist",
      "im150",
      "objective-response",
      "im150SubgroupOr",
      "In IMbrave150, among patients with unresectable hepatocellular carcinoma and a baseline largest target liver lesion of 5 to under 7 cm, the exploratory RECIST 1.1 objective response odds ratio for atezolizumab plus bevacizumab versus sorafenib was 3.3 (95% confidence interval 0.4 to 29.1), which crosses no effect.",
    ],
    [
      "34189869-orr-lesion-ge7-recist",
      "im150",
      "objective-response",
      "im150SubgroupOr",
      "In IMbrave150, among patients with unresectable hepatocellular carcinoma and a baseline largest target liver lesion of 7 cm or larger, the exploratory RECIST 1.1 objective response odds ratio for atezolizumab plus bevacizumab versus sorafenib was 4.7 (95% confidence interval 1.3 to 16.7).",
    ],
    [
      "34189869-orr-lesion-lt3-mrecist",
      "im150",
      "objective-response",
      "im150SubgroupOr",
      "In IMbrave150, among patients with unresectable hepatocellular carcinoma and a baseline largest target liver lesion smaller than 3 cm, the exploratory mRECIST objective response odds ratio for atezolizumab plus bevacizumab versus sorafenib was 1.8 (95% confidence interval 0.8 to 4.0), which crosses no effect.",
    ],
    [
      "34189869-orr-lesion-ge7-mrecist",
      "im150",
      "objective-response",
      "im150SubgroupOr",
      "In IMbrave150, among patients with unresectable hepatocellular carcinoma and a baseline largest target liver lesion of 7 cm or larger, the exploratory mRECIST objective response odds ratio for atezolizumab plus bevacizumab versus sorafenib was 3.9 (95% confidence interval 1.3 to 12.0).",
    ],

    // 34197181 — NCT00116142 (D'Amico et al. prostate ADT + RT +/- docetaxel)
    [
      "34197181-os-hr",
      "nct00116142",
      "overall-survival",
      "prostatePrimaryOs",
      "In NCT00116142 (D'Amico et al.), for nonmetastatic unfavourable-risk prostate cancer (350 randomised men, 89 deaths, median follow-up 10.2 years), adding docetaxel to androgen deprivation therapy plus radiotherapy gave an overall survival hazard ratio of 0.99 (95% confidence interval 0.65 to 1.51; P = 0.98), which crosses no effect.",
    ],
    [
      "34197181-os-10yr",
      "nct00116142",
      "overall-survival",
      "prostatePrimaryOs",
      "In NCT00116142 (D'Amico et al.), for nonmetastatic unfavourable-risk prostate cancer (350 randomised men, 175 per arm), 10-year overall survival was 72% (95% confidence interval 63% to 79%) with androgen deprivation therapy plus radiotherapy and docetaxel versus 74% (95% confidence interval 66% to 80%) with androgen deprivation therapy plus radiotherapy alone.",
    ],
    [
      "34197181-os-rmst-10yr",
      "nct00116142",
      "overall-survival",
      "prostatePrimaryOs",
      "In NCT00116142 (D'Amico et al.), for nonmetastatic unfavourable-risk prostate cancer (350 randomised men), 10-year restricted mean overall survival time was 9.11 years with docetaxel plus androgen deprivation therapy and radiotherapy versus 8.82 years without docetaxel (difference 0.29 years, 95% confidence interval -0.19 to 0.76; P = 0.22), which crosses no effect.",
    ],
    [
      "34197181-rt-second-cancer-hr",
      "nct00116142",
      "second-primary",
      "prostateSecondaryRtCancer",
      "In NCT00116142 (D'Amico et al.), for nonmetastatic unfavourable-risk prostate cancer (350 randomised men, median follow-up 10.2 years), radiation-induced second cancers occurred in 1 man with docetaxel versus 8 men without docetaxel (age-adjusted hazard ratio 0.13, 95% confidence interval 0.02 to 0.97; P = 0.046).",
    ],
    [
      "34197181-rt-second-cancer-10yr",
      "nct00116142",
      "second-primary",
      "prostateSecondaryRtCancer",
      "In NCT00116142 (D'Amico et al.), for nonmetastatic unfavourable-risk prostate cancer (350 randomised men, 175 per arm), 10-year cumulative incidence of radiation-induced second cancers was 0.61% (95% confidence interval 0.06% to 3.09%) with docetaxel versus 4.90% (95% confidence interval 2.13% to 9.40%) without docetaxel.",
    ],
    [
      "34197181-other-second-cancer-hr",
      "nct00116142",
      "second-primary",
      "prostateSecondaryOtherCancer",
      "In NCT00116142 (D'Amico et al.), for nonmetastatic unfavourable-risk prostate cancer (350 randomised men, median follow-up 10.2 years), all other second cancers occurred in 21 men with docetaxel versus 24 without docetaxel (hazard ratio 0.89, 95% confidence interval 0.50 to 1.60; P = 0.70), which crosses no effect.",
    ],
    [
      "34197181-pcsm-psa-lt4",
      "nct00116142",
      "prostate-cancer-mortality",
      "prostateSubgroupPsa",
      "In NCT00116142 (D'Amico et al.), in the exploratory subgroup of men with nonmetastatic unfavourable-risk prostate cancer and baseline PSA below 4 ng/mL, prostate cancer-specific mortality was 0 of 13 (0.00%) with docetaxel plus androgen deprivation therapy and radiotherapy versus 4 of 14 (28.57%) without docetaxel.",
    ],
    [
      "34197181-pcsm-psa-gt20",
      "nct00116142",
      "prostate-cancer-mortality",
      "prostateSubgroupPsa",
      "In NCT00116142 (D'Amico et al.), in the exploratory subgroup of men with nonmetastatic unfavourable-risk prostate cancer and baseline PSA above 20 ng/mL, prostate cancer-specific mortality was 10 of 49 (20.41%) with docetaxel plus androgen deprivation therapy and radiotherapy versus 8 of 45 (17.78%) without docetaxel.",
    ],
    [
      "34197181-ae-discontinuation",
      "nct00116142",
      "treatment-discontinuation",
      "prostateSafety",
      "In NCT00116142 (D'Amico et al.), among 345 protocol-treated men with nonmetastatic unfavourable-risk prostate cancer, treatment discontinuation because of toxicity occurred in 7 of 171 men (4.09%) with docetaxel plus androgen deprivation therapy and radiotherapy versus 8 of 174 men (4.60%) without docetaxel.",
    ],
    [
      "34197181-ae-acute-grade4",
      "nct00116142",
      "adverse-event",
      "prostateSafety",
      "In NCT00116142 (D'Amico et al.), among 345 protocol-treated men with nonmetastatic unfavourable-risk prostate cancer, acute grade 4 adverse events occurred in 8.77% (n = 171) with docetaxel plus androgen deprivation therapy and radiotherapy versus 1.72% (n = 174) without docetaxel.",
    ],
    [
      "34197181-ae-late-grade3-4",
      "nct00116142",
      "adverse-event",
      "prostateSafety",
      "In NCT00116142 (D'Amico et al.), among 345 protocol-treated men with nonmetastatic unfavourable-risk prostate cancer, late grade 3 or 4 adverse events occurred in 14.62% (n = 171) with docetaxel plus androgen deprivation therapy and radiotherapy versus 10.34% (n = 174) without docetaxel.",
    ],

    // 34256819 — CPX-351 Study 301 Q-TWiST
    [
      "34256819-qtwist-itt",
      "cpx351",
      "quality-of-life",
      "cpx351QtwistItt",
      "In the phase 3 CPX-351 trial (Cortes et al. post hoc Q-TWiST analysis of 309 randomised older adults with newly diagnosed high-risk or secondary AML), base-case mean Q-TWiST duration was 468 days (n = 153) with CPX-351 versus 271 days (n = 156) with 7 + 3 chemotherapy (difference 197 days, 95% confidence interval 76 to 319; relative Q-TWiST gain 53.6%).",
    ],
    [
      "34256819-qtwist-cr-cri",
      "cpx351",
      "quality-of-life",
      "cpx351QtwistResponder",
      "In the phase 3 CPX-351 trial (Cortes et al. post hoc Q-TWiST analysis restricted to patients achieving CR or CRi), base-case mean Q-TWiST duration was 820 days (n = 73) with CPX-351 versus 572 days (n = 52) with 7 + 3 chemotherapy (difference 248 days, 95% confidence interval -1 to 496; relative Q-TWiST gain 39.8%), which crosses no effect.",
    ],
  ],
  rules: {
    applicability(r, c) {
      const notes: Record<string, string> = {};
      if (!postRandResponderIds.has(r.id) && "subgroup" in r && r.subgroup) {
        notes.subgroup = r.subgroup.definition;
      }
      if (r.analysis === "exploratory" || r.analysis === "post-hoc") {
        notes.analysis = `${r.analysis} analysis without formal alpha control.`;
      }
      if (r.id === "34197181-os-hr" || r.id === "34197181-rt-second-cancer-hr" || r.id === "34189869-orr-lesion-5to7-recist" || r.id === "34189869-orr-lesion-lt3-mrecist") {
        notes.imprecise = "Wide confidence interval or few events.";
      }
      return notes;
    },
    kind(r, c) {
      if (c.endpoint === "adverse-event" || c.endpoint === "treatment-discontinuation" || c.endpoint === "second-primary") {
        return "safety";
      }
      if (r.analysis === "exploratory" || r.analysis === "post-hoc" || ("subgroup" in r && r.subgroup)) {
        return "rate";
      }
      return DEFAULT_RULES.kind(r, c);
    },
    inference(r, c) {
      if (postRandResponderIds.has(r.id)) {
        return "observational-comparison";
      }
      if ("subgroup" in r && r.subgroup) {
        return "randomized-subgroup";
      }
      return DEFAULT_RULES.inference(r, c);
    },
  },
});
