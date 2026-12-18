import batch from "../paper-results-fulltext-pool493-trials-2026-12-18.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const planning = {
  cancer: "nsclc", clinicalStage: ["III"], resectability: ["locally-advanced"],
  nsclcCrt: ["planning-concurrent"], driverAlteration: ["no-egfr-alk"],
} as const;
const crt = { kind: "strategy", id: "concurrent-platinum-chemoradiotherapy" } as const;
const doublet = {
  slice: "nsclc-stage3", population: planning, comparatorKind: "active",
  intervention: [crt, "nivolumab", "ipilimumab"], comparator: [crt, "durvalumab"],
  regimen: "Nivolumab during chemoradiotherapy then nivolumab plus ipilimumab versus durvalumab after chemoradiotherapy",
} as const;
const biliary = {
  cancer: "cholangiocarcinoma", resectability: ["locally-advanced", "metastatic"],
  fgfr2Alteration: ["fusion-or-rearrangement"],
} as const;
const designs = {
  doublet,
  single: {
    ...doublet, intervention: [crt, "nivolumab"],
    regimen: "Nivolumab during and after chemoradiotherapy versus durvalumab after chemoradiotherapy",
  },
  high: { ...doublet, population: { ...planning, pdl1TumourCells: ["50-or-more"] } },
  fight: {
    slice: "biliary-tract-treatment", population: { ...biliary, phase: ["metastatic-first-line"] },
    intervention: ["pemigatinib"], comparator: ["gemcitabine", "cisplatin"], comparatorKind: "active",
  },
  cross: {
    slice: "biliary-tract-treatment", population: {
      ...biliary, phase: ["metastatic-later-line"], biliaryProgression: ["gemcis-alone"], priorBiliaryLines: ["one"],
    },
    intervention: ["pemigatinib"], comparator: [], comparatorKind: "none",
  },
  myeloma: {
    slice: "myeloma-treatment", population: {
      cancer: "multiple-myeloma", myelomaSetting: ["newly-diagnosed"], myelomaTransplant: ["ineligible", "deferred"],
      myelomaAge: ["18-70", "71-79"], myelomaFrailty: ["fit-or-intermediate"], performanceStatus: ["0-1", "2"],
    },
    intervention: ["daratumumab", "bortezomib", "lenalidomide", "dexamethasone"],
    comparator: ["bortezomib", "lenalidomide", "dexamethasone"], comparatorKind: "active",
    regimen: "Both groups stopped bortezomib after induction. The daratumumab group continued the antibody.",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "nsclc-stage3": {
    cohorts: [
      { id: "p493-cm", trial: "checkmate-73l", description: "All three groups randomised before chemoradiotherapy", n: 925 },
      { id: "p493-cm-safe", containedIn: "p493-cm", description: "Received at least one dose of study treatment", n: 917 },
      { id: "p493-cm-resp", containedIn: "p493-cm", description: "Responders on central review across all three groups", n: 630 },
      { id: "p493-cm-high", containedIn: "p493-cm", description: "Tumour PD-L1 of at least 50% in the ipilimumab and durvalumab groups", n: 180 },
    ], bindings: [], claims: [], defeaters: [],
  },
  "biliary-tract-treatment": {
    cohorts: [
      { id: "p493-fight", trial: "fight-302", description: "Randomised first-line population with an FGFR2 rearrangement", n: 167 },
      { id: "p493-fight-safe", containedIn: "p493-fight", description: "Received study treatment", n: 156 },
      { id: "p493-fight-resp", containedIn: "p493-fight", description: "First-line responders on central review", n: 52 },
      { id: "p493-fight-cross", containedIn: "p493-fight-safe", description: "Switched to pemigatinib after progression on chemotherapy", n: 42 },
      { id: "p493-fight-cross-resp", containedIn: "p493-fight-cross", description: "Responded after switching to pemigatinib", n: 16 },
    ], bindings: [], claims: [], defeaters: [],
  },
  "myeloma-treatment": {
    // The expanded report uses the same randomisation and cutoff as the original CEPHEUS analysis.
    cohorts: [
      { id: "p493-mm-high", containedIn: "mm-cepheus", description: "High cytogenetic risk", n: 52 },
      { id: "p493-mm-risk-neg", containedIn: "p493-mm-high", description: "High cytogenetic risk with a negative marrow test at one in a hundred thousand", n: 27 },
      { id: "p493-mm-loss", containedIn: "mm-cepheus", description: "At least one negative marrow test at one in a hundred thousand", n: 203 },
      { id: "p493-mm-progressed", containedIn: "p493-mm-loss", description: "Lost residual disease negativity before progression", n: 45 },
      { id: "p493-mm-risk-loss", containedIn: ["p493-mm-loss", "p493-mm-high"], description: "High cytogenetic risk with at least one negative marrow test", n: 27 },
      // Responses measured after randomisation do not define baseline treatment groups.
      { id: "p493-mm-overall-neg", containedIn: "mm-cepheus", description: "Patients who achieved residual disease negativity at one in a hundred thousand" },
      { id: "p493-mm-overall-pos", containedIn: "mm-cepheus", description: "Patients who did not achieve residual disease negativity at one in a hundred thousand" },
      { id: "p493-mm-overall-deep-neg", containedIn: "mm-cepheus", description: "Patients who achieved residual disease negativity at one in a million" },
      { id: "p493-mm-overall-deep-pos", containedIn: "mm-cepheus", description: "Patients who did not achieve residual disease negativity at one in a million" },
      { id: "p493-mm-landmark-neg", containedIn: "mm-cepheus", description: "Patients who achieved residual disease negativity at one in a hundred thousand in the 18-month landmark analysis" },
      { id: "p493-mm-landmark-pos", containedIn: "mm-cepheus", description: "Patients who did not achieve residual disease negativity at one in a hundred thousand in the 18-month landmark analysis" },
      { id: "p493-mm-landmark-deep-neg", containedIn: "mm-cepheus", description: "Patients who achieved residual disease negativity at one in a million in the 18-month landmark analysis" },
      { id: "p493-mm-landmark-deep-pos", containedIn: "mm-cepheus", description: "Patients who did not achieve residual disease negativity at one in a million in the 18-month landmark analysis" },
      { id: "p493-mm-sustained-neg", containedIn: "mm-cepheus", description: "Patients who achieved residual disease negativity at one in a hundred thousand for at least 12 months" },
      { id: "p493-mm-sustained-pos", containedIn: "mm-cepheus", description: "Patients who did not achieve residual disease negativity at one in a hundred thousand for at least 12 months" },
      { id: "p493-mm-sustained-deep-neg", containedIn: "mm-cepheus", description: "Patients who achieved residual disease negativity at one in a million for at least 12 months" },
      { id: "p493-mm-sustained-deep-pos", containedIn: "mm-cepheus", description: "Patients who did not achieve residual disease negativity at one in a million for at least 12 months" },
    ], bindings: [], claims: [], defeaters: [],
  },
} satisfies SliceAdditions;

const limits = {
  primary: "The trial assigned the whole treatment sequence before chemoradiotherapy. It cannot isolate the effect of adding ipilimumab later.",
  descriptive: "The main progression comparison missed its target. The authors describe these results without a formal test of superiority.",
  high: "This exploratory subgroup was small. A numerical difference cannot establish that tumour expression changes the treatment effect.",
  lungSafety: "These counts cover treated patients through the earlier of retreatment or a month after consolidation. Investigators judged which events were treatment related.",
  death: "The death summary includes deaths after the main safety reporting window. The investigators judged whether treatment caused a death.",
  early: "Recruitment stopped early after standard care changed. The trial had fewer events than planned and compared pemigatinib with chemotherapy alone.",
  crossover: "Many people assigned chemotherapy later received targeted treatment. This makes the effect of starting with either treatment harder to separate.",
  fightSafety: "The safety analysis excluded people who withdrew before starting chemotherapy. The groups also spent different lengths of time on treatment.",
  selected: "Only people who met the criteria to switch after progression entered this group.",
  mrd: "This marrow test measures response depth. It cannot tell an individual how long remission will last. The trial excluded frail patients.",
  extra: "The expanded marrow analyses include exploratory comparisons. A negative sample can miss disease elsewhere.",
  repeat: "This estimate repeats the original trial analysis. It gives no independent confirmation and the report does not specify when the progression clock started.",
};

export const pool493 = definePool({
  pool: 493, results: batch, additions, designs, limits,
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : r.groupBasis === "single-group" || r.subgroup ? "rate" : "effect",
    inference: r => r.groupBasis === "single-group" ? "single-arm" : r.endpointType === "safety" ? "rate-description"
      : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
    uncontrolled: { when: r => r.groupBasis === "single-group", note: "There was no concurrent control group after crossover." },
  },
  readings: [
    ["42129521-doublet-pfs", "doublet", "progression-free-survival", "primary", "In the Peters trial for unresectable stage III lung cancer, nivolumab during chemoradiotherapy followed by nivolumab plus ipilimumab versus chemoradiotherapy followed by durvalumab gave a hazard ratio for progression or death of 0.95 (96% confidence interval 0.77 to 1.19). The interval crosses no effect."],
    ["42129521-median-pfs", "doublet", "progression-free-survival", "primary", "In the Peters trial for unresectable stage III lung cancer, nivolumab during chemoradiotherapy followed by nivolumab plus ipilimumab versus chemoradiotherapy followed by durvalumab gave median progression-free survival of 16.7 months among 287 people versus 15.6 months among 318."],
    ["42129521-doublet-os", "doublet", "overall-survival", "descriptive", "In the Peters trial for unresectable stage III lung cancer, nivolumab during chemoradiotherapy followed by nivolumab plus ipilimumab versus chemoradiotherapy followed by durvalumab gave a hazard ratio for death of 1.12 (95% confidence interval 0.87 to 1.43). The interval crosses no effect."],
    ["42129521-median-os", "doublet", "overall-survival", "descriptive", "In the Peters trial for unresectable stage III lung cancer, nivolumab during chemoradiotherapy followed by nivolumab plus ipilimumab versus chemoradiotherapy followed by durvalumab gave median overall survival of 34.6 months among 287 people versus 40.2 months among 318."],
    ["42129521-doublet-response", "doublet", "objective-response", "descriptive", "In the Peters trial for unresectable stage III lung cancer, nivolumab during chemoradiotherapy followed by nivolumab plus ipilimumab versus chemoradiotherapy followed by durvalumab led to an objective response in 194 of 287 versus 205 of 318 people."],
    ["42129521-doublet-all", "doublet", "adverse-event", "lungSafety", "In the Peters trial for unresectable stage III lung cancer, 191 of 282 people who received nivolumab during chemoradiotherapy then nivolumab plus ipilimumab and 183 of 317 who received durvalumab after chemoradiotherapy had grade 3 or 4 adverse events."],
    ["42129521-doublet-discontinued", "doublet", "treatment-discontinuation", "lungSafety", "In the Peters trial for unresectable stage III lung cancer, 71 of 282 people who received nivolumab during chemoradiotherapy then nivolumab plus ipilimumab and 58 of 317 who received durvalumab after chemoradiotherapy had adverse events leading to discontinuation."],
    ["42129521-doublet-severe-stop", "doublet", "treatment-discontinuation", "lungSafety", "In the Peters trial for unresectable stage III lung cancer, 44 of 282 people who received nivolumab during chemoradiotherapy then nivolumab plus ipilimumab and 37 of 317 who received durvalumab after chemoradiotherapy had grade 3 or 4 adverse events leading to discontinuation."],
    ["42129521-doublet-serious", "doublet", "adverse-event", "lungSafety", "In the Peters trial for unresectable stage III lung cancer, 155 of 282 people who received nivolumab during chemoradiotherapy then nivolumab plus ipilimumab and 136 of 317 who received durvalumab after chemoradiotherapy had serious adverse events."],
    ["42129521-doublet-severe-serious", "doublet", "adverse-event", "lungSafety", "In the Peters trial for unresectable stage III lung cancer, 103 of 282 people who received nivolumab during chemoradiotherapy then nivolumab plus ipilimumab and 90 of 317 who received durvalumab after chemoradiotherapy had grade 3 or 4 serious adverse events."],
    ["42129521-doublet-related", "doublet", "adverse-event", "lungSafety", "In the Peters trial for unresectable stage III lung cancer, 161 of 282 people who received nivolumab during chemoradiotherapy then nivolumab plus ipilimumab and 154 of 317 who received durvalumab after chemoradiotherapy had grade 3 or 4 treatment-related adverse events."],
    ["42129521-doublet-radiation", "doublet", "adverse-event", "lungSafety", "In the Peters trial for unresectable stage III lung cancer, 85 of 282 people who received nivolumab during chemoradiotherapy then nivolumab plus ipilimumab and 80 of 317 who received durvalumab after chemoradiotherapy had grade 3 or 4 radiotherapy-related adverse events."],
    ["42129521-doublet-related-stop", "doublet", "treatment-discontinuation", "lungSafety", "In the Peters trial for unresectable stage III lung cancer, 61 of 282 people who received nivolumab during chemoradiotherapy then nivolumab plus ipilimumab and 40 of 317 who received durvalumab after chemoradiotherapy had treatment-related adverse events leading to discontinuation."],
    ["42129521-doublet-related-severe-stop", "doublet", "treatment-discontinuation", "lungSafety", "In the Peters trial for unresectable stage III lung cancer, 40 of 282 people who received nivolumab during chemoradiotherapy then nivolumab plus ipilimumab and 24 of 317 who received durvalumab after chemoradiotherapy had grade 3 or 4 treatment-related adverse events leading to discontinuation."],
    ["42129521-doublet-related-serious", "doublet", "adverse-event", "lungSafety", "In the Peters trial for unresectable stage III lung cancer, 63 of 282 people who received nivolumab during chemoradiotherapy then nivolumab plus ipilimumab and 53 of 317 who received durvalumab after chemoradiotherapy had grade 3 or 4 serious treatment-related adverse events."],
    ["42129521-doublet-pneumonitis", "doublet", "adverse-event", "lungSafety", "In the Peters trial for unresectable stage III lung cancer, 11 of 282 people who received nivolumab during chemoradiotherapy then nivolumab plus ipilimumab and 1 of 317 who received durvalumab after chemoradiotherapy had grade 3 or 4 treatment-related pneumonitis."],
    ["42129521-doublet-deaths", "doublet", "adverse-event", "death", "In the Peters trial for unresectable stage III lung cancer, investigators attributed 10 deaths among 282 people on nivolumab during chemoradiotherapy then nivolumab plus ipilimumab and 1 death among 317 on durvalumab after chemoradiotherapy to study drug toxicity."],
    ["42129521-single-pfs", "single", "progression-free-survival", "descriptive", "In the Peters trial for unresectable stage III lung cancer, nivolumab during chemoradiotherapy followed by nivolumab alone versus chemoradiotherapy followed by durvalumab gave a hazard ratio for progression or death of 0.84 (95% confidence interval 0.69 to 1.04). The interval crosses no effect."],
    ["42129521-single-os", "single", "overall-survival", "descriptive", "In the Peters trial for unresectable stage III lung cancer, nivolumab during chemoradiotherapy followed by nivolumab alone versus chemoradiotherapy followed by durvalumab gave a hazard ratio for death of 0.97 (95% confidence interval 0.76 to 1.24). The interval crosses no effect."],
    ["42129521-single-response", "single", "objective-response", "descriptive", "In the Peters trial for unresectable stage III lung cancer, nivolumab during chemoradiotherapy followed by nivolumab alone versus chemoradiotherapy followed by durvalumab led to an objective response in 231 of 320 versus 205 of 318 people."],
    ["42129521-single-all", "single", "adverse-event", "lungSafety", "In the Peters trial for unresectable stage III lung cancer, 210 of 318 people who received nivolumab during chemoradiotherapy then nivolumab alone and 183 of 317 who received durvalumab after chemoradiotherapy had grade 3 or 4 adverse events."],
    ["42129521-single-discontinued", "single", "treatment-discontinuation", "lungSafety", "In the Peters trial for unresectable stage III lung cancer, 62 of 318 people who received nivolumab during chemoradiotherapy then nivolumab alone and 58 of 317 who received durvalumab after chemoradiotherapy had adverse events leading to discontinuation."],
    ["42129521-single-severe-stop", "single", "treatment-discontinuation", "lungSafety", "In the Peters trial for unresectable stage III lung cancer, 37 of 318 people who received nivolumab during chemoradiotherapy then nivolumab alone and 37 of 317 who received durvalumab after chemoradiotherapy had grade 3 or 4 adverse events leading to discontinuation."],
    ["42129521-single-serious", "single", "adverse-event", "lungSafety", "In the Peters trial for unresectable stage III lung cancer, 156 of 318 people who received nivolumab during chemoradiotherapy then nivolumab alone and 136 of 317 who received durvalumab after chemoradiotherapy had serious adverse events."],
    ["42129521-single-severe-serious", "single", "adverse-event", "lungSafety", "In the Peters trial for unresectable stage III lung cancer, 112 of 318 people who received nivolumab during chemoradiotherapy then nivolumab alone and 90 of 317 who received durvalumab after chemoradiotherapy had grade 3 or 4 serious adverse events."],
    ["42129521-single-related", "single", "adverse-event", "lungSafety", "In the Peters trial for unresectable stage III lung cancer, 172 of 318 people who received nivolumab during chemoradiotherapy then nivolumab alone and 154 of 317 who received durvalumab after chemoradiotherapy had grade 3 or 4 treatment-related adverse events."],
    ["42129521-single-radiation", "single", "adverse-event", "lungSafety", "In the Peters trial for unresectable stage III lung cancer, 81 of 318 people who received nivolumab during chemoradiotherapy then nivolumab alone and 80 of 317 who received durvalumab after chemoradiotherapy had grade 3 or 4 radiotherapy-related adverse events."],
    ["42129521-single-related-stop", "single", "treatment-discontinuation", "lungSafety", "In the Peters trial for unresectable stage III lung cancer, 50 of 318 people who received nivolumab during chemoradiotherapy then nivolumab alone and 40 of 317 who received durvalumab after chemoradiotherapy had treatment-related adverse events leading to discontinuation."],
    ["42129521-single-related-severe-stop", "single", "treatment-discontinuation", "lungSafety", "In the Peters trial for unresectable stage III lung cancer, 30 of 318 people who received nivolumab during chemoradiotherapy then nivolumab alone and 24 of 317 who received durvalumab after chemoradiotherapy had grade 3 or 4 treatment-related adverse events leading to discontinuation."],
    ["42129521-single-related-serious", "single", "adverse-event", "lungSafety", "In the Peters trial for unresectable stage III lung cancer, 63 of 318 people who received nivolumab during chemoradiotherapy then nivolumab alone and 53 of 317 who received durvalumab after chemoradiotherapy had grade 3 or 4 serious treatment-related adverse events."],
    ["42129521-single-pneumonitis", "single", "adverse-event", "lungSafety", "In the Peters trial for unresectable stage III lung cancer, 10 of 318 people who received nivolumab during chemoradiotherapy then nivolumab alone and 1 of 317 who received durvalumab after chemoradiotherapy had grade 3 or 4 treatment-related pneumonitis."],
    ["42129521-single-deaths", "single", "adverse-event", "death", "In the Peters trial for unresectable stage III lung cancer, investigators attributed 11 deaths among 318 people on nivolumab during chemoradiotherapy then nivolumab alone and 1 death among 317 on durvalumab after chemoradiotherapy to study drug toxicity."],
    ["42129521-high-pdl1", "high", "progression-free-survival", "high", "In the Peters trial for unresectable stage III lung cancer with high tumour PD-L1, median progression-free survival was 25.5 months in 83 people given nivolumab during chemoradiotherapy then nivolumab plus ipilimumab and 19.4 months in 97 given durvalumab after chemoradiotherapy."],
    ["42223137-pfs", "fight", "progression-free-survival", "early", "In FIGHT-302 for advanced bile duct cancer with an FGFR2 rearrangement, first-line pemigatinib versus gemcitabine and cisplatin gave a hazard ratio for progression or death of 0.58 (95% confidence interval 0.39 to 0.87). The reported p value of 0.0078 was nominal."],
    ["42223137-median-pfs", "fight", "progression-free-survival", "early", "In FIGHT-302 for advanced bile duct cancer with an FGFR2 rearrangement, first-line pemigatinib versus gemcitabine and cisplatin gave median progression-free survival of 8.3 months among 83 people versus 6.8 months among 84."],
    ["42223137-pfs-12", "fight", "progression-free-survival", "early", "In FIGHT-302 for advanced bile duct cancer with an FGFR2 rearrangement, first-line pemigatinib versus gemcitabine and cisplatin gave estimated progression-free survival at 12 months of 39% among 83 people versus 17% among 84."],
    ["42223137-pfs-24", "fight", "progression-free-survival", "early", "In FIGHT-302 for advanced bile duct cancer with an FGFR2 rearrangement, first-line pemigatinib versus gemcitabine and cisplatin gave estimated progression-free survival at 24 months of 21% among 83 people versus 9% among 84."],
    ["42223137-os", "fight", "overall-survival", "crossover", "In FIGHT-302 for advanced bile duct cancer with an FGFR2 rearrangement, first-line pemigatinib versus gemcitabine and cisplatin gave median overall survival of 24.4 months among 83 people versus 25.0 months among 84."],
    ["42223137-orr", "fight", "objective-response", "early", "In FIGHT-302 for advanced bile duct cancer with an FGFR2 rearrangement, first-line pemigatinib versus gemcitabine and cisplatin led to an objective response in 39 of 83 versus 13 of 84 people."],
    ["42223137-cr", "fight", "complete-response", "early", "In FIGHT-302 for advanced bile duct cancer with an FGFR2 rearrangement, first-line pemigatinib versus gemcitabine and cisplatin led to a complete response in 5 of 83 versus 3 of 84 people."],
    ["42223137-response-odds", "fight", "objective-response", "early", "In FIGHT-302 for advanced bile duct cancer with an FGFR2 rearrangement, first-line pemigatinib versus gemcitabine and cisplatin gave an odds ratio for objective response of 5.57 (95% confidence interval 2.54 to 12.24)."],
    ["42223137-cross-pfs", "cross", "progression-free-survival", "selected", "In FIGHT-302 for advanced bile duct cancer with an FGFR2 rearrangement, median progression-free survival was 8.1 months from starting second-line pemigatinib among 42 people who switched after chemotherapy."],
    ["42223137-cross-response", "cross", "objective-response", "selected", "In FIGHT-302 for advanced bile duct cancer with an FGFR2 rearrangement, 16 of 42 people who switched to pemigatinib after chemotherapy had an objective response."],
    ["42223137-serious", "fight", "adverse-event", "fightSafety", "In FIGHT-302 for advanced bile duct cancer with an FGFR2 rearrangement, 23 of 83 people on first-line pemigatinib and 17 of 73 on gemcitabine and cisplatin had serious adverse events during treatment."],
    ["42223137-severe", "fight", "adverse-event", "fightSafety", "In FIGHT-302 for advanced bile duct cancer with an FGFR2 rearrangement, 65 of 83 people on first-line pemigatinib and 49 of 73 on gemcitabine and cisplatin had grade 3 or higher adverse events during treatment."],
    ["42223137-fatal", "fight", "adverse-event", "fightSafety", "In FIGHT-302 for advanced bile duct cancer with an FGFR2 rearrangement, 3 of 83 people on first-line pemigatinib and 0 of 73 on gemcitabine and cisplatin had fatal adverse events. Investigators attributed none of the deaths to pemigatinib."],
    ["42223137-stop", "fight", "treatment-discontinuation", "fightSafety", "In FIGHT-302 for advanced bile duct cancer with an FGFR2 rearrangement, 5 of 83 people on first-line pemigatinib and 8 of 73 on gemcitabine and cisplatin had adverse events leading to discontinuation during treatment."],
    ["42223137-interrupt", "fight", "adverse-event", "fightSafety", "In FIGHT-302 for advanced bile duct cancer with an FGFR2 rearrangement, 70 of 83 people on first-line pemigatinib and 47 of 73 on gemcitabine and cisplatin had adverse events leading to dose interruption during treatment."],
    ["42223137-reduce", "fight", "adverse-event", "fightSafety", "In FIGHT-302 for advanced bile duct cancer with an FGFR2 rearrangement, 47 of 83 people on first-line pemigatinib and 25 of 73 on gemcitabine and cisplatin had adverse events leading to dose reduction during treatment."],
    ["42234958-overall", "myeloma", "mrd-negative-complete-response", "mrd", "In CEPHEUS for newly diagnosed myeloma without upfront transplant, adding daratumumab to bortezomib, lenalidomide and dexamethasone raised the proportion with a complete response or better and no detectable disease at one cell in a hundred thousand from 39.4% of 198 to 60.9% of 197."],
    ["42234958-overall-odds", "myeloma", "mrd-negative-complete-response", "mrd", "In CEPHEUS for newly diagnosed myeloma without upfront transplant, adding daratumumab to bortezomib, lenalidomide and dexamethasone gave an odds ratio of 2.37 (95% confidence interval 1.58 to 3.55) for a complete response or better with no detectable disease at one cell in a hundred thousand."],
    ["42234958-deep", "myeloma", "mrd-negative-complete-response", "extra", "In CEPHEUS for newly diagnosed myeloma without upfront transplant, adding daratumumab to bortezomib, lenalidomide and dexamethasone raised the proportion with a complete response or better and no detectable disease at one cell in a million from 27.3% of 198 to 46.2% of 197."],
    ["42234958-deep-odds", "myeloma", "mrd-negative-complete-response", "extra", "In CEPHEUS for newly diagnosed myeloma without upfront transplant, adding daratumumab to bortezomib, lenalidomide and dexamethasone gave an odds ratio of 2.24 (95% confidence interval 1.48 to 3.4) for a complete response or better with no detectable disease at one cell in a million."],
    ["42234958-sustained", "myeloma", "mrd-negative-complete-response", "extra", "In CEPHEUS for newly diagnosed myeloma without upfront transplant, adding daratumumab to bortezomib, lenalidomide and dexamethasone raised the proportion with a complete response or better and no detectable disease for at least a year at one cell in a hundred thousand from 27.3% of 198 to 49.2% of 197."],
    ["42234958-sustained-odds", "myeloma", "mrd-negative-complete-response", "extra", "In CEPHEUS for newly diagnosed myeloma without upfront transplant, adding daratumumab to bortezomib, lenalidomide and dexamethasone gave an odds ratio of 2.56 (95% confidence interval 1.69 to 3.89) for a complete response or better with no detectable disease for at least a year at one cell in a hundred thousand."],
    ["42234958-sustained-deep", "myeloma", "mrd-negative-complete-response", "extra", "In CEPHEUS for newly diagnosed myeloma without upfront transplant, adding daratumumab to bortezomib, lenalidomide and dexamethasone raised the proportion with a complete response or better and no detectable disease for at least a year at one cell in a million from 16.2% of 198 to 34% of 197."],
    ["42234958-sustained-deep-odds", "myeloma", "mrd-negative-complete-response", "extra", "In CEPHEUS for newly diagnosed myeloma without upfront transplant, adding daratumumab to bortezomib, lenalidomide and dexamethasone gave an odds ratio of 2.66 (95% confidence interval 1.65 to 4.3) for a complete response or better with no detectable disease for at least a year at one cell in a million."],
    ["42234958-pfs", "myeloma", "progression-free-survival", "repeat", "In CEPHEUS for newly diagnosed myeloma without upfront transplant, adding daratumumab to bortezomib, lenalidomide and dexamethasone gave a hazard ratio for progression or death of 0.57 (95% confidence interval 0.41 to 0.79)."],
  ],
});
