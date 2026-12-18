import batch from "../paper-results-fulltext-pool485-trials-2026-12-18.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const npc = {
  slice: "nasopharyngeal-carcinoma",
  population: { cancer: "nasopharyngeal", npcSetting: ["recurrent-or-metastatic"], npcPriorSystemic: ["platinum"] },
} as const;
const chemo = { kind: "strategy", id: "investigator-choice-capecitabine-or-gemcitabine-or-docetaxel" } as const;
const breast = {
  slice: "breast-survivorship",
  population: {
    cancer: "breast-cancer", hormoneReceptor: ["positive"], axillaryNodes: ["none"],
    menopausalStatus: ["premenopausal"], phase: ["adjuvant-after-primary-surgery"],
  },
  comparator: [], comparatorKind: "none",
} as const;
const hormone = { kind: "strategy", id: "adjuvant-endocrine-therapy" } as const;
const suppression = { kind: "strategy", id: "tamoxifen-or-exemestane-with-ovarian-suppression" } as const;
const designs = {
  selenium: {
    slice: "ovarian-recurrent", population: { cancer: "platinum-sensitive-ovarian-cancer" },
    intervention: [{ kind: "strategy", id: "intravenous-selenium-before-chemotherapy" }],
    comparator: [], comparatorKind: "placebo",
  },
  versus: { ...npc, intervention: ["pembrolizumab"], comparator: [chemo], comparatorKind: "active" },
  markerP: { ...npc, intervention: ["pembrolizumab"], comparator: [], comparatorKind: "none" },
  markerC: { ...npc, intervention: [chemo], comparator: [], comparatorKind: "none" },
  soft: { ...breast, intervention: [hormone] },
  tam: { ...breast, intervention: ["tamoxifen"] },
  ofs: { ...breast, intervention: [suppression] },
  text: { ...breast, intervention: [suppression] },
  softContrast: { ...breast, intervention: [hormone] },
  textContrast: { ...breast, intervention: [suppression] },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "ovarian-recurrent": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p485-selenium-itt", trial: "nct04201561", n: 68, description: "Yim, randomised participants assessed for adverse events" },
      { id: "p485-selenium-pp", trial: "nct04201561", n: 60, containedIn: "p485-selenium-itt", description: "Yim, per-protocol cohort" },
      { id: "p485-selenium-younger", trial: "nct04201561", n: 27, containedIn: "p485-selenium-pp", description: "Yim, participants younger than 60" },
      { id: "p485-selenium-older", trial: "nct04201561", n: 33, containedIn: "p485-selenium-pp", description: "Yim, participants aged 60 or older" },
    ],
  },
  "nasopharyngeal-carcinoma": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p485-ebv", trial: "keynote-122", n: 215, containedIn: "npc-kn122-safety", description: "KEYNOTE-122, baseline plasma Epstein-Barr virus DNA available" },
      { id: "p485-paired", trial: "keynote-122", n: 180, containedIn: "p485-ebv", description: "KEYNOTE-122, sum of the four reported groups with a change in viral DNA by the second cycle" },
    ],
  },
  "breast-survivorship": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p485-soft", trial: "soft-text", n: 1110, containedIn: "bsurv-soft", description: "SOFT, node-negative Breast Cancer Index cohort" },
      { id: "p485-tam", trial: "soft-text", n: 383, containedIn: "p485-soft", description: "SOFT, tamoxifen alone in the node-negative assay cohort" },
      { id: "p485-ofs", trial: "soft-text", n: 727, containedIn: "p485-soft", description: "SOFT, ovarian suppression in the node-negative assay cohort" },
      { id: "p485-text", trial: "nct00066703", n: 915, description: "TEXT, node-negative Breast Cancer Index cohort" },
    ],
  },
} as const satisfies SliceAdditions;

