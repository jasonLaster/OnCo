import batch from "../paper-results-fulltext-pool611-2026-12-20.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const prospectPop = {
  cancer: "colorectal",
  primarySite: ["rectum"],
  clinicalStage: ["II", "III"],
  phase: ["neoadjuvant"],
  rectalProspect: ["eligible"],
  performanceStatus: ["0-1", "2"],
} as const;

const astral1Pop = {
  cancer: "aml",
  amlSetting: ["newly-diagnosed"],
  treatmentFitness: ["less-fit", "not-fit"],
} as const;

const keylynkPop = {
  cancer: "prostate",
  prostateDiseaseState: ["mcrpc"],
  priorArpi: ["given"],
  priorTaxane: ["given"],
} as const;

const designs = {
  prospectCompare: {
    slice: "rectal-neoadjuvant",
    population: prospectPop,
    intervention: [{ kind: "strategy", id: "folfox-selective-chemoradiation" }],
    comparator: [{ kind: "strategy", id: "chemoradiation" }],
    comparatorKind: "active",
  },
  prospectFolfox: {
    slice: "rectal-neoadjuvant",
    population: prospectPop,
    intervention: [{ kind: "strategy", id: "folfox-selective-chemoradiation" }],
    comparator: [],
    comparatorKind: "none",
  },
  prospectCrt: {
    slice: "rectal-neoadjuvant",
    population: prospectPop,
    intervention: [{ kind: "strategy", id: "chemoradiation" }],
    comparator: [],
    comparatorKind: "none",
  },
  astral1: {
    slice: "aml-mds-treatment",
    population: astral1Pop,
    intervention: [{ kind: "strategy", id: "guadecitabine" }],
    comparator: [{ kind: "strategy", id: "preselected-conventional-care" }],
    comparatorKind: "active",
  },
  keylynk: {
    slice: "metastatic-prostate",
    population: keylynkPop,
    intervention: ["pembrolizumab", "olaparib"],
    comparator: [{ kind: "strategy", id: "abiraterone-or-enzalutamide" }],
    comparatorKind: "active",
  },
  keylynkBrca: {
    slice: "metastatic-prostate",
    population: { ...keylynkPop, hrrAlteration: ["brca1-brca2-atm"] },
    intervention: ["pembrolizumab", "olaparib"],
    comparator: [{ kind: "strategy", id: "abiraterone-or-enzalutamide" }],
    comparatorKind: "active",
  },
} as const satisfies Record<string, PoolDesign>;

