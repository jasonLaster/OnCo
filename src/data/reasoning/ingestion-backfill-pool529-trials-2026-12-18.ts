import type { Endpoint } from "@/lib/reasoning/argument-schema";
import batch from "../paper-results-fulltext-pool529-trials-2026-12-18.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const cellTherapy = { kind: "procedure", id: "cd19-car-t-cell-infusion" } as const;
const combined = { kind: "strategy", id: "cd19-car-t-with-btk-inhibition" } as const;
const designs = {
  defi: { slice: "soft-tissue-sarcoma", population: { cancer: "desmoid-tumour" }, intervention: ["nirogacestat"], comparatorKind: "none" },
  pitvin: { slice: "vulvar-cancer", population: { cancer: "vulvar", vulvarSetting: ["other"] }, intervention: ["imiquimod"], comparatorKind: "none" },
  dlbcl: { slice: "dlbcl-treatment", population: { cancer: "dlbcl", dlbclLine: ["third-line-or-later"] }, intervention: [combined], comparator: [cellTherapy], comparatorKind: "active" },
  attlas: { slice: "metastatic-nsclc", population: { cancer: "nsclc" }, intervention: ["atezolizumab", "bevacizumab", "carboplatin", "paclitaxel"], comparator: ["pemetrexed", "carboplatin"], comparatorKind: "active" },
  mono: { slice: "metastatic-nsclc", population: { cancer: "nsclc" }, intervention: [{ kind: "strategy", id: "checkpoint-inhibitor-monotherapy" }], comparatorKind: "none" },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  defi: "Only the original nirogacestat group was followed here. Fewer people remained on treatment at each later assessment.",
  pitvin: "These were precancerous vulvar lesions in a selected biopsy group. The analysis does not compare imiquimod with surgery.",
  dlbcl: "This small lymphoma subgroup had short follow-up. Patients chose treatment and the interval crosses no effect.",
  trial: "This was a post hoc tissue subset. The researchers selected the cut-offs using survival outcomes. The comparison cannot establish whether the marker changes the treatment effect.",
  uncertain: "This post hoc tissue subset used an outcome-based cut-off. The interval crosses no effect.",
  marker: "The researchers chose the cut-offs using outcomes in the same cohort. Other differences between patients may explain the association.",
};

