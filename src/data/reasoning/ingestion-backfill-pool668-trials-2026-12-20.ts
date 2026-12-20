import batch from "../paper-results-fulltext-pool668-trials-2026-12-20.json";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import { DEFAULT_RULES, definePool, descriptiveAnalysis, type PoolDesign, type PoolReading, type SliceAdditions } from "./ingestion-pool";

const localExcision: InterventionItem = { kind: "procedure", id: "local-excision" };
const tme: InterventionItem = { kind: "procedure", id: "total-mesorectal-excision" };
const trastuzumabDkst: InterventionItem = { kind: "drug", id: "trastuzumab", qualifier: "trastuzumab-dkst" };
const trastuzumabOriginator: InterventionItem = { kind: "drug", id: "trastuzumab", qualifier: "originator" };
const trastuzumabCtp6: InterventionItem = { kind: "drug", id: "trastuzumab", qualifier: "CT-P6" };
const taxaneChoice: InterventionItem = { kind: "strategy", id: "docetaxel-or-paclitaxel" };
const gastrectomy: InterventionItem = { kind: "procedure", id: "gastrectomy" };

const greccarPop: Situation = {
  cancer: "colorectal",
  primarySite: ["rectum"],
  clinicalStage: ["I", "II", "III"],
  phase: ["post-neoadjuvant"],
  rectalStageIIIPreop: ["long-course-crt"],
};

const heritagePop: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["her2-positive"],
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
};

const prodigyPop: Situation = {
  cancer: "gastric",
  phase: ["neoadjuvant"],
  resectability: ["resectable"],
  performanceStatus: ["0-1"],
};

const ctp6Pop: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["her2-positive"],
  clinicalStage: ["I", "II", "III"],
  phase: ["neoadjuvant"],
};

