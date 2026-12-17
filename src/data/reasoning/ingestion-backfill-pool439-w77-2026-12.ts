import batch from "../paper-results-fulltext-pool439-w77-2026-12.json";
import type { Situation } from "@/lib/reasoning/situation";
import { definePool, type PoolDesign } from "./ingestion-pool";

// Pool 439 (wave 2026-12-w77), two open-access PubMed Central full texts read from JATS XML:
// - PMID 38689097 (PMC11061194; Park et al., npj Precision Oncology 2024): retrospective single-institution cohort of
//   953 unselected Korean women with triple-negative breast cancer, 122 with germline BRCA1/2 pathogenic variants.
//   Contralateral breast cancer incidence and the five survival endpoints are bound to the mastectomy-type slice as
//   prognostic associations (carrier against non-carrier). They describe risk and do not compare operations.
//   Supplemental Table S1 supplies the Cox intervals and covariates and is verified against its text layer. Baseline
//   contrasts, the early and late recurrence counts (Table 3 and 4 percentages use the patients listed in each table as
//   denominators, not the cohort), the age cut-off tests within carriers and the characteristics of the contralateral
//   recurrences stay unbound at paper level: no endpoint in the slice vocabulary matches them.
// - PMID 41464754 (PMC12733564; Fedele et al., Journal of Clinical Medicine 2025): retrospective cohort of 184 women
//   with stage II to III triple-negative breast cancer given the KEYNOTE-522 regimen at eleven Italian centres. The
//   pathologic complete response rates by germline BRCA status and the multivariate odds ratio are bound to the
//   tnbc-residual slice as prognostic associations with no comparator treatment. The wild-type count is 147 in Tables 1
//   and 2 but 144 in Table 3 and the Results; the rows that use 144 carry a sourceConflict. The abstract attaches the
//   Fisher p-value of 0.056 to the multivariate odds ratio that Table 4 reports with p = 0.048; that row carries the
//   abstract wording as a sourceConflict. Baseline balance, the univariate model, the tumour-infiltrating lymphocyte
//   odds ratios and the residual-disease pattern stay unbound at paper level.

const triple: Situation = { cancer: "breast-cancer", receptorStatus: ["triple-negative"] };
const neoadjuvantIo: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  clinicalStage: ["II", "III"],
  phase: ["neoadjuvant"],
  neoadjuvantImmunotherapy: ["given"],
};
const observation = (id: string) => ({ kind: "observation" as const, id });

const korea: PoolDesign = {
  slice: "mastectomy-type",
  population: triple,
  intervention: [],
  comparator: [],
  comparatorKind: "none",
  regimen: "Germline BRCA1/2 mutation carriers versus non-carriers among unselected women with triple-negative breast cancer",
};
const italyContrast: PoolDesign = {
  slice: "tnbc-residual",
  population: neoadjuvantIo,
  intervention: [observation("germline-brca-carrier")],
  comparator: [observation("brca-wild-type")],
  comparatorKind: "active",
  regimen: "KEYNOTE-522 regimen (pembrolizumab with carboplatin and paclitaxel, then doxorubicin or epirubicin with cyclophosphamide) in both groups, compared by germline BRCA status",
};
const italyRate: PoolDesign = {
  slice: "tnbc-residual",
  population: neoadjuvantIo,
  intervention: ["pembrolizumab"],
  comparator: [],
  comparatorKind: "none",
  regimen: "KEYNOTE-522 regimen: pembrolizumab with carboplatin and paclitaxel, then doxorubicin or epirubicin with cyclophosphamide",
};

const confounded = {
  korea: "Carriers and non-carriers were not assigned at random and differed in age, family history and tumour grade, so other differences between the groups may explain part of any gap. Only patients with biobank tissue were tested and those with under 12 months of follow-up were excluded, introducing selection bias.",
  italy: "Carriers and wild-type patients were not assigned at random. The paper reports no significant baseline imbalances, but other differences between the groups could explain part of any gap.",
};
const notPrespecified = "The combined carrier group was an added analysis to improve interpretability, and the paper does not describe it as prespecified.";
const wideIntervals = "The groups are small, so the intervals are wide and the estimates could move with a few patients.";

