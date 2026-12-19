import batch from "../paper-results-fulltext-pool498-trials-2026-12-18.json";
import { DEFAULT_RULES, definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const designs = {
  hic: {
    slice: "metastatic-nsclc", population: { cancer: "nsclc", clinicalStage: ["IV"] },
    intervention: [{ kind: "strategy", id: "add-on-homeopathy" }], comparator: [], comparatorKind: "placebo",
  },
  rc: {
    slice: "metastatic-her2", population: { cancer: "breast-cancer", clinicalStage: ["IV"], receptorStatus: ["her2-positive"] },
    intervention: ["disitamab-vedotin"], comparator: ["lapatinib", "capecitabine"], comparatorKind: "active",
  },
  geicam: {
    slice: "breast-survivorship", population: { cancer: "breast-cancer", phase: ["adjuvant-after-primary-surgery"] },
    intervention: ["fluorouracil", "doxorubicin", "cyclophosphamide"],
    comparator: ["fluorouracil", "doxorubicin", "cyclophosphamide", "paclitaxel"], comparatorKind: "active",
  },
  diamond: {
    slice: "metastatic-nsclc", population: { cancer: "nsclc", clinicalStage: ["III", "IV"], driverAlteration: ["alk-rearranged"] },
    intervention: [{ kind: "strategy", id: "dirozalkib-monotherapy" }], comparator: ["crizotinib"], comparatorKind: "active",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "metastatic-nsclc": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p498-hic-all", trial: "hic-homeopathy", description: "Analysed groups including self-selected controls", n: 150 },
      { id: "p498-hic", trial: "hic-homeopathy", description: "Randomised groups after mutation exclusions", n: 98, containedIn: "p498-hic-all" },
      { id: "p498-diamond-itt", trial: "diamond-2", description: "All randomised participants", n: 275 },
      { id: "p498-diamond-brain", trial: "diamond-2", description: "Brain metastases at baseline, 29 per group", n: 58, containedIn: "p498-diamond-itt" },
      { id: "p498-diamond-no-brain", trial: "diamond-2", description: "Remaining randomised participants without baseline brain metastases", n: 217, containedIn: "p498-diamond-itt" },
      { id: "p498-diamond-measurable", trial: "diamond-2", description: "Measurable brain metastases at baseline", n: 22, containedIn: "p498-diamond-brain" },
      { id: "p498-diamond-mitt", trial: "diamond-2", description: "Participants with information about regulatory approval of testing kits", n: 267, containedIn: "p498-diamond-itt" },
      { id: "p498-diamond-responders", trial: "diamond-2", description: "Responders by investigator assessment", n: 235, containedIn: "p498-diamond-itt" },
      { id: "p498-diamond-central", trial: "diamond-2", description: "Responders by blinded independent review", containedIn: "p498-diamond-itt" },
    ],
  },
  "metastatic-her2": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p498-rc-itt", trial: "rc48-c006", description: "Randomised phase 3 cohort with liver metastases", n: 104 },
      { id: "p498-rc-safe", trial: "rc48-c006", description: "Treated participants before crossover", n: 103, containedIn: "p498-rc-itt" },
      { id: "p498-rc-resp-0", trial: "rc48-c006", description: "Responders by blinded independent review", n: 59, containedIn: "p498-rc-itt" },
      { id: "p498-rc-resp-1", trial: "rc48-c006", description: "Responders by investigator assessment", n: 52, containedIn: "p498-rc-itt" },
    ],
  },
  "breast-survivorship": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p498-geicam-all", trial: "geicam-2003-02", description: "Women enrolled in GEICAM/2003-02", n: 1925 },
      { id: "p498-geicam", trial: "geicam-2003-02", description: "Women completing both questionnaires", n: 820, containedIn: "p498-geicam-all" },
    ],
  },
} as const satisfies SliceAdditions;

