import batch from "../paper-results-fulltext-pool503-trials-2026-12-18.json";
import { DEFAULT_RULES, definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

// HOBOE admitted hormone receptor-positive tumours of either HER2 status.
const adjuvant = {
  slice: "hr-positive-cdk46",
  population: {
    cancer: "breast-cancer", menopausalStatus: ["premenopausal"],
    phase: ["adjuvant-after-primary-surgery", "post-neoadjuvant"],
    receptorStatus: ["hr-positive-her2-negative", "her2-positive"],
  },
  comparator: ["tamoxifen", "triptorelin"],
} as const;
const designs = {
  l: { ...adjuvant, intervention: ["letrozole", "triptorelin"] },
  zl: { ...adjuvant, intervention: ["zoledronic-acid", "letrozole", "triptorelin"] },
  negative: { ...adjuvant, population: { ...adjuvant.population, receptorStatus: ["hr-positive-her2-negative"] }, intervention: ["zoledronic-acid", "letrozole", "triptorelin"] },
  positive: { ...adjuvant, population: { ...adjuvant.population, receptorStatus: ["her2-positive"] }, intervention: ["zoledronic-acid", "letrozole", "triptorelin"] },
  bone: { ...adjuvant, intervention: ["zoledronic-acid", "letrozole", "triptorelin"], comparator: ["letrozole", "triptorelin"] },
  falcon: {
    slice: "metastatic-hrpos",
    population: { cancer: "breast-cancer", clinicalStage: ["III", "IV"], menopausalStatus: ["postmenopausal"], receptorStatus: ["hr-positive-her2-negative"] },
    intervention: ["fulvestrant"], comparator: ["anastrozole"],
  },
  morpho: {
    slice: "aml-mds-treatment", population: { cancer: "aml", amlSetting: ["first-remission"], flt3Status: ["itd-positive"] },
    intervention: ["gilteritinib"], comparator: [], comparatorKind: "placebo",
  },
  dual: {
    slice: "nsclc-resected",
    population: { cancer: "nsclc", resectability: ["resectable"], lungStage: ["IB", "II", "IIIA"], stagingEdition: ["ajcc-7"], phase: ["neoadjuvant"] },
    intervention: ["nivolumab", "ipilimumab"], comparator: [{ kind: "strategy", id: "platinum-doublet-chemotherapy" }],
  },
} as const satisfies Record<string, PoolDesign>;

// The overall estimate needs both the contrary subgroup result and the interaction
// alongside it. A separate reading of the subgroup alone would hide that uncertainty.
const zoledronicContrast = {
  intervention: [...designs.zl.intervention],
  comparator: [...designs.zl.comparator],
};
const additions: SliceAdditions = {
  "hr-positive-cdk46": {
    cohorts: [
      { id: "p503-hoboe", trial: "nct00412022", n: 1065, description: "Premenopausal efficacy cohort in the amended HOBOE trial." },
      { id: "p503-hoboe-treated", containedIn: "p503-hoboe", description: "Safety population grouped by treatment received." },
      { id: "p503-hoboe-positive", containedIn: "p503-hoboe", n: 145, description: "HER2-positive tumours." },
      { id: "p503-hoboe-negative", containedIn: "p503-hoboe", description: "HER2-negative tumours." },
    ],
    bindings: [{
      result: "39754976-dfs-zl", endpoint: "disease-free-survival",
      population: adjuvant.population, ...zoledronicContrast,
    }],
    claims: [{
      id: "39754976-dfs-zl-claim", kind: "effect",
      situation: adjuvant.population, ...zoledronicContrast,
      outcome: { endpoint: "disease-free-survival", timeOrigin: "randomization" },
      statement: "In HOBOE for hormone receptor-positive early breast cancer before menopause, the adjusted disease-free survival hazard ratio for zoledronic acid plus letrozole versus tamoxifen, both with triptorelin, was 0.58 overall (95% confidence interval 0.41 to 0.82), with an uncertain result in the HER2-positive group.",
      evidence: [
        { result: "39754976-dfs-zl", direction: "supports", inference: "randomized-comparison" },
        {
          result: "39754976-dfs-her2-positive", direction: "disputes", inference: "randomized-subgroup",
          overlapNote: "These women also contributed to the overall estimate.",
          applicability: {
            subgroup: "The paper does not say this subgroup was prespecified.",
            analysis: "The exploratory estimate in the smaller HER2-positive group crosses no effect.",
          },
        },
        {
          result: "39754976-her2-zl", direction: "disputes", inference: "randomized-subgroup",
          overlapNote: "The interaction tests whether the overall comparison varies by HER2 status in this same trial.",
          applicability: { analysis: "The exploratory interaction cautions against applying the average equally to both groups." },
        },
      ],
    }],
    defeaters: [{
      id: "39754976-dfs-zl-claim-limit", target: { claim: "39754976-dfs-zl-claim" },
      basis: { result: "39754976-dfs-table-zl" }, kind: "undercutting", status: "residual",
      statement: "Table 2 gives a slightly different adjusted estimate from the Results. Neither estimate resolves the uncertainty for women with HER2-positive tumours.",
    }],
  },
  "metastatic-hrpos": {
    cohorts: [
      { id: "p503-falcon", trial: "falcon-breast", n: 462, description: "All women randomised in FALCON." },
      { id: "p503-falcon-treated", containedIn: "p503-falcon", n: 460, description: "FALCON safety population." },
      { id: "p503-falcon-nonvisceral", containedIn: "p503-falcon", n: 208, description: "No visceral disease at entry." },
      { id: "p503-falcon-visceral", containedIn: "p503-falcon", description: "Visceral disease at entry." },
      { id: "p503-falcon-fulvestrant", containedIn: "p503-falcon", n: 230, description: "Assigned fulvestrant." },
      { id: "p503-falcon-anastrozole", containedIn: "p503-falcon", n: 232, description: "Assigned anastrozole." },
    ], bindings: [], claims: [], defeaters: [],
  },
  "aml-mds-treatment": {
    cohorts: [
      { id: "p503-morpho", trial: "morpho", containedIn: "aml-morpho-itt", n: 341, description: "MORPHO participants with paired marrow tests around transplant." },
      { id: "p503-morpho-detected", containedIn: "p503-morpho", n: 174, description: "Residual disease detected on either test." },
      { id: "p503-morpho-negative-both", containedIn: "p503-morpho", n: 167, description: "Neither test detected residual disease." },
      { id: "p503-morpho-positive", containedIn: "p503-morpho-detected", n: 81, description: "Placebo recipients with residual disease after excluding deaths in remission." },
      { id: "p503-morpho-negative", containedIn: "p503-morpho-negative-both", n: 82, description: "Placebo recipients with neither test positive." },
      { id: "p503-morpho-pre-both", containedIn: "p503-morpho-detected", description: "Residual disease before transplant." },
      { id: "p503-morpho-post-both", containedIn: "p503-morpho-detected", n: 71, overlapsWith: ["p503-morpho-pre-both"], description: "Residual disease after transplant, before randomisation." },
      { id: "p503-morpho-kinetics", containedIn: "p503-morpho-post-both", description: "Participants counted in the kinetics analysis in Table 8." },
    ], bindings: [], claims: [], defeaters: [],
  },
  "nsclc-resected": {
    cohorts: [
      { id: "p503-cm", trial: "checkmate-816", n: 221, description: "Concurrent randomisation to dual immunotherapy or chemotherapy before surgery." },
      { id: "p503-cm-dual", containedIn: "p503-cm", n: 113, description: "Assigned nivolumab plus ipilimumab." },
      { id: "p503-cm-rna-dual", containedIn: "p503-cm-dual", n: 55, description: "Baseline RNA available in the dual immunotherapy group." },
      { id: "p503-cm-rna-chemo", containedIn: "p503-cm", n: 54, description: "Baseline RNA available in the chemotherapy group." },
      { id: "p503-cm-dna", containedIn: "p503-cm", n: 66, description: "Circulating tumour DNA evaluated." },
      { id: "p503-cm-treated", containedIn: "p503-cm", description: "Received at least one neoadjuvant dose, grouped by treatment received." },
      { id: "p503-cm-surgery", containedIn: "p503-cm", description: "Underwent definitive surgery." },
      { id: "p503-cm-cancel", containedIn: "p503-cm", description: "Surgery cancelled." },
    ], bindings: [], claims: [], defeaters: [],
  },
};

const limits = {
  dfs: "All women had hormone receptor-positive tumours and received ovarian suppression. The endpoint also counts second cancers and deaths.",
  model: "The adjusted estimates in Table 2 differ slightly from the Results quoted here. All women received ovarian suppression.",
  receptor: "The HER2 analysis was exploratory and included only hormone receptor-positive cancers. The smaller subgroup had a wide confidence interval.",
  bone: "This comparison used a multiple testing procedure. An inconclusive result cannot establish that the treatments work equally well.",
  final: "The trial lacked power to establish an overall survival benefit. The confidence interval crosses no effect.",
  site: "These subgroups come from the same trial. Each confidence interval crosses no effect and separate estimates cannot establish a treatment interaction.",
  questionnaire: "Questionnaire completion varied over time and the confidence interval crosses no effect.",
  serious: "The safety groups include treated women. Most serious events were considered unrelated to study treatment.",
  marker: "This post hoc analysis excluded missing marrow samples. The interaction depended on the model, so it cannot establish a threshold for treatment.",
  early: "This exploratory comparison lacked power. The curves crossed, with more early events on dual immunotherapy, and the confidence interval crosses no effect.",
  immature: "This exploratory analysis had immature survival data. The confidence interval crosses no effect.",
  response: "This exploratory comparison counted people who missed surgery as nonresponders. Pathological response alone cannot establish longer survival.",
  treated: "The exploratory safety comparison counted events by treatment received through a month after the last dose. It excludes people who never started treatment.",
  death: "Treatment-related deaths were counted throughout follow-up. The small number of events makes a comparison uncertain.",
};

export const pool503 = definePool({
  pool: 503, results: batch, additions, designs, limits,
  rules: {
    kind: (row, context) => row.subgroup || row.kind === "interaction-test" ? "rate" : DEFAULT_RULES.kind(row, context),
    inference: (row, context) => row.kind === "interaction-test" ? "randomized-subgroup" : DEFAULT_RULES.inference(row, context),
  },
  readings: [
    ["39754976-dfs-her2-negative", "negative", "disease-free-survival", "receptor", "In the HER2-negative group of HOBOE for hormone receptor-positive early breast cancer before menopause, the adjusted disease-free survival hazard ratio with zoledronic acid plus letrozole versus tamoxifen, both with triptorelin, was 0.46 (95% confidence interval 0.32 to 0.67)."],
    ["39754976-dfs-her2-positive", "positive", "disease-free-survival", "receptor", "In the HER2-positive group of HOBOE for hormone receptor-positive early breast cancer before menopause, the adjusted disease-free survival hazard ratio with zoledronic acid plus letrozole versus tamoxifen, both with triptorelin, was 1.67 (95% confidence interval 0.58 to 4.77)."],
    ["39754976-her2-zl", "zl", "disease-free-survival", "receptor", "In HOBOE for early breast cancer before menopause, the test of whether the disease-free survival effect of zoledronic acid plus letrozole versus tamoxifen with triptorelin differed by HER2 status gave a p-value of 0.007."],
    ["39754976-her2-l", "l", "disease-free-survival", "receptor", "In HOBOE for early breast cancer before menopause, the test of whether the disease-free survival effect of letrozole versus tamoxifen with triptorelin differed by HER2 status gave a p-value of 0.275."],
    ["39754976-dfs-l", "l", "disease-free-survival", "model", "In HOBOE after surgery for hormone receptor-positive early breast cancer before menopause, the adjusted disease-free survival hazard ratio for letrozole versus tamoxifen with triptorelin was 0.69 (95% confidence interval 0.49 to 0.97)."],
    ["39754976-dfs-ten-l", "l", "disease-free-survival", "dfs", "In HOBOE for early breast cancer before menopause, ten-year disease-free survival was 83.8% with letrozole (356 women) and 75.8% with tamoxifen (354 women), both with triptorelin."],
    ["39754976-dfs-ten-zl", "zl", "disease-free-survival", "dfs", "In HOBOE for early breast cancer before menopause, ten-year disease-free survival was 82.4% with zoledronic acid plus letrozole (355 women) and 75.8% with tamoxifen (354 women), both with triptorelin."],
    ["39754976-dfs-test-zl-l", "bone", "disease-free-survival", "bone", "In HOBOE for early breast cancer before menopause, disease-free survival did not clearly differ between letrozole plus triptorelin with zoledronic acid (355 women) and without it (356 women), with a log-rank p-value of 0.687."],
    ["39772884-os", "falcon", "overall-survival", "final", "In FALCON for advanced breast cancer after menopause without prior endocrine therapy, the hazard ratio for death with fulvestrant versus anastrozole was 0.97 (95% confidence interval 0.77 to 1.21)."],
    ["39772884-os-median", "falcon", "overall-survival", "final", "Among 462 women in FALCON with advanced breast cancer and no prior endocrine therapy, median survival was 44.8 months with fulvestrant and 42.7 months with anastrozole."],
    ["39772884-os-nonvisceral", "falcon", "overall-survival", "site", "In FALCON for advanced breast cancer without visceral disease, the hazard ratio for death with fulvestrant versus anastrozole was 0.85 (95% confidence interval 0.60 to 1.20)."],
    ["39772884-os-visceral", "falcon", "overall-survival", "site", "In FALCON for advanced breast cancer with visceral disease, the hazard ratio for death with fulvestrant versus anastrozole was 1.06 (95% confidence interval 0.80 to 1.42)."],
    ["39772884-fact", "falcon", "quality-of-life", "questionnaire", "In FALCON for advanced breast cancer, the hazard ratio for worsening of the breast cancer quality-of-life total score with fulvestrant versus anastrozole was 0.82 (95% confidence interval 0.66 to 1.03)."],
    ["39772884-toi", "falcon", "quality-of-life", "questionnaire", "In FALCON for advanced breast cancer, the hazard ratio for worsening of the Trial Outcome Index with fulvestrant versus anastrozole was 0.88 (95% confidence interval 0.70 to 1.11)."],
    ["39772884-trae", "falcon", "adverse-event", "serious", "In FALCON for advanced breast cancer, serious adverse events attributed to treatment affected 5 of 228 women on fulvestrant and 3 of 232 on anastrozole."],
    ["39772884-tr-death", "falcon", "adverse-event", "serious", "In FALCON for advanced breast cancer, there were no treatment-related deaths among 228 women given fulvestrant or 232 given anastrozole."],
    ["39772884-sae", "falcon", "adverse-event", "serious", "In FALCON for advanced breast cancer, serious adverse events affected 39 of 228 women on fulvestrant and 36 of 232 on anastrozole."],
    ["39772884-sae-stop", "falcon", "treatment-discontinuation", "serious", "In FALCON for advanced breast cancer, serious adverse events led 15 of 228 women on fulvestrant and 11 of 232 on anastrozole to stop treatment."],
    ["39772884-trae-stop", "falcon", "treatment-discontinuation", "serious", "In FALCON for advanced breast cancer, serious events attributed to treatment led 2 of 228 women on fulvestrant and 1 of 232 on anastrozole to stop treatment."],
    ["39775763-s5a-m1", "morpho", "recurrence-free-survival", "marker", "In MORPHO after transplant for acute myeloid leukaemia, the interaction between gilteritinib versus placebo and residual disease level around transplant for relapse-free survival had a p-value of 0.9516 in the interaction-only model."],
    ["39775763-s5a-m2", "morpho", "recurrence-free-survival", "marker", "In MORPHO after transplant for acute myeloid leukaemia, the interaction between gilteritinib versus placebo and residual disease level around transplant for relapse-free survival had a p-value of 0.0117 when the model included the main effect of residual disease."],
    ["39778121-efs", "dual", "event-free-survival", "early", "In CheckMate 816 for resectable non-small cell lung cancer, the hazard ratio for progression, recurrence or death with nivolumab plus ipilimumab versus chemotherapy before surgery was 0.77 (95% confidence interval 0.51 to 1.15)."],
    ["39778121-efs-three", "dual", "event-free-survival", "early", "In CheckMate 816 for resectable non-small cell lung cancer, three-year event-free survival was 56% with nivolumab plus ipilimumab before surgery (113 people) and 44% with chemotherapy (108 people)."],
    ["39778121-os", "dual", "overall-survival", "immature", "In CheckMate 816 for resectable non-small cell lung cancer, the hazard ratio for death with nivolumab plus ipilimumab versus chemotherapy before surgery was 0.73 (95% confidence interval 0.47 to 1.14)."],
    ["39778121-os-three", "dual", "overall-survival", "immature", "In CheckMate 816 for resectable non-small cell lung cancer, three-year survival was 73% with nivolumab plus ipilimumab before surgery (113 people) and 61% with chemotherapy (108 people)."],
    ["39778121-pcr-or", "dual", "pathologic-complete-response", "response", "In CheckMate 816 for resectable non-small cell lung cancer, the odds ratio for pathological complete response with nivolumab plus ipilimumab versus chemotherapy before surgery was 5.14 (95% confidence interval 1.91 to 13.80)."],
    ["39778121-pcr", "dual", "pathologic-complete-response", "response", "In CheckMate 816 for resectable non-small cell lung cancer, pathological complete response occurred in 20.4% assigned nivolumab plus ipilimumab before surgery (113 people) and 4.6% assigned chemotherapy (108 people)."],
    ["39778121-mpr", "dual", "major-pathologic-response", "response", "In CheckMate 816 for resectable non-small cell lung cancer, major pathological response occurred in 28.3% assigned nivolumab plus ipilimumab before surgery (113 people) and 14.8% assigned chemotherapy (108 people)."],
    ["39778121-sae-high", "dual", "adverse-event", "treated", "In CheckMate 816 for resectable non-small cell lung cancer, serious grade 3 or 4 adverse events affected 11 of 111 people given nivolumab plus ipilimumab before surgery and 17 of 104 given chemotherapy."],
    ["39778121-tr-sae-high", "dual", "adverse-event", "treated", "In CheckMate 816 for resectable non-small cell lung cancer, serious grade 3 or 4 treatment-related events affected 6 of 111 people given nivolumab plus ipilimumab before surgery and 13 of 104 given chemotherapy."],
    ["39778121-trae-high", "dual", "adverse-event", "treated", "In CheckMate 816 for resectable non-small cell lung cancer, grade 3 or 4 treatment-related events affected 15 of 111 people given nivolumab plus ipilimumab before surgery and 38 of 104 given chemotherapy."],
    ["39778121-ae-high", "dual", "adverse-event", "treated", "In CheckMate 816 for resectable non-small cell lung cancer, grade 3 or 4 adverse events of any cause affected 22 of 111 people given nivolumab plus ipilimumab before surgery and 47 of 104 given chemotherapy."],
    ["39778121-stop", "dual", "treatment-discontinuation", "treated", "In CheckMate 816 for resectable non-small cell lung cancer, adverse events of any cause led 6 of 111 people given nivolumab plus ipilimumab before surgery and 10 of 104 given chemotherapy to stop treatment."],
    ["39778121-tr-stop", "dual", "treatment-discontinuation", "treated", "In CheckMate 816 for resectable non-small cell lung cancer, treatment-related events led 6 of 111 people given nivolumab plus ipilimumab before surgery and 7 of 104 given chemotherapy to stop treatment."],
    ["39778121-tr-death", "dual", "adverse-event", "death", "In CheckMate 816 for resectable non-small cell lung cancer, there were 0 treatment-related deaths among 111 people given nivolumab plus ipilimumab before surgery and 1 among 104 given chemotherapy."],
  ],
});
