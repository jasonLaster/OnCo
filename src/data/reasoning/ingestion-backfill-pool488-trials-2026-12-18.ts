import batch from "../paper-results-fulltext-pool488-trials-2026-12-18.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const platinum = { kind: "strategy", id: "platinum-doublet-chemotherapy" } as const;
const biliary = { phase: ["metastatic-first-line"], resectability: ["locally-advanced", "metastatic"] } as const;

const designs = {
  phila: {
    slice: "metastatic-her2",
    population: { cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["IV"], phase: ["metastatic-first-line"], cnsMetastasisStatus: ["none"] },
    intervention: ["pyrotinib", "trastuzumab", "docetaxel"], comparator: ["trastuzumab", "docetaxel"], comparatorKind: "active",
  },
  lung: {
    slice: "nsclc-resected",
    population: { cancer: "nsclc", phase: ["neoadjuvant"], lungStage: ["II"], stagingEdition: ["ajcc-8"], resectability: ["resectable"] },
    intervention: ["pembrolizumab", platinum], comparator: [platinum], comparatorKind: "active",
  },
  patch: {
    slice: "prostate-localised", population: { cancer: "prostate" },
    intervention: [{ kind: "strategy", id: "transdermal-oestradiol" }],
    comparator: [{ kind: "strategy", id: "lhrh-agonist" }], comparatorKind: "active",
  },
  bile: {
    slice: "biliary-tract-treatment", population: { cancer: "cholangiocarcinoma", ...biliary },
    intervention: ["cisplatin", "gemcitabine"], comparator: [], comparatorKind: "none",
  },
  gall: {
    slice: "biliary-tract-treatment", population: { cancer: "gallbladder", ...biliary },
    intervention: ["cisplatin", "gemcitabine"], comparator: [], comparatorKind: "none",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "metastatic-her2": {
    cohorts: [
      { id: "p488-phila", description: "All women randomised and treated in PHILA", n: 590, trial: "phila" },
      { id: "p488-phila-maintenance", description: "PHILA participants assessed after docetaxel stopped", n: 475, containedIn: "p488-phila", trial: "phila" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "nsclc-resected": {
    cohorts: [
      { id: "p488-kn-stage-ii", description: "KEYNOTE-671, clinical stage II at baseline", n: 239, containedIn: "keynote-671-itt", trial: "keynote-671" },
      { id: "p488-kn-stage-ii-surgery", description: "Participants with clinical stage II disease who underwent surgery", n: 202, containedIn: "p488-kn-stage-ii", trial: "keynote-671" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "prostate-localised": {
    cohorts: [
      { id: "p488-patch", description: "PATCH and STAMPEDE-1, locally advanced non-metastatic prostate cancer", n: 1360 },
      { id: "p488-patch-safety", description: "Participants with at least one toxicity form", n: 1348, containedIn: "p488-patch" },
      { id: "p488-patch-network", description: "Recruited through PATCH sites", n: 1082, containedIn: "p488-patch", trial: "patch-transdermal-oestradiol" },
      { id: "p488-patch-measured", description: "PATCH participants contributing to testosterone assessments", n: 1075, containedIn: "p488-patch-network", trial: "patch-transdermal-oestradiol" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "biliary-tract-treatment": {
    cohorts: [
      { id: "p488-abc", description: "ABC trials, cisplatin and gemcitabine across four tumour sites", n: 295 },
      { id: "p488-abc-sites-adjusted", description: "Patients with complete data for the adjusted survival comparison across sites", n: 125, containedIn: "p488-abc" },
      { id: "p488-abc-ecca", description: "Extrahepatic cholangiocarcinoma", n: 117, containedIn: "p488-abc" },
      { id: "p488-abc-ecca-1", description: "Extrahepatic cholangiocarcinoma, locally advanced", n: 35, containedIn: "p488-abc-ecca" },
      { id: "p488-abc-ecca-2", description: "Extrahepatic cholangiocarcinoma, metastatic", n: 82, containedIn: "p488-abc-ecca" },
      { id: "p488-abc-ecca-t4-m1", description: "Extrahepatic cholangiocarcinoma, complete cases for overall survival model 1", n: 49, containedIn: "p488-abc-ecca" },
      { id: "p488-abc-ecca-t4-m2", description: "Extrahepatic cholangiocarcinoma, complete cases for overall survival model 2", n: 49, containedIn: "p488-abc-ecca" },
      { id: "p488-abc-ecca-t5-m1", description: "Extrahepatic cholangiocarcinoma, complete cases for progression-free survival model 1", n: 39, containedIn: "p488-abc-ecca" },
      { id: "p488-abc-ecca-t5-m2", description: "Extrahepatic cholangiocarcinoma, complete cases for progression-free survival model 2", n: 34, containedIn: "p488-abc-ecca" },
      { id: "p488-abc-dcca", description: "Distal cholangiocarcinoma", n: 68, containedIn: "p488-abc-ecca" },
      { id: "p488-abc-dcca-1", description: "Distal cholangiocarcinoma, locally advanced", n: 15, containedIn: "p488-abc-dcca" },
      { id: "p488-abc-dcca-2", description: "Distal cholangiocarcinoma, metastatic", n: 53, containedIn: "p488-abc-dcca" },
      { id: "p488-abc-pcca", description: "Perihilar cholangiocarcinoma", n: 49, containedIn: "p488-abc-ecca" },
      { id: "p488-abc-pcca-1", description: "Perihilar cholangiocarcinoma, locally advanced", n: 20, containedIn: "p488-abc-pcca" },
      { id: "p488-abc-pcca-2", description: "Perihilar cholangiocarcinoma, metastatic", n: 29, containedIn: "p488-abc-pcca" },
      { id: "p488-abc-gbc", description: "Gallbladder cancer", n: 112, containedIn: "p488-abc" },
      { id: "p488-abc-gbc-1", description: "Gallbladder cancer, locally advanced", n: 21, containedIn: "p488-abc-gbc" },
      { id: "p488-abc-gbc-2", description: "Gallbladder cancer, metastatic", n: 91, containedIn: "p488-abc-gbc" },
      { id: "p488-abc-gbc-t4-m1", description: "Gallbladder cancer, complete cases for overall survival model 1", n: 38, containedIn: "p488-abc-gbc" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
} satisfies SliceAdditions;

const limits = {
  pfs: "The trial had already crossed its efficacy boundary. This later test was nominal. The control group received no pertuzumab.",
  survival: "The researchers planned no formal test of overall survival. Many people in the control group later received pyrotinib and neither arm reached median survival.",
  phila: "The trial excluded people with central nervous system metastases and used a control regimen without pertuzumab.",
  lung: "The protocol specified this subgroup, but this exploratory analysis had limited power and no adjustment for multiple comparisons.",
  lungOS: "This exploratory subgroup had limited power. The interval crosses no effect and the researchers made no adjustment for multiple comparisons.",
  patch: "The trial tested non-inferiority for survival without metastases. The interval for overall survival crosses no effect.",
  toxicity: "Men could switch from patches to injections. The time spent on assigned treatment was shorter with patches.",
  abc: "The researchers pooled patients after the trials and included both cediranib and placebo recipients. No one received a checkpoint inhibitor.",
  abcOS: "This post hoc analysis included both ABC-03 arms. The survival sample was smaller than the full cohort for this tumour site.",
};

// The PATCH primary composite includes death. The distant-metastasis endpoint excludes it.
// Keep the ABC site estimates descriptive. The trials did not assign people to tumour sites.
export const pool488 = definePool({
  pool: 488, results: batch, additions, designs, limits,
  rules: {
    kind: (row, { design }) => design.comparatorKind === "none" ? "rate" : row.endpointType === "safety" ? "safety" : row.subgroup ? "rate" : "effect",
    inference: (row, { design }) => design.comparatorKind === "none" ? "single-arm" : row.endpointType === "safety" ? "rate-description" : row.subgroup ? "randomized-subgroup" : "randomized-comparison",
    applicability: (row) => {
      const notes: Record<string, string> = {};
      if (row.analysis === "post-hoc") notes.analysis = "The researchers pooled these tumour sites after the trials.";
      if (row.analysis === "exploratory") notes.analysis = "Exploratory subgroup without adjustment for multiple comparisons.";
      if (row.kind === "relative-effect" && row.confidenceInterval && row.confidenceInterval.upper >= 1 && row.confidenceInterval.lower <= 1)
        notes.imprecise = "The confidence interval crosses no effect.";
      return notes;
    },
    uncontrolled: { when: (_, { design }) => design.comparatorKind === "none", note: "There was no concurrent comparison group for this estimate." },
  },
  readings: [
    ["41839514-pfs-update", "phila", "progression-free-survival", "pfs", "In PHILA, women with untreated HER2-positive metastatic breast cancer received pyrotinib or placebo with trastuzumab and docetaxel. The updated hazard ratio for progression or death was 0.44 (95% confidence interval 0.36 to 0.54) with pyrotinib versus placebo."],
    ["41839514-os-update", "phila", "overall-survival", "survival", "In PHILA, women with untreated HER2-positive metastatic breast cancer received pyrotinib or placebo with trastuzumab and docetaxel. The updated hazard ratio for death was 0.74 (95% confidence interval 0.56 to 0.98) with pyrotinib versus placebo."],
    ["41839514-orr", "phila", "objective-response", "phila", "In PHILA, women with untreated HER2-positive metastatic breast cancer received pyrotinib or placebo with trastuzumab and docetaxel. Investigators saw a response in 250 of 297 women with pyrotinib and 210 of 293 with placebo."],
    ["41839514-cr", "phila", "complete-response", "phila", "In PHILA, women with untreated HER2-positive metastatic breast cancer received pyrotinib or placebo with trastuzumab and docetaxel. Investigators saw a complete response in 25 of 297 women with pyrotinib and 11 of 293 with placebo."],
    ["41839514-severe", "phila", "adverse-event", "phila", "In PHILA, women with untreated HER2-positive metastatic breast cancer received pyrotinib or placebo with trastuzumab and docetaxel. Grade 3 or higher treatment-related side effects affected 270 of 297 women with pyrotinib and 227 of 293 with placebo."],
    ["41839514-serious", "phila", "adverse-event", "phila", "In PHILA, women with untreated HER2-positive metastatic breast cancer received pyrotinib or placebo with trastuzumab and docetaxel. Serious treatment-related side effects affected 81 of 297 women with pyrotinib and 22 of 293 with placebo."],
    ["41839514-stop", "phila", "treatment-discontinuation", "phila", "In PHILA, women with untreated HER2-positive metastatic breast cancer received pyrotinib or placebo with trastuzumab and docetaxel. Treatment-related side effects led to stopping at least one drug in 45 of 297 women with pyrotinib and 22 of 293 with placebo."],
    ["41839514-diarrhoea", "phila", "adverse-event", "phila", "In PHILA, women with untreated HER2-positive metastatic breast cancer received pyrotinib or placebo with trastuzumab and docetaxel. Grade 3 diarrhoea affected 142 of 297 women with pyrotinib and 13 of 293 with placebo."],
    ["41875364-efs", "lung", "event-free-survival", "lung", "In the clinical stage II subgroup of KEYNOTE-671 for resectable non-small-cell lung cancer, both groups received chemotherapy before surgery. With pembrolizumab around surgery versus placebo, the hazard ratio for an event was 0.50 (95% confidence interval 0.34 to 0.74)."],
    ["41875364-os", "lung", "overall-survival", "lungOS", "In the clinical stage II subgroup of KEYNOTE-671 for resectable non-small-cell lung cancer, both groups received chemotherapy before surgery. With pembrolizumab around surgery versus placebo, the hazard ratio for death was 0.69 (95% confidence interval 0.43 to 1.11)."],
    ["41875364-mpr", "lung", "major-pathologic-response", "lung", "In the clinical stage II subgroup of KEYNOTE-671 for resectable non-small-cell lung cancer, both groups received chemotherapy before surgery. A major pathological response occurred in 43 of 118 people with pembrolizumab around surgery and 13 of 121 with placebo."],
    ["41875364-pcr", "lung", "pathologic-complete-response", "lung", "In the clinical stage II subgroup of KEYNOTE-671 for resectable non-small-cell lung cancer, both groups received chemotherapy before surgery. A complete pathological response occurred in 29 of 118 people with pembrolizumab around surgery and 4 of 121 with placebo."],
    ["41875364-related-severe", "lung", "adverse-event", "lung", "In the clinical stage II subgroup of KEYNOTE-671 for resectable non-small-cell lung cancer, both groups received chemotherapy before surgery. Grade 3 or 4 treatment-related side effects affected 59 of 118 people with pembrolizumab around surgery and 49 of 121 with placebo."],
    ["41875364-related-stop", "lung", "treatment-discontinuation", "lung", "In the clinical stage II subgroup of KEYNOTE-671 for resectable non-small-cell lung cancer, both groups received chemotherapy before surgery. Treatment-related side effects led to stopping all study treatment in 20 of 118 people with pembrolizumab around surgery and 9 of 121 with placebo."],
    ["41875364-immune-severe", "lung", "adverse-event", "lung", "In the clinical stage II subgroup of KEYNOTE-671 for resectable non-small-cell lung cancer, both groups received chemotherapy before surgery. Grade 3 or 4 immune-mediated side effects or infusion reactions affected 10 of 118 people with pembrolizumab around surgery and 5 of 121 with placebo."],
    ["41875364-immune-stop", "lung", "treatment-discontinuation", "lung", "In the clinical stage II subgroup of KEYNOTE-671 for resectable non-small-cell lung cancer, both groups received chemotherapy before surgery. Immune-mediated side effects or infusion reactions led to stopping all study treatment in 8 of 118 people with pembrolizumab around surgery and 3 of 121 with placebo."],
    ["41880608-os", "patch", "overall-survival", "patch", "In men with locally advanced prostate cancer in PATCH and STAMPEDE-1, the hazard ratio for death with oestradiol patches versus hormone injections was 0.90 (95% confidence interval 0.75 to 1.07)."],
    ["41887529-ecca-os", "bile", "overall-survival", "abcOS", "In the pooled ABC trials of first-line cisplatin and gemcitabine for advanced extrahepatic bile duct cancer, median overall survival was 12.76 months (95% confidence interval 10.44 to 16.12)."],
    ["41887529-ecca-pfs", "bile", "progression-free-survival", "abc", "In the pooled ABC trials of first-line cisplatin and gemcitabine for advanced extrahepatic bile duct cancer, median progression-free survival was 8.37 months (95% confidence interval 7.36 to 9.33)."],
    ["41887529-ecca-orr", "bile", "objective-response", "abc", "In the pooled ABC trials of first-line cisplatin and gemcitabine for advanced extrahepatic bile duct cancer, 28 of 117 people had a response on scans."],
    ["41887529-gbc-os", "gall", "overall-survival", "abcOS", "In the pooled ABC trials of first-line cisplatin and gemcitabine for advanced gallbladder cancer, median overall survival was 10.84 months (95% confidence interval 8.97 to 12.41)."],
    ["41887529-gbc-pfs", "gall", "progression-free-survival", "abc", "In the pooled ABC trials of first-line cisplatin and gemcitabine for advanced gallbladder cancer, median progression-free survival was 6.86 months (95% confidence interval 5.75 to 8.51)."],
    ["41887529-gbc-orr", "gall", "objective-response", "abc", "In the pooled ABC trials of first-line cisplatin and gemcitabine for advanced gallbladder cancer, 30 of 112 people had a response on scans."],
  ],
});