const limits = {
  hic: "The earlier report using these data was retracted. Exclusions after randomisation and unequal follow-up limit interpretation. These results cannot independently confirm a benefit.",
  rc: "All participants had liver metastases and prior trastuzumab and taxanes. The trial was open label and used a comparator that may differ from current treatment.",
  rcSafety: "The safety analysis covers treated women with liver metastases and excludes events after switching to disitamab vedotin.",
  survival: "The confidence interval crosses no effect. Few women had died and some in the comparison group switched to disitamab vedotin.",
  geicam: "This exploratory description excludes women missing follow-up questionnaires. The schedules differed in duration and the scores cannot establish a treatment effect.",
  diamond: "This open-label trial in China included people who had never taken an ALK inhibitor. Some had already received chemotherapy.",
  subgroup: "Separate results by brain metastasis status cannot establish whether the treatment effect differs between groups.",
  diamondSafety: "These are descriptive rates. Median treatment duration was longer with dirozalkib, giving more time for events to occur.",
  subset: "This post hoc subset excludes participants missing information about the regulatory status of their testing kit. It overlaps the main trial population.",
  immature: "Overall survival data were immature. These counts cannot establish a survival benefit.",
};

export const pool498 = definePool({
  pool: 498, results: batch, designs, additions, limits,
  rules: {
    kind: (r, c) => r.subgroup || c.limit === limits.subset || c.design === designs.geicam || c.design === designs.hic || c.limit === limits.immature ? "rate" : DEFAULT_RULES.kind(r, c),
    inference: (r, c) => c.design === designs.geicam || c.design === designs.hic || c.limit === limits.immature || c.limit === limits.subset ? "rate-description" : DEFAULT_RULES.inference(r, c),
  },
  readings: [
    ["42720799-visit-2-22", "hic", "quality-of-life", "hic", "In the Frass reanalysis of data from a retracted advanced lung cancer report, mean global health scores at 9 weeks were 64.2 among 49 respondents on add-on homeopathy and 42.4 among 36 on placebo."],
    ["42720799-visit-3-40", "hic", "quality-of-life", "hic", "In the Frass reanalysis of data from a retracted advanced lung cancer report, mean global health scores at 18 weeks were 86.4 among 46 respondents on add-on homeopathy and 41.6 among 33 on placebo."],
    ["42720799-os-median", "hic", "overall-survival", "hic", "Reusing data from a retracted advanced lung cancer report, Frass reported median survival of 435 days among 51 people on add-on homeopathy and 257 days among 47 on placebo."],
    ["42720799-os-2y", "hic", "overall-survival", "hic", "Reusing data from a retracted advanced lung cancer report, Frass reported 2-year survival of 45.1% among 51 people on add-on homeopathy and 23.4% among 47 on placebo."],
    ["42802176-central-pfs-hr", "rc", "progression-free-survival", "rc", "In the Wang trial of breast cancer with liver metastases, independent review found a hazard ratio for progression or death of 0.56 (95.48% confidence interval 0.35 to 0.91) for disitamab vedotin versus lapatinib plus capecitabine."],
    ["42802176-central-pfs-median", "rc", "progression-free-survival", "rc", "In the Wang trial of breast cancer with liver metastases, independent reviewers found median progression-free survival of 9.9 months among 53 women on disitamab vedotin and 4.9 months among 51 on lapatinib plus capecitabine."],
    ["42802176-local-pfs-hr", "rc", "progression-free-survival", "rc", "Wang and colleagues reported an investigator-assessed hazard ratio for progression or death of 0.62 (95% confidence interval 0.39 to 0.98) for disitamab vedotin versus lapatinib plus capecitabine in breast cancer with liver metastases."],
    ["42802176-os-hr", "rc", "overall-survival", "survival", "In the Wang trial of breast cancer with liver metastases, the hazard ratio for death with disitamab vedotin versus lapatinib plus capecitabine was 0.56 (95% confidence interval 0.25 to 1.29). The interval crosses no effect."],
    ["42802176-orr0", "rc", "objective-response", "rc", "In the Wang trial of breast cancer with liver metastases, independent reviewers found a response in 31 of 53 women on disitamab vedotin and 28 of 51 on lapatinib plus capecitabine."],
    ["42802176-ae-5", "rc", "adverse-event", "rcSafety", "In the Wang trial of breast cancer with liver metastases, grade 3 or higher events occurred in 22 of 53 women taking disitamab vedotin and 20 of 50 taking lapatinib plus capecitabine."],
    ["42802176-ae-9", "rc", "adverse-event", "rcSafety", "In the Wang trial of breast cancer with liver metastases, grade 3 or higher treatment-related events affected 20 of 53 women on disitamab vedotin and 18 of 50 on lapatinib plus capecitabine."],
    ["42802176-ae-18", "rc", "treatment-discontinuation", "rcSafety", "In the Wang trial of breast cancer with liver metastases, treatment-related events led 3 of 53 women to stop disitamab vedotin and 0 of 50 to stop lapatinib plus capecitabine."],
    ["42859303-change-3", "geicam", "quality-of-life", "geicam", "In the Blasco analysis of early breast cancer after surgery, mean global health score changes were -8.45 points among 430 women receiving fluorouracil, doxorubicin and cyclophosphamide and -14.56 among 390 on the schedule including weekly paclitaxel."],
    ["43011476-local-pfs-hr", "diamond", "progression-free-survival", "diamond", "In DIAMOND-2 for advanced ALK-positive lung cancer, investigators reported a hazard ratio for progression or death of 0.47 (95% confidence interval 0.34 to 0.66) with dirozalkib versus crizotinib."],
    ["43011476-local-pfs-median", "diamond", "progression-free-survival", "diamond", "In DIAMOND-2 for advanced ALK-positive lung cancer, investigators found median progression-free survival of 29.5 months among 137 people on dirozalkib and 12.9 months among 138 on crizotinib."],
    ["43011476-central-pfs-hr", "diamond", "progression-free-survival", "diamond", "In DIAMOND-2 for advanced ALK-positive lung cancer, independent reviewers found a hazard ratio for progression or death of 0.54 (95% confidence interval 0.39 to 0.74) with dirozalkib versus crizotinib."],
    ["43011476-brain-pfs-hr", "diamond", "progression-free-survival", "subgroup", "In DIAMOND-2 participants with advanced ALK-positive lung cancer and brain metastases at entry, the hazard ratio for progression or death was 0.38 (95% confidence interval 0.20 to 0.72) with dirozalkib versus crizotinib."],
    ["43011476-no-brain-pfs-hr", "diamond", "progression-free-survival", "subgroup", "In DIAMOND-2 participants with advanced ALK-positive lung cancer without brain metastases at entry, the hazard ratio for progression or death was 0.50 (95% confidence interval 0.34 to 0.73) with dirozalkib versus crizotinib."],
    ["43011476-deaths", "diamond", "overall-survival", "immature", "In DIAMOND-2 for advanced ALK-positive lung cancer, 32 of 137 people on dirozalkib and 34 of 138 on crizotinib had died at the cut-off."],
    ["43011476-response-8", "diamond", "objective-response", "diamond", "In DIAMOND-2 for advanced ALK-positive lung cancer, investigators reported responses in 89.1% of 137 people taking dirozalkib and 81.9% of 138 taking crizotinib."],
    ["43011476-severe", "diamond", "adverse-event", "diamondSafety", "In DIAMOND-2 for advanced ALK-positive lung cancer, grade 3 or higher events affected 83 of 137 people on dirozalkib and 100 of 138 on crizotinib."],
    ["43011476-stop", "diamond", "treatment-discontinuation", "diamondSafety", "In DIAMOND-2 for advanced ALK-positive lung cancer, adverse events led 2.2% of 137 people to stop dirozalkib and 7.2% of 138 to stop crizotinib."],
    ["43011476-related-stop", "diamond", "treatment-discontinuation", "diamondSafety", "In DIAMOND-2 for advanced ALK-positive lung cancer, treatment-related events led 1.5% of 137 people to stop dirozalkib and 5.1% of 138 to stop crizotinib."],
    ["42802176-pfs-6m", "rc", "progression-free-survival", "rc", "In the Wang trial of breast cancer with liver metastases, estimated progression-free survival at 6 months was 62.9% among 53 women assigned disitamab vedotin and 37.4% among 51 assigned lapatinib plus capecitabine."],
    ["42802176-pfs-12m", "rc", "progression-free-survival", "rc", "In the Wang trial of breast cancer with liver metastases, estimated progression-free survival at 12 months was 35.0% among 53 women assigned disitamab vedotin and 16.6% among 51 assigned lapatinib plus capecitabine."],
    ["42802176-local-pfs-median", "rc", "progression-free-survival", "rc", "Investigators in the Wang trial of breast cancer with liver metastases found median progression-free survival of 8.3 months among 53 women assigned disitamab vedotin and 5.5 months among 51 assigned lapatinib plus capecitabine."],
    ["42802176-os-median", "rc", "overall-survival", "survival", "In the Wang trial of breast cancer with liver metastases, median overall survival was unreached among 53 women assigned disitamab vedotin and 25.9 months among 51 assigned lapatinib plus capecitabine."],
    ["42802176-orr1", "rc", "objective-response", "rc", "Investigators in the Wang trial of breast cancer with liver metastases found a response in 29 of 53 women on disitamab vedotin and 23 of 51 on lapatinib plus capecitabine."],
    ["42802176-ae-17", "rc", "treatment-discontinuation", "rcSafety", "In the Wang trial of breast cancer with liver metastases, adverse events during treatment led 3 of 53 women to stop disitamab vedotin and 0 of 50 to stop lapatinib plus capecitabine."],
    ["42802176-ae-21", "rc", "adverse-event", "rcSafety", "In the Wang trial of breast cancer with liver metastases, serious events during treatment affected 8 of 53 women on disitamab vedotin and 6 of 50 on lapatinib plus capecitabine."],
    ["42802176-ae-22", "rc", "adverse-event", "rcSafety", "In the Wang trial of breast cancer with liver metastases, serious treatment-related events affected 6 of 53 women on disitamab vedotin and 4 of 50 on lapatinib plus capecitabine."],
    ["43011476-central-pfs-median", "diamond", "progression-free-survival", "diamond", "In DIAMOND-2 for advanced ALK-positive lung cancer, independent reviewers found median progression-free survival of 27.5 months among 137 people on dirozalkib and 12.9 months among 138 on crizotinib."],
    ["43011476-brain-pfs-median", "diamond", "progression-free-survival", "subgroup", "In DIAMOND-2 participants with advanced ALK-positive lung cancer and brain metastases at entry, median progression-free survival was 18.5 months among 29 people on dirozalkib and 9.2 months among 29 on crizotinib."],
    ["43011476-no-brain-pfs-median", "diamond", "progression-free-survival", "subgroup", "In DIAMOND-2 participants with advanced ALK-positive lung cancer without brain metastases at entry, median progression-free survival was not reached on dirozalkib and was 17.6 months on crizotinib."],
    ["43011476-mitt-pfs-hr", "diamond", "progression-free-survival", "subset", "In the DIAMOND-2 post hoc subset with testing kit information, the hazard ratio for progression or death with dirozalkib versus crizotinib in advanced ALK-positive lung cancer was 0.47 (95% confidence interval 0.33 to 0.65)."],
    ["43011476-response-11", "diamond", "objective-response", "diamond", "In DIAMOND-2 for advanced ALK-positive lung cancer, independent reviewers reported responses in 89.8% of 137 people taking dirozalkib and 89.1% of 138 taking crizotinib."],
    ["43011476-serious", "diamond", "adverse-event", "diamondSafety", "In DIAMOND-2 for advanced ALK-positive lung cancer, serious events during treatment affected 21.2% of 137 people on dirozalkib and 26.8% of 138 on crizotinib."],
    ["43011476-related-serious", "diamond", "adverse-event", "diamondSafety", "In DIAMOND-2 for advanced ALK-positive lung cancer, serious treatment-related events affected 13.9% of 137 people on dirozalkib and 12.3% of 138 on crizotinib."],
    ["43011476-fatal", "diamond", "adverse-event", "diamondSafety", "In DIAMOND-2 for advanced ALK-positive lung cancer, fatal events occurred in 1 of 137 people taking dirozalkib and 4 of 138 taking crizotinib. Investigators attributed none to treatment."],
  ],
});