// A single Situation cannot represent the mixture of lymphomas in the primary safety analysis.
// Bind the union explicitly and keep the claim about the mixed study population.
const lymphomas = ["dlbcl", "follicular-lymphoma", "burkitt-lymphoma", "mantle-cell-lymphoma"].map(cancer => ({ cancer }));
const mixedLimit = "The cohort included several types of B-cell lymphoma. Patients chose treatment and the groups were small. These rates cannot establish a treatment effect for any one type.";
type MixedReading = [result: string, endpoint: Endpoint, statement: string, pooled?: boolean];
const mixed: MixedReading[] = [
    ["41123227-crs", "adverse-event", "In the Luo study of relapsed or refractory B-cell lymphoma, cytokine release syndrome occurred in 61.5% of 13 people who received CAR T cells with a BTK inhibitor and 37.5% of 24 who received cells alone."],
    ["41123227-crs-all", "adverse-event", "In the Luo study of relapsed or refractory B-cell lymphoma, 17 of 37 people who received CAR T cells with or without a BTK inhibitor developed cytokine release syndrome.", true],
    ["41123227-crs-severe", "adverse-event", "In the Luo study of relapsed or refractory B-cell lymphoma, 1 of 37 people who received CAR T cells with or without a BTK inhibitor developed grade 3 cytokine release syndrome.", true],
    ["41123227-neuro", "adverse-event", "In the Luo study of relapsed or refractory B-cell lymphoma, 1 of 37 people who received CAR T cells with or without a BTK inhibitor developed grade 3 neurotoxicity.", true],
    ["41123227-leukopenia", "adverse-event", "In the Luo study of relapsed or refractory B-cell lymphoma, grade 3 to 4 leukopenia occurred in 92.3% of 13 people who received CAR T cells with a BTK inhibitor and 91.7% of 24 who received cells alone."],
    ["41123227-lymphopenia", "adverse-event", "In the Luo study of relapsed or refractory B-cell lymphoma, grade 3 to 4 lymphopenia occurred in 92.3% of 13 people who received CAR T cells with a BTK inhibitor and 95.8% of 24 who received cells alone."],
    ["41123227-neutropenia", "adverse-event", "In the Luo study of relapsed or refractory B-cell lymphoma, grade 3 to 4 neutropenia occurred in 92.3% of 13 people who received CAR T cells with a BTK inhibitor and 100% of 24 who received cells alone."],
    ["41123227-thrombocytopenia", "adverse-event", "In the Luo study of relapsed or refractory B-cell lymphoma, grade 3 to 4 thrombocytopenia occurred in 46.2% of 13 people who received CAR T cells with a BTK inhibitor and 37.5% of 24 who received cells alone."],
    ["41123227-anaemia", "adverse-event", "In the Luo study of relapsed or refractory B-cell lymphoma, grade 3 to 4 anaemia occurred in 30.8% of 13 people who received CAR T cells with a BTK inhibitor and 50% of 24 who received cells alone."],
    ["41123227-infections", "adverse-event", "In the Luo study of relapsed or refractory B-cell lymphoma, infection occurred within one month in 15% of 13 people who received CAR T cells with a BTK inhibitor and 25% of 24 who received cells alone."],
    ["41123227-leukopenia-pooled", "adverse-event", "In the Luo study of relapsed or refractory B-cell lymphoma, 34 of 37 people who received CAR T cells with or without a BTK inhibitor developed grade 3 or higher leukopenia.", true],
    ["41123227-lymphopenia-pooled", "adverse-event", "In the Luo study of relapsed or refractory B-cell lymphoma, 35 of 37 people who received CAR T cells with or without a BTK inhibitor developed grade 3 or higher lymphopenia.", true],
    ["41123227-neutropenia-pooled", "adverse-event", "In the Luo study of relapsed or refractory B-cell lymphoma, 36 of 37 people who received CAR T cells with or without a BTK inhibitor developed grade 3 or higher neutropenia.", true],
    ["41123227-thrombocytopenia-pooled", "adverse-event", "In the Luo study of relapsed or refractory B-cell lymphoma, 15 of 37 people who received CAR T cells with or without a BTK inhibitor developed grade 3 or higher thrombocytopenia.", true],
    ["41123227-anaemia-pooled", "adverse-event", "In the Luo study of relapsed or refractory B-cell lymphoma, 16 of 37 people who received CAR T cells with or without a BTK inhibitor developed grade 3 or higher anaemia.", true],
    ["41123227-orr", "objective-response", "In the Luo study of relapsed or refractory B-cell lymphoma, the best objective response rate was 84.6% among 13 people who received CAR T cells with a BTK inhibitor and 66.7% among 24 who received cells alone."],
    ["41123227-cr", "complete-response", "In the Luo study of relapsed or refractory B-cell lymphoma, the best complete response rate was 61.5% among 13 people who received CAR T cells with a BTK inhibitor and 25% among 24 who received cells alone."],
    ["41123227-all-os", "overall-survival", "In the Luo study of relapsed or refractory B-cell lymphoma, the hazard ratio for overall survival with CAR T cells plus a BTK inhibitor versus cells alone was 0.13 (95% confidence interval 0.02 to 1.1), with a log-rank p value of 0.029 despite the interval crossing no effect."],
    ["41123227-all-pfs", "progression-free-survival", "In the Luo study of relapsed or refractory B-cell lymphoma, the hazard ratio for progression-free survival with CAR T cells plus a BTK inhibitor versus cells alone was 0.52 (95% confidence interval 0.18 to 1.46)."],
    ["41123227-dual-os", "overall-survival", "In the Luo study of relapsed or refractory B-cell lymphoma, in the subgroup with dual expressor lymphoma, the hazard ratio for overall survival with CAR T cells plus a BTK inhibitor versus cells alone was 0.31 (95% confidence interval 0.03 to 3.48)."],
    ["41123227-dual-pfs", "progression-free-survival", "In the Luo study of relapsed or refractory B-cell lymphoma, in the subgroup with dual expressor lymphoma, the hazard ratio for progression-free survival with CAR T cells plus a BTK inhibitor versus cells alone was 0.59 (95% confidence interval 0.09 to 3.65)."],
    ["41123227-stage-os", "overall-survival", "In the Luo study of relapsed or refractory B-cell lymphoma, in the subgroup with advanced Ann Arbor stage, the hazard ratio for overall survival with CAR T cells plus a BTK inhibitor versus cells alone was 0.24 (95% confidence interval 0.03 to 2.05)."],
    ["41123227-stage-pfs", "progression-free-survival", "In the Luo study of relapsed or refractory B-cell lymphoma, in the subgroup with advanced Ann Arbor stage, the hazard ratio for progression-free survival with CAR T cells plus a BTK inhibitor versus cells alone was 0.59 (95% confidence interval 0.18 to 1.92)."],
    ["41123227-extranodal-os", "overall-survival", "In the Luo study of relapsed or refractory B-cell lymphoma, in the subgroup with extranodal involvement, the hazard ratio for overall survival with CAR T cells plus a BTK inhibitor versus cells alone was 0.21 (95% confidence interval 0.03 to 1.76)."],
    ["41123227-extranodal-pfs", "progression-free-survival", "In the Luo study of relapsed or refractory B-cell lymphoma, in the subgroup with extranodal involvement, the hazard ratio for progression-free survival with CAR T cells plus a BTK inhibitor versus cells alone was 0.7 (95% confidence interval 0.23 to 2.2)."],
    ["41123227-prior-os", "overall-survival", "In the Luo study of relapsed or refractory B-cell lymphoma, in the subgroup with at least 3 prior lines of treatment, the hazard ratio for overall survival with CAR T cells plus a BTK inhibitor versus cells alone was 0.17 (95% confidence interval 0.02 to 1.48)."],
    ["41123227-prior-pfs", "progression-free-survival", "In the Luo study of relapsed or refractory B-cell lymphoma, in the subgroup with at least 3 prior lines of treatment, the hazard ratio for progression-free survival with CAR T cells plus a BTK inhibitor versus cells alone was 0.29 (95% confidence interval 0.06 to 1.32)."],
    ["41123227-refractory-os", "overall-survival", "In the Luo study of relapsed or refractory B-cell lymphoma, in the subgroup with primary refractory disease, the hazard ratio for overall survival with CAR T cells plus a BTK inhibitor versus cells alone was 0.21 (95% confidence interval 0.02 to 1.73)."],
    ["41123227-refractory-pfs", "progression-free-survival", "In the Luo study of relapsed or refractory B-cell lymphoma, in the subgroup with primary refractory disease, the hazard ratio for progression-free survival with CAR T cells plus a BTK inhibitor versus cells alone was 0.4 (95% confidence interval 0.11 to 1.44)."],
];
const contrast = (pooled?: boolean) => pooled
  ? { intervention: [{ kind: "strategy" as const, id: "cd19-car-t-with-or-without-btk-inhibition" }], comparator: [] }
  : { intervention: [combined], comparator: [cellTherapy] };
