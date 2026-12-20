import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool589-tnbc-melanoma-2026-12.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const tnbcPop = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line", "metastatic-later-line"],
  germlineBrca: ["no-variant"],
} as const satisfies Situation;

const melLaterPop = {
  cancer: "melanoma",
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-later-line"],
} as const satisfies Situation;

const melFirstPop = {
  cancer: "melanoma",
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
} as const satisfies Situation;

const designs = {
  nobrola: {
    slice: "metastatic-tnbc",
    population: tnbcPop,
    intervention: ["olaparib"],
    comparator: [],
    comparatorKind: "none",
  },
  spotlight: {
    slice: "melanoma-io",
    population: melLaterPop,
    intervention: [{ kind: "strategy", id: "bo-112-intratumoral" }, "pembrolizumab"],
    comparator: [],
    comparatorKind: "none",
  },
  nivipitIt: {
    slice: "melanoma-io",
    population: melFirstPop,
    intervention: [{ kind: "strategy", id: "intratumoral-ipilimumab" }, "nivolumab"],
    comparator: [],
    comparatorKind: "none",
  },
  nivipitIv: {
    slice: "melanoma-io",
    population: melFirstPop,
    intervention: ["ipilimumab", "nivolumab"],
    comparator: [],
    comparatorKind: "none",
  },
  nivipitArms: {
    slice: "melanoma-io",
    population: melFirstPop,
    intervention: [{ kind: "strategy", id: "intratumoral-ipilimumab" }, "nivolumab"],
    comparator: ["ipilimumab", "nivolumab"],
    comparatorKind: "active",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "metastatic-tnbc": {
    cohorts: [
      { id: "p589-nobrola-screened", description: "NOBROLA screened patients with advanced TNBC", n: 114 },
      { id: "p589-nobrola-treated", description: "NOBROLA treated full analysis and safety cohort (HRD-positive, no germline BRCA1/2 mutation)", n: 6, containedIn: "p589-nobrola-screened" },
    ],
    claims: [],
    bindings: [],
    defeaters: [],
  },
  "melanoma-io": {
    cohorts: [
      { id: "p589-spotlight203-itt", description: "SPOTLIGHT-203 ITT and safety cohort (anti-PD-1-resistant unresectable stage III or IV melanoma)", n: 42 },
      { id: "p589-spotlight203-mitt", description: "SPOTLIGHT-203 mITT cohort evaluable for primary response endpoint", n: 40, containedIn: "p589-spotlight203-itt" },
      { id: "p589-nivipit-all", description: "NIVIPIT randomized and treated cohort (previously untreated metastatic melanoma)", n: 61 },
      { id: "p589-nivipit-it", description: "NIVIPIT intratumoural ipilimumab plus intravenous nivolumab arm", n: 40, containedIn: "p589-nivipit-all" },
      { id: "p589-nivipit-it-eval", description: "NIVIPIT IT arm evaluable for primary toxicity endpoint", n: 37, containedIn: "p589-nivipit-it" },
      { id: "p589-nivipit-it-inj", description: "NIVIPIT IT arm with evaluable injected lesions", n: 35, containedIn: "p589-nivipit-it" },
      { id: "p589-nivipit-iv", description: "NIVIPIT intravenous ipilimumab plus intravenous nivolumab internal control arm", n: 21, containedIn: "p589-nivipit-all" },
    ],
    claims: [],
    bindings: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

// Unbound rows (no exact matching endpoint family in slice):
// 39520738-cbr (clinical benefit rate), 39520738-dor (duration of response),
// 40577656-dcr (disease control rate), 40577656-dor-12m (duration of response).
export const pool589 = definePool({
  pool: 589,
  results: batch,
  additions,
  designs,
  limits: {
    nobrola: "NOBROLA was a single-arm open-label phase IIa study terminated early for slow accrual with very small sample size, wide confidence intervals, heterogeneous HRD testing, and no formal hypothesis testing.",
    nobrolaTte: "NOBROLA was a single-arm study terminated early for slow accrual with very small sample size, wide confidence intervals, and no stated time origin for time-to-event outcomes.",
    spotlight: "SPOTLIGHT-203 was a single-arm open-label phase II study without a concurrent comparator arm; injection of multiple target and non-target lesions prevents isolating BO-112 from pembrolizumab contributions.",
    spotlightPostHoc: "This was an exploratory post hoc subgroup analysis in a small single-arm phase II study without adjustment for multiplicity or a concurrent control arm.",
    spotlightImmature: "SPOTLIGHT-203 was a single-arm phase II study without a concurrent control arm, and overall survival remains immature with median not reached.",
    nivipitSafety: "NIVIPIT was a small phase 1b trial powered only for a single-arm Fleming safety threshold in the intratumoural arm; the intravenous arm served as an internal control with no formal between-arm comparison.",
    nivipitEfficacy: "NIVIPIT was a small phase 1b safety trial not powered for formal efficacy comparisons between the intratumoural and intravenous arms; efficacy estimates are descriptive.",
  },
  rules: {
    kind: (r) => (r.endpointType === "safety" ? "safety" : "rate"),
    inference: (r) => (r.groupBasis === "measured-characteristic" ? "prognostic-association" : "single-arm"),
    uncontrolled: {
      when: () => true,
      note: "This finding comes from a single-arm or non-comparative early-phase trial without a powered concurrent efficacy control.",
    },
  },
  readings: [
    // NOBROLA (PMID 39520738)
    ["39520738-orr", "nobrola", "objective-response", "nobrola", "In NOBROLA, olaparib monotherapy in advanced TNBC with HRD and no germline BRCA1/2 mutation yielded an overall response rate of 50% (3 of 6 patients, all partial responses; 95% CI, 11.8 to 88.2)."],
    ["39520738-pfs", "nobrola", "progression-free-survival", "nobrolaTte", "In NOBROLA, median progression-free survival with olaparib in advanced TNBC with HRD and no germline BRCA1/2 mutation was 6.2 months (95% CI, 0.8 to 15.1) among 6 patients at median follow-up of 8.5 months."],
    ["39520738-os", "nobrola", "overall-survival", "nobrolaTte", "In NOBROLA, median overall survival with olaparib in advanced TNBC with HRD and no germline BRCA1/2 mutation was 19.4 months (95% CI, 4.2 to 34.4) among 6 patients at median follow-up of 8.5 months (4 deaths)."],
    ["39520738-ae-g3", "nobrola", "adverse-event", "nobrola", "In NOBROLA, grade 3 treatment-emergent adverse events occurred in 4 of 6 patients (66.7%) treated with olaparib, with no grade 4 events."],
    ["39520738-ae-g3-related", "nobrola", "adverse-event", "nobrola", "In NOBROLA, treatment-related grade 3 adverse events occurred in 3 of 6 patients (50.0%) treated with olaparib."],
    ["39520738-ae-anaemia-g3", "nobrola", "adverse-event", "nobrola", "In NOBROLA, grade 3 anaemia occurred in 2 of 6 patients (33.3%) treated with olaparib."],
    ["39520738-ae-discont", "nobrola", "treatment-discontinuation", "nobrola", "In NOBROLA, 0 of 6 patients (0.0%) permanently discontinued olaparib because of treatment-emergent adverse events."],
    ["39520738-ae-death", "nobrola", "adverse-event", "nobrola", "In NOBROLA, 0 of 6 patients (0.0%) died because of a treatment-emergent adverse event."],

    // SPOTLIGHT-203 (PMID 40577656)
    ["40577656-orr", "spotlight", "objective-response", "spotlight", "In SPOTLIGHT-203, intratumoral BO-112 plus pembrolizumab in anti-PD-1-resistant advanced melanoma achieved a confirmed objective response rate of 25% (95% CI, 12.7 to 41.2) in the mITT population (n = 40)."],
    ["40577656-cr", "spotlight", "complete-response", "spotlight", "In SPOTLIGHT-203, intratumoral BO-112 plus pembrolizumab achieved a confirmed complete response in 4 of 40 mITT patients (10%) with anti-PD-1-resistant advanced melanoma."],
    ["40577656-pfs-median", "spotlight", "progression-free-survival", "spotlight", "In SPOTLIGHT-203, median progression-free survival with BO-112 plus pembrolizumab in anti-PD-1-resistant advanced melanoma was 3.7 months (95% CI, 2.6 to 9.2 in Results prose) in the ITT population (n = 42) at median follow-up of 15.5 months."],
    ["40577656-pfs-12m", "spotlight", "progression-free-survival", "spotlight", "In SPOTLIGHT-203, 12-month progression-free survival with BO-112 plus pembrolizumab in anti-PD-1-resistant advanced melanoma was 32.3% in the ITT population (n = 42) at median follow-up of 15.5 months."],
    ["40577656-pfs-posthoc-excl", "spotlight", "progression-free-survival", "spotlightPostHoc", "In a SPOTLIGHT-203 post hoc analysis excluding acral melanoma and/or LDH >3x ULN, median progression-free survival with BO-112 plus pembrolizumab was 6.5 months (95% CI, 3.7 to 17.6)."],
    ["40577656-os-median", "spotlight", "overall-survival", "spotlightImmature", "In SPOTLIGHT-203, median overall survival with BO-112 plus pembrolizumab in anti-PD-1-resistant advanced melanoma was not reached (95% CI, 9.9 to not achieved) in the ITT population (n = 42) with follow-up up to 24 months."],
    ["40577656-os-24m", "spotlight", "overall-survival", "spotlightImmature", "In SPOTLIGHT-203, 24-month overall survival with BO-112 plus pembrolizumab in anti-PD-1-resistant advanced melanoma was 53.7% in the ITT population (n = 42)."],
    ["40577656-ae-any-g35", "spotlight", "adverse-event", "spotlight", "In SPOTLIGHT-203, any-cause grade 3 to 5 adverse events occurred in 16 of 42 patients (38.1%) treated with BO-112 plus pembrolizumab."],
    ["40577656-ae-trae-any", "spotlight", "adverse-event", "spotlight", "In SPOTLIGHT-203, treatment-related adverse events of any grade occurred in 37 of 42 patients (88.1%) treated with BO-112 plus pembrolizumab."],
    ["40577656-ae-trae-g34", "spotlight", "adverse-event", "spotlight", "In SPOTLIGHT-203, grade 3 or 4 treatment-related adverse events occurred in 4 of 42 patients (9.5%) treated with BO-112 plus pembrolizumab."],
    ["40577656-ae-discont", "spotlight", "treatment-discontinuation", "spotlight", "In SPOTLIGHT-203, discontinuation of any trial treatment because of adverse events occurred in 7 of 42 patients (16.7%) treated with BO-112 plus pembrolizumab."],
    ["40577656-ae-death", "spotlight", "adverse-event", "spotlight", "In SPOTLIGHT-203, 7 of 42 patients (16.7%) died due to an adverse event (mostly disease progression), with none related to BO-112 or pembrolizumab."],
    ["40577656-bor-acral", "spotlight", "objective-response", "spotlightPostHoc", "In a SPOTLIGHT-203 post hoc analysis (mITT, n = 40), acral versus nonacral melanoma (8 vs 32 patients) was associated with lower best overall response (P = 0.0221)."],
    ["40577656-bor-braf", "spotlight", "objective-response", "spotlightPostHoc", "In a SPOTLIGHT-203 post hoc analysis (mITT, n = 40), BRAF-mutated versus BRAF-native melanoma (7 vs 33 patients) had odds ratio 6.000 for best overall response (P = 0.0421)."],
    ["40577656-bor-pdl1", "spotlight", "objective-response", "spotlightPostHoc", "In a SPOTLIGHT-203 post hoc analysis, PD-L1-negative versus PD-L1-positive melanoma (11 vs 24 patients) showed no clear association with best overall response (OR 0.380, P = 0.405)."],
    ["40577656-bor-ldh", "spotlight", "objective-response", "spotlightPostHoc", "In a SPOTLIGHT-203 post hoc analysis (mITT, n = 40), high versus normal baseline LDH (15 vs 25 patients) showed no clear association with best overall response (OR 0.643, P = 0.5674)."],
    ["40577656-bor-prior-line", "spotlight", "objective-response", "spotlightPostHoc", "In a SPOTLIGHT-203 post hoc analysis (mITT, n = 40), prior anti-PD-1-based therapy versus prior ipilimumab plus nivolumab (30 vs 10 patients) showed no clear association with best overall response (OR 1.800, P = 0.5958)."],
    ["40577656-bor-resistance", "spotlight", "objective-response", "spotlightPostHoc", "In a SPOTLIGHT-203 post hoc analysis (mITT, n = 40), primary versus secondary anti-PD-1 resistance (24 vs 16 patients) showed no clear association with best overall response (OR 0.510, P = 0.3601)."],

    // NIVIPIT (PMID 42056527)
    ["42056527-primary-trae-6m", "nivipitIt", "adverse-event", "nivipitSafety", "In NIVIPIT, 9 of 37 evaluable patients (24.3%) receiving intratumoural ipilimumab plus intravenous nivolumab for untreated metastatic melanoma had a grade 3 or 4 treatment-related adverse event within 6 months, below the 30% Fleming threshold."],
    ["42056527-trae-free-6m", "nivipitArms", "adverse-event", "nivipitSafety", "In NIVIPIT, 75.7% of 37 evaluable patients in the intratumoural ipilimumab arm remained free of grade 3 or higher treatment-related toxicity at 6 months compared with 42.9% of 21 patients in the intravenous control arm."],
    ["42056527-trae-g34-cum", "nivipitArms", "adverse-event", "nivipitSafety", "In NIVIPIT, cumulative incidence of grade 3 or 4 treatment-related adverse events over the entire follow-up was 32.5% in the intratumoural ipilimumab arm (n = 40) and 66.6% in the intravenous control arm (n = 21)."],
    ["42056527-trae-g4-it", "nivipitIt", "adverse-event", "nivipitSafety", "In NIVIPIT, 1 grade 4 treatment-related adverse event was reported among 40 patients in the intratumoural ipilimumab plus intravenous nivolumab arm."],
    ["42056527-orr-it-injected", "nivipitIt", "objective-response", "nivipitEfficacy", "In NIVIPIT, best objective response rate on evaluable injected lesions with intratumoural ipilimumab plus intravenous nivolumab was 65.7% among 35 patients (11 complete and 12 partial responses)."],
    ["42056527-cr-it-uninjected", "nivipitIt", "complete-response", "nivipitEfficacy", "In NIVIPIT, complete response on baseline uninjected RECIST target lesions with intratumoural ipilimumab plus intravenous nivolumab occurred in 10 of 40 patients (25%)."],
    ["42056527-orr-iv", "nivipitIv", "objective-response", "nivipitEfficacy", "In NIVIPIT, best objective response rate in the intravenous ipilimumab plus intravenous nivolumab internal control arm (n = 21) was 62% (19% complete and 43% partial responses)."],
    ["42056527-os-median", "nivipitArms", "overall-survival", "nivipitEfficacy", "In NIVIPIT, after median follow-up of 55.5 months, median overall survival was 50 months in the intratumoural ipilimumab arm (n = 40) and not reached in the intravenous control arm (n = 21), with no statistically significant difference between arms."],
  ],
});
