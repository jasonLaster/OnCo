import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool631-trials-2026-12-20.json";
import { definePool, descriptiveAnalysis, type PoolDesign, type PoolRules, type SliceAdditions } from "./ingestion-pool";

const hccSorafenibPop = {
  cancer: "hcc",
  hccSetting: ["unresectable-first-line"],
} as const satisfies Situation;

const profoundCohortAPop = {
  cancer: "prostate",
  prostateDiseaseState: ["mcrpc"],
  priorArpi: ["given"],
  hrrAlteration: ["brca1-brca2-atm"],
} as const satisfies Situation;

const profoundAllPop = {
  cancer: "prostate",
  prostateDiseaseState: ["mcrpc"],
  priorArpi: ["given"],
  hrrAlteration: ["brca1-brca2-atm", "other-hrr"],
} as const satisfies Situation;

const troikaPop = {
  cancer: "breast-cancer",
  receptorStatus: ["her2-positive"],
  phase: ["neoadjuvant"],
} as const satisfies Situation;

const brDlbclPop = {
  cancer: "dlbcl",
  dlbclLine: ["second-line", "third-line-or-later"],
  transplantEligibility: ["ineligible"],
} as const satisfies Situation;

const designs = {
  hccSorafenib: {
    slice: "hcc-treatment",
    population: hccSorafenibPop,
    intervention: ["sorafenib"],
    comparator: [],
    comparatorKind: "none",
  },
  hccHfsScore: {
    slice: "hcc-treatment",
    population: hccSorafenibPop,
    intervention: [{ kind: "observation", id: "higher-hfs-risk-score" }],
    comparator: [{ kind: "observation", id: "lower-hfs-risk-score" }],
    comparatorKind: "observation",
  },
  hccBiliMid: {
    slice: "hcc-treatment",
    population: hccSorafenibPop,
    intervention: [{ kind: "observation", id: "bilirubin-10-to-20" }],
    comparator: [{ kind: "observation", id: "bilirubin-20-or-more" }],
    comparatorKind: "observation",
  },
  hccBiliLow: {
    slice: "hcc-treatment",
    population: hccSorafenibPop,
    intervention: [{ kind: "observation", id: "bilirubin-under-10" }],
    comparator: [{ kind: "observation", id: "bilirubin-20-or-more" }],
    comparatorKind: "observation",
  },
  hccHbHigh: {
    slice: "hcc-treatment",
    population: hccSorafenibPop,
    intervention: [{ kind: "observation", id: "haemoglobin-130-or-more" }],
    comparator: [{ kind: "observation", id: "haemoglobin-under-130" }],
    comparatorKind: "observation",
  },
  hccFemale: {
    slice: "hcc-treatment",
    population: hccSorafenibPop,
    intervention: [{ kind: "observation", id: "female-sex" }],
    comparator: [{ kind: "observation", id: "male-sex" }],
    comparatorKind: "observation",
  },
  profoundCohortA: {
    slice: "metastatic-prostate",
    population: profoundCohortAPop,
    intervention: ["olaparib"],
    comparator: [{ kind: "strategy", id: "abiraterone-or-enzalutamide" }],
    comparatorKind: "active",
  },
  profoundAll: {
    slice: "metastatic-prostate",
    population: profoundAllPop,
    intervention: ["olaparib"],
    comparator: [{ kind: "strategy", id: "abiraterone-or-enzalutamide" }],
    comparatorKind: "active",
  },
  troika: {
    slice: "her2-residual",
    population: troikaPop,
    intervention: [{ kind: "drug", id: "trastuzumab", qualifier: "hd201" }],
    comparator: ["trastuzumab"],
    comparatorKind: "active",
  },
  brDlbcl: {
    slice: "dlbcl-treatment",
    population: brDlbclPop,
    intervention: ["bendamustine", "rituximab"],
    comparator: [],
    comparatorKind: "none",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  hccSingleArm: "Secondary analysis of the sorafenib arm of phase 3 trial NCT00699374 without a comparator arm for hand-foot syndrome incidence.",
  hccRiskScore: "Secondary prognostic risk stratification derived and internally validated in the sorafenib arm of NCT00699374 with no external validation cohort; subgroup sample sizes are not printed.",
  hccPrognostic: "Multivariable Cox prognostic association from a secondary analysis of the sorafenib arm of NCT00699374; complete-case fitted sample size is not printed and no external validation was performed.",
  profoundAsianRpfs: "Exploratory post hoc Asian subset analysis of PROfound (Japan, South Korea and Taiwan) that was unpowered and not alpha-controlled; p values are nominal and confidence intervals are wide.",
  profoundAsianOs: "Exploratory post hoc Asian subset analysis of PROfound that was unpowered and not alpha-controlled; high crossover from control to olaparib after imaging progression confounds overall survival.",
  profoundAsianOrr: "Exploratory post hoc Asian subset analysis restricted to small evaluable subgroups with measurable disease; odds ratios were non-calculable.",
  profoundAsianSafety: "Exploratory post hoc Asian subset safety summary; median treatment exposure was more than twice as long on olaparib than control.",
  troikaPrimary: "Equivalence was tested in the per-protocol set rather than the full randomised set using a plus or minus 15 percentage point margin; long-term survival outcomes were immature in this primary report.",
  troikaSecondary: "Secondary efficacy endpoint in the per-protocol set without formal multiplicity adjustment.",
  troikaSafety: "Descriptive safety analysis across the neoadjuvant and adjuvant periods without formal hypothesis testing; all patients received concurrent neoadjuvant docetaxel, epirubicin and cyclophosphamide.",
  brPrimary: "Small single-arm Japanese phase 3 study with no randomised comparator arm; all treated patients had relapsed rather than primary refractory disease.",
  brSecondaryTte: "Small single-arm Japanese phase 3 study with no comparator arm; follow-up was limited and upper confidence bounds were not evaluable.",
  brSafety: "Small single-arm Japanese phase 3 safety analysis with no comparator arm; prophylactic G-CSF was used in most patients.",
} as const;

const additions = {
  "hcc-treatment": {
    cohorts: [
      {
        id: "p631-sorafenib-hcc",
        trial: "nct00699374",
        n: 542,
        description: "Sorafenib arm of phase 3 trial NCT00699374: 542 patients with locally advanced or metastatic hepatocellular carcinoma initiating sorafenib 400 mg twice daily",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-prostate": {
    cohorts: [
      {
        id: "p631-profound-asian-all",
        trial: "profound",
        n: 101,
        description: "PROfound Asian subset (Japan, South Korea, Taiwan), Cohorts A + B (olaparib n = 66, control n = 35)",
      },
      {
        id: "p631-profound-asian-cohort-a",
        trial: "profound",
        n: 59,
        containedIn: "p631-profound-asian-all",
        description: "PROfound Asian subset Cohort A (BRCA1, BRCA2 or ATM alterations; n = 59)",
      },
      {
        id: "p631-profound-asian-brca",
        trial: "profound",
        n: 34,
        containedIn: "p631-profound-asian-cohort-a",
        description: "PROfound Asian subset with BRCA alterations (olaparib n = 25, control n = 9)",
      },
      {
        id: "p631-profound-asian-orr-a",
        trial: "profound",
        n: 25,
        containedIn: "p631-profound-asian-cohort-a",
        description: "PROfound Asian subset Cohort A patients evaluable for radiological response (olaparib n = 19, control n = 6)",
      },
      {
        id: "p631-profound-asian-orr-ab",
        trial: "profound",
        n: 50,
        containedIn: "p631-profound-asian-all",
        description: "PROfound Asian subset Cohorts A + B patients evaluable for radiological response (olaparib n = 36, control n = 14)",
      },
      {
        id: "p631-profound-asian-orr-brca",
        trial: "profound",
        n: 18,
        containedIn: "p631-profound-asian-brca",
        description: "PROfound Asian subset BRCA-altered patients evaluable for radiological response (olaparib n = 14, control n = 4)",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "her2-residual": {
    cohorts: [
      {
        id: "p631-troika-mfas",
        trial: "troika",
        n: 502,
        description: "TROIKA modified full analysis set and safety set (all patients receiving at least one dose: HD201 n = 250, referent trastuzumab n = 252)",
      },
      {
        id: "p631-troika-pps",
        trial: "troika",
        n: 474,
        containedIn: "p631-troika-mfas",
        description: "TROIKA per-protocol set (primary efficacy analysis set: HD201 n = 238, referent trastuzumab n = 236)",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "dlbcl-treatment": {
    cohorts: [
      {
        id: "p631-br-dlbcl-treated",
        trial: "nct03372837",
        n: 38,
        description: "Japanese single-arm phase 3 study (NCT03372837 / NCT04354402) efficacy and safety set: 38 ASCT-ineligible patients with relapsed DLBCL receiving bendamustine plus rituximab",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const rules: Partial<PoolRules> = {
  applicability(r) {
    const out: Record<string, string> = {};
    if (r.id.startsWith("35229141-") && r.endpointType !== "safety") {
      out.subgroup = "Post hoc exploratory Asian subset analysis of PROfound (Japan, South Korea and Taiwan).";
      if (r.analysis === "post-hoc") {
        out.analysis = "Post hoc exploratory analysis without alpha control or formal power.";
      }
      if (r.id.includes("-hr-") && r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
        out.imprecise = "Wide 95% confidence interval crosses no effect.";
      }
    }
    return out;
  },
  kind(r, c) {
    if (r.endpointType === "safety" || c.endpoint === "adverse-event" || c.endpoint === "treatment-discontinuation" || c.endpoint === "cardiac-event") {
      return "safety";
    }
    if (c.design.comparatorKind === "observation") return "prognosis";
    if (c.design.comparatorKind === "none" || descriptiveAnalysis(r)) return "rate";
    return "effect";
  },
  inference(r, c) {
    if (r.id === "35226112-hfs-incidence") return "observational-rate";
    if (c.design.comparatorKind === "observation") return "prognostic-association";
    if (r.endpointType === "safety") return "rate-description";
    if (c.design.comparatorKind === "none") return "single-arm";
    return r.subgroup ? "randomized-subgroup" : "randomized-comparison";
  },
  uncontrolled: {
    when(_r, c) {
      return c.design.comparatorKind === "none" || c.design.comparatorKind === "observation";
    },
    note: "No concurrent randomised control group supports a causal treatment effect.",
  },
};

export const pool631 = definePool({
  pool: 631,
  results: batch,
  designs,
  limits,
  additions,
  rules,
  readings: [
    // 35226112 — Abuhelwa et al. (NCT00699374 sorafenib HFS)
    [
      "35226112-hfs-incidence",
      "hccSorafenib",
      "adverse-event",
      "hccSingleArm",
      "In the Abuhelwa secondary analysis of advanced hepatocellular carcinoma patients treated with sorafenib in NCT00699374, grade 3 or higher hand-foot syndrome occurred in 116 of 542 patients (21%) over a median follow-up of 22 months (95% CI 21 to 24), with 78% of events occurring within the first 30 days.",
    ],
    [
      "35226112-hfs-risk-groups",
      "hccHfsScore",
      "adverse-event",
      "hccRiskScore",
      "In the Abuhelwa secondary analysis of 542 sorafenib-treated advanced hepatocellular carcinoma patients in NCT00699374, the estimated 365-day probability of grade 3 or higher hand-foot syndrome was 40% (95% CI 28% to 50%) in the high-risk score group (score 3 or more), 27% (95% CI 19% to 33%) in the intermediate-risk group (score 2) and 14% (95% CI 9% to 18%) in the low-risk group (score 0 to 1).",
    ],
    [
      "35226112-hr-bili-10-20",
      "hccBiliMid",
      "adverse-event",
      "hccPrognostic",
      "In the Abuhelwa multivariable Cox analysis of sorafenib-treated advanced hepatocellular carcinoma in NCT00699374, baseline bilirubin of 10 to under 20 umol/L versus 20 umol/L or higher was associated with higher risk of grade 3 or higher hand-foot syndrome (HR 2.16, 95% CI 1.27 to 3.68).",
    ],
    [
      "35226112-hr-bili-lt10",
      "hccBiliLow",
      "adverse-event",
      "hccPrognostic",
      "In the Abuhelwa multivariable Cox analysis of sorafenib-treated advanced hepatocellular carcinoma in NCT00699374, baseline bilirubin under 10 umol/L versus the highest bilirubin reference group was associated with higher risk of grade 3 or higher hand-foot syndrome (HR 3.12, 95% CI 1.71 to 5.68).",
    ],
    [
      "35226112-hr-hb-ge130",
      "hccHbHigh",
      "adverse-event",
      "hccPrognostic",
      "In the Abuhelwa multivariable Cox analysis of sorafenib-treated advanced hepatocellular carcinoma in NCT00699374, baseline haemoglobin of 130 g/L or higher versus under 130 g/L was associated with higher risk of grade 3 or higher hand-foot syndrome (HR 2.05, 95% CI 1.36 to 3.08; p < 0.001).",
    ],
    [
      "35226112-hr-sex-female",
      "hccFemale",
      "adverse-event",
      "hccPrognostic",
      "In the Abuhelwa multivariable Cox analysis of sorafenib-treated advanced hepatocellular carcinoma in NCT00699374, female versus male sex was associated with higher risk of grade 3 or higher hand-foot syndrome (HR 1.94, 95% CI 1.22 to 3.07; p = 0.005).",
    ],

    // 35229141 — PROfound Asian subset (Matsubara et al.)
    [
      "35229141-rpfs-hr-cohort-a",
      "profoundCohortA",
      "radiographic-progression-free-survival",
      "profoundAsianRpfs",
      "In the PROfound Asian subset Cohort A (59 patients with BRCA1, BRCA2 or ATM-altered mCRPC), the radiographic progression-free survival hazard ratio for olaparib versus abiraterone or enzalutamide was 0.58 (95% CI 0.29 to 1.21, crosses no effect; nominal p = 0.14).",
    ],
    [
      "35229141-rpfs-median-cohort-a",
      "profoundCohortA",
      "radiographic-progression-free-survival",
      "profoundAsianRpfs",
      "In the PROfound Asian subset Cohort A (59 patients with BRCA1, BRCA2 or ATM-altered mCRPC), median radiographic progression-free survival was 7.2 months with olaparib versus 4.5 months with abiraterone or enzalutamide.",
    ],
    [
      "35229141-rpfs-hr-ab",
      "profoundAll",
      "radiographic-progression-free-survival",
      "profoundAsianRpfs",
      "In the overall PROfound Asian subset (Cohorts A + B, 101 patients with HRR-altered mCRPC), the radiographic progression-free survival hazard ratio for olaparib versus abiraterone or enzalutamide was 0.69 (95% CI 0.42 to 1.16, crosses no effect; nominal p = 0.13).",
    ],
    [
      "35229141-rpfs-median-ab",
      "profoundAll",
      "radiographic-progression-free-survival",
      "profoundAsianRpfs",
      "In the overall PROfound Asian subset (Cohorts A + B, 101 patients with HRR-altered mCRPC: 66 olaparib, 35 control), median radiographic progression-free survival was 5.75 months with olaparib versus 3.52 months with abiraterone or enzalutamide.",
    ],
    [
      "35229141-rpfs-hr-brca",
      "profoundCohortA",
      "radiographic-progression-free-survival",
      "profoundAsianRpfs",
      "In PROfound Asian patients with BRCA-altered mCRPC (34 patients: 25 olaparib, 9 control), the radiographic progression-free survival hazard ratio for olaparib versus abiraterone or enzalutamide was 0.17 (95% CI 0.06 to 0.49; nominal p = 0.0003).",
    ],
    [
      "35229141-rpfs-median-brca",
      "profoundCohortA",
      "radiographic-progression-free-survival",
      "profoundAsianRpfs",
      "In PROfound Asian patients with BRCA-altered mCRPC (34 patients: 25 olaparib, 9 control), median radiographic progression-free survival was 9.33 months with olaparib versus 3.48 months with abiraterone or enzalutamide.",
    ],
    [
      "35229141-os-hr-cohort-a",
      "profoundCohortA",
      "overall-survival",
      "profoundAsianOs",
      "In the PROfound Asian subset Cohort A (59 patients with BRCA1, BRCA2 or ATM-altered mCRPC), the overall survival hazard ratio for olaparib versus abiraterone or enzalutamide was 0.81 (95% CI 0.40 to 1.74, crosses no effect; nominal p = 0.57).",
    ],
    [
      "35229141-os-median-cohort-a",
      "profoundCohortA",
      "overall-survival",
      "profoundAsianOs",
      "In the PROfound Asian subset Cohort A (59 patients with BRCA1, BRCA2 or ATM-altered mCRPC), median overall survival was 23.4 months with olaparib versus 17.8 months with abiraterone or enzalutamide.",
    ],
    [
      "35229141-os-hr-ab",
      "profoundAll",
      "overall-survival",
      "profoundAsianOs",
      "In the overall PROfound Asian subset (Cohorts A + B, 101 patients with HRR-altered mCRPC), the overall survival hazard ratio for olaparib versus abiraterone or enzalutamide was 0.96 (95% CI 0.56 to 1.70, crosses no effect; nominal p = 0.9).",
    ],
    [
      "35229141-os-median-ab",
      "profoundAll",
      "overall-survival",
      "profoundAsianOs",
      "In the overall PROfound Asian subset (Cohorts A + B, 101 patients with HRR-altered mCRPC: 66 olaparib, 35 control), median overall survival was 18.6 months with olaparib versus 16.2 months with abiraterone or enzalutamide.",
    ],
    [
      "35229141-os-hr-brca",
      "profoundCohortA",
      "overall-survival",
      "profoundAsianOs",
      "In PROfound Asian patients with BRCA-altered mCRPC (34 patients: 25 olaparib, 9 control), the overall survival hazard ratio for olaparib versus abiraterone or enzalutamide was 0.62 (95% CI 0.24 to 1.79, crosses no effect; nominal p = 0.34).",
    ],
    [
      "35229141-os-median-brca",
      "profoundCohortA",
      "overall-survival",
      "profoundAsianOs",
      "In PROfound Asian patients with BRCA-altered mCRPC (34 patients: 25 olaparib, 9 control), median overall survival was 26.8 months with olaparib versus 14.3 months with abiraterone or enzalutamide.",
    ],
    [
      "35229141-orr-cohort-a",
      "profoundCohortA",
      "objective-response",
      "profoundAsianOrr",
      "In evaluable PROfound Asian patients in Cohort A with measurable mCRPC, confirmed objective response occurred in 7 of 19 patients (36.8%) on olaparib versus 0 of 6 (0%) on abiraterone or enzalutamide.",
    ],
    [
      "35229141-orr-ab",
      "profoundAll",
      "objective-response",
      "profoundAsianOrr",
      "In evaluable PROfound Asian patients in Cohorts A + B with measurable mCRPC, confirmed objective response occurred in 8 of 36 patients (22.2%) on olaparib versus 0 of 14 (0%) on abiraterone or enzalutamide.",
    ],
    [
      "35229141-orr-brca",
      "profoundCohortA",
      "objective-response",
      "profoundAsianOrr",
      "In evaluable PROfound Asian patients with BRCA-altered measurable mCRPC, confirmed objective response occurred in 7 of 14 patients (50.0%) on olaparib versus 0 of 4 (0%) on abiraterone or enzalutamide.",
    ],
    [
      "35229141-ae-grade3plus",
      "profoundAll",
      "adverse-event",
      "profoundAsianSafety",
      "In the PROfound Asian safety subset (Cohorts A + B), grade 3 or higher adverse events occurred in 37 of 66 patients (56.1%) receiving olaparib versus 10 of 35 (28.6%) receiving abiraterone or enzalutamide.",
    ],
    [
      "35229141-ae-discontinuation",
      "profoundAll",
      "treatment-discontinuation",
      "profoundAsianSafety",
      "In the PROfound Asian safety subset (Cohorts A + B), adverse events led to treatment discontinuation in 8 of 66 patients (12.1%) receiving olaparib versus 2 of 35 (5.7%) receiving abiraterone or enzalutamide.",
    ],
    [
      "35229141-ae-death",
      "profoundAll",
      "adverse-event",
      "profoundAsianSafety",
      "In the PROfound Asian safety subset (Cohorts A + B), death due to an adverse event occurred in 2 of 66 patients (3.0%) receiving olaparib versus 1 of 35 (2.9%) receiving abiraterone or enzalutamide.",
    ],

    // 35238873 — TROIKA primary analysis (Pivot et al.)
    [
      "35238873-tpcr-local",
      "troika",
      "pathologic-complete-response",
      "troikaPrimary",
      "In the TROIKA per-protocol set of operable ERBB2-positive early breast cancer, locally assessed total pathological complete response was 45.0% (107 of 238; 95% CI 38.5% to 51.5%) with HD201 versus 48.7% (115 of 236; 95% CI 42.2% to 55.3%) with referent trastuzumab, a difference of -3.8% (95% CI -12.8% to 5.4%) within the prespecified equivalence margins.",
    ],
    [
      "35238873-tpcr-local-ratio",
      "troika",
      "pathologic-complete-response",
      "troikaPrimary",
      "In the TROIKA per-protocol set (474 patients) of operable ERBB2-positive early breast cancer, the unadjusted locally assessed total pathological complete response ratio for HD201 versus referent trastuzumab was 0.92 (95% CI 0.76 to 1.12, crosses no effect).",
    ],
    [
      "35238873-tpcr-central",
      "troika",
      "pathologic-complete-response",
      "troikaSecondary",
      "In the TROIKA per-protocol central pathology review of operable ERBB2-positive early breast cancer, centrally assessed total pathological complete response was 49.8% (95% CI 42.7% to 56.8%) with HD201 versus 51.9% (95% CI 45.0% to 58.7%) with referent trastuzumab, a difference of -2.1% (95% CI -11.6% to 7.5%).",
    ],
    [
      "35238873-bpcr-local",
      "troika",
      "pathologic-complete-response",
      "troikaSecondary",
      "In the TROIKA per-protocol set of operable ERBB2-positive early breast cancer, locally assessed breast pathological complete response was 52.9% (126 of 238; 95% CI 46.4% to 59.4%) with HD201 versus 53.8% (127 of 236; 95% CI 47.2% to 60.3%) with referent trastuzumab, a difference of -0.9% (95% CI -10.0% to 8.2%).",
    ],
    [
      "35238873-orr-neoadj",
      "troika",
      "objective-response",
      "troikaSecondary",
      "In the TROIKA per-protocol set of operable ERBB2-positive early breast cancer, overall response at the end of neoadjuvant treatment was 91.2% (217 of 238) with HD201 versus 89.0% (210 of 236) with referent trastuzumab, a difference of 2.2% (95% CI -6.7% to 11.3%).",
    ],
    [
      "35238873-ae-grade3plus",
      "troika",
      "adverse-event",
      "troikaSafety",
      "In the TROIKA safety set across the entire neoadjuvant and adjuvant treatment period, grade 3 or higher treatment-emergent adverse events occurred in 86 of 250 patients (34.4%) on HD201 versus 70 of 252 (27.8%) on referent trastuzumab.",
    ],
    [
      "35238873-ae-serious",
      "troika",
      "adverse-event",
      "troikaSafety",
      "In the TROIKA safety set across the entire treatment period, serious treatment-emergent adverse events occurred in 24 of 250 patients (9.6%) on HD201 versus 17 of 252 (6.7%) on referent trastuzumab.",
    ],
    [
      "35238873-ae-discontinuation",
      "troika",
      "treatment-discontinuation",
      "troikaSafety",
      "In the TROIKA safety set across the entire treatment period, treatment-emergent adverse events led to treatment discontinuation in 16 of 250 patients (6.4%) on HD201 versus 12 of 252 (4.8%) on referent trastuzumab.",
    ],
    [
      "35238873-ae-cardiotoxicity",
      "troika",
      "cardiac-event",
      "troikaSafety",
      "In the TROIKA safety set across the entire treatment period, cardiotoxic effects occurred in 92 of 250 patients (36.8%) on HD201 versus 87 of 252 (34.5%) on referent trastuzumab.",
    ],
    [
      "35238873-ae-lvef-lt50",
      "troika",
      "cardiac-event",
      "troikaSafety",
      "In the TROIKA safety set across the entire treatment period, left ventricular ejection fraction below 50% developed in 9 participants (3.7%) on HD201 versus 3 participants (1.2%) on referent trastuzumab.",
    ],

    // 35244756 — Murayama et al. (BR in Japanese rrDLBCL)
    [
      "35244756-orr",
      "brDlbcl",
      "objective-response",
      "brPrimary",
      "In the Murayama single-arm phase 3 study of transplant-ineligible Japanese patients with relapsed DLBCL receiving bendamustine plus rituximab, the overall response rate was 76.3% (29 of 38; 95% CI 59.8% to 88.6%).",
    ],
    [
      "35244756-cr",
      "brDlbcl",
      "complete-response",
      "brPrimary",
      "In the Murayama single-arm phase 3 study of transplant-ineligible Japanese patients with relapsed DLBCL receiving bendamustine plus rituximab, the complete response rate was 47.4% (18 of 38; 95% CI 31.0% to 64.2%).",
    ],
    [
      "35244756-os",
      "brDlbcl",
      "overall-survival",
      "brSecondaryTte",
      "In the Murayama single-arm phase 3 study of 38 transplant-ineligible Japanese patients with relapsed DLBCL receiving bendamustine plus rituximab, median overall survival was 29.2 months (95% CI 10.0 months to not evaluable) at a median follow-up of 19.5 months (range 1.3 to 31.7).",
    ],
    [
      "35244756-pfs",
      "brDlbcl",
      "progression-free-survival",
      "brSecondaryTte",
      "In the Murayama single-arm phase 3 study of 38 transplant-ineligible Japanese patients with relapsed DLBCL receiving bendamustine plus rituximab, median progression-free survival was 11.9 months (95% CI 5.0 months to not evaluable) at a median follow-up of 7.8 months (range 1.3 to 16.7).",
    ],
    [
      "35244756-ae-grade3plus",
      "brDlbcl",
      "adverse-event",
      "brSafety",
      "In the Murayama single-arm phase 3 study of bendamustine plus rituximab in relapsed DLBCL, grade 3 or higher treatment-emergent adverse events occurred in all 38 of 38 patients (100.0%).",
    ],
    [
      "35244756-ae-serious",
      "brDlbcl",
      "adverse-event",
      "brSafety",
      "In the Murayama single-arm phase 3 study of bendamustine plus rituximab in relapsed DLBCL, serious treatment-emergent adverse events occurred in 13 of 38 patients (34.2%).",
    ],
    [
      "35244756-ae-discontinuation",
      "brDlbcl",
      "treatment-discontinuation",
      "brSafety",
      "In the Murayama single-arm phase 3 study of bendamustine plus rituximab in relapsed DLBCL, treatment-emergent adverse events led to treatment discontinuation in 17 of 38 patients (44.7%).",
    ],
    [
      "35244756-ae-grade5-cmv",
      "brDlbcl",
      "adverse-event",
      "brSafety",
      "In the Murayama single-arm phase 3 study of bendamustine plus rituximab in relapsed DLBCL, 1 of 38 patients (2.6%) died of grade 5 cytomegalovirus enterocolitis during follow-up.",
    ],
  ],
});