const additions = {
  "soft-tissue-sarcoma": {
    cohorts: [
      { id: "p529-defi", trial: "defi", containedIn: "p13-rare-defi", n: 70, description: "DeFi adults originally assigned nirogacestat" },
      { id: "p529-defi-treated", trial: "defi", containedIn: "p529-defi", n: 69, description: "DeFi participants who took nirogacestat in the original active arm" },
    ], bindings: [], claims: [], defeaters: [],
  },
  "vulvar-cancer": {
    cohorts: [{ id: "p529-pitvin", trial: "pitvin", n: 38, description: "PITVIN per-protocol imiquimod biopsy subset with high-grade vulvar intraepithelial lesions" }],
    bindings: [], claims: [], defeaters: [],
  },
  "dlbcl-treatment": {
    cohorts: [{ id: "p529-luo", trial: "luo-cart-btki", n: 37, description: "Luo and colleagues, treated adults with relapsed or refractory B-cell lymphoma" }],
    bindings: mixed.map(([result, endpoint, , pooled]) => ({
      result, endpoint, population: lymphomas, ...contrast(pooled), comparatorKind: pooled ? "none" : "active",
    })),
    claims: mixed.map(([result, endpoint, statement, pooled]) => ({
      id: result + "-claim", statement, situation: { cancer: "non-hodgkin-lymphoma" }, ...contrast(pooled),
      kind: endpoint === "adverse-event" ? "safety" : "rate", outcome: { endpoint },
      evidence: [{ result, direction: "supports", inference: pooled ? "rate-description" : "observational-comparison",
        applicability: { cancer: mixedLimit } }],
    })),
    defeaters: mixed.map(([result, , , pooled]) => ({
      id: result + "-limit", target: { claim: result + "-claim" }, basis: { result }, kind: "undercutting",
      status: pooled ? "open" : "residual", statement: pooled ? "This pooled rate has no control group. " + mixedLimit : mixedLimit,
    })),
  },
  "metastatic-nsclc": {
    cohorts: [
      { id: "p529-bang", n: 143, description: "Bang and colleagues, patients with usable tissue after resistance to EGFR inhibitors" },
      { id: "p529-attlas", trial: "attlas", n: 54, containedIn: "p529-bang", description: "ATTLAS tissue subset after resistance to EGFR inhibitors" },
      { id: "p529-ici", n: 89, containedIn: "p529-bang", description: "Separate checkpoint inhibitor monotherapy cohort at Samsung Medical Center" },
    ], bindings: [], claims: [], defeaters: [],
  },
} satisfies SliceAdditions;