const designs = {
  greccar: {
    slice: "rectal-neoadjuvant",
    population: greccarPop,
    intervention: [localExcision],
    comparator: [tme],
    comparatorKind: "active",
  },
  heritageCombo: {
    slice: "metastatic-her2",
    population: heritagePop,
    intervention: [trastuzumabDkst, taxaneChoice],
    comparator: [trastuzumabOriginator, taxaneChoice],
    comparatorKind: "active",
  },
  heritageMono: {
    slice: "metastatic-her2",
    population: heritagePop,
    intervention: [trastuzumabDkst],
    comparator: [trastuzumabOriginator],
    comparatorKind: "active",
  },
  prodigyPeriop: {
    slice: "gastric-gej-treatment",
    population: prodigyPop,
    intervention: ["docetaxel", "oxaliplatin", "tegafur-gimeracil-oteracil", gastrectomy],
    comparator: [gastrectomy, "tegafur-gimeracil-oteracil"],
    comparatorKind: "active",
  },
  prodigyNeoadj: {
    slice: "gastric-gej-treatment",
    population: prodigyPop,
    intervention: ["docetaxel", "oxaliplatin", "tegafur-gimeracil-oteracil"],
    comparator: [],
    comparatorKind: "none",
  },
  ctp6: {
    slice: "her2-residual",
    population: ctp6Pop,
    intervention: [trastuzumabCtp6, "docetaxel", "fluorouracil", "epirubicin", "cyclophosphamide"],
    comparator: [trastuzumabOriginator, "docetaxel", "fluorouracil", "epirubicin", "cyclophosphamide"],
    comparatorKind: "active",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  greccarEarly: "GRECCAR2 did not meet its primary composite endpoint. This post-hoc as-treated analysis grouped patients by surgery received rather than randomisation across three surgical groups without multiplicity adjustment.",
  greccarLate: "GRECCAR2 did not meet its primary composite endpoint. This post-hoc as-treated analysis grouped patients by surgery received and excluded patients who underwent completion total mesorectal excision from the local excision group.",
  greccarComp: "GRECCAR2 did not meet its primary composite endpoint. This post-hoc analysis restricted the denominator to patients who experienced surgical complications and grouped patients by surgery received.",
  heritageSecondary: "HERITAGE was powered to test equivalence on short-term objective response rather than long-term survival; secondary efficacy analyses were not statistically powered and the confidence interval for overall survival crosses no effect.",
  heritageSafety: "Monotherapy safety results describe patients who had at least stable disease after combination therapy and entered the antibody monotherapy phase; overall safety analyses were descriptive.",
  prodigyPrimary: "PRODIGY was open-label, enrolled patients in South Korea only, excluded randomised patients who withdrew consent or were ineligible from the full analysis set, and was analysed after fewer progression events than originally planned.",
  prodigySensitivity: "PRODIGY was open-label and enrolled patients in South Korea only; sensitivity analyses were secondary without separate alpha control.",
  prodigyOs: "PRODIGY was not powered for overall survival, survival data remained immature with low observed power, and the confidence interval crosses no effect.",
  prodigySingle: "This PRODIGY result describes the neoadjuvant DOS arm without a concurrent neoadjuvant comparator and comes from an open-label trial in South Korea.",
  prodigySafety: "Adjuvant safety analyses in PRODIGY included only patients who underwent curative resection and started adjuvant S-1 in an open-label trial.",
  ctp6Secondary: "The CT-P6 trial was powered for pathological complete response rather than time-to-event survival endpoints, medians were not reached, and the hazard ratio confidence intervals cross no effect.",
  ctp6Safety: "Safety analyses were descriptive comparisons between biosimilar CT-P6 and reference trastuzumab without formal hypothesis testing.",
} as const;

const additions = {
  "rectal-neoadjuvant": {
    cohorts: [
      {
        id: "p668-greccar2-early",
        trial: "greccar-2",
        description: "GRECCAR2 good clinical responders after neoadjuvant chemoradiotherapy for low rectal cancer grouped by surgery received for early morbidity (local excision, primary TME, or completion TME).",
      },
      {
        id: "p668-greccar2-late",
        n: 142,
        trial: "greccar-2",
        description: "GRECCAR2 patients analysed for late morbidity at two years (local excision alone, primary TME, or completion TME).",
      },
      {
        id: "p668-greccar2-complications",
        trial: "greccar-2",
        description: "GRECCAR2 patients with surgical complications analysed for treatment required during overall follow-up.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-her2": {
    cohorts: [
      {
        id: "p668-heritage-itt",
        n: 458,
        trial: "heritage",
        description: "HERITAGE intention-to-treat population with first-line HER2-positive metastatic breast cancer randomised to trastuzumab-dkst or reference trastuzumab plus taxane.",
      },
      {
        id: "p668-heritage-safety",
        n: 493,
        trial: "heritage",
        description: "HERITAGE overall safety population comprising all patients who received at least one dose of study drug.",
      },
      {
        id: "p668-heritage-mono-safety",
        n: 343,
        trial: "heritage",
        containedIn: "p668-heritage-safety",
        description: "HERITAGE safety population who continued into the antibody monotherapy phase after combination taxane therapy.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "gastric-gej-treatment": {
    cohorts: [
      {
        id: "p668-prodigy-itt",
        n: 530,
        trial: "prodigy",
        description: "PRODIGY intention-to-treat population with resectable locally advanced gastric or gastro-oesophageal junction adenocarcinoma.",
      },
      {
        id: "p668-prodigy-fas",
        n: 484,
        trial: "prodigy",
        containedIn: "p668-prodigy-itt",
        description: "PRODIGY full analysis set comprising eligible treated patients in the neoadjuvant DOS plus surgery and adjuvant S-1 arm or upfront surgery plus adjuvant S-1 arm.",
      },
      {
        id: "p668-prodigy-neoadj-safety",
        n: 238,
        trial: "prodigy",
        containedIn: "p668-prodigy-fas",
        description: "PRODIGY neoadjuvant chemotherapy safety population in the CSC arm who received at least one dose of DOS.",
      },
      {
        id: "p668-prodigy-surgery",
        n: 468,
        trial: "prodigy",
        containedIn: "p668-prodigy-fas",
        description: "PRODIGY patients who underwent surgery in either arm (222 CSC, 246 SC).",
      },
      {
        id: "p668-prodigy-adjuvant",
        n: 391,
        trial: "prodigy",
        containedIn: "p668-prodigy-surgery",
        description: "PRODIGY patients who underwent R0 resection and started adjuvant S-1 chemotherapy (204 CSC, 187 SC).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "her2-residual": {
    cohorts: [
      {
        id: "p668-ctp6-itt",
        trial: "ct-p6-early-breast",
        description: "CT-P6 3.2 intention-to-treat population with newly diagnosed clinical stage I to IIIa HER2-positive early breast cancer treated with neoadjuvant and adjuvant CT-P6 or reference trastuzumab.",
      },
      {
        id: "p668-ctp6-safety",
        n: 549,
        trial: "ct-p6-early-breast",
        description: "CT-P6 3.2 safety population comprising patients who received at least one dose of CT-P6 (n = 271) or reference trastuzumab (n = 278).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const readings: PoolReading<keyof typeof designs, keyof typeof limits>[] = [
  // GRECCAR2 (34097005)
  [
    "34097005-early-surgical-morbidity",
    "greccar",
    "adverse-event",
    "greccarEarly",
    "In the post-hoc as-treated analysis of GRECCAR2 in downstaged low rectal cancer after chemoradiotherapy, early surgical morbidity occurred in 16 of 81 patients (20%) after local excision, 22 of 61 (36%) after total mesorectal excision, and 12 of 28 (43%) after completion total mesorectal excision (P = 0.025).",
  ],
  [
    "34097005-early-medical-morbidity",
    "greccar",
    "adverse-event",
    "greccarEarly",
    "In the post-hoc as-treated analysis of GRECCAR2 in downstaged low rectal cancer after chemoradiotherapy, early medical morbidity occurred in 8 of 81 patients (10%) after local excision, 11 of 61 (18%) after total mesorectal excision, and 6 of 28 (21%) after completion total mesorectal excision (P = 0.217).",
  ],
  [
    "34097005-surgical-mortality",
    "greccar",
    "early-death",
    "greccarEarly",
    "In the post-hoc as-treated analysis of GRECCAR2 in downstaged low rectal cancer after chemoradiotherapy, no deaths due to neoadjuvant chemoradiotherapy or surgery occurred after local excision (0 of 81 patients) or total mesorectal excision (0 of 89 patients).",
  ],
  [
    "34097005-late-surgical-morbidity",
    "greccar",
    "adverse-event",
    "greccarLate",
    "In the post-hoc as-treated analysis of GRECCAR2 in downstaged low rectal cancer, late surgical morbidity occurred in 2 of 53 patients (4%) after local excision alone, 20 of 61 (33%) after total mesorectal excision, and 16 of 28 (57%) after completion total mesorectal excision (P < 0.001).",
  ],
  [
    "34097005-late-medical-morbidity",
    "greccar",
    "adverse-event",
    "greccarLate",
    "In the post-hoc as-treated analysis of GRECCAR2 in downstaged low rectal cancer, late medical morbidity occurred in 0 of 53 patients after local excision alone, 4 of 61 (7%) after total mesorectal excision, and 2 of 28 (7%) after completion total mesorectal excision (P = 0.154).",
  ],
  [
    "34097005-early-grade3-5",
    "greccar",
    "adverse-event",
    "greccarEarly",
    "In the post-hoc as-treated analysis of GRECCAR2 in downstaged low rectal cancer, overall grade 3 to 5 morbidity at 1 month was 6% after local excision, 15% after total mesorectal excision, and 18% after completion total mesorectal excision (P = 0.218).",
  ],
  [
    "34097005-late-grade3-5",
    "greccar",
    "adverse-event",
    "greccarLate",
    "In the post-hoc as-treated analysis of GRECCAR2 in downstaged low rectal cancer, overall grade 3 to 5 morbidity at 2 years was 4% after local excision alone, 28% after total mesorectal excision, and 43% after completion total mesorectal excision (P < 0.001).",
  ],
  [
    "34097005-major-surgery-complications",
    "greccar",
    "adverse-event",
    "greccarComp",
    "In the post-hoc as-treated analysis of GRECCAR2 among patients with surgical complications, major surgery was required in 1 of 18 patients (6%) after local excision, 15 of 42 (36%) after total mesorectal excision, and 13 of 28 (46%) after completion total mesorectal excision (P = 0.014).",
  ],

  // HERITAGE (34125340)
  [
    "34125340-os-median",
    "heritageCombo",
    "overall-survival",
    "heritageSecondary",
    "In the HERITAGE intention-to-treat population (n = 458) with first-line HER2-positive metastatic breast cancer at median follow-up of 32.6 months, median overall survival was 35.0 months with trastuzumab-dkst plus taxane (n = 230) and 30.2 months with reference trastuzumab plus taxane (n = 228; log-rank P = 0.427).",
  ],
  [
    "34125340-os-adjusted-hr",
    "heritageCombo",
    "overall-survival",
    "heritageSecondary",
    "In the HERITAGE intention-to-treat population (n = 458) with first-line HER2-positive metastatic breast cancer, the multivariable-adjusted hazard ratio for overall survival with trastuzumab-dkst versus reference trastuzumab was 0.85 (95% CI 0.653 to 1.116; P = 0.248).",
  ],
  [
    "34125340-pfs-median",
    "heritageCombo",
    "progression-free-survival",
    "heritageSecondary",
    "In the HERITAGE intention-to-treat population (n = 458) with first-line HER2-positive metastatic breast cancer, median progression-free survival was 11.1 months in both the trastuzumab-dkst and reference trastuzumab groups (log-rank P = 0.864).",
  ],
  [
    "34125340-mono-grade3-teae",
    "heritageMono",
    "adverse-event",
    "heritageSafety",
    "In the HERITAGE antibody monotherapy safety population with HER2-positive metastatic breast cancer, grade 3 or higher treatment-emergent adverse events occurred in 23 of 179 patients (12.8%) with trastuzumab-dkst and 31 of 164 (18.9%) with reference trastuzumab.",
  ],
  [
    "34125340-mono-sae",
    "heritageMono",
    "adverse-event",
    "heritageSafety",
    "In the HERITAGE antibody monotherapy safety population with HER2-positive metastatic breast cancer, serious adverse events occurred in 10 of 179 patients (5.6%) with trastuzumab-dkst and 10 of 164 (6.1%) with reference trastuzumab.",
  ],
  [
    "34125340-mono-discont-teae",
    "heritageMono",
    "treatment-discontinuation",
    "heritageSafety",
    "In the HERITAGE antibody monotherapy safety population with HER2-positive metastatic breast cancer, treatment discontinuation due to treatment-emergent adverse events occurred in 7 of 179 patients (3.9%) with trastuzumab-dkst and 12 of 164 (7.3%) with reference trastuzumab.",
  ],
  [
    "34125340-lvef-below-50",
    "heritageCombo",
    "cardiac-event",
    "heritageSafety",
    "In the HERITAGE overall safety population with HER2-positive metastatic breast cancer, a post-baseline left ventricular ejection fraction below 50% was observed in 11 patients (4.5%) receiving trastuzumab-dkst and 8 patients (3.3%) receiving reference trastuzumab.",
  ],

  // PRODIGY (34133211)
  [
    "34133211-pfs-hr-fas",
    "prodigyPeriop",
    "progression-free-survival",
    "prodigyPrimary",
    "In the PRODIGY full analysis set (n = 484) with resectable locally advanced gastric or gastro-oesophageal junction adenocarcinoma, neoadjuvant DOS plus surgery and adjuvant S-1 improved progression-free survival versus upfront surgery and adjuvant S-1 (adjusted HR 0.70, 95% CI 0.52 to 0.95; stratified log-rank P = 0.023).",
  ],
  [
    "34133211-pfs-3y-fas",
    "prodigyPeriop",
    "progression-free-survival",
    "prodigyPrimary",
    "In the PRODIGY full analysis set (n = 484) with resectable locally advanced gastric cancer, three-year progression-free survival was 66.3% (95% CI 59.6 to 72.1) with neoadjuvant DOS plus surgery and adjuvant S-1 (n = 238) versus 60.2% (95% CI 53.6 to 66.3) with upfront surgery and adjuvant S-1 (n = 246).",
  ],
  [
    "34133211-pfs-hr-itt",
    "prodigyPeriop",
    "progression-free-survival",
    "prodigySensitivity",
    "In the PRODIGY intention-to-treat sensitivity analysis (n = 530) for resectable locally advanced gastric cancer, the hazard ratio for progression-free survival with neoadjuvant DOS plus surgery and adjuvant S-1 versus upfront surgery and adjuvant S-1 was 0.69 (95% CI 0.51 to 0.93; P = 0.016).",
  ],
  [
    "34133211-pfs-hr-landmark-6m",
    "prodigyPeriop",
    "progression-free-survival",
    "prodigySensitivity",
    "In the PRODIGY 6-month landmark sensitivity analysis (n = 484) for resectable locally advanced gastric cancer, the hazard ratio for progression-free survival with neoadjuvant DOS plus surgery and adjuvant S-1 versus upfront surgery and adjuvant S-1 was 0.74 (95% CI 0.54 to 1.00; P = 0.043).",
  ],
  [
    "34133211-os-hr-fas",
    "prodigyPeriop",
    "overall-survival",
    "prodigyOs",
    "In the PRODIGY full analysis set (n = 484) with resectable locally advanced gastric cancer, the hazard ratio for overall survival with neoadjuvant DOS plus surgery and adjuvant S-1 versus upfront surgery and adjuvant S-1 was 0.84 (95% CI 0.60 to 1.19; P = 0.338).",
  ],
  [
    "34133211-os-3y-fas",
    "prodigyPeriop",
    "overall-survival",
    "prodigyOs",
    "In the PRODIGY full analysis set (n = 484) with resectable locally advanced gastric cancer, three-year overall survival was 74.2% (95% CI 67.7 to 79.6) with neoadjuvant DOS plus surgery and adjuvant S-1 versus 73.4% (95% CI 67.0 to 78.7) with upfront surgery and adjuvant S-1.",
  ],
  [
    "34133211-pcr-csc",
    "prodigyNeoadj",
    "pathologic-complete-response",
    "prodigySingle",
    "In PRODIGY patients with resectable locally advanced gastric cancer who underwent surgery after neoadjuvant DOS, pathologic complete response occurred in 23 of 222 patients (10.4%).",
  ],
  [
    "34133211-neoadj-grade3-neutropenia",
    "prodigyNeoadj",
    "adverse-event",
    "prodigySingle",
    "In the PRODIGY neoadjuvant DOS safety population with resectable locally advanced gastric cancer, grade 3 or higher treatment-emergent neutropenia occurred in 30 of 238 patients (12.6%).",
  ],
  [
    "34133211-neoadj-febrile-neutropenia",
    "prodigyNeoadj",
    "adverse-event",
    "prodigySingle",
    "In the PRODIGY neoadjuvant DOS safety population with resectable locally advanced gastric cancer, grade 3 or higher febrile neutropenia occurred in 22 of 238 patients (9.2%).",
  ],
  [
    "34133211-neoadj-grade5-ae",
    "prodigyNeoadj",
    "adverse-event",
    "prodigySingle",
    "In the PRODIGY neoadjuvant DOS safety population (n = 238) with resectable locally advanced gastric cancer, two grade 5 adverse events (febrile neutropenia and dyspnea) occurred during neoadjuvant treatment.",
  ],
  [
    "34133211-neoadj-discont-ae",
    "prodigyNeoadj",
    "treatment-discontinuation",
    "prodigySingle",
    "In the PRODIGY neoadjuvant DOS safety population with resectable locally advanced gastric cancer, 13 of 238 patients (5.5%) did not complete neoadjuvant therapy because of adverse events.",
  ],
  [
    "34133211-adj-s1-discont-ae",
    "prodigyPeriop",
    "treatment-discontinuation",
    "prodigySafety",
    "In PRODIGY patients who started adjuvant S-1 after resection of locally advanced gastric cancer, non-completion of adjuvant S-1 due to adverse events occurred in 11 of 204 patients (5.4%) in the neoadjuvant DOS arm and 12 of 187 (6.4%) in the upfront surgery arm.",
  ],
  [
    "34133211-adj-s1-grade3-neutropenia",
    "prodigyPeriop",
    "adverse-event",
    "prodigySafety",
    "In PRODIGY patients who started adjuvant S-1 after resection of locally advanced gastric cancer, grade 3 or higher neutropenia occurred in 13 of 204 patients (6.4%) in the neoadjuvant DOS arm and 10 of 187 (5.3%) in the upfront surgery arm.",
  ],

  // CT-P6 3.2 (34148205)
  [
    "34148205-dfs-hr",
    "ctp6",
    "disease-free-survival",
    "ctp6Secondary",
    "In the CT-P6 trial intention-to-treat population with HER2-positive early breast cancer, the adjusted hazard ratio for disease-free survival with CT-P6 versus reference trastuzumab was 1.23 (95% CI 0.78 to 1.93).",
  ],
  [
    "34148205-dfs-3y",
    "ctp6",
    "disease-free-survival",
    "ctp6Secondary",
    "In the CT-P6 trial intention-to-treat population with HER2-positive early breast cancer, the 3-year disease-free survival rate was 0.83 (95% CI 0.77 to 0.87) with CT-P6 and 0.83 (95% CI 0.76 to 0.88) with reference trastuzumab.",
  ],
  [
    "34148205-pfs-hr",
    "ctp6",
    "progression-free-survival",
    "ctp6Secondary",
    "In the CT-P6 trial intention-to-treat population with HER2-positive early breast cancer, the adjusted hazard ratio for progression-free survival with CT-P6 versus reference trastuzumab was 1.31 (95% CI 0.86 to 2.01).",
  ],
  [
    "34148205-pfs-3y",
    "ctp6",
    "progression-free-survival",
    "ctp6Secondary",
    "In the CT-P6 trial intention-to-treat population with HER2-positive early breast cancer, the 3-year progression-free survival rate was 0.81 (95% CI 0.76 to 0.85) with CT-P6 and 0.87 (95% CI 0.82 to 0.90) with reference trastuzumab.",
  ],
  [
    "34148205-os-hr",
    "ctp6",
    "overall-survival",
    "ctp6Secondary",
    "In the CT-P6 trial intention-to-treat population with HER2-positive early breast cancer, the adjusted hazard ratio for overall survival with CT-P6 versus reference trastuzumab was 1.10 (95% CI 0.57 to 2.13).",
  ],
  [
    "34148205-os-3y",
    "ctp6",
    "overall-survival",
    "ctp6Secondary",
    "In the CT-P6 trial intention-to-treat population with HER2-positive early breast cancer, the 3-year overall survival rate was 0.93 (95% CI 0.90 to 0.96) with CT-P6 and 0.94 (95% CI 0.90 to 0.96) with reference trastuzumab.",
  ],
  [
    "34148205-overall-tesae",
    "ctp6",
    "adverse-event",
    "ctp6Safety",
    "In the CT-P6 trial safety population with HER2-positive early breast cancer, treatment-emergent serious adverse events during the overall study occurred in 21 of 271 patients (7.7%) with CT-P6 and 35 of 278 (12.6%) with reference trastuzumab.",
  ],
  [
    "34148205-overall-related-tesae",
    "ctp6",
    "adverse-event",
    "ctp6Safety",
    "In the CT-P6 trial safety population with HER2-positive early breast cancer, study drug-related serious adverse events during the overall study occurred in 6 of 271 patients (2.2%) with CT-P6 and 9 of 278 (3.2%) with reference trastuzumab.",
  ],
  [
    "34148205-overall-cardiac-disorders",
    "ctp6",
    "cardiac-event",
    "ctp6Safety",
    "In the CT-P6 trial safety population with HER2-positive early breast cancer, cardiac disorders during the overall study occurred in 32 of 271 patients (11.8%) with CT-P6 and 39 of 278 (14.0%) with reference trastuzumab.",
  ],
  [
    "34148205-overall-related-cardiac",
    "ctp6",
    "cardiac-event",
    "ctp6Safety",
    "In the CT-P6 trial safety population with HER2-positive early breast cancer, study drug-related cardiac disorders during the overall study occurred in 22 of 271 patients (8.1%) with CT-P6 and 24 of 278 (8.6%) with reference trastuzumab.",
  ],
  [
    "34148205-overall-significant-lvef",
    "ctp6",
    "cardiac-event",
    "ctp6Safety",
    "In the CT-P6 trial safety population with HER2-positive early breast cancer, significant left ventricular ejection fraction decrease occurred in 9 of 271 patients (3.3%) with CT-P6 and 7 of 278 (2.5%) with reference trastuzumab.",
  ],
  [
    "34148205-followup-cardiac-disorders",
    "ctp6",
    "cardiac-event",
    "ctp6Safety",
    "In the CT-P6 trial safety population with HER2-positive early breast cancer, cardiac disorders during the post-treatment follow-up period occurred in 3 of 271 patients (1.1%) with CT-P6 and 3 of 278 (1.1%) with reference trastuzumab.",
  ],
  [
    "34148205-overall-fatal-teae",
    "ctp6",
    "adverse-event",
    "ctp6Safety",
    "In the CT-P6 trial safety population with HER2-positive early breast cancer, deaths related to treatment-emergent adverse events during the overall study occurred in two of 271 patients with CT-P6 and two of 278 patients with reference trastuzumab.",
  ],
];

export const pool668 = definePool({
  pool: 668,
  results: batch,
  designs,
  limits,
  additions,
  readings,
  rules: {
    ...DEFAULT_RULES,
    kind: r => r.endpointType === "safety" ? "safety" : descriptiveAnalysis(r) || r.groupBasis === "single-group" ? "rate" : "effect",
    inference: r => r.groupBasis === "received-treatment" ? "observational-comparison" : r.endpointType === "safety" || r.groupBasis === "single-group" ? "rate-description" : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
    uncontrolled: {
      when: r => r.groupBasis === "single-group",
      note: "This result comes from a single-group summary without a concurrent comparator arm.",
    },
  },
});