export const pool439 = definePool({
  pool: 439,
  results: batch,
  prefix: "p439-",
  additions: {
    "mastectomy-type": {
      claims: [], bindings: [], defeaters: [],
      cohorts: [
        {
          id: "p439-nj-tnbc",
          n: 953,
          description:
            "Park cohort: unselected Korean women with triple-negative breast cancer who had primary breast cancer surgery between 2008 and 2016 at one institution and were tested for germline BRCA1 and BRCA2 variants. Women with distant metastasis at presentation or under 12 months of follow-up were excluded.",
        },
        {
          id: "p439-nj-carriers",
          n: 122,
          containedIn: "p439-nj-tnbc",
          description: "Park cohort women carrying a germline BRCA1 or BRCA2 pathogenic variant (91 BRCA1, 32 BRCA2, one with both).",
        },
        {
          id: "p439-nj-cbc-recurrence",
          n: 29,
          containedIn: "p439-nj-tnbc",
          description: "Park cohort women who developed a contralateral breast cancer recurrence (14 carriers and 15 non-carriers).",
        },
      ],
    },
    "tnbc-residual": {
      claims: [], bindings: [], defeaters: [],
      cohorts: [
        {
          id: "p439-it-all",
          n: 184,
          description:
            "Fedele cohort: consecutive women with stage II to III triple-negative breast cancer given neoadjuvant pembrolizumab with chemotherapy (KEYNOTE-522 regimen) at eleven Italian centres between January 2021 and April 2024, all tested for germline BRCA1 and BRCA2.",
        },
        {
          id: "p439-it-brca",
          n: 37,
          containedIn: "p439-it-all",
          description: "Fedele cohort women with a germline BRCA1 (25) or BRCA2 (12) pathogenic or likely pathogenic variant.",
        },
      ],
    },
  },
  designs: { korea, italyContrast, italyRate },
  limits: {
    cbc:
      "Only patients with biobank tissue were tested and those with under 12 months of follow-up were excluded. The paper estimates contralateral cancer with Kaplan-Meier curves and does not describe handling death as a competing event. A higher risk in carriers does not show which operation a patient should choose.",
    noDifference:
      "Only patients with biobank tissue were tested and those with under 12 months of follow-up were excluded. A difference was not detected, which does not show that carriers and non-carriers do the same. The study was not designed to compare survival, no intervals are printed and treatment changed during the study years.",
    cox:
      "Only patients with biobank tissue were tested and those with under 12 months of follow-up were excluded. The model adjusted only for age and stage, was built on a small number of contralateral events, and the paper does not state how many patients entered it. The interval is wide and the ratio is an association.",
    response:
      "Every patient had the same regimen, so the study cannot show that BRCA status changes the benefit of adding pembrolizumab. Complete response at surgery is not survival, and the paper reports no survival results.",
    poolable:
      "The paper counts the wild-type group differently in different places. The combined carrier group was an added analysis, and the difference did not reach the usual threshold.",
    model:
      "The same cohort supplies the odds ratio and the Fisher test, which the abstract mixes up. The covariates were chosen from the same data, and the model is an association in a retrospective cohort.",
    rate:
      "The paper reports a rate in routine care, so it cannot isolate the contribution of the drug.",
  },
  readings: [
    // Park cohort: contralateral breast cancer
    ["nj-cbc-60", "korea", "contralateral-breast-cancer", "cbc",
      "In the Park cohort of 953 Korean women with triple-negative breast cancer, the estimated contralateral breast cancer incidence 60 months after diagnosis was 6.7% in 122 BRCA1/2 mutation carriers and 1.1% in 831 non-carriers (log-rank P = 0.0250)."],
    ["nj-cbc-120", "korea", "contralateral-breast-cancer", "cbc",
      "In the Park cohort of 953 Korean women with triple-negative breast cancer, the estimated contralateral breast cancer incidence 120 months after diagnosis was 18.7% in 122 BRCA1/2 mutation carriers and 2.7% in 831 non-carriers (log-rank P = 0.0063)."],
    ["nj-cbc-150", "korea", "contralateral-breast-cancer", "cbc",
      "In the Park cohort of 953 Korean women with triple-negative breast cancer, the estimated contralateral breast cancer incidence 150 months after diagnosis was 25.5% in 122 BRCA1/2 mutation carriers and 5.2% in 831 non-carriers (log-rank P = 0.0184)."],
    ["nj-cbc-hr-brca-univariate", "korea", "contralateral-breast-cancer", "cox",
      "In the Park cohort of 953 Korean women with triple-negative breast cancer, the unadjusted hazard ratio for contralateral breast cancer in BRCA1/2 mutation carriers compared with non-carriers was 6.580 (95% CI 3.169 to 13.664; P < 0.0001)."],
    ["nj-cbc-hr-brca-multivariate", "korea", "contralateral-breast-cancer", "cox",
      "In the Park cohort of 953 Korean women with triple-negative breast cancer, the hazard ratio for contralateral breast cancer in BRCA1/2 mutation carriers compared with non-carriers, adjusted for age at diagnosis and pathologic stage, was 6.242 (95% CI 2.985 to 13.055; P < 0.0001)."],
    // Park cohort: survival endpoints
    ["nj-dfs-120", "korea", "disease-free-survival", "noDifference",
      "In the Park cohort of 953 Korean women with triple-negative breast cancer, disease-free survival 120 months after diagnosis was 68.8% in 122 BRCA1/2 mutation carriers and 77.3% in 831 non-carriers (log-rank P = 0.1359), a difference that was not statistically significant."],
    ["nj-dfs-150", "korea", "disease-free-survival", "noDifference",
      "In the Park cohort of 953 Korean women with triple-negative breast cancer, disease-free survival 150 months after diagnosis was 63.8% in 122 BRCA1/2 mutation carriers and 76.5% in 831 non-carriers (log-rank P = 0.0800), a difference that was not statistically significant."],
    ["nj-os-120", "korea", "overall-survival", "noDifference",
      "In the Park cohort of 953 Korean women with triple-negative breast cancer, overall survival 120 months after diagnosis was 84.4% in 122 BRCA1/2 mutation carriers and 79.3% in 831 non-carriers (log-rank P = 0.2020), a difference that was not statistically significant."],
    ["nj-os-150", "korea", "overall-survival", "noDifference",
      "In the Park cohort of 953 Korean women with triple-negative breast cancer, overall survival 150 months after diagnosis was 72.3% in 122 BRCA1/2 mutation carriers and 79.3% in 831 non-carriers (log-rank P = 0.5490), a difference that was not statistically significant."],
    ["nj-bcss-120", "korea", "disease-specific-survival", "noDifference",
      "In the Park cohort of 953 Korean women with triple-negative breast cancer, breast cancer-specific survival 120 months after diagnosis was 88.8% in 122 BRCA1/2 mutation carriers and 82.4% in 831 non-carriers (log-rank P = 0.0724), a difference that was not statistically significant."],
    ["nj-dmfs-120", "korea", "distant-metastasis", "noDifference",
      "In the Park cohort of 953 Korean women with triple-negative breast cancer, survival free of distant metastasis 120 months after diagnosis was 88% in 122 BRCA1/2 mutation carriers and 84.5% in 831 non-carriers (log-rank P = 0.3302), a difference that was not statistically significant."],
    // Fedele cohort
    ["it-pcr-overall", "italyRate", "pathologic-complete-response", "rate",
      "In the Fedele cohort of 184 women with stage II to III triple-negative breast cancer given neoadjuvant pembrolizumab with chemotherapy at eleven Italian centres (KEYNOTE-522 regimen), 117 of 184 (63.6%) had a pathologic complete response (ypT0/is ypN0)."],
    ["it-pcr-by-brca-status", "italyContrast", "pathologic-complete-response", "response",
      "In the Fedele cohort of 184 women with stage II to III triple-negative breast cancer given neoadjuvant pembrolizumab with chemotherapy, pathologic complete response occurred in 20 of 25 BRCA1-mutated (80.0%; 95% CI 60.9 to 91.1), 9 of 12 BRCA2-mutated (75.0%; 95% CI 46.8 to 91.1) and 88 of 144 BRCA wild-type patients (61.1%; 95% CI 53.0 to 68.7)."],
    ["it-pcr-brca-pooled", "italyContrast", "pathologic-complete-response", "poolable",
      "In the Fedele cohort of 184 women with stage II to III triple-negative breast cancer given neoadjuvant pembrolizumab with chemotherapy, pathologic complete response occurred in 29 of 37 BRCA1/2-mutated patients (78.4%; 95% CI 62.8 to 88.6) and 88 of 144 wild-type patients (61.1%; 95% CI 53.0 to 68.7); the difference approached but did not reach statistical significance (Fisher exact P = 0.056)."],
    ["it-pcr-or-brca-multivariate", "italyContrast", "pathologic-complete-response", "model",
      "In the Fedele cohort of 184 women with stage II to III triple-negative breast cancer given neoadjuvant pembrolizumab with chemotherapy, the multivariable logistic odds ratio for pathologic complete response in BRCA-mutated compared with wild-type patients was 2.17 (95% CI 1.01 to 4.97; P = 0.048)."],
  ],
  rules: {
    kind: r => (r.id === "p439-it-pcr-overall" ? "rate" : "prognosis"),
    inference: r => (r.id === "p439-it-pcr-overall" ? "observational-rate" : "prognostic-association"),
    uncontrolled: {
      when: r => r.id === "p439-it-pcr-overall",
      note: "No group in this cohort was treated without pembrolizumab. ",
    },
    applicability(row) {
      const notes: Record<string, string> = {};
      if (row.id === "p439-it-pcr-overall") return notes;
      notes.confounded = row.id.startsWith("p439-it-") ? confounded.italy : confounded.korea;
      if (row.subgroup && !row.subgroup.prespecified) {
        notes.subgroup = row.id === "p439-it-pcr-by-brca-status"
          ? "Retrospective cohort analysis; the paper does not state that the BRCA subgroup comparison was prespecified."
          : notPrespecified;
      }
      if (row.id === "p439-it-pcr-by-brca-status" || row.id === "p439-it-pcr-brca-pooled") notes.imprecise = wideIntervals;
      return notes;
    },
  },
});