export const pool529 = definePool({
  pool: 529, results: batch, additions, designs, limits,
  rules: {
    // The only randomised readings are post hoc ATTLAS subsets whose marker cut-offs were chosen on survival.
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.cohort === "p529-attlas" ? "randomized-subgroup" : r.cohort === "p529-luo" ? "observational-comparison" : r.cohort === "p529-ici" ? "prognostic-association" : "rate-description",
    uncontrolled: { when: (_, c) => c.design.comparatorKind === "none", note: "There is no concurrent treatment control in this analysis." },
  },
  readings: [
    ["41115259-pfs", "defi", "progression-free-survival", "defi", "In DeFi, among adults assigned nirogacestat for progressing desmoid tumours, median progression-free survival was not reached after 12 events in 70 people."],
    ["41115259-pfs-1", "defi", "progression-free-survival", "defi", "In DeFi, among adults assigned nirogacestat for progressing desmoid tumours, an estimated 84.7% were alive without progression at year 1 (95% confidence interval 72.5% to 91.7%)."],
    ["41115259-pfs-2", "defi", "progression-free-survival", "defi", "In DeFi, among adults assigned nirogacestat for progressing desmoid tumours, an estimated 78.8% were alive without progression at year 2 (95% confidence interval 65.6% to 87.4%)."],
    ["41115259-pfs-3", "defi", "progression-free-survival", "defi", "In DeFi, among adults assigned nirogacestat for progressing desmoid tumours, an estimated 78.8% were alive without progression at year 3 (95% confidence interval 65.6% to 87.4%)."],
    ["41115259-pfs-4", "defi", "progression-free-survival", "defi", "In DeFi, among adults assigned nirogacestat for progressing desmoid tumours, an estimated 78.8% were alive without progression at year 4 (95% confidence interval 65.6% to 87.4%)."],
    ["41115259-orr-1", "defi", "objective-response", "defi", "In DeFi, among adults assigned nirogacestat for progressing desmoid tumours, 24 of 70 had a confirmed response through year 1 (34.3%)."],
    ["41115259-orr-2", "defi", "objective-response", "defi", "In DeFi, among adults assigned nirogacestat for progressing desmoid tumours, 29 of 70 had a confirmed response through year 2 (41.4%)."],
    ["41115259-orr-3", "defi", "objective-response", "defi", "In DeFi, among adults assigned nirogacestat for progressing desmoid tumours, 31 of 70 had a confirmed response through year 3 (44.3%)."],
    ["41115259-orr-4", "defi", "objective-response", "defi", "In DeFi, among adults assigned nirogacestat for progressing desmoid tumours, 32 of 70 had a confirmed response through year 4 (45.7%)."],
    ["41115259-cr", "defi", "complete-response", "defi", "In DeFi, among adults assigned nirogacestat for progressing desmoid tumours, 8 of 70 had a complete response through year 4."],
    ["41115259-stop", "defi", "treatment-discontinuation", "defi", "In DeFi, among adults assigned nirogacestat for progressing desmoid tumours, 54 of 70 stopped study treatment through year 4 for any reason, including the end of the extension."],
    ["41115259-ae-stop", "defi", "treatment-discontinuation", "defi", "In DeFi, among adults assigned nirogacestat for progressing desmoid tumours, 18 of 70 stopped treatment because of an adverse event through year 4."],
    ["41115259-late-stop", "defi", "treatment-discontinuation", "defi", "In DeFi, four people with progressing desmoid tumours stopped nirogacestat because of adverse events between years 2 and 4."],
    ["41120128-quick", "pitvin", "clinical-complete-response", "pitvin", "In the PITVIN biopsy study of imiquimod for high-grade precancerous vulvar lesions, 27 of 38 had a complete clinical response at 16 weeks."],
    ["41120128-slow", "pitvin", "clinical-complete-response", "pitvin", "In the PITVIN biopsy study of imiquimod for high-grade precancerous vulvar lesions, 4 of 38 had a delayed complete response by 6 months."],
    ["41123227-dlbcl-os", "dlbcl", "overall-survival", "dlbcl", "In the Luo subgroup with relapsed or refractory diffuse large B-cell lymphoma, the hazard ratio for overall survival with CAR T cells plus a BTK inhibitor versus cells alone was 0.16 (95% confidence interval 0.02 to 1.29), with a log-rank p value of 0.049 despite the interval crossing no effect."],
    ["41123227-dlbcl-pfs", "dlbcl", "progression-free-survival", "dlbcl", "In the Luo subgroup with relapsed or refractory diffuse large B-cell lymphoma, the hazard ratio for progression-free survival with CAR T cells plus a BTK inhibitor versus cells alone was 0.69 (95% confidence interval 0.23 to 2.06)."],
    ["41173494-til", "attlas", "progression-free-survival", "trial", "In the post hoc ATTLAS subset with lung cancer resistant to EGFR inhibitors and higher tumour-infiltrating lymphocyte density in the cancer area, the progression-free survival hazard ratio for atezolizumab, bevacizumab, carboplatin and paclitaxel versus pemetrexed and carboplatin was 0.42 (95% confidence interval 0.19 to 0.91)."],
    ["41173494-ec", "attlas", "progression-free-survival", "uncertain", "In the post hoc ATTLAS subset with lung cancer resistant to EGFR inhibitors and higher endothelial cell density in the cancer area, the progression-free survival hazard ratio for atezolizumab, bevacizumab, carboplatin and paclitaxel versus pemetrexed and carboplatin was 0.29 (95% confidence interval 0.07 to 1.15)."],
    ["41173494-mono-ip-pfs", "mono", "progression-free-survival", "marker", "In the Bang cohort receiving checkpoint inhibitor monotherapy for lung cancer after resistance to EGFR inhibitors, the unadjusted hazard ratio for progression-free survival comparing inflamed with other immune phenotypes was 0.48 (95% confidence interval 0.26 to 0.9)."],
    ["41173494-mono-til-pfs", "mono", "progression-free-survival", "marker", "In the Bang cohort receiving checkpoint inhibitor monotherapy for lung cancer after resistance to EGFR inhibitors, the unadjusted hazard ratio for progression-free survival comparing high tumour-infiltrating lymphocyte density in the cancer area with low tumour-infiltrating lymphocyte density in the cancer area was 0.41 (95% confidence interval 0.21 to 0.79)."],
    ["41173494-mono-ec-pfs", "mono", "progression-free-survival", "marker", "In the Bang cohort receiving checkpoint inhibitor monotherapy for lung cancer after resistance to EGFR inhibitors, the unadjusted hazard ratio for progression-free survival comparing high endothelial cell density in the cancer area with low endothelial cell density in the cancer area was 0.44 (95% confidence interval 0.28 to 0.71)."],
    ["41173494-mono-fib-pfs", "mono", "progression-free-survival", "marker", "In the Bang cohort receiving checkpoint inhibitor monotherapy for lung cancer after resistance to EGFR inhibitors, the unadjusted hazard ratio for progression-free survival comparing high fibroblast density in cancer and stroma with low fibroblast density in cancer and stroma was 1.68 (95% confidence interval 1.05 to 2.68)."],
    ["41173494-mono-ip-os", "mono", "overall-survival", "marker", "In the Bang cohort receiving checkpoint inhibitor monotherapy for lung cancer after resistance to EGFR inhibitors, the unadjusted hazard ratio for overall survival comparing inflamed with other immune phenotypes was 0.91 (95% confidence interval 0.49 to 1.7)."],
    ["41173494-mono-til-pfs-adjusted", "mono", "progression-free-survival", "marker", "In the Bang cohort receiving checkpoint inhibitor monotherapy for lung cancer after resistance to EGFR inhibitors, the adjusted hazard ratio for progression-free survival comparing high tumour-infiltrating lymphocyte density in the cancer area with low tumour-infiltrating lymphocyte density in the cancer area was 0.5 (95% confidence interval 0.23 to 1.05)."],
    ["41173494-mono-til-os", "mono", "overall-survival", "marker", "In the Bang cohort receiving checkpoint inhibitor monotherapy for lung cancer after resistance to EGFR inhibitors, the unadjusted hazard ratio for overall survival comparing high tumour-infiltrating lymphocyte density in the cancer area with low tumour-infiltrating lymphocyte density in the cancer area was 0.59 (95% confidence interval 0.29 to 1.18)."],
    ["41173494-mono-til-os-adjusted", "mono", "overall-survival", "marker", "In the Bang cohort receiving checkpoint inhibitor monotherapy for lung cancer after resistance to EGFR inhibitors, the adjusted hazard ratio for overall survival comparing high tumour-infiltrating lymphocyte density in the cancer area with low tumour-infiltrating lymphocyte density in the cancer area was 0.71 (95% confidence interval 0.32 to 1.59)."],
    ["41173494-mono-ec-pfs-adjusted", "mono", "progression-free-survival", "marker", "In the Bang cohort receiving checkpoint inhibitor monotherapy for lung cancer after resistance to EGFR inhibitors, the adjusted hazard ratio for progression-free survival comparing high endothelial cell density in the cancer area with low endothelial cell density in the cancer area was 0.44 (95% confidence interval 0.26 to 0.73)."],
    ["41173494-mono-ec-os", "mono", "overall-survival", "marker", "In the Bang cohort receiving checkpoint inhibitor monotherapy for lung cancer after resistance to EGFR inhibitors, the unadjusted hazard ratio for overall survival comparing high endothelial cell density in the cancer area with low endothelial cell density in the cancer area was 0.65 (95% confidence interval 0.4 to 1.05)."],
    ["41173494-mono-ec-os-adjusted", "mono", "overall-survival", "marker", "In the Bang cohort receiving checkpoint inhibitor monotherapy for lung cancer after resistance to EGFR inhibitors, the adjusted hazard ratio for overall survival comparing high endothelial cell density in the cancer area with low endothelial cell density in the cancer area was 0.64 (95% confidence interval 0.37 to 1.12)."],
    ["41173494-mono-fib-pfs-adjusted", "mono", "progression-free-survival", "marker", "In the Bang cohort receiving checkpoint inhibitor monotherapy for lung cancer after resistance to EGFR inhibitors, the adjusted hazard ratio for progression-free survival comparing high fibroblast density in cancer and stroma with low fibroblast density in cancer and stroma was 1.89 (95% confidence interval 1.17 to 3.08)."],
    ["41173494-mono-fib-os", "mono", "overall-survival", "marker", "In the Bang cohort receiving checkpoint inhibitor monotherapy for lung cancer after resistance to EGFR inhibitors, the unadjusted hazard ratio for overall survival comparing high fibroblast density in cancer and stroma with low fibroblast density in cancer and stroma was 1.49 (95% confidence interval 0.91 to 2.43)."],
    ["41173494-mono-fib-os-adjusted", "mono", "overall-survival", "marker", "In the Bang cohort receiving checkpoint inhibitor monotherapy for lung cancer after resistance to EGFR inhibitors, the adjusted hazard ratio for overall survival comparing high fibroblast density in cancer and stroma with low fibroblast density in cancer and stroma was 1.61 (95% confidence interval 0.95 to 2.7)."],
    ["41173494-mono-tls-pfs", "mono", "progression-free-survival", "marker", "In the Bang cohort receiving checkpoint inhibitor monotherapy for lung cancer after resistance to EGFR inhibitors, the unadjusted hazard ratio for progression-free survival comparing high tertiary lymphoid structure area per cancer area with low tertiary lymphoid structure area per cancer area was 0.65 (95% confidence interval 0.36 to 1.16)."],
    ["41173494-mono-tls-pfs-adjusted", "mono", "progression-free-survival", "marker", "In the Bang cohort receiving checkpoint inhibitor monotherapy for lung cancer after resistance to EGFR inhibitors, the adjusted hazard ratio for progression-free survival comparing high tertiary lymphoid structure area per cancer area with low tertiary lymphoid structure area per cancer area was 0.96 (95% confidence interval 0.52 to 1.77)."],
    ["41173494-mono-tls-os", "mono", "overall-survival", "marker", "In the Bang cohort receiving checkpoint inhibitor monotherapy for lung cancer after resistance to EGFR inhibitors, the unadjusted hazard ratio for overall survival comparing high tertiary lymphoid structure area per cancer area with low tertiary lymphoid structure area per cancer area was 0.67 (95% confidence interval 0.36 to 1.26)."],
    ["41173494-mono-tls-os-adjusted", "mono", "overall-survival", "marker", "In the Bang cohort receiving checkpoint inhibitor monotherapy for lung cancer after resistance to EGFR inhibitors, the adjusted hazard ratio for overall survival comparing high tertiary lymphoid structure area per cancer area with low tertiary lymphoid structure area per cancer area was 0.89 (95% confidence interval 0.45 to 1.76)."],
  ],
});
