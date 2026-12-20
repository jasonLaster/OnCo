import results from "../paper-results-fulltext-pool583-diet-2026-12-19.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const brain = { slice: "glioblastoma-mgmt", population: { cancer: "glioblastoma" } } as const;
const mixed = { slice: "cup-treatment", population: { cancer: "metastatic-cancer", disease: ["solid-tumours"] } } as const;
const strategy = (id: string) => ({ kind: "strategy" as const, id });
const designs = {
  ergo: { ...brain, intervention: [strategy("ketogenic-diet-and-fasting")], comparator: [strategy("standard-diet")], comparatorKind: "active" },
  gbm: { ...brain, population: { cancer: "glioblastoma", gbmSetting: ["initial"] }, intervention: [strategy("ketogenic-diet-with-chemoradiation")], comparator: [], comparatorKind: "none" },
  fast: { ...mixed, intervention: [strategy("fasting-with-platinum-chemotherapy")], comparator: [], comparatorKind: "none" },
  cohen: { ...mixed, intervention: [strategy("ketogenic-diet")], comparator: [strategy("american-cancer-society-diet")], comparatorKind: "active" },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "glioblastoma-mgmt": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p583-ergo", trial: "ergo2", description: "ERGO2, recurrent malignant gliomas", n: 50 },
    { id: "p583-ergo-kd", containedIn: "p583-ergo", description: "Protocol completers on ketogenic diet and fasting", n: 20 },
    { id: "p583-d2", containedIn: "p583-ergo", description: "Protocol completers assessed for attention at one month", n: 27 },
    { id: "p583-consent", trial: "amaral-ketogenic", description: "People who consented to the glioblastoma diet study", n: 21 },
    { id: "p583-started", containedIn: "p583-consent", description: "Participants starting the diet", n: 20 },
    { id: "p583-gbm", containedIn: "p583-started", description: "Participants on study for at least four weeks", n: 17 },
  ] },
  "cup-treatment": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p583-fast", trial: "dorff-fasting", description: "Fasting during platinum chemotherapy for mixed solid tumours", n: 20 },
    { id: "p583-women", trial: "cohen-diet", description: "Women randomly assigned a diet for ovarian or endometrial cancer", n: 73 },
    { id: "p583-cohen", containedIn: "p583-women", description: "Women completing either diet", n: 45 },
    { id: "p583-physical-change", containedIn: "p583-cohen", description: "Women completing the ketogenic diet", n: 25 },
    { id: "p583-energy-change", containedIn: "p583-physical-change", description: "Ketogenic diet completers without concurrent chemotherapy" },
  ] },
} as const satisfies SliceAdditions;