const limits = {
  pilot: "This small pilot counted people who followed the protocol. The combined grading scale still needs validation.",
  symptoms: "The authors give counts and percentages for individual symptoms. The number assessed at this visit is unclear and a person could have several symptoms.",
  early: "This was one of several secondary comparisons. The main assessment after chemotherapy found no clear difference.",
  age: "These small age groups come from the same pilot. No interaction test establishes that the effect differed by age.",
  ae: "The reported P value does not reproduce from the counts. The counts alone cannot establish that the groups had similar risks.",
  grade: "Few people had an event of this grade. The table gives percentages among people with events, so the counts here use the full randomised groups.",
  qol: "The study was small and baseline scores varied. A difference may have gone undetected.",
  survival: "The small pilot was designed to study nerve damage. The text gives no survival estimates or clear start for the survival clock.",
  baseline: "The trial assigned treatment at random. This exploratory analysis divided people by viral load and did not adjust for multiple comparisons.",
  change: "The second sample came after treatment started. Restricting the comparison to people with both samples can upset the balance between treatment groups.",
  marker: "Viral load was measured. Other differences between people could explain the association within this treatment group.",
  paired: "The second sample came after the survival clock started. This exploratory association cannot show that changing viral load changes survival.",
  bci: "These estimates come from selected patients with available tumour samples who received hormone therapy. Some also had chemotherapy. The results cannot show what happens without treatment.",
  bcihr: "The confidence interval crosses no effect. These measured risk groups cannot establish who benefits from ovarian suppression.",
};

