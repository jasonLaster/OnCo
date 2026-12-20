import batch from "../paper-results-fulltext-pool639-oncology-2026-12-20.json";
import { definePool, type PoolDesign } from "./ingestion-pool";

const designs = {
  poloRef: {
    slice: "pancreatic-first",
    population: { cancer: "pancreatic", phase: ["metastatic-first-line"], germlineBrca: ["pathogenic-variant"], resectability: ["metastatic"] },
    intervention: [{ kind: "observation", id: "polo-baseline-post-platinum" }],
    comparator: [{ kind: "observation", id: "treatment-naive-mpc-reference" }],
    comparatorKind: "observation",
  },
  poloNorm: {
    slice: "pancreatic-first",
    population: { cancer: "pancreatic", phase: ["metastatic-first-line"], germlineBrca: ["pathogenic-variant"], resectability: ["metastatic"] },
    intervention: [{ kind: "observation", id: "polo-baseline-post-platinum" }],
    comparator: [{ kind: "observation", id: "european-general-population-norm" }],
    comparatorKind: "observation",
  },
  kosima: {
    slice: "breast-radiotherapy",
    population: { cancer: "breast-cancer", phase: ["adjuvant-after-primary-surgery"], breastProcedure: ["conservation"], breastRtField: ["whole-breast"] },
    intervention: [{ kind: "radiotherapy", id: "postoperative-breast-radiotherapy", qualifier: "40.05 Gy in 15 fractions (IMRT)" }],
    comparator: [{ kind: "radiotherapy", id: "postoperative-breast-radiotherapy", qualifier: "50 Gy in 25 fractions (IMRT)" }],
    comparatorKind: "active",
  },
  fire3All: {
    slice: "metastatic-colorectal",
    population: { cancer: "colorectal", phase: ["metastatic-first-line"], rasStatus: ["wild-type"] },
    intervention: ["folfiri", "cetuximab"],
    comparator: ["folfiri", "bevacizumab"],
    comparatorKind: "active",
  },
  fire3Left: {
    slice: "metastatic-colorectal",
    population: { cancer: "colorectal", phase: ["metastatic-first-line"], primarySide: ["left"], rasStatus: ["wild-type"] },
    intervention: ["folfiri", "cetuximab"],
    comparator: ["folfiri", "bevacizumab"],
    comparatorKind: "active",
  },
  fire3Right: {
    slice: "metastatic-colorectal",
    population: { cancer: "colorectal", phase: ["metastatic-first-line"], primarySide: ["right"], rasStatus: ["wild-type"] },
    intervention: ["folfiri", "cetuximab"],
    comparator: ["folfiri", "bevacizumab"],
    comparatorKind: "active",
  },
  fire3Age: {
    slice: "metastatic-colorectal",
    population: { cancer: "colorectal", phase: ["metastatic-first-line"], rasStatus: ["wild-type"] },
    intervention: [{ kind: "observation", id: "age-65-or-older" }],
    comparator: [{ kind: "observation", id: "age-under-65" }],
    comparatorKind: "observation",
  },
  calgbMarital: {
    slice: "colon-adjuvant",
    population: { cancer: "colorectal", clinicalStage: ["III"], phase: ["adjuvant-after-primary-surgery"], primarySite: ["colon"] },
    intervention: [{ kind: "observation", id: "divorced-separated-widowed" }],
    comparator: [{ kind: "observation", id: "married" }],
    comparatorKind: "observation",
  },
  calgbNeverMarried: {
    slice: "colon-adjuvant",
    population: { cancer: "colorectal", clinicalStage: ["III"], phase: ["adjuvant-after-primary-surgery"], primarySite: ["colon"] },
    intervention: [{ kind: "observation", id: "never-married" }],
    comparator: [{ kind: "observation", id: "married" }],
    comparatorKind: "observation",
  },
  calgbOtherFamily: {
    slice: "colon-adjuvant",
    population: { cancer: "colorectal", clinicalStage: ["III"], phase: ["adjuvant-after-primary-surgery"], primarySite: ["colon"] },
    intervention: [{ kind: "observation", id: "living-with-other-family" }],
    comparator: [{ kind: "observation", id: "living-with-spouse-or-partner" }],
    comparatorKind: "observation",
  },
  calgbAlone: {
    slice: "colon-adjuvant",
    population: { cancer: "colorectal", clinicalStage: ["III"], phase: ["adjuvant-after-primary-surgery"], primarySite: ["colon"] },
    intervention: [{ kind: "observation", id: "living-alone" }],
    comparator: [{ kind: "observation", id: "living-with-spouse-or-partner" }],
    comparatorKind: "observation",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  poloCrossStudy: "Cross-study descriptive comparison of pooled POLO baseline scores (before olaparib or placebo) against literature reference values without confidence intervals or hypothesis tests; high baseline scores reflect selection of patients who did not progress on first-line platinum chemotherapy.",
  poloNorm: "Cross-study descriptive comparison of pooled POLO baseline scores against European general population norms without confidence intervals or hypothesis tests.",
  kosimaPrimary: "Single-centre, non-randomised allocation by breast laterality (right-sided hypofractionated, left-sided normofractionated) with unblinded physician assessment, higher 2-year dropout in the hypofractionated arm, and a protocol amendment lowering the telangiectasia threshold from grade III to grade I.",
  kosimaSecondary: "The authors say the survival analyses were unplanned. Treatment depended on which breast was affected. Few events occurred, and the authors did not give a survival start date or confidence intervals.",
  kosimaSafety: "The appendix reports Fisher tests across all grades of each symptom. The P values do not isolate the displayed grade. Treatment depended on which breast was affected. Doctors knew the treatment when grading symptoms, and the researchers made multiple unadjusted comparisons over time.",
  fire3AgeProg: "Retrospective post-hoc prognostic comparison in the RAS wild-type subset of FIRE-3; older patients had more right-sided tumours and lower secondary resection rates, and survival time origin and median follow-up are not stated.",
  fire3Subgroup: "Retrospective post-hoc subgroup analysis of FIRE-3 without multiple-testing adjustment or formal age-by-treatment interaction tests; survival time origin and median follow-up are not stated.",
  fire3SubgroupNull: "Retrospective post-hoc subgroup analysis of FIRE-3 without multiple-testing adjustment or interaction tests; the confidence interval crosses no effect, and survival time origin and median follow-up are not stated.",
  calgbPrognosis: "Observational secondary prognostic analysis pooling both chemotherapy arms of CALGB 89803; marital status and living arrangement were self-reported once at enrolment, and residual confounding cannot be excluded.",
  calgbLivingNull: "Observational secondary prognostic analysis pooling both chemotherapy arms of CALGB 89803; unadjusted log-rank tests were not significant, the confidence interval crosses no effect, and residual confounding cannot be excluded.",
} as const;

export const pool639 = definePool({
  pool: 639,
  results: batch,
  additions: {
    "pancreatic-first": {
      cohorts: [
        { id: "p639-polo-hrqol-baseline", description: "POLO trial patients with germline BRCA-mutated metastatic pancreatic cancer and baseline EORTC QLQ-C30 scores (pooled across arms before maintenance therapy)", containedIn: "panc-polo", trial: "polo", n: 147 },
      ],
      bindings: [], claims: [], defeaters: [],
    },
    "breast-radiotherapy": {
      cohorts: [
        { id: "p639-kosima-enrolled", description: "KOSIMA trial recruited patients aged 60 years or older with pTis-pT3, pN0-pN1a, M0 unilateral breast cancer after breast-conserving surgery", n: 226 },
        { id: "p639-kosima-analysed", description: "KOSIMA trial patients suitable for analysis (100 R-HF, 117 L-NF)", containedIn: "p639-kosima-enrolled", n: 217 },
        { id: "p639-kosima-2y-tox", description: "KOSIMA trial patients evaluable for 2-year primary late toxicity endpoint (82 R-HF, 105 L-NF)", containedIn: "p639-kosima-analysed", n: 187 },
      ],
      bindings: [], claims: [], defeaters: [],
    },
    "metastatic-colorectal": {
      cohorts: [
        { id: "p639-fire3-ras-wt", description: "FIRE-3 final RAS wild-type metastatic colorectal cancer population (199 FOLFIRI + cetuximab, 201 FOLFIRI + bevacizumab)", trial: "crystal-fire3", n: 400 },
        { id: "p639-fire3-ras-wt-lt65", description: "FIRE-3 final RAS wild-type mCRC patients aged <65 years", containedIn: "p639-fire3-ras-wt", trial: "crystal-fire3", n: 201 },
        { id: "p639-fire3-ras-wt-ge65", description: "FIRE-3 final RAS wild-type mCRC patients aged ≥65 years", containedIn: "p639-fire3-ras-wt", trial: "crystal-fire3", n: 199 },
        { id: "p639-fire3-ras-wt-left-lt65", description: "FIRE-3 final RAS wild-type mCRC patients with left-sided primary tumours aged <65 years", containedIn: "p639-fire3-ras-wt-lt65", trial: "crystal-fire3", n: 164 },
        { id: "p639-fire3-ras-wt-right-lt65", description: "FIRE-3 final RAS wild-type mCRC patients with right-sided primary tumours aged <65 years", containedIn: "p639-fire3-ras-wt-lt65", trial: "crystal-fire3", n: 36 },
        { id: "p639-fire3-ras-wt-left-ge65", description: "FIRE-3 final RAS wild-type mCRC patients with left-sided primary tumours aged ≥65 years", containedIn: "p639-fire3-ras-wt-ge65", trial: "crystal-fire3", n: 144 },
        { id: "p639-fire3-ras-wt-right-ge65", description: "FIRE-3 final RAS wild-type mCRC patients with right-sided primary tumours aged ≥65 years", containedIn: "p639-fire3-ras-wt-ge65", trial: "crystal-fire3", n: 54 },
      ],
      bindings: [], claims: [], defeaters: [],
    },
    "colon-adjuvant": {
      cohorts: [
        { id: "p639-calgb89803-marital", description: "CALGB 89803 stage III colon cancer patients with marital status data", n: 1082 },
        { id: "p639-calgb89803-living", description: "CALGB 89803 stage III colon cancer patients with living arrangement data", containedIn: "p639-calgb89803-marital", n: 1069 },
      ],
      bindings: [], claims: [], defeaters: [],
    },
  },
  designs,
  limits,
  rules: {
    kind: (r, c) => {
      if (r.endpointType === "safety") return "safety";
      if (c.design.slice === "pancreatic-first") return "rate";
      if (c.design.comparatorKind === "observation") return "prognosis";
      return "rate";
    },
    inference: (r, c) => {
      if (c.design.slice === "pancreatic-first") return "cross-trial";
      if (c.design.comparatorKind === "observation") return "prognostic-association";
      if (c.design.slice === "breast-radiotherapy") return "observational-comparison";
      return r.subgroup ? "randomized-subgroup" : "randomized-comparison";
    },
  },
  readings: [
    // 35596182 (POLO HRQoL)
    ["35596182-ghs-polo-vs-mpc-ref", "poloRef", "quality-of-life", "poloCrossStudy", "In POLO, baseline EORTC QLQ-C30 global health status/QoL across 147 patients with germline BRCA-mutated metastatic pancreatic cancer averaged 71.9 versus 54.3 in newly derived treatment-naïve reference values (n = 629), a difference of 17.6 points."],
    ["35596182-ghs-polo-vs-norm", "poloNorm", "quality-of-life", "poloNorm", "In POLO, baseline EORTC QLQ-C30 global health status/QoL across 147 patients with germline BRCA-mutated metastatic pancreatic cancer averaged 71.9 versus 66.1 in European general population norms (n = 11,343), a difference of 5.8 points."],
    ["35596182-rf-polo-vs-mpc-ref", "poloRef", "quality-of-life", "poloCrossStudy", "In POLO, baseline EORTC QLQ-C30 role functioning across 147 patients with germline BRCA-mutated metastatic pancreatic cancer averaged 78.1 versus 62.5 in treatment-naïve reference values (n = 473), a difference of 15.6 points."],
    ["35596182-ef-polo-vs-mpc-ref", "poloRef", "quality-of-life", "poloCrossStudy", "In POLO, baseline EORTC QLQ-C30 emotional functioning across 147 patients with germline BRCA-mutated metastatic pancreatic cancer averaged 81.4 versus 65.9 in treatment-naïve reference values (n = 638), a difference of 15.5 points."],
    ["35596182-fatigue-polo-vs-mpc-ref", "poloRef", "quality-of-life", "poloCrossStudy", "In POLO, baseline EORTC QLQ-C30 fatigue scores across 147 patients with germline BRCA-mutated metastatic pancreatic cancer averaged 29.5 versus 46.0 in treatment-naïve reference values (n = 639), a difference of −16.5 points."],
    ["35596182-pain-polo-vs-mpc-ref", "poloRef", "quality-of-life", "poloCrossStudy", "In POLO, baseline EORTC QLQ-C30 pain scores across 147 patients with germline BRCA-mutated metastatic pancreatic cancer averaged 16.6 versus 41.9 in treatment-naïve reference values (n = 639), a difference of −25.3 points."],
    ["35596182-appetite-polo-vs-mpc-ref", "poloRef", "quality-of-life", "poloCrossStudy", "In POLO, baseline EORTC QLQ-C30 appetite loss scores across 147 patients with germline BRCA-mutated metastatic pancreatic cancer averaged 14.7 versus 44.6 in treatment-naïve reference values (n = 476), a difference of −29.9 points."],

    // 35600361 (KOSIMA)
    ["35600361-2y-late-toxicity", "kosima", "late-normal-tissue-effect", "kosimaPrimary", "In KOSIMA, 2-year composite late toxicity (grade III fibrosis, grade I telangiectasia, and/or grade II hyperpigmentation) after whole-breast IMRT occurred in 6.1% (5 of 82; 95% CI 1.3 to 11.7) with hypofractionation versus 13.3% (14 of 105; 95% CI 7 to 20.2) with normofractionation, an absolute difference of −7.2 percentage points (one-sided 95% CI up to −0.26, within the 15-percentage-point non-inferiority margin)."],
    ["35600361-5y-lrfs", "kosima", "locoregional-recurrence-free", "kosimaSecondary", "In KOSIMA, 5-year local recurrence-free survival after breast-conserving surgery and whole-breast IMRT was 91.8% with hypofractionation (n = 100) versus 96.5% with normofractionation (n = 117), with 5 local recurrences overall."],
    ["35600361-5y-os", "kosima", "overall-survival", "kosimaSecondary", "In KOSIMA, estimated 5-year overall survival after breast-conserving surgery and whole-breast IMRT was 95.0% with hypofractionation (n = 100) versus 97.9% with normofractionation (n = 117)."],
    ["35600361-2y-grade3-fibrosis", "kosima", "adverse-event", "kosimaSafety", "In KOSIMA, grade III fibrosis at 2 years after whole-breast IMRT was recorded in 1.2% with hypofractionation versus 1% with normofractionation."],
    ["35600361-2y-grade3-breast-pain", "kosima", "adverse-event", "kosimaSafety", "In KOSIMA, grade III breast pain at 2 years after whole-breast IMRT was recorded in 3.7% with hypofractionation versus 0% with normofractionation."],
    ["35600361-wk6-grade2-pneumonitis", "kosima", "adverse-event", "kosimaSafety", "In KOSIMA, grade II pneumonitis at 6 weeks after whole-breast IMRT occurred in 4% with hypofractionation versus 0% with normofractionation."],

    // 35637412 (FIRE-3 age & sidedness)
    ["35637412-age-os-hr-overall", "fire3Age", "overall-survival", "fire3AgeProg", "In FIRE-3, among 400 patients with RAS wild-type metastatic colorectal cancer, patients aged 65 years or older had shorter overall survival than younger patients (25.9 vs 29.3 months; HR 1.29, P = 0.02)."],
    ["35637412-age-os-hr-cetuximab", "fire3Age", "overall-survival", "fire3AgeProg", "In FIRE-3, among 199 RAS wild-type metastatic colorectal cancer patients treated with FOLFIRI plus cetuximab, overall survival was shorter in older versus younger patients (27.1 vs 33.1 months; HR 1.51, 95% CI 1.10 to 2.06; P = 0.009)."],
    ["35637412-age-os-hr-bevacizumab", "fire3Age", "overall-survival", "fire3AgeProg", "In FIRE-3, among 201 RAS wild-type metastatic colorectal cancer patients treated with FOLFIRI plus bevacizumab, the overall survival hazard ratio for older versus younger patients was 1.1 (26.0 vs 25.6 months; 95% CI 0.82 to 1.47; P = 0.53)."],
    ["35637412-lt65-all-os-hr", "fire3All", "overall-survival", "fire3Subgroup", "In FIRE-3, among 201 RAS wild-type metastatic colorectal cancer patients aged under 65 years, the overall survival hazard ratio for FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab was 0.67 (33.1 vs 25.6 months; 95% CI 0.5 to 0.91; P = 0.012)."],
    ["35637412-ge65-all-os-hr", "fire3All", "overall-survival", "fire3SubgroupNull", "In FIRE-3, among 199 RAS wild-type metastatic colorectal cancer patients aged 65 years or older, the overall survival hazard ratio for FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab was 0.89 (27.1 vs 26.0 months; 95% CI 0.66 to 1.2; P = 0.46)."],
    ["35637412-lt65-left-os-hr", "fire3Left", "overall-survival", "fire3Subgroup", "In FIRE-3, among 164 RAS wild-type metastatic colorectal cancer patients with left-sided primary tumours aged under 65 years, the overall survival hazard ratio for FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab was 0.62 (38.2 vs 28.2 months; 95% CI 0.44 to 0.88; P = 0.006)."],
    ["35637412-lt65-right-os-hr", "fire3Right", "overall-survival", "fire3SubgroupNull", "In FIRE-3, among 36 RAS wild-type metastatic colorectal cancer patients with right-sided primary tumours aged under 65 years, the overall survival hazard ratio for FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab was 0.68 in Results and Table 2 (21.9 vs 16.4 months; 95% CI 0.32 to 1.44; P = 0.31)."],
    ["35637412-ge65-left-os-hr", "fire3Left", "overall-survival", "fire3SubgroupNull", "In FIRE-3, among 144 RAS wild-type metastatic colorectal cancer patients with left-sided primary tumours aged 65 years or older, the overall survival hazard ratio for FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab was 0.86 (33.2 vs 27.5 months; 95% CI 0.60 to 1.2; P = 0.38)."],
    ["35637412-ge65-right-os-hr", "fire3Right", "overall-survival", "fire3SubgroupNull", "In FIRE-3, among 54 RAS wild-type metastatic colorectal cancer patients with right-sided primary tumours aged 65 years or older, the overall survival hazard ratio for FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab was 1.1 (16.6 vs 23.6 months; 95% CI 0.6 to 1.87; P = 0.87)."],
    ["35637412-lt65-all-pfs-hr", "fire3All", "progression-free-survival", "fire3SubgroupNull", "In FIRE-3, among 201 RAS wild-type metastatic colorectal cancer patients aged under 65 years, the progression-free survival hazard ratio for FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab was 0.9 (11.1 vs 10.2 months; 95% CI 0.67 to 1.2; P = 0.46)."],
    ["35637412-ge65-all-pfs-hr", "fire3All", "progression-free-survival", "fire3SubgroupNull", "In FIRE-3, among 199 RAS wild-type metastatic colorectal cancer patients aged 65 years or older, the progression-free survival hazard ratio for FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab was 1.03 (9.9 vs 11.0 months; 95% CI 0.7 to 1.4; P = 0.82)."],
    ["35637412-lt65-left-pfs-hr", "fire3Left", "progression-free-survival", "fire3SubgroupNull", "In FIRE-3, among 164 RAS wild-type metastatic colorectal cancer patients with left-sided primary tumours aged under 65 years, the progression-free survival hazard ratio for FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab was 0.85 (12 vs 10.3 months; 95% CI 0.62 to 1.16; P = 0.3)."],
    ["35637412-ge65-left-pfs-hr", "fire3Left", "progression-free-survival", "fire3SubgroupNull", "In FIRE-3, among 144 RAS wild-type metastatic colorectal cancer patients with left-sided primary tumours aged 65 years or older, the progression-free survival hazard ratio for FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab was 0.99 (10.4 vs 11.1 months; 95% CI 0.70 to 1.4; P = 0.94)."],
    ["35637412-lt65-right-pfs-hr", "fire3Right", "progression-free-survival", "fire3SubgroupNull", "In FIRE-3, among 36 RAS wild-type metastatic colorectal cancer patients with right-sided primary tumours aged under 65 years, the progression-free survival hazard ratio for FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab was 1.6 (7.2 vs 7.2 months; 95% CI 0.78 to 3.32; P = 0.19)."],
    ["35637412-ge65-right-pfs-hr", "fire3Right", "progression-free-survival", "fire3SubgroupNull", "In FIRE-3, among 54 RAS wild-type metastatic colorectal cancer patients with right-sided primary tumours aged 65 years or older, the progression-free survival hazard ratio for FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab was 1.2 (8.0 vs 9.3 months; 95% CI 0.71 to 2.17; P = 0.44)."],
    ["35637412-lt65-all-orr", "fire3All", "objective-response", "fire3Subgroup", "In FIRE-3, among 181 response-evaluable RAS wild-type metastatic colorectal cancer patients aged under 65 years, objective response was 76.2% (n = 84) with FOLFIRI plus cetuximab versus 62.9% (n = 97) with FOLFIRI plus bevacizumab (P = 0.076)."],
    ["35637412-ge65-all-orr", "fire3All", "objective-response", "fire3Subgroup", "In FIRE-3, among 172 response-evaluable RAS wild-type metastatic colorectal cancer patients aged 65 years or older, objective response was 77.9% (n = 86) with FOLFIRI plus cetuximab versus 66.3% (n = 86) with FOLFIRI plus bevacizumab (P = 0.13)."],

    // 35641198 (CALGB 89803)
    ["35641198-marital-dsw-dfs", "calgbMarital", "disease-free-survival", "calgbPrognosis", "In CALGB 89803, among 1,082 patients with stage III colon cancer followed for a median of 7.6 years, divorced, separated, or widowed status was associated with worse multivariable-adjusted disease-free survival versus married status (HR 1.44, 95% CI 1.14 to 1.81; P = 0.002)."],
    ["35641198-marital-dsw-rfs", "calgbMarital", "recurrence-free-survival", "calgbPrognosis", "In CALGB 89803, among 1,082 patients with stage III colon cancer followed for a median of 7.6 years, divorced, separated, or widowed status was associated with worse multivariable-adjusted recurrence-free survival versus married status (HR 1.35, 95% CI 1.05 to 1.73; P = 0.02)."],
    ["35641198-marital-dsw-os", "calgbMarital", "overall-survival", "calgbPrognosis", "In CALGB 89803, among 1,082 patients with stage III colon cancer followed for a median of 7.6 years, divorced, separated, or widowed status was associated with worse multivariable-adjusted overall survival versus married status (HR 1.40, 95% CI 1.08 to 1.82; P = 0.01)."],
    ["35641198-marital-never-dfs", "calgbNeverMarried", "disease-free-survival", "calgbPrognosis", "In CALGB 89803, among 1,082 patients with stage III colon cancer, never-married status had a multivariable-adjusted disease-free survival hazard ratio of 1.00 (95% CI 0.66 to 1.53; P = 0.99) versus married status."],
    ["35641198-marital-never-rfs", "calgbNeverMarried", "recurrence-free-survival", "calgbPrognosis", "In CALGB 89803, among 1,082 patients with stage III colon cancer, never-married status had a multivariable-adjusted recurrence-free survival hazard ratio of 0.88 (95% CI 0.55 to 1.40; P = 0.59) versus married status."],
    ["35641198-marital-never-os", "calgbNeverMarried", "overall-survival", "calgbPrognosis", "In CALGB 89803, among 1,082 patients with stage III colon cancer, never-married status had a multivariable-adjusted overall survival hazard ratio of 1.22 (95% CI 0.78 to 1.91; P = 0.39) versus married status."],
    ["35641198-living-family-dfs", "calgbOtherFamily", "disease-free-survival", "calgbPrognosis", "In CALGB 89803, among 1,069 patients with stage III colon cancer, living with other family was associated with worse multivariable-adjusted disease-free survival versus living with a spouse or partner (HR 1.47, 95% CI 1.02 to 2.11; P = 0.04)."],
    ["35641198-living-family-rfs", "calgbOtherFamily", "recurrence-free-survival", "calgbLivingNull", "In CALGB 89803, among 1,069 patients with stage III colon cancer, living with other family had a multivariable-adjusted recurrence-free survival hazard ratio of 1.34 (95% CI 0.91 to 1.98; P = 0.14) versus living with a spouse or partner."],
    ["35641198-living-family-os", "calgbOtherFamily", "overall-survival", "calgbPrognosis", "In CALGB 89803, among 1,069 patients with stage III colon cancer, living with other family had a multivariable-adjusted overall survival hazard ratio of 1.50 (95% CI 1.00 to 2.25; P = 0.05) versus living with a spouse or partner."],
    ["35641198-living-alone-dfs", "calgbAlone", "disease-free-survival", "calgbLivingNull", "In CALGB 89803, among 1,069 patients with stage III colon cancer, living alone had a multivariable-adjusted disease-free survival hazard ratio of 1.24 (95% CI 0.96 to 1.61; P = 0.11) versus living with a spouse or partner."],
    ["35641198-living-alone-rfs", "calgbAlone", "recurrence-free-survival", "calgbLivingNull", "In CALGB 89803, among 1,069 patients with stage III colon cancer, living alone had a multivariable-adjusted recurrence-free survival hazard ratio of 1.14 (95% CI 0.86 to 1.51; P = 0.35) versus living with a spouse or partner."],
    ["35641198-living-alone-os", "calgbAlone", "overall-survival", "calgbLivingNull", "In CALGB 89803, among 1,069 patients with stage III colon cancer, living alone had a multivariable-adjusted overall survival hazard ratio of 1.30 (95% CI 0.98 to 1.73; P = 0.07) versus living with a spouse or partner."],
  ],
});