export const pool583 = definePool({
  pool: 583, results, designs, additions,
  limits: {
    ergo: "ERGO2 missed its primary goal of improving progression-free survival at six months. The trial found no clear difference in progression-free or overall survival. It included recurrent malignant gliomas beyond glioblastoma. The standard diet group ate fewer calories than expected.",
    gbm: "This small single-centre study excluded early withdrawals from the evaluable group. Survival cannot establish a benefit from the diet.",
    started: "The study counted events among everyone starting the diet. Attribution to diet was uncertain.",
    fast: "Fasting duration was escalated without random assignment. The small groups received different platinum regimens and included people having adjuvant treatment.",
    cohen: "Only women with ovarian or endometrial cancer who completed the diet contributed. Selection after random assignment limits the comparison. The physical function finding depended on the adjustment used.",
  },
  rules: {
    kind: r => r.id.endsWith("-stop") ? "safety" : "rate",
    inference: r => r.id.startsWith("344") ? "randomized-comparison" : r.id.startsWith("302") ? "observational-comparison" : "single-arm",
    uncontrolled: { when: (_, c) => c.design.comparatorKind === "none", note: "There was no concurrent control group." },
    applicability: (r): Record<string, string> => r.analysis === "exploratory" ? { analysis: "The comparisons between fasting durations were exploratory." } : {},
  },
  readings: [
    ["34487222-pfs", "ergo", "progression-free-survival", "ergo", "In ERGO2 during repeat radiation for recurrent glioma, mean progression-free survival among 50 participants was 122 days with a ketogenic diet and fasting versus 111 days with standard advice."],
    ["34487222-os", "ergo", "overall-survival", "ergo", "In ERGO2 during repeat radiation for recurrent glioma, mean survival among 50 participants was 394 days with a ketogenic diet and fasting versus 374 days with standard advice."],
    ["34487222-qol", "ergo", "quality-of-life", "ergo", "ERGO2 found no clear difference in global quality of life between a ketogenic diet with fasting and standard advice during repeat radiation for recurrent glioma."],
    ["30200193-pcs", "cohen", "quality-of-life", "cohen", "Among 45 women completing Cohen’s ovarian or endometrial cancer study, the physical function comparison between ketogenic and American Cancer Society diets at 12 weeks gave P = 0.04 after adjustment for baseline score and chemotherapy."],
    ["30200193-pcs-fat", "cohen", "quality-of-life", "cohen", "Among 45 women completing Cohen’s ovarian or endometrial cancer study, the physical function comparison between ketogenic and American Cancer Society diets at 12 weeks gave P = 0.064 after also adjusting for fat loss."],
    ["30200193-mental", "cohen", "quality-of-life", "cohen", "Cohen found no clear difference in mental function between ketogenic and American Cancer Society diet completers with ovarian or endometrial cancer."],
    ["30200193-energy", "cohen", "quality-of-life", "cohen", "Cohen found no clear difference in perceived energy at 12 weeks between ketogenic and American Cancer Society diet completers with ovarian or endometrial cancer."],
    ["40595067-weight", "gbm", "adverse-event", "gbm", "In Amaral’s study of ketogenic diet with chemoradiation for newly diagnosed glioblastoma, none of 17 evaluable participants met the excessive weight loss criterion."],
    ["40595067-constipation", "gbm", "adverse-event", "started", "Amaral reported one grade 3 constipation event possibly related to the ketogenic diet during chemoradiation for newly diagnosed glioblastoma."],
    ["40595067-stop", "gbm", "treatment-discontinuation", "gbm", "In Amaral’s ketogenic diet study during glioblastoma chemoradiation, 1 of 17 evaluable participants left because of grade 4 pneumonitis attributed to off-label nivolumab."],
    ["40595067-pfs", "gbm", "progression-free-survival", "gbm", "In Amaral’s 17 evaluable participants receiving glioblastoma chemoradiation, median progression-free survival from ketogenic diet initiation was 12.9 months."],
    ["40595067-os", "gbm", "overall-survival", "gbm", "In Amaral’s 17 evaluable participants receiving glioblastoma chemoradiation, median survival from ketogenic diet initiation was 29.4 months."],
    ["40595067-pfs-diagnosis", "gbm", "progression-free-survival", "gbm", "In Amaral’s 17 evaluable participants receiving a ketogenic diet with chemoradiation, median progression-free survival from glioblastoma diagnosis was 13.2 months."],
    ["40595067-os-diagnosis", "gbm", "overall-survival", "gbm", "In Amaral’s 17 evaluable participants receiving a ketogenic diet with chemoradiation, median survival from glioblastoma diagnosis was 30.5 months."],
    ["27282289-fasting", "fast", "adverse-event", "fast", "Dorff reported no grade 3 or 4 fasting-related adverse events among 20 people with solid tumours fasting around platinum chemotherapy."],
    ["27282289-neutropenia", "fast", "adverse-event", "fast", "In Dorff’s solid tumour study during platinum chemotherapy, grade 3 or 4 neutropenia occurred in 4 of 6, 1 of 7 and 2 of 7 people fasting for 24, 48 and 72 hours respectively."],
    ["27282289-diarrhoea", "fast", "adverse-event", "fast", "In Dorff’s solid tumour study during platinum chemotherapy, grade 3 diarrhoea occurred in 0 of 6, 1 of 7 and 0 of 7 people fasting for 24, 48 and 72 hours respectively."],
    ["27282289-thrombocytopenia", "fast", "adverse-event", "fast", "In Dorff’s solid tumour study during platinum chemotherapy, grade 3 or 4 thrombocytopenia occurred in 0 of 6, 1 of 7 and 0 of 7 people fasting for 24, 48 and 72 hours respectively."],
    ["27282289-hyponatraemia", "fast", "adverse-event", "fast", "In Dorff’s solid tumour study during platinum chemotherapy, grade 3 hyponatraemia occurred in 1 of 6, 0 of 7 and 0 of 7 people fasting for 24, 48 and 72 hours respectively."],
    ["27282289-nausea", "fast", "adverse-event", "fast", "In Dorff’s solid tumour study during platinum chemotherapy, grade 1 or 2 nausea occurred in 6 of 6, 6 of 7 and 3 of 7 people fasting for 24, 48 and 72 hours respectively."],
    ["27282289-vomiting", "fast", "adverse-event", "fast", "In Dorff’s solid tumour study during platinum chemotherapy, grade 1 or 2 vomiting occurred in 5 of 6, 3 of 7 and 0 of 7 people fasting for 24, 48 and 72 hours respectively."],
  ],
});