export const pool485 = definePool({
  pool: 485, results: batch, additions, designs, limits,
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : r.groupBasis === "measured-characteristic" ? "prognosis" : r.subgroup ? "rate" : "effect",
    inference: r => r.endpointType === "safety" ? "rate-description"
      : r.groupBasis === "measured-characteristic" ? "prognostic-association"
      : r.subgroup?.formedAt === "after-randomization" ? "observational-comparison"
      : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
    applicability(r, { limit }) {
      const notes: Record<string, string> = {};
      if (r.analysis === "exploratory") notes.analysis = limit;
      if (r.subgroup) notes.subgroup = limit;
      if (r.subgroup?.formedAt === "after-randomization") notes["post-randomization"] = limit;
      if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower <= 1 && r.confidenceInterval.upper >= 1)
        notes.imprecise = "The confidence interval includes no difference.";
      return notes;
    },
  },
  readings: [
    ["41630017-cipn", "selenium", "adverse-event", "pilot", "In Yim’s trial of selenium or saline before chemotherapy for platinum-sensitive recurrent ovarian cancer, the authors found no significant difference in nerve damage of grade 1 or higher three months after chemotherapy."],
    ["41630017-tingling", "selenium", "adverse-event", "symptoms", "In Yim’s trial of selenium or saline before chemotherapy for platinum-sensitive recurrent ovarian cancer, the authors reported tingling in 19 people (73%) with selenium and 24 (79%) with saline at three months."],
    ["41630017-pain", "selenium", "adverse-event", "symptoms", "In Yim’s trial of selenium or saline before chemotherapy for platinum-sensitive recurrent ovarian cancer, the authors reported pain in 6 people (23.1%) with selenium and 3 (10%) with saline at three months."],
    ["41630017-motor", "selenium", "adverse-event", "symptoms", "In Yim’s trial of selenium or saline before chemotherapy for platinum-sensitive recurrent ovarian cancer, the authors reported movement problems in 8 people (30.7%) with selenium and 9 (30%) with saline at three months."],
    ["41630017-motor-g2-all-3", "selenium", "adverse-event", "early", "In Yim’s trial of selenium or saline before chemotherapy for platinum-sensitive recurrent ovarian cancer, before the third cycle, 1 of 30 people given selenium and 7 of 30 given saline had grade 2 movement problems (P = 0.02)."],
    ["41630017-motor-g2-all-4", "selenium", "adverse-event", "early", "In Yim’s trial of selenium or saline before chemotherapy for platinum-sensitive recurrent ovarian cancer, before the fourth cycle, 1 of 30 people given selenium and 6 of 30 given saline had grade 2 movement problems (P = 0.04)."],
    ["41630017-motor-g2-younger-3", "selenium", "adverse-event", "age", "In Yim’s trial of selenium or saline before chemotherapy for platinum-sensitive recurrent ovarian cancer, among people under 60 years before the third cycle, grade 2 movement problems affected 0% with selenium and 13.3% with saline (P = 0.49)."],
    ["41630017-motor-g2-younger-4", "selenium", "adverse-event", "age", "In Yim’s trial of selenium or saline before chemotherapy for platinum-sensitive recurrent ovarian cancer, among people under 60 years before the fourth cycle, grade 2 movement problems affected 0% with selenium and 13.3% with saline (P = 0.49)."],
    ["41630017-motor-g2-older-3", "selenium", "adverse-event", "age", "In Yim’s trial of selenium or saline before chemotherapy for platinum-sensitive recurrent ovarian cancer, among people 60 years or older before the third cycle, grade 2 movement problems affected 5.6% with selenium and 33.3% with saline (P = 0.04)."],
    ["41630017-motor-g2-older-4", "selenium", "adverse-event", "age", "In Yim’s trial of selenium or saline before chemotherapy for platinum-sensitive recurrent ovarian cancer, among people 60 years or older before the fourth cycle, grade 2 movement problems affected 5.6% with selenium and 26.7% with saline (P = 0.09)."],
    ["41630017-severe-cipn", "selenium", "adverse-event", "pilot", "In Yim’s trial of selenium or saline before chemotherapy for platinum-sensitive recurrent ovarian cancer, none of the 60 people in the per-protocol analysis had nerve damage of grade 3 or higher."],
    ["41630017-ae-any", "selenium", "adverse-event", "ae", "In Yim’s trial of selenium or saline before chemotherapy for platinum-sensitive recurrent ovarian cancer, the authors recorded any adverse event in 7 of 34 people given selenium and 8 of 34 given saline."],
    ["41630017-ae-g3", "selenium", "adverse-event", "grade", "In Yim’s trial of selenium or saline before chemotherapy for platinum-sensitive recurrent ovarian cancer, the authors recorded grade 3 adverse events in 2 of 34 people given selenium and 4 of 34 given saline."],
    ["41630017-ae-g4", "selenium", "adverse-event", "grade", "In Yim’s trial of selenium or saline before chemotherapy for platinum-sensitive recurrent ovarian cancer, the authors recorded grade 4 adverse events in 0 of 34 people given selenium and 1 of 34 given saline."],
    ["41630017-qol", "selenium", "quality-of-life", "qol", "In Yim’s trial of selenium or saline before chemotherapy for platinum-sensitive recurrent ovarian cancer, quality of life scores did not differ significantly between the groups over time."],
    ["41630017-pfs", "selenium", "progression-free-survival", "survival", "In Yim’s trial of selenium or saline before chemotherapy for platinum-sensitive recurrent ovarian cancer, the authors found no significant difference in median progression-free survival."],
    ["41630017-css", "selenium", "disease-specific-survival", "survival", "In Yim’s trial of selenium or saline before chemotherapy for platinum-sensitive recurrent ovarian cancer, the authors found no significant difference in median cancer-specific survival."],
    ["41631899-baseline-low-response", "versus", "objective-response", "baseline", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, with low baseline plasma Epstein-Barr virus DNA load, response rates were 25.5% on pembrolizumab and 28.6% on chemotherapy, a difference of -3.1 percentage points (95% CI -19.8 to 14)."],
    ["41631899-baseline-low-pfs-median", "versus", "progression-free-survival", "baseline", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, with low baseline plasma Epstein-Barr virus DNA load, median progression-free survival was 5.6 months on pembrolizumab (51 people) and 8.5 months on chemotherapy (56 people)."],
    ["41631899-baseline-low-pfs-hr", "versus", "progression-free-survival", "baseline", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, with low baseline plasma Epstein-Barr virus DNA load, the hazard ratio for progression or death on pembrolizumab versus chemotherapy was 1.11 (95% CI 0.71 to 1.73)."],
    ["41631899-baseline-low-os-median", "versus", "overall-survival", "baseline", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, with low baseline plasma Epstein-Barr virus DNA load, median overall survival was 31.7 months on pembrolizumab (51 people) and 23.9 months on chemotherapy (56 people)."],
    ["41631899-baseline-low-os-hr", "versus", "overall-survival", "baseline", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, with low baseline plasma Epstein-Barr virus DNA load, the hazard ratio for death on pembrolizumab versus chemotherapy was 0.73 (95% CI 0.46 to 1.15)."],
    ["41631899-baseline-high-response", "versus", "objective-response", "baseline", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, with high baseline plasma Epstein-Barr virus DNA load, response rates were 16.7% on pembrolizumab and 18.8% on chemotherapy, a difference of -2.1 percentage points (95% CI -17.5 to 12.4)."],
    ["41631899-baseline-high-pfs-median", "versus", "progression-free-survival", "baseline", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, with high baseline plasma Epstein-Barr virus DNA load, median progression-free survival was 1.6 months on pembrolizumab (60 people) and 3.7 months on chemotherapy (48 people)."],
    ["41631899-baseline-high-pfs-hr", "versus", "progression-free-survival", "baseline", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, with high baseline plasma Epstein-Barr virus DNA load, the hazard ratio for progression or death on pembrolizumab versus chemotherapy was 1.53 (95% CI 1.01 to 2.32)."],
    ["41631899-baseline-high-os-median", "versus", "overall-survival", "baseline", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, with high baseline plasma Epstein-Barr virus DNA load, median overall survival was 8.5 months on pembrolizumab (60 people) and 9 months on chemotherapy (48 people)."],
    ["41631899-baseline-high-os-hr", "versus", "overall-survival", "baseline", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, with high baseline plasma Epstein-Barr virus DNA load, the hazard ratio for death on pembrolizumab versus chemotherapy was 0.95 (95% CI 0.64 to 1.41)."],
    ["41631899-baseline-pembro-pfs", "markerP", "progression-free-survival", "marker", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, among people receiving pembrolizumab, the hazard ratio for progression or death comparing low with high baseline plasma Epstein-Barr virus DNA load was 0.44 (95% CI 0.29 to 0.67)."],
    ["41631899-baseline-chemo-pfs", "markerC", "progression-free-survival", "marker", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, among people receiving chemotherapy, the hazard ratio for progression or death comparing low with high baseline plasma Epstein-Barr virus DNA load was 0.56 (95% CI 0.35 to 0.88)."],
    ["41631899-baseline-pembro-os", "markerP", "overall-survival", "marker", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, among people receiving pembrolizumab, the hazard ratio for death comparing low with high baseline plasma Epstein-Barr virus DNA load was 0.32 (95% CI 0.20 to 0.50)."],
    ["41631899-baseline-chemo-os", "markerC", "overall-survival", "marker", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, among people receiving chemotherapy, the hazard ratio for death comparing low with high baseline plasma Epstein-Barr virus DNA load was 0.38 (95% CI 0.25 to 0.59)."],
    ["41631899-change-low-pfs-median", "versus", "progression-free-survival", "change", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, with low plasma Epstein-Barr virus DNA fold change at the start of the second cycle, median progression-free survival was 2.7 months on pembrolizumab (52 people) and 2.7 months on chemotherapy (38 people)."],
    ["41631899-change-low-pfs-hr", "versus", "progression-free-survival", "change", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, with low plasma Epstein-Barr virus DNA fold change at the start of the second cycle, the hazard ratio for progression or death on pembrolizumab versus chemotherapy was 0.93 (95% CI 0.58 to 1.50)."],
    ["41631899-change-low-os-median", "versus", "overall-survival", "change", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, with low plasma Epstein-Barr virus DNA fold change at the start of the second cycle, median overall survival was 17.3 months on pembrolizumab (52 people) and 13 months on chemotherapy (38 people)."],
    ["41631899-change-low-os-hr", "versus", "overall-survival", "change", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, with low plasma Epstein-Barr virus DNA fold change at the start of the second cycle, the hazard ratio for death on pembrolizumab versus chemotherapy was 0.76 (95% CI 0.48 to 1.20)."],
    ["41631899-change-high-pfs-median", "versus", "progression-free-survival", "change", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, with high plasma Epstein-Barr virus DNA fold change at the start of the second cycle, median progression-free survival was 8.2 months on pembrolizumab (37 people) and 9.7 months on chemotherapy (53 people)."],
    ["41631899-change-high-pfs-hr", "versus", "progression-free-survival", "change", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, with high plasma Epstein-Barr virus DNA fold change at the start of the second cycle, the hazard ratio for progression or death on pembrolizumab versus chemotherapy was 1.18 (95% CI 0.73 to 1.92)."],
    ["41631899-change-high-os-median", "versus", "overall-survival", "change", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, with high plasma Epstein-Barr virus DNA fold change at the start of the second cycle, median overall survival was 26.4 months on pembrolizumab (37 people) and 18.7 months on chemotherapy (53 people)."],
    ["41631899-change-high-os-hr", "versus", "overall-survival", "change", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, with high plasma Epstein-Barr virus DNA fold change at the start of the second cycle, the hazard ratio for death on pembrolizumab versus chemotherapy was 0.81 (95% CI 0.50 to 1.34)."],
    ["41631899-change-pembro-pfs", "markerP", "progression-free-survival", "paired", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, among people receiving pembrolizumab, the hazard ratio for progression or death comparing low with high plasma Epstein-Barr virus DNA fold change at the start of the second cycle was 1.82 (95% CI 1.14 to 2.94)."],
    ["41631899-change-chemo-pfs", "markerC", "progression-free-survival", "paired", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, among people receiving chemotherapy, the hazard ratio for progression or death comparing low with high plasma Epstein-Barr virus DNA fold change at the start of the second cycle was 2.78 (95% CI 1.67 to 4.76)."],
    ["41631899-change-pembro-os", "markerP", "overall-survival", "paired", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, among people receiving pembrolizumab, the hazard ratio for death comparing low with high plasma Epstein-Barr virus DNA fold change at the start of the second cycle was 1.64 (95% CI 1.00 to 2.70)."],
    ["41631899-change-chemo-os", "markerC", "overall-survival", "paired", "In KEYNOTE-122 for platinum-pretreated recurrent or metastatic nasopharyngeal cancer, among people receiving chemotherapy, the hazard ratio for death comparing low with high plasma Epstein-Barr virus DNA fold change at the start of the second cycle was 1.67 (95% CI 1.05 to 2.63)."],
    ["41637791-soft-minimal", "soft", "distant-metastasis", "bci", "In SOFT, among 197 premenopausal women with hormone receptor-positive, node-negative early breast cancer receiving adjuvant hormone therapy in the minimal-risk Breast Cancer Index group, the estimated ten-year risk of distant recurrence was 2.3% (95% CI 0.9% to 6%)."],
    ["41637791-soft-low", "soft", "distant-metastasis", "bci", "In SOFT, among 480 premenopausal women with hormone receptor-positive, node-negative early breast cancer receiving adjuvant hormone therapy in the low-risk Breast Cancer Index group, the estimated ten-year risk of distant recurrence was 4.1% (95% CI 2.6% to 6.5%)."],
    ["41637791-soft-intermediate", "soft", "distant-metastasis", "bci", "In SOFT, among 240 premenopausal women with hormone receptor-positive, node-negative early breast cancer receiving adjuvant hormone therapy in the intermediate-risk Breast Cancer Index group, the estimated ten-year risk of distant recurrence was 8.4% (95% CI 5.4% to 13%)."],
    ["41637791-soft-high", "soft", "distant-metastasis", "bci", "In SOFT, among 193 premenopausal women with hormone receptor-positive, node-negative early breast cancer receiving adjuvant hormone therapy in the high-risk Breast Cancer Index group, the estimated ten-year risk of distant recurrence was 10.4% (95% CI 6.8% to 15.9%)."],
    ["41637791-soft-hr", "softContrast", "distant-metastasis", "bcihr", "In SOFT, among premenopausal women receiving adjuvant hormone therapy for hormone receptor-positive, node-negative early breast cancer, the hazard ratio for distant recurrence was 1.93 (95% CI 0.66 to 5.61) for revised low versus minimal Breast Cancer Index risk."],
    ["41637791-tam-minimal", "tam", "distant-metastasis", "bci", "In SOFT, among 62 premenopausal women with hormone receptor-positive, node-negative early breast cancer receiving tamoxifen alone in the minimal-risk Breast Cancer Index group, the estimated ten-year risk of distant recurrence was 3.5% (95% CI 0.9% to 13.3%)."],
    ["41637791-tam-intermediate", "tam", "distant-metastasis", "bci", "In SOFT, among 99 premenopausal women with hormone receptor-positive, node-negative early breast cancer receiving tamoxifen alone in the intermediate-risk Breast Cancer Index group, the estimated ten-year risk of distant recurrence was 9.3% (95% CI 4.7% to 17.8%)."],
    ["41637791-tam-high", "tam", "distant-metastasis", "bci", "In SOFT, among 67 premenopausal women with hormone receptor-positive, node-negative early breast cancer receiving tamoxifen alone in the high-risk Breast Cancer Index group, the estimated ten-year risk of distant recurrence was 11.4% (95% CI 5.6% to 22.6%)."],
    ["41637791-ofs-minimal", "ofs", "distant-metastasis", "bci", "In SOFT, among 135 premenopausal women with hormone receptor-positive, node-negative early breast cancer receiving ovarian suppression with tamoxifen or exemestane in the minimal-risk Breast Cancer Index group, the estimated ten-year risk of distant recurrence was 1.7% (95% CI 0.4% to 6.6%)."],
    ["41637791-ofs-intermediate", "ofs", "distant-metastasis", "bci", "In SOFT, among 141 premenopausal women with hormone receptor-positive, node-negative early breast cancer receiving ovarian suppression with tamoxifen or exemestane in the intermediate-risk Breast Cancer Index group, the estimated ten-year risk of distant recurrence was 7.9% (95% CI 4.3% to 14.2%)."],
    ["41637791-ofs-high", "ofs", "distant-metastasis", "bci", "In SOFT, among 126 premenopausal women with hormone receptor-positive, node-negative early breast cancer receiving ovarian suppression with tamoxifen or exemestane in the high-risk Breast Cancer Index group, the estimated ten-year risk of distant recurrence was 9.9% (95% CI 5.7% to 16.8%)."],
    ["41637791-text-minimal", "text", "distant-metastasis", "bci", "In TEXT, among 179 premenopausal women with hormone receptor-positive, node-negative early breast cancer receiving ovarian suppression with tamoxifen or exemestane in the minimal-risk Breast Cancer Index group, the estimated ten-year risk of distant recurrence was 2% (95% CI 0.7% to 6.2%)."],
    ["41637791-text-low", "text", "distant-metastasis", "bci", "In TEXT, among 350 premenopausal women with hormone receptor-positive, node-negative early breast cancer receiving ovarian suppression with tamoxifen or exemestane in the low-risk Breast Cancer Index group, the estimated ten-year risk of distant recurrence was 4.6% (95% CI 2.8% to 7.7%)."],
    ["41637791-text-intermediate", "text", "distant-metastasis", "bci", "In TEXT, among 224 premenopausal women with hormone receptor-positive, node-negative early breast cancer receiving ovarian suppression with tamoxifen or exemestane in the intermediate-risk Breast Cancer Index group, the estimated ten-year risk of distant recurrence was 9% (95% CI 5.7% to 13.9%)."],
    ["41637791-text-high", "text", "distant-metastasis", "bci", "In TEXT, among 162 premenopausal women with hormone receptor-positive, node-negative early breast cancer receiving ovarian suppression with tamoxifen or exemestane in the high-risk Breast Cancer Index group, the estimated ten-year risk of distant recurrence was 13.1% (95% CI 8.5% to 19.7%)."],
    ["41637791-text-hr", "textContrast", "distant-metastasis", "bcihr", "In TEXT, among premenopausal women receiving ovarian suppression with tamoxifen or exemestane for hormone receptor-positive, node-negative early breast cancer, the hazard ratio for distant recurrence was 2.5 (95% CI 0.85 to 7.36) for revised low versus minimal Breast Cancer Index risk."],
  ],
});