const additions: SliceAdditions = {
  "rectal-neoadjuvant": {
    cohorts: [
      { id: "p611-prospect-pro", trial: "prospect", n: 940, containedIn: "prospect-treated", description: "PROSPECT per-protocol participants who completed baseline and at least one post-baseline PRO-CTCAE survey" },
      { id: "p611-prospect-pro-folfox", trial: "prospect", n: 493, containedIn: "p611-prospect-pro", description: "PROSPECT per-protocol PRO-CTCAE participants assigned to neoadjuvant FOLFOX with selective chemoradiation" },
      { id: "p611-prospect-pro-crt", trial: "prospect", n: 447, containedIn: "p611-prospect-pro", description: "PROSPECT per-protocol PRO-CTCAE participants assigned to neoadjuvant chemoradiation" },
      { id: "p611-prospect-hrql", trial: "prospect", n: 373, containedIn: "prospect-treated", description: "PROSPECT per-protocol participants who completed additional bowel, bladder, sexual function and HRQL instruments" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "aml-mds-treatment": {
    cohorts: [
      { id: "p611-astral1-itt", trial: "astral-1", n: 815, description: "ASTRAL-1 intention-to-treat population with newly diagnosed acute myeloid leukaemia unfit for intensive induction chemotherapy" },
      { id: "p611-astral1-safety", trial: "astral-1", n: 793, containedIn: "p611-astral1-itt", description: "ASTRAL-1 safety population who received at least one dose of study treatment" },
      { id: "p611-astral1-ge4cycles", trial: "astral-1", n: 476, containedIn: "p611-astral1-itt", description: "ASTRAL-1 post hoc subgroup who received four or more cycles of treatment" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-prostate": {
    cohorts: [
      { id: "p611-keylynk010-itt", trial: "keylynk-010", n: 793, description: "KEYLYNK-010 intention-to-treat population with previously treated biomarker-unselected metastatic castration-resistant prostate cancer" },
      { id: "p611-keylynk010-measurable", trial: "keylynk-010", n: 363, containedIn: "p611-keylynk010-itt", description: "KEYLYNK-010 intention-to-treat participants with measurable disease at baseline" },
      { id: "p611-keylynk010-psa", trial: "keylynk-010", n: 748, containedIn: "p611-keylynk010-itt", description: "KEYLYNK-010 participants with available baseline PSA" },
      { id: "p611-keylynk010-hrr", trial: "keylynk-010", n: 197, containedIn: "p611-keylynk010-itt", description: "KEYLYNK-010 exploratory subgroup with homologous recombination repair gene mutations" },
      { id: "p611-keylynk010-brca", trial: "keylynk-010", n: 76, containedIn: "p611-keylynk010-hrr", description: "KEYLYNK-010 exploratory subgroup with BRCA mutations" },
      { id: "p611-keylynk010-safety", trial: "keylynk-010", n: 782, containedIn: "p611-keylynk010-itt", description: "KEYLYNK-010 as-treated safety population who received at least one dose" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
};

const limits = {
  prospectPro: "Open-label secondary analysis in the per-protocol subset of patients who started treatment and completed baseline and post-baseline surveys; Swiss sites were excluded from PRO collection.",
  prospectSingleArm: "Single-arm proportion reported from the open-label per-protocol PRO-CTCAE subset where the article text printed only symptoms reaching the fifteen percent severe threshold in each arm.",
  prospectTreatment: "Per-protocol treatment receipt in the open-label FOLFOX arm rather than a comparative efficacy endpoint.",
  astral1Primary: "Open-label trial conducted before venetoclax plus azacitidine became standard of care; a large share of patients in both arms received fewer than four cycles and the confidence interval crosses no effect.",
  astral1Secondary: "ASTRAL-1 missed both co-primary endpoints (complete remission and overall survival); this secondary endpoint was not formally powered for superiority.",
  astral1PostHoc: "ASTRAL-1 missed both co-primary endpoints. This post hoc subgroup is defined by receiving four or more treatment cycles after randomisation, introducing immortal-time and selection bias.",
  astral1Subgroup: "ASTRAL-1 missed both co-primary endpoints; prospective subgroup analyses had no formal interaction test.",
  astral1Safety: "Open-label safety population counting all treatment-emergent adverse events regardless of causality; no multiplicity adjustment was applied to individual adverse event comparisons.",
  keylynkPrimary: "Open-label trial stopped early for futility at the second interim analysis; the confidence interval crosses no effect and neither dual primary endpoint was met.",
  keylynkSecondary: "KEYLYNK-010 missed both dual primary endpoints and stopped early for futility; secondary endpoints were not formally controlled for multiplicity.",
  keylynkSubgroup: "KEYLYNK-010 missed both dual primary endpoints and stopped early for futility; biomarker subgroups were exploratory without alpha allocation or formal interaction testing.",
  keylynkSafety: "Open-label as-treated safety population; participants in the pembrolizumab plus olaparib arm had a longer median treatment duration and no formal hypothesis testing was performed on safety rates.",
};

// Note: Alliance A221602 (PMID 37284847, supportive care / CINV across highly emetogenic chemotherapy)
// has no matching oncology treatment slice, so its 9 results remain unbound at paper level.
// ASTRAL-1 composite CRc (37276510-crc) and KEYLYNK-010 TFST (37290035-tfst) have no exact endpoint match
// and remain unbound at paper level.
export const pool611 = definePool({
  pool: 611,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    kind: (r) => {
      if (r.endpointType === "safety") return "safety";
      if (r.subgroup || r.analysis === "exploratory" || r.analysis === "post-hoc" || r.analysisSet === "per-protocol" || r.groupBasis === "single-group") {
        return "rate";
      }
      if (r.kind === "relative-effect" || r.analysis === "primary" || r.analysis === "co-primary") {
        return "effect";
      }
      return "rate";
    },
    inference: (r) => {
      if (r.groupBasis === "single-group") return "rate-description";
      if (r.subgroup) return "randomized-subgroup";
      if (r.endpointType === "safety") return "rate-description";
      if (r.analysis === "primary" || r.analysis === "co-primary") return "randomized-comparison";
      return "rate-description";
    },
    uncontrolled: {
      when: (r) => r.groupBasis === "single-group",
      note: "This figure describes one arm alone with no direct comparative estimate in this row.",
    },
  },
  readings: [
    // PROSPECT PROs (PMID 37270691)
    [
      "37270691-neoadj-severe-fatigue",
      "prospectCompare",
      "adverse-event",
      "prospectPro",
      "In PROSPECT (locally advanced rectal cancer suitable for sphincter-sparing surgery), severe patient-reported fatigue (PRO-CTCAE composite score 3) during neoadjuvant treatment occurred in 205 of 492 (41.7%) with FOLFOX and selective chemoradiation versus 87 of 446 (19.5%) with chemoradiation.",
    ],
    [
      "37270691-neoadj-severe-pain",
      "prospectCompare",
      "adverse-event",
      "prospectPro",
      "In PROSPECT (locally advanced rectal cancer), severe patient-reported pain (PRO-CTCAE composite score 3) during neoadjuvant treatment occurred in 109 of 493 (22.1%) with FOLFOX and selective chemoradiation versus 81 of 446 (18.2%) with chemoradiation.",
    ],
    [
      "37270691-neoadj-severe-diarrhea-crt",
      "prospectCrt",
      "adverse-event",
      "prospectSingleArm",
      "In PROSPECT (locally advanced rectal cancer), severe patient-reported diarrhoea (PRO-CTCAE composite score 3) during neoadjuvant chemoradiation occurred in 88 of 447 (19.7%) patients.",
    ],
    [
      "37270691-neoadj-severe-neuropathy-folfox",
      "prospectFolfox",
      "adverse-event",
      "prospectSingleArm",
      "In PROSPECT (locally advanced rectal cancer), severe patient-reported neuropathy (PRO-CTCAE composite score 3) during neoadjuvant FOLFOX occurred in 94 of 492 (19.1%) patients.",
    ],
    [
      "37270691-neoadj-severe-constipation-folfox",
      "prospectFolfox",
      "adverse-event",
      "prospectSingleArm",
      "In PROSPECT (locally advanced rectal cancer), severe patient-reported constipation (PRO-CTCAE composite score 3) during neoadjuvant FOLFOX occurred in 132 of 493 (26.8%) patients.",
    ],
    [
      "37270691-neoadj-severe-appetite-loss-folfox",
      "prospectFolfox",
      "adverse-event",
      "prospectSingleArm",
      "In PROSPECT (locally advanced rectal cancer), severe patient-reported appetite loss (PRO-CTCAE composite score 3) during neoadjuvant FOLFOX occurred in 107 of 492 (21.7%) patients.",
    ],
    [
      "37270691-neoadj-severe-nausea-folfox",
      "prospectFolfox",
      "adverse-event",
      "prospectSingleArm",
      "In PROSPECT (locally advanced rectal cancer), severe patient-reported nausea (PRO-CTCAE composite score 3) during neoadjuvant FOLFOX occurred in 102 of 490 (20.8%) patients.",
    ],
    [
      "37270691-neoadj-pro-ctcae-comparison",
      "prospectCompare",
      "adverse-event",
      "prospectPro",
      "In PROSPECT (locally advanced rectal cancer), during neoadjuvant treatment patients assigned to FOLFOX reported lower rates of diarrhoea whereas patients assigned to chemoradiation reported lower rates of anxiety, appetite loss, constipation, depression, dysphagia, dyspnoea, oedema, fatigue, mucositis, nausea, neuropathy and vomiting (all multiplicity-adjusted P < 0.05).",
    ],
    [
      "37270691-12m-pro-ctcae-fatigue-neuropathy",
      "prospectCompare",
      "adverse-event",
      "prospectPro",
      "In PROSPECT (locally advanced rectal cancer), at 12 months after surgery patient-reported rates of fatigue and neuropathy were lower with neoadjuvant FOLFOX and selective chemoradiation than with chemoradiation (both multiplicity-adjusted P < 0.05).",
    ],
    [
      "37270691-bowel-sexual-hrql",
      "prospectCompare",
      "quality-of-life",
      "prospectPro",
      "In PROSPECT (locally advanced rectal cancer, 373 patients completing additional questionnaires: 200 FOLFOX and 173 chemoradiation), preoperative bowel function and 12-month postoperative male and female sexual function were better with FOLFOX (multiplicity-adjusted P < 0.05), with no significant difference in bladder function or overall quality of life.",
    ],
    [
      "37270691-selective-neoadj-crt",
      "prospectFolfox",
      "treatment-received",
      "prospectTreatment",
      "In PROSPECT (locally advanced rectal cancer), 53 of 585 (9.1%) patients who started neoadjuvant FOLFOX went on to receive neoadjuvant chemoradiation.",
    ],

    // ASTRAL-1 (PMID 37276510)
    [
      "37276510-cr",
      "astral1",
      "complete-response",
      "astral1Primary",
      "In ASTRAL-1 (newly diagnosed acute myeloid leukaemia unfit for intensive chemotherapy), complete remission was 79 of 408 (19%) with guadecitabine versus 71 of 407 (17%) with preselected treatment choice (stratified P = 0.48, two-sided alpha 0.04).",
    ],
    [
      "37276510-os",
      "astral1",
      "overall-survival",
      "astral1Primary",
      "In ASTRAL-1 (newly diagnosed acute myeloid leukaemia unfit for intensive chemotherapy, 815 patients randomised, median follow-up 25.5 months), the overall survival hazard ratio for guadecitabine versus preselected treatment choice was 0.97 (95% CI 0.83 to 1.14; stratified log-rank P = 0.73).",
    ],
    [
      "37276510-os-median",
      "astral1",
      "overall-survival",
      "astral1Primary",
      "In ASTRAL-1 (newly diagnosed acute myeloid leukaemia unfit for intensive chemotherapy), median overall survival was 7.1 months with guadecitabine (408 patients) versus 8.5 months with preselected treatment choice (407 patients).",
    ],
    [
      "37276510-os-12m",
      "astral1",
      "overall-survival",
      "astral1Secondary",
      "In ASTRAL-1 (newly diagnosed acute myeloid leukaemia unfit for intensive chemotherapy), 12-month overall survival was 37% with guadecitabine (408 patients) versus 36% with preselected treatment choice (407 patients).",
    ],
    [
      "37276510-os-24m",
      "astral1",
      "overall-survival",
      "astral1Secondary",
      "In ASTRAL-1 (newly diagnosed acute myeloid leukaemia unfit for intensive chemotherapy), 24-month overall survival was 18% with guadecitabine (408 patients) versus 14% with preselected treatment choice (407 patients).",
    ],
    [
      "37276510-pfs-median",
      "astral1",
      "progression-free-survival",
      "astral1Secondary",
      "In ASTRAL-1 (newly diagnosed acute myeloid leukaemia unfit for intensive chemotherapy), median progression-free survival was 5.3 months (95% CI 4.5 to 5.9; 408 patients) with guadecitabine versus 5.5 months (95% CI 4.9 to 5.9; 407 patients) with preselected treatment choice.",
    ],
    [
      "37276510-os-ge4-cycles",
      "astral1",
      "overall-survival",
      "astral1PostHoc",
      "In ASTRAL-1 (newly diagnosed acute myeloid leukaemia unfit for intensive chemotherapy), in a post hoc subgroup of patients who received at least 4 treatment cycles, the overall survival hazard ratio for guadecitabine versus preselected treatment choice was 0.78 (95% CI 0.64 to 0.96; log-rank P = 0.02).",
    ],
    [
      "37276510-os-subgroups-null",
      "astral1",
      "overall-survival",
      "astral1Subgroup",
      "In ASTRAL-1 (newly diagnosed acute myeloid leukaemia unfit for intensive chemotherapy), no significant overall survival difference was observed between guadecitabine and preselected treatment choice in any prospectively defined subgroup, including each comparator drug.",
    ],
    [
      "37276510-ae-grade3",
      "astral1",
      "adverse-event",
      "astral1Safety",
      "In ASTRAL-1 (newly diagnosed acute myeloid leukaemia unfit for intensive chemotherapy, safety population), grade 3 or higher adverse events regardless of causality occurred in 367 of 401 (92%) patients on guadecitabine versus 343 of 392 (88%) on preselected treatment choice.",
    ],
    [
      "37276510-ae-discontinuation",
      "astral1",
      "treatment-discontinuation",
      "astral1Safety",
      "In ASTRAL-1 (newly diagnosed acute myeloid leukaemia unfit for intensive chemotherapy, safety population), adverse events led to treatment discontinuation in 41 of 401 (10%) patients on guadecitabine versus 26 of 392 (7%) on preselected treatment choice.",
    ],
    [
      "37276510-ae-febrile-neutropenia",
      "astral1",
      "adverse-event",
      "astral1Safety",
      "In ASTRAL-1 (newly diagnosed acute myeloid leukaemia unfit for intensive chemotherapy, safety population), grade 3 or higher febrile neutropenia occurred in 136 of 401 (34%) patients on guadecitabine versus 104 of 392 (27%) on preselected treatment choice (P < 0.05).",
    ],
    [
      "37276510-ae-pneumonia",
      "astral1",
      "adverse-event",
      "astral1Safety",
      "In ASTRAL-1 (newly diagnosed acute myeloid leukaemia unfit for intensive chemotherapy, safety population), grade 3 or higher pneumonia occurred in 118 of 401 (29%) patients on guadecitabine versus 77 of 392 (20%) on preselected treatment choice (P < 0.05).",
    ],
    [
      "37276510-ae-neutropenia",
      "astral1",
      "adverse-event",
      "astral1Safety",
      "In ASTRAL-1 (newly diagnosed acute myeloid leukaemia unfit for intensive chemotherapy, safety population), grade 3 or higher neutropenia occurred in 110 of 401 (27%) patients on guadecitabine versus 81 of 392 (21%) on preselected treatment choice (P < 0.05).",
    ],
    [
      "37276510-ae-death",
      "astral1",
      "adverse-event",
      "astral1Safety",
      "In ASTRAL-1 (newly diagnosed acute myeloid leukaemia unfit for intensive chemotherapy, safety population), death due to adverse events regardless of causality occurred in 115 of 401 (29%) patients on guadecitabine versus 117 of 392 (30%) on preselected treatment choice.",
    ],
    [
      "37276510-early-death-30d",
      "astral1",
      "early-death",
      "astral1Safety",
      "In ASTRAL-1 (newly diagnosed acute myeloid leukaemia unfit for intensive chemotherapy), 30-day all-cause mortality was 11% with guadecitabine versus 10% with preselected treatment choice.",
    ],
    [
      "37276510-early-death-60d",
      "astral1",
      "early-death",
      "astral1Safety",
      "In ASTRAL-1 (newly diagnosed acute myeloid leukaemia unfit for intensive chemotherapy), 60-day all-cause mortality was 21% with guadecitabine versus 17% with preselected treatment choice.",
    ],

    // KEYLYNK-010 (PMID 37290035)
    [
      "37290035-rpfs",
      "keylynk",
      "radiographic-progression-free-survival",
      "keylynkPrimary",
      "In KEYLYNK-010 (previously treated biomarker-unselected metastatic castration-resistant prostate cancer, 793 participants randomised, median follow-up 12.7 months at final rPFS analysis), the radiographic progression-free survival hazard ratio for pembrolizumab plus olaparib versus a next-generation hormonal agent was 1.02 (95% CI 0.82 to 1.25; one-sided P = 0.5544).",
    ],
    [
      "37290035-rpfs-median",
      "keylynk",
      "radiographic-progression-free-survival",
      "keylynkPrimary",
      "In KEYLYNK-010 (previously treated biomarker-unselected metastatic castration-resistant prostate cancer), median radiographic progression-free survival was 4.4 months (95% CI 4.2 to 6.0; 529 participants) with pembrolizumab plus olaparib versus 4.2 months (95% CI 4.0 to 6.1; 264 participants) with a next-generation hormonal agent.",
    ],
    [
      "37290035-rpfs-12m",
      "keylynk",
      "radiographic-progression-free-survival",
      "keylynkPrimary",
      "In KEYLYNK-010 (previously treated biomarker-unselected metastatic castration-resistant prostate cancer), 12-month radiographic progression-free survival was 16.3% (95% CI 11.8 to 21.3; 529 participants) with pembrolizumab plus olaparib versus 21.1% (95% CI 14.1 to 29.1; 264 participants) with a next-generation hormonal agent.",
    ],
    [
      "37290035-os",
      "keylynk",
      "overall-survival",
      "keylynkPrimary",
      "In KEYLYNK-010 (previously treated biomarker-unselected metastatic castration-resistant prostate cancer, 793 participants randomised, median follow-up 18.7 months at final OS analysis), the overall survival hazard ratio for pembrolizumab plus olaparib versus a next-generation hormonal agent was 0.94 (95% CI 0.77 to 1.14; one-sided P = 0.2616).",
    ],
    [
      "37290035-os-median",
      "keylynk",
      "overall-survival",
      "keylynkPrimary",
      "In KEYLYNK-010 (previously treated biomarker-unselected metastatic castration-resistant prostate cancer), median overall survival was 15.8 months (95% CI 14.6 to 17.0; 529 participants) with pembrolizumab plus olaparib versus 14.6 months (95% CI 12.6 to 17.3; 264 participants) with a next-generation hormonal agent.",
    ],
    [
      "37290035-os-12m",
      "keylynk",
      "overall-survival",
      "keylynkPrimary",
      "In KEYLYNK-010 (previously treated biomarker-unselected metastatic castration-resistant prostate cancer), 12-month overall survival was 64.3% (95% CI 59.9 to 68.5; 529 participants) with pembrolizumab plus olaparib versus 59.4% (95% CI 52.9 to 65.4; 264 participants) with a next-generation hormonal agent.",
    ],
    [
      "37290035-orr",
      "keylynk",
      "objective-response",
      "keylynkSecondary",
      "In KEYLYNK-010 (previously treated biomarker-unselected metastatic castration-resistant prostate cancer with measurable disease), objective response rate was 16.8% (95% CI 12.3 to 22.1) with pembrolizumab plus olaparib versus 5.9% (95% CI 2.4 to 11.7) with a next-generation hormonal agent.",
    ],
    [
      "37290035-psa-response",
      "keylynk",
      "psa-response",
      "keylynkSecondary",
      "In KEYLYNK-010 (previously treated biomarker-unselected metastatic castration-resistant prostate cancer with baseline PSA), PSA response was 83 of 501 (16.6%, 95% CI 13.4 to 20.1) with pembrolizumab plus olaparib versus 47 of 247 (19.0%, 95% CI 14.3 to 24.5) with a next-generation hormonal agent.",
    ],
    [
      "37290035-rpfs-hrr",
      "keylynk",
      "radiographic-progression-free-survival",
      "keylynkSubgroup",
      "In KEYLYNK-010 (previously treated metastatic castration-resistant prostate cancer), in the exploratory HRR-mutated subgroup (138 vs 59 participants), the radiographic progression-free survival hazard ratio for pembrolizumab plus olaparib versus a next-generation hormonal agent was 0.69 (95% CI 0.46 to 1.03).",
    ],
    [
      "37290035-os-hrr",
      "keylynk",
      "overall-survival",
      "keylynkSubgroup",
      "In KEYLYNK-010 (previously treated metastatic castration-resistant prostate cancer), in the exploratory HRR-mutated subgroup (138 vs 59 participants), the overall survival hazard ratio for pembrolizumab plus olaparib versus a next-generation hormonal agent was 0.88 (95% CI 0.59 to 1.33).",
    ],
    [
      "37290035-rpfs-brca",
      "keylynkBrca",
      "radiographic-progression-free-survival",
      "keylynkSubgroup",
      "In KEYLYNK-010 (previously treated metastatic castration-resistant prostate cancer), in the exploratory BRCA-mutated subgroup (52 vs 24 participants), the radiographic progression-free survival hazard ratio for pembrolizumab plus olaparib versus a next-generation hormonal agent was 0.40 (95% CI 0.21 to 0.79).",
    ],
    [
      "37290035-os-brca",
      "keylynkBrca",
      "overall-survival",
      "keylynkSubgroup",
      "In KEYLYNK-010 (previously treated metastatic castration-resistant prostate cancer), in the exploratory BRCA-mutated subgroup (52 vs 24 participants), the overall survival hazard ratio for pembrolizumab plus olaparib versus a next-generation hormonal agent was 0.52 (95% CI 0.27 to 0.99).",
    ],
    [
      "37290035-ae-grade3-5",
      "keylynk",
      "adverse-event",
      "keylynkSafety",
      "In KEYLYNK-010 (previously treated metastatic castration-resistant prostate cancer, as-treated population), any-cause grade 3 to 5 adverse events occurred in 301 of 526 (57.2%) participants on pembrolizumab plus olaparib versus 101 of 256 (39.5%) on a next-generation hormonal agent.",
    ],
    [
      "37290035-trae-grade3-5",
      "keylynk",
      "adverse-event",
      "keylynkSafety",
      "In KEYLYNK-010 (previously treated metastatic castration-resistant prostate cancer, as-treated population), grade 3 to 5 treatment-related adverse events occurred in 182 of 526 (34.6%, including 4 deaths) participants on pembrolizumab plus olaparib versus 23 of 256 (9.0%, grade 3 to 4, no deaths) on a next-generation hormonal agent.",
    ],
    [
      "37290035-ae-discontinuation",
      "keylynk",
      "treatment-discontinuation",
      "keylynkSafety",
      "In KEYLYNK-010 (previously treated metastatic castration-resistant prostate cancer, as-treated population), any-cause adverse events led to treatment discontinuation in 80 of 526 (15.2%) participants on pembrolizumab plus olaparib versus 9 of 256 (3.5%) on a next-generation hormonal agent.",
    ],
    [
      "37290035-imae-grade3-5",
      "keylynk",
      "adverse-event",
      "keylynkSafety",
      "In KEYLYNK-010 (previously treated metastatic castration-resistant prostate cancer, as-treated population), grade 3 to 5 immune-mediated adverse events occurred in 27 of 526 (5.1%) participants on pembrolizumab plus olaparib versus 3 of 256 (1.2%) on a next-generation hormonal agent.",
    ],
  ],
});
