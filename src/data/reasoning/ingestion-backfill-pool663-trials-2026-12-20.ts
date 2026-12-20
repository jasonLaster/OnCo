import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool663-trials-2026-12-20.json";
import { definePool, descriptiveAnalysis, type PoolDesign, type PoolRow, type PoolRules, type SliceAdditions } from "./ingestion-pool";

const breastEarlyPremenopausal = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["I", "II", "III"],
  phase: ["adjuvant-after-primary-surgery"],
  menopausalStatus: ["premenopausal"],
} as const satisfies Situation;

const hccLaterLine = {
  cancer: "hcc",
  phase: ["metastatic-later-line"],
  childPugh: ["a"],
  performanceStatus: ["0-1"],
} as const satisfies Situation;

const designs = {
  yu: {
    slice: "breast-survivorship",
    population: breastEarlyPremenopausal,
    intervention: ["epirubicin", "paclitaxel"],
    comparator: ["epirubicin", "cyclophosphamide", "paclitaxel"],
    comparatorKind: "active",
    regimen: "Adjuvant EP-wP versus EC-wP followed by endocrine therapy",
  },
  trojan: {
    slice: "hcc-treatment",
    population: hccLaterLine,
    intervention: ["cabozantinib"],
    comparator: ["ramucirumab"],
    comparatorKind: "active",
    regimen: "Second-line after sorafenib with baseline AFP 400 ng/mL or higher",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  yuMensesPrimary:
    "NCT01026116 was an open-label trial conducted in China; participants with missing menstrual data were imputed as non-resumed in the intention-to-treat analysis.",
  yuMensesSensitivity:
    "The sensitivity analysis excluded participants with unknown menstrual status, and the competing-risk model is a supportive analysis.",
  yuDfsPrimary:
    "The disease-free survival co-primary endpoint did not reach its pre-specified significance threshold, the hazard ratio interval crosses no effect, and ER-positive breast cancer recurs beyond five years.",
  yuSecondarySurvival:
    "Secondary survival comparisons in NCT01026116 were not adjusted for multiplicity and their confidence intervals cross no effect.",
  yuPregnancy:
    "Pregnancy outcomes were collected in a post hoc telephone survey covering only the subset of participants who responded.",
  yuSafety:
    "Severe adverse-event comparisons were unadjusted secondary safety analyses in an open-label trial.",
  trojanOs:
    "Unanchored matching-adjusted indirect comparison across CELESTIAL and REACH-2 after proportional hazards were violated; weighting reduced the cabozantinib effective sample size and the survival comparison did not reach statistical significance.",
  trojanPfs:
    "Unanchored matching-adjusted indirect comparison across CELESTIAL and REACH-2 using simulated REACH-2 individual patient data; weighting cannot adjust for unmeasured cross-trial differences and follow-up duration is not reported.",
  trojanDisc:
    "Cross-trial matching-adjusted indirect comparison of adverse-event discontinuations whose log odds ratio confidence interval crosses no effect.",
  trojanSafety:
    "Cross-trial matching-adjusted indirect comparison of severe treatment-related adverse events; several endpoints required unanchored estimation because zero events occurred in a placebo arm.",
} as const;

const additions = {
  "breast-survivorship": {
    cohorts: [
      {
        id: "p663-yu-itt",
        description:
          "NCT01026116 intention-to-treat population: premenopausal women aged 18 to 40 years with operable ER-positive, HER2-negative breast cancer randomised to EP-wP or EC-wP",
        n: 521,
      },
      {
        id: "p663-yu-menses-sens",
        description:
          "NCT01026116 sensitivity population excluding participants with unknown menstrual resumption status",
        n: 470,
        containedIn: ["p663-yu-itt"],
      },
      {
        id: "p663-yu-pregnancy",
        description:
          "NCT01026116 post hoc telephone pregnancy questionnaire respondents",
        n: 228,
        containedIn: ["p663-yu-itt"],
      },
      {
        id: "p663-yu-safety",
        description:
          "NCT01026116 safety population receiving at least one cycle of adjuvant chemotherapy",
        n: 516,
        containedIn: ["p663-yu-itt"],
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "hcc-treatment": {
    cohorts: [
      {
        id: "p663-trojan-maic",
        description:
          "Matching-adjusted indirect comparison of second-line CELESTIAL cabozantinib versus REACH-2 ramucirumab in hepatocellular carcinoma with alpha-fetoprotein 400 ng/mL or higher",
      },
      {
        id: "p663-trojan-maic-placebo",
        description:
          "Matching-adjusted indirect comparison of CELESTIAL placebo versus REACH-2 placebo negative-control arms",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const rules: PoolRules = {
  applicability(r: PoolRow) {
    const notes: Record<string, string> = {};
    if (r.id === "33822134-dfs-hr" || r.id === "33822134-ddfs-hr" || r.id === "33822134-os-hr") {
      notes.imprecise = "The confidence interval crosses no effect.";
    }
    if (r.analysis === "post-hoc") {
      notes.analysis = "Post hoc survey analysis limited to respondents.";
    }
    return notes;
  },
  kind(r: PoolRow, c) {
    if (r.endpointType === "safety" || c.endpoint === "treatment-discontinuation") return "safety";
    if (r.cohort === "p663-trojan-maic") return "rate";
    if (descriptiveAnalysis(r)) return "rate";
    if (r.kind === "relative-effect" || r.kind === "comparison-test") return "effect";
    if (r.analysis === "co-primary" && r.kind === "observed-proportion") return "effect";
    return "rate";
  },
  inference(r: PoolRow) {
    if (r.cohort === "p663-trojan-maic") return "cross-trial";
    if (r.analysis === "post-hoc" || r.cohort === "p663-yu-menses-sens") return "rate-description";
    if (r.endpointType === "safety") return "randomized-comparison";
    if (r.kind === "relative-effect" || r.kind === "comparison-test" || r.analysis === "co-primary") {
      return "randomized-comparison";
    }
    return "rate-description";
  },
  uncontrolled: {
    when: (r: PoolRow) => r.cohort === "p663-trojan-maic",
    note: "This estimate comes from an indirect cross-trial comparison rather than a head-to-head randomised trial.",
  },
};

// Note: PMID 33826080 (HLX02-BC01 primary 2021 report) is kept unbound because the updated
// 2025 analysis of the same trial (PMID 39954568, pool 507) holds the head claims in metastatic-her2.
// PMID 33835174 (Wang et al. CINV prevention in mixed GI cancer) is kept unbound because antiemetic
// complete response has no exact endpoint in argument-schema.ts and the cohort pools multiple GI sites.
export const pool663 = definePool({
  pool: 663,
  results: batch,
  additions,
  designs,
  limits,
  rules,
  readings: [
    [
      "33822134-menses-itt",
      "yu",
      "menstrual-resumption",
      "yuMensesPrimary",
      "In NCT01026116 for young women with operable ER-positive, HER2-negative breast cancer, menstrual resumption after chemotherapy occurred in 164 of 260 (63.1%) with EP-wP versus 126 of 261 (48.3%) with EC-wP (difference 14.8%, 95% confidence interval 6.4% to 23.2%, P < .001).",
    ],
    [
      "33822134-menses-or",
      "yu",
      "menstrual-resumption",
      "yuMensesPrimary",
      "In NCT01026116 for young women with operable ER-positive, HER2-negative breast cancer (521 patients), the estimated odds ratio for menstrual resumption at 12 months with EP-wP versus EC-wP was 1.83 (95% confidence interval 1.29 to 2.60).",
    ],
    [
      "33822134-menses-competing-or",
      "yu",
      "menstrual-resumption",
      "yuMensesSensitivity",
      "In NCT01026116 for young women with operable ER-positive, HER2-negative breast cancer (521 patients), the competing-risk adjusted odds ratio for menstrual resumption with EP-wP versus EC-wP was 1.55 (95% confidence interval 1.23 to 1.95, P < .001).",
    ],
    [
      "33822134-menses-sens",
      "yu",
      "menstrual-resumption",
      "yuMensesSensitivity",
      "In the NCT01026116 sensitivity analysis excluding unknown menstrual status, menstrual resumption occurred in 164 of 237 (69.2%) with EP-wP versus 126 of 233 (54.1%) with EC-wP (difference 15.1%, 95% confidence interval 6.4% to 23.8%, P < .001).",
    ],
    [
      "33822134-dfs-5y",
      "yu",
      "disease-free-survival",
      "yuDfsPrimary",
      "In NCT01026116 for young women with operable ER-positive, HER2-negative breast cancer (521 patients, median follow-up 62 months), 5-year disease-free survival was 84.7% (95% confidence interval 79.3% to 88.8%) with EP-wP versus 78.3% (95% confidence interval 72.2% to 83.3%) with EC-wP.",
    ],
    [
      "33822134-dfs-logrank",
      "yu",
      "disease-free-survival",
      "yuDfsPrimary",
      "In NCT01026116 for young women with operable ER-positive, HER2-negative breast cancer (521 patients, 92 disease-free survival events), the stratified log-rank test comparing EP-wP versus EC-wP gave P = .07.",
    ],
    [
      "33822134-dfs-hr",
      "yu",
      "disease-free-survival",
      "yuDfsPrimary",
      "In NCT01026116 for young women with operable ER-positive, HER2-negative breast cancer (521 patients, 92 events, median follow-up 62 months), the stratified hazard ratio for disease-free survival with EP-wP versus EC-wP was 0.68 (95% confidence interval 0.45 to 1.04).",
    ],
    [
      "33822134-ddfs-hr",
      "yu",
      "distant-disease-free-survival",
      "yuSecondarySurvival",
      "In NCT01026116 for young women with operable ER-positive, HER2-negative breast cancer (521 patients, median follow-up 62 months), the hazard ratio for distant disease-free survival with EP-wP versus EC-wP was 0.62 (95% confidence interval 0.37 to 1.06, P = .11).",
    ],
    [
      "33822134-os-hr",
      "yu",
      "overall-survival",
      "yuSecondarySurvival",
      "In NCT01026116 for young women with operable ER-positive, HER2-negative breast cancer (521 patients, median follow-up 62 months), the hazard ratio for overall survival with EP-wP versus EC-wP was 0.81 (95% confidence interval 0.38 to 1.69, P = .54).",
    ],
    [
      "33822134-pregnancy-achieved",
      "yu",
      "pregnancy-rate",
      "yuPregnancy",
      "In the NCT01026116 post hoc pregnancy survey, achieved pregnancy within 48 months was reported by 11 of 115 (9.6%) with EP-wP versus 3 of 113 (2.7%) with EC-wP (difference 6.9%, 95% confidence interval 0.7% to 13.0%, P = .03).",
    ],
    [
      "33822134-ae-neutropenia-g34",
      "yu",
      "adverse-event",
      "yuSafety",
      "In the NCT01026116 safety population, severe treatment-related neutropenia occurred in 203 of 257 (79.0%) with EP-wP versus 195 of 259 (75.3%) with EC-wP.",
    ],
    [
      "33822134-ae-neuropathy-g34",
      "yu",
      "adverse-event",
      "yuSafety",
      "In the NCT01026116 safety population, severe treatment-related neuropathy and paresthesia occurred in 25 of 257 (9.7%) with EP-wP versus 12 of 259 (4.6%) with EC-wP (P = .02).",
    ],
    [
      "33822134-ae-vomiting-g34",
      "yu",
      "adverse-event",
      "yuSafety",
      "In the NCT01026116 safety population, severe treatment-related vomiting occurred in 8 of 257 (3.1%) with EP-wP versus 19 of 259 (7.3%) with EC-wP (P = .03).",
    ],
    [
      "33822328-os-km-primary",
      "trojan",
      "overall-survival",
      "trojanOs",
      "In Trojan et al. matching-adjusted indirect comparison for second-line hepatocellular carcinoma after sorafenib, weighted Kaplan-Meier median overall survival was 10.6 months (95% confidence interval 9.5 to 17.3) for cabozantinib (effective sample size 63) versus 8.7 months (95% confidence interval 7.3 to 10.8) for ramucirumab (n = 197; log-rank P = 0.104).",
    ],
    [
      "33822328-pfs-km-primary",
      "trojan",
      "progression-free-survival",
      "trojanPfs",
      "In Trojan et al. matching-adjusted indirect comparison for second-line hepatocellular carcinoma after sorafenib, weighted Kaplan-Meier median progression-free survival was 5.5 months (95% confidence interval 4.6 to 7.4) for cabozantinib (effective sample size 63) versus 2.8 months (95% confidence interval 2.7 to 4.1) for ramucirumab (n = 197; log-rank P = 0.016).",
    ],
    [
      "33822328-pfs-param-primary",
      "trojan",
      "progression-free-survival",
      "trojanPfs",
      "In Trojan et al. matching-adjusted indirect comparison for second-line hepatocellular carcinoma after sorafenib, log-logistic parametric median progression-free survival was 5.2 months (95% confidence interval 4.1 to 6.4) for cabozantinib (effective sample size 63) versus 3.2 months (95% confidence interval 2.8 to 3.6) for ramucirumab (n = 197).",
    ],
    [
      "33822328-ae-disc-logor",
      "trojan",
      "treatment-discontinuation",
      "trojanDisc",
      "In Trojan et al. matching-adjusted indirect comparison for second-line hepatocellular carcinoma, the matched-adjusted log odds ratio for discontinuation due to any treatment-related adverse event with cabozantinib versus ramucirumab was 1.16 (confidence interval -0.89 to 3.20, P = 0.2709).",
    ],
    [
      "33822328-ae-htn-g34-logor",
      "trojan",
      "adverse-event",
      "trojanSafety",
      "In Trojan et al. matching-adjusted indirect comparison for second-line hepatocellular carcinoma, the matched-adjusted log odds ratio for severe treatment-related hypertension with cabozantinib versus ramucirumab was 16.92 (confidence interval 15.20 to 18.65, P < 0.0010).",
    ],
    [
      "33822328-ae-ast-g34-logor",
      "trojan",
      "adverse-event",
      "trojanSafety",
      "In Trojan et al. matching-adjusted indirect comparison for second-line hepatocellular carcinoma, the matched-adjusted unanchored log odds ratio for severe treatment-related increased AST with cabozantinib versus ramucirumab was 1.79 (confidence interval 0.47 to 3.11, P = 0.0078).",
    ],
    [
      "33822328-ae-fatigue-g34-logor",
      "trojan",
      "adverse-event",
      "trojanSafety",
      "In Trojan et al. matching-adjusted indirect comparison for second-line hepatocellular carcinoma, the matched-adjusted unanchored log odds ratio for severe treatment-related fatigue with cabozantinib versus ramucirumab was 2.72 (confidence interval 1.23 to 4.22, P = 0.0004).",
    ],
  ],
});
