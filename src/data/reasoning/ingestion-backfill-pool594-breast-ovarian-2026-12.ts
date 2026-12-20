import batch from "../paper-results-fulltext-pool594-breast-ovarian-2026-12.json";
import { definePool, type SliceAdditions } from "./ingestion-pool";

const additions = {
  "ovarian-recurrent": {
    cohorts: [
      {"id": "p594-nova", "description": "NOVA tumour samples with known repair gene status", "n": 331, "containedIn": "ovrec-nova-nongbrca"},
      {"id": "p594-bi", "description": "NOVA, Biallelic somatic BRCA mutation", "n": 43, "containedIn": "p594-somatic"},
      {"id": "p594-somatic", "description": "NOVA, Somatic BRCA mutation", "n": 48, "containedIn": "p594-nova"},
      {"id": "p594-wt", "description": "NOVA, BRCA wild type", "n": 283, "containedIn": "p594-nova"},
      {"id": "p594-other", "description": "NOVA, BRCA wild type with another repair gene mutation", "n": 41, "containedIn": "p594-wt"},
      {"id": "p594-neither", "description": "NOVA, BRCA and other repair genes wild type", "n": 242, "containedIn": "p594-wt"},
      {"id": "p594-other-bi", "description": "NOVA, BRCA wild type with a biallelic non-BRCA repair mutation", "n": 18, "containedIn": "p594-other"},
      {"id": "p594-other-mono", "description": "NOVA, BRCA wild type with a monoallelic or unclassified non-BRCA repair mutation", "n": 23, "containedIn": "p594-other"},
      {"id": "p594-high", "description": "NOVA, BRCA and other repair genes wild type with high genomic instability", "n": 88, "containedIn": "p594-neither"},
      {"id": "p594-low", "description": "NOVA, BRCA and other repair genes wild type with low genomic instability", "n": 123, "containedIn": "p594-neither"},
      {"id": "p594-repair-4", "description": "NOVA, Non-BRCA repair mutations, Group 1, Biallelic", "n": 13, "containedIn": "p594-other"},
      {"id": "p594-repair-5", "description": "NOVA, Non-BRCA repair mutations, Group 1, Monoallelic", "n": 3, "containedIn": "p594-other"},
      {"id": "p594-repair-7", "description": "NOVA, Non-BRCA repair mutations, Group 2, Biallelic", "n": 5, "containedIn": "p594-other"},
      {"id": "p594-repair-8", "description": "NOVA, Non-BRCA repair mutations, Group 2, Monoallelic", "n": 20, "containedIn": "p594-other"},
      {"id": "p594-repair-17", "description": "NOVA, Non-BRCA repair mutations, GIS score <42", "n": 11, "containedIn": "p594-other"},
      {"id": "p594-repair-18", "description": "NOVA, Non-BRCA repair mutations, GIS score ≥42", "n": 25, "containedIn": "p594-other"},
    ],
    claims: [], bindings: [], defeaters: [],
  },
  "tnbc-residual": {
    cohorts: [{ id: "p594-levee", description: "LeVee surgical cohort", n: 118 }],
    claims: [], bindings: [], defeaters: [],
  },
  "breast-surgery": {
    cohorts: [{ id: "p594-comen", description: "Comen preoperative pilot", n: 5 }],
    claims: [], bindings: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

export const pool594 = definePool({
  pool: 594, results: batch, additions,
  designs: {
    nova: { slice: "ovarian-recurrent", population: { cancer: "platinum-sensitive-ovarian-cancer", germlineBrca: ["no-variant"] }, intervention: ["niraparib"], comparator: [], comparatorKind: "placebo" },
    pilot: { slice: "breast-surgery", population: { cancer: "breast-cancer", breastProcedure: ["planning"] }, intervention: ["ipilimumab", "nivolumab", {kind: "procedure", id: "cryoablation"}], comparator: [], comparatorKind: "none" },
    tnbc: { slice: "tnbc-residual", population: { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["neoadjuvant"] }, intervention: ["pembrolizumab", {kind: "strategy", id: "chemotherapy"}], comparator: [], comparatorKind: "none" },
  },
  limits: {
    post: "These overlapping biomarker groups were examined after the fact without correction for multiple testing. Some were very small. The paper does not specify the starting point for progression-free survival.",
    pilot: "This small pilot had no control group. An unplanned axillary operation was delayed. Exemestane was another possible cause of the liver injury.",
    records: "This retrospective study could not separate the effects of completing treatment from the reasons patients stopped early.",
    survival: "Follow-up was short. The survival plots start with one fewer responder than the response analysis. Response groups were defined at surgery.",
  },
  rules: {
    kind: () => "rate",
    inference: r => r.groupBasis === "assigned-treatment" ? "randomized-subgroup" :
      r.cohort === "p594-comen" ? "single-arm" : r.groupBasis === "received-treatment" ? "observational-comparison" :
      r.groupBasis === "single-group" ? "observational-rate" : "prognostic-association",
    uncontrolled: { when: r => r.groupBasis !== "assigned-treatment", note: "There was no randomised comparison." },
  },
  readings: [
    ["36970052-bi-hr", "nova", "progression-free-survival", "post", "In NOVA’s post hoc analysis of platinum-sensitive recurrent ovarian cancer without an inherited BRCA mutation (Biallelic somatic BRCA mutation), the progression-free survival hazard ratio for niraparib maintenance versus placebo was 0.32 (95% CI 0.09 to 1.11)."],
    ["36970052-bi-median", "nova", "progression-free-survival", "post", "In NOVA’s post hoc analysis of platinum-sensitive recurrent ovarian cancer without an inherited BRCA mutation (Biallelic somatic BRCA mutation), median progression-free survival was 20.9 months with niraparib maintenance and was 11.0 months with placebo."],
    ["36970052-somatic-hr", "nova", "progression-free-survival", "post", "In NOVA’s post hoc analysis of platinum-sensitive recurrent ovarian cancer without an inherited BRCA mutation (Somatic BRCA mutation), the progression-free survival hazard ratio for niraparib maintenance versus placebo was 0.27 (95% CI 0.08 to 0.88)."],
    ["36970052-somatic-median", "nova", "progression-free-survival", "post", "In NOVA’s post hoc analysis of platinum-sensitive recurrent ovarian cancer without an inherited BRCA mutation (Somatic BRCA mutation), median progression-free survival was 20.9 months with niraparib maintenance and was 11.0 months with placebo."],
    ["36970052-wt-hr", "nova", "progression-free-survival", "post", "In NOVA’s post hoc analysis of platinum-sensitive recurrent ovarian cancer without an inherited BRCA mutation (BRCA wild type), the progression-free survival hazard ratio for niraparib maintenance versus placebo was 0.47 (95% CI 0.34 to 0.64)."],
    ["36970052-wt-median", "nova", "progression-free-survival", "post", "In NOVA’s post hoc analysis of platinum-sensitive recurrent ovarian cancer without an inherited BRCA mutation (BRCA wild type), median progression-free survival was 7.4 months with niraparib maintenance and was 3.9 months with placebo."],
    ["36970052-other-hr", "nova", "progression-free-survival", "post", "In NOVA’s post hoc analysis of platinum-sensitive recurrent ovarian cancer without an inherited BRCA mutation (BRCA wild type with another repair gene mutation), the progression-free survival hazard ratio for niraparib maintenance versus placebo was 0.31 (95% CI 0.13 to 0.77)."],
    ["36970052-other-median", "nova", "progression-free-survival", "post", "In NOVA’s post hoc analysis of platinum-sensitive recurrent ovarian cancer without an inherited BRCA mutation (BRCA wild type with another repair gene mutation), median progression-free survival was 6.2 months with niraparib maintenance and was 3.8 months with placebo."],
    ["36970052-neither-hr", "nova", "progression-free-survival", "post", "In NOVA’s post hoc analysis of platinum-sensitive recurrent ovarian cancer without an inherited BRCA mutation (BRCA and other repair genes wild type), the progression-free survival hazard ratio for niraparib maintenance versus placebo was 0.49 (95% CI 0.35 to 0.7)."],
    ["36970052-neither-median", "nova", "progression-free-survival", "post", "In NOVA’s post hoc analysis of platinum-sensitive recurrent ovarian cancer without an inherited BRCA mutation (BRCA and other repair genes wild type), median progression-free survival was 7.4 months with niraparib maintenance and was 4.2 months with placebo."],
    ["36970052-other-bi-hr", "nova", "progression-free-survival", "post", "In NOVA’s post hoc analysis of platinum-sensitive recurrent ovarian cancer without an inherited BRCA mutation (BRCA wild type with a biallelic non-BRCA repair mutation), the progression-free survival hazard ratio for niraparib maintenance versus placebo was 0.22 (95% CI 0.05 to 0.89)."],
    ["36970052-other-bi-median", "nova", "progression-free-survival", "post", "In NOVA’s post hoc analysis of platinum-sensitive recurrent ovarian cancer without an inherited BRCA mutation (BRCA wild type with a biallelic non-BRCA repair mutation), median progression-free survival was 15.7 months with niraparib maintenance and was 4.5 months with placebo."],
    ["36970052-other-mono-hr", "nova", "progression-free-survival", "post", "In NOVA’s post hoc analysis of platinum-sensitive recurrent ovarian cancer without an inherited BRCA mutation (BRCA wild type with a monoallelic or unclassified non-BRCA repair mutation), the progression-free survival hazard ratio for niraparib maintenance versus placebo was 0.91 (95% CI 0.35 to 2.34)."],
    ["36970052-other-mono-median", "nova", "progression-free-survival", "post", "In NOVA’s post hoc analysis of platinum-sensitive recurrent ovarian cancer without an inherited BRCA mutation (BRCA wild type with a monoallelic or unclassified non-BRCA repair mutation), median progression-free survival was 4.8 months with niraparib maintenance and was 3.7 months with placebo."],
    ["36970052-high-hr", "nova", "progression-free-survival", "post", "In NOVA’s post hoc analysis of platinum-sensitive recurrent ovarian cancer without an inherited BRCA mutation (BRCA and other repair genes wild type with high genomic instability), the progression-free survival hazard ratio for niraparib maintenance versus placebo was 0.33 (95% CI 0.18 to 0.61)."],
    ["36970052-high-median", "nova", "progression-free-survival", "post", "In NOVA’s post hoc analysis of platinum-sensitive recurrent ovarian cancer without an inherited BRCA mutation (BRCA and other repair genes wild type with high genomic instability), median progression-free survival was 9.3 months with niraparib maintenance and was 3.8 months with placebo."],
    ["36970052-low-hr", "nova", "progression-free-survival", "post", "In NOVA’s post hoc analysis of platinum-sensitive recurrent ovarian cancer without an inherited BRCA mutation (BRCA and other repair genes wild type with low genomic instability), the progression-free survival hazard ratio for niraparib maintenance versus placebo was 0.6 (95% CI 0.36 to 0.99)."],
    ["36970052-low-median", "nova", "progression-free-survival", "post", "In NOVA’s post hoc analysis of platinum-sensitive recurrent ovarian cancer without an inherited BRCA mutation (BRCA and other repair genes wild type with low genomic instability), median progression-free survival was 7.2 months with niraparib maintenance and was 4.2 months with placebo."],
    ["36970052-repair-4", "nova", "progression-free-survival", "post", "In NOVA’s post hoc analysis of platinum-sensitive recurrent ovarian cancer without an inherited BRCA mutation (Non-BRCA repair mutations, RAD51C, RAD51D or PALB2, Biallelic), median progression-free survival was 15.7 months with niraparib maintenance and was 7.2 months with placebo."],
    ["36970052-repair-5", "nova", "progression-free-survival", "post", "In NOVA’s post hoc analysis of platinum-sensitive recurrent ovarian cancer without an inherited BRCA mutation (Non-BRCA repair mutations, RAD51C, RAD51D or PALB2, Monoallelic), median progression-free survival was not reached with niraparib maintenance and was 7.26 months with placebo."],
    ["36970052-repair-7", "nova", "progression-free-survival", "post", "In NOVA’s post hoc analysis of platinum-sensitive recurrent ovarian cancer without an inherited BRCA mutation (Non-BRCA repair mutations, other genes in the supplementary analysis, Biallelic), median progression-free survival was not reached with niraparib maintenance and was 3.6 months with placebo."],
    ["36970052-repair-8", "nova", "progression-free-survival", "post", "In NOVA’s post hoc analysis of platinum-sensitive recurrent ovarian cancer without an inherited BRCA mutation (Non-BRCA repair mutations, other genes in the supplementary analysis, Monoallelic), median progression-free survival was 4.0 months with niraparib maintenance and was 3.7 months with placebo."],
    ["36970052-repair-17", "nova", "progression-free-survival", "post", "In NOVA’s post hoc analysis of platinum-sensitive recurrent ovarian cancer without an inherited BRCA mutation (Non-BRCA repair mutations, genomic instability score <42), median progression-free survival was 6.2 months with niraparib maintenance and was 3.8 months with placebo."],
    ["36970052-repair-18", "nova", "progression-free-survival", "post", "In NOVA’s post hoc analysis of platinum-sensitive recurrent ovarian cancer without an inherited BRCA mutation (Non-BRCA repair mutations, genomic instability score ≥42), median progression-free survival was 5.5 months with niraparib maintenance and was 3.8 months with placebo."],
    ["38333710-surgery", "pilot", "treatment-received", "pilot", "In Comen’s early breast cancer pilot of ipilimumab, nivolumab and cryoablation before surgery, all 5 women underwent primary breast surgery without delay."],
    ["38333710-thyroid", "pilot", "adverse-event", "pilot", "In Comen’s early breast cancer pilot of ipilimumab, nivolumab and cryoablation before surgery, 3 of 5 women developed transient hyperthyroidism."],
    ["38333710-liver", "pilot", "adverse-event", "pilot", "In Comen’s early breast cancer pilot of ipilimumab, nivolumab and cryoablation before surgery, 1 of 5 women developed grade 4 liver toxicity."],
    ["38656345-pcr", "tnbc", "pathologic-complete-response", "records", "In LeVee’s early triple-negative breast cancer cohort treated with pembrolizumab and chemotherapy before surgery, 75 of 118 patients had a pathological complete response at surgery."],
    ["38656345-age-unadjusted", "tnbc", "pathologic-complete-response", "records", "In LeVee’s early triple-negative breast cancer cohort treated with pembrolizumab and chemotherapy before surgery, the unadjusted odds ratio for pathological complete response was 1.7 (95% CI 0.86 to 3.74) for under 55 years versus 55 years or older."],
    ["38656345-age-adjusted", "tnbc", "pathologic-complete-response", "records", "In LeVee’s early triple-negative breast cancer cohort treated with pembrolizumab and chemotherapy before surgery, the adjusted odds ratio for pathological complete response was 2.5 (95% CI 1.07 to 5.86) for under 55 years versus 55 years or older."],
    ["38656345-pembro-unadjusted", "tnbc", "pathologic-complete-response", "records", "In LeVee’s early triple-negative breast cancer cohort treated with pembrolizumab and chemotherapy before surgery, the unadjusted odds ratio for pathological complete response was 2.6 (95% CI 1.16 to 5.83) for at least 8 pembrolizumab cycles versus fewer than 8 pembrolizumab cycles."],
    ["38656345-pembro-adjusted", "tnbc", "pathologic-complete-response", "records", "In LeVee’s early triple-negative breast cancer cohort treated with pembrolizumab and chemotherapy before surgery, the adjusted odds ratio for pathological complete response was 2.49 (95% CI 1.06 to 5.9) for at least 8 pembrolizumab cycles versus fewer than 8 pembrolizumab cycles."],
    ["38656345-chemo-unadjusted", "tnbc", "pathologic-complete-response", "records", "In LeVee’s early triple-negative breast cancer cohort treated with pembrolizumab and chemotherapy before surgery, the unadjusted odds ratio for pathological complete response was 2.83 (95% CI 1.21 to 6.64) for completed 8 chemotherapy cycles versus did not complete 8 chemotherapy cycles."],
    ["38656345-ac-unadjusted", "tnbc", "pathologic-complete-response", "records", "In LeVee’s early triple-negative breast cancer cohort treated with pembrolizumab and chemotherapy before surgery, the unadjusted odds ratio for pathological complete response was 3.09 (95% CI 1.01 to 9.44) for more than one anthracycline and cyclophosphamide dose versus at most one dose."],
    ["38656345-idfs", "tnbc", "invasive-disease-free-survival", "survival", "In LeVee’s early triple-negative breast cancer cohort treated with pembrolizumab and chemotherapy before surgery, median invasive disease-free survival from surgery was 14 months with residual disease and was not reached after a pathological complete response."],
    ["38656345-os", "tnbc", "overall-survival", "survival", "In LeVee’s early triple-negative breast cancer cohort treated with pembrolizumab and chemotherapy before surgery, median overall survival from surgery was 22.7 months with residual disease and was not reached after a pathological complete response."],
  ],
});
