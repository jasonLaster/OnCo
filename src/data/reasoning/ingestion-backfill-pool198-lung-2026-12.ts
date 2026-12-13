import batch from "../paper-results-fulltext-pool198-lung-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { definePool, type PoolDesign, type PoolReading } from "./ingestion-pool";

// SHA-256 of the cached PMC manuscripts before parsing.
// PMC6030433 e8edf9aa276aafc8352a8b34520f1e2f1fdc3b986a9dd81949c8dde19b91f5f1
// PMC3014291 6e734c2afe593c64be810a352a47197b05211ac0c3627382133553976cf96914

const slice = "metastatic-nsclc";
const additions: Record<string, SliceAddition> = {
  [slice]: { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p198-su", n: 174, description: "SU2C retrospective cohort with stage IV KRAS-mutant lung adenocarcinoma, molecular profiling and survival for at least two weeks after starting immunotherapy." },
    { id: "p198-ihc", containedIn: "p198-su", description: "SU2C patients with archival tissue for LKB1 staining." },
    { id: "p198-negative", n: 46, containedIn: "p198-su", description: "SU2C patients with PD-L1-negative tumours." },
    { id: "p198-md", n: 66, description: "Separate MD Anderson cohort with PD-L1-positive non-squamous lung cancer, regardless of KRAS status." },
    { id: "p198-cm", n: 44, trial: "checkmate-057", description: "CheckMate 057 participants with KRAS-mutant tumours and available exome sequencing." },
    { id: "p198-cm-nivo", n: 24, containedIn: "p198-cm", trial: "checkmate-057", description: "Sequenced KRAS-mutant subset assigned to nivolumab." },
    { id: "p198-cm-doc", n: 20, containedIn: "p198-cm", trial: "checkmate-057", description: "Sequenced KRAS-mutant subset assigned to docetaxel." },
    // The corpus trial for this registration covers the separate ROS1 expansion.
    { id: "p198-alk", n: 82, description: "Advanced ALK-rearranged lung cancer treated with crizotinib, including two patients from dose escalation. Previous treatment varied." },
  ] },
};

// The driver panel only has KRAS G12C. Keep all KRAS variants in the measured profiles.
// The CheckMate randomisation assigned treatment, never mutation status.
const su: PoolDesign["population"] = { cancer: "nsclc", clinicalStage: ["IV"], nsclcHistology: ["non-squamous"] };
const md: PoolDesign["population"] = { cancer: "nsclc", nsclcHistology: ["non-squamous"], pdl1TumourCells: ["1-to-49", "50-or-more"] };
const cm: PoolDesign["population"] = { cancer: "nsclc", nsclcHistology: ["non-squamous"], phase: ["metastatic-later-line"] };
const marker = (population: PoolDesign["population"], regimen: string, profile: string, reference?: string): PoolDesign => ({
  slice, population, regimen, intervention: [{ kind: "observation", id: profile }],
  comparator: reference ? [{ kind: "observation", id: reference }] : [], comparatorKind: reference ? "observation" : "none",
});
const suRegimen = "PD-1 pathway blockade with or without CTLA-4 blockade in KRAS-mutant lung adenocarcinoma";
const designs = {
  profiles: marker(su, suRegimen, "kras-co-mutation-groups"),
  kp: marker(su, suRegimen, "kras-stk11-altered", "kras-tp53-altered-stk11-intact"),
  ko: marker(su, suRegimen, "kras-stk11-altered", "kras-stk11-tp53-intact"),
  stk: marker(su, suRegimen, "kras-stk11-altered", "kras-stk11-intact"),
  ihc: marker(su, suRegimen, "kras-lkb1-deficient", "kras-lkb1-proficient"),
  positive: marker(md, "PD-1 or PD-L1 blockade in PD-L1-positive tumours", "stk11-altered", "stk11-intact"),
  negative: marker({ ...su, pdl1TumourCells: ["below-1"] }, suRegimen, "kras-tp53-altered-stk11-intact"),
  nivo: marker(cm, "Nivolumab in the sequenced KRAS-mutant subset of CheckMate 057", "kras-co-mutation-groups"),
  doc: marker(cm, "Docetaxel in the sequenced KRAS-mutant subset of CheckMate 057", "kras-co-mutation-groups"),
  alk: { slice, population: { cancer: "nsclc", driverAlteration: ["alk-rearranged"] },
    intervention: ["crizotinib"], comparator: [], comparatorKind: "none" },
} satisfies Record<string, PoolDesign>;

const limits = {
  su: "This retrospective study included only people who survived long enough to enter the analysis. Other differences between groups could explain some of the association. It cannot tell who would do better on a different treatment.",
  profiles: "Tumours with both STK11 and TP53 alterations counted in the STK11 group. These groups describe outcomes during immunotherapy and cannot predict the benefit of choosing it over chemotherapy.",
  ihc: "Only patients with tissue available for staining contributed. The study counted a tumour as deficient if it had an STK11 mutation or no detectable LKB1 staining. This broader definition may select a different group.",
  positive: "This small, separate cohort included people with and without KRAS mutations. The groups could differ in other ways, and the study cannot establish that switching treatment would improve outcomes.",
  interaction: "This test asked whether the association with STK11 differed by PD-L1 level. The small cohort could miss a difference. Everyone received immunotherapy.",
  negative: "This exploratory subgroup was small. The response rates across mutation groups did not differ significantly.",
  cm: "The trial assigned treatment at random. The mutation groups within each treatment arm were small and could differ in other ways. These rates cannot establish which treatment works better for a given mutation.",
  response: "Most patients had received prior treatment. Tumour shrinkage alone cannot show how long a response lasts or whether treatment extends life.",
  pfs: "The original trial did not plan to study progression-free survival. Follow-up was short and patients had different treatment histories.",
  stop: "This count covers stopping for a recurrent liver enzyme rise after dose reduction. Other reasons for stopping are outside this count.",
  event: "The study included different starting doses. These counts describe events during treatment and cannot determine how many the drug caused.",
  severe: "Some laboratory results were missing. A person could have several events, so the counts cannot be added to find how many people were affected.",
};

const readings: PoolReading<keyof typeof designs, keyof typeof limits>[] = [
  ["su-orr", "profiles", "objective-response", "profiles",
    "In the SU2C group with KRAS-mutant lung adenocarcinoma, response to immunotherapy was 7.4% with an STK11 alteration, 35.7% with a TP53 alteration and intact STK11, and 28.6% with neither additional alteration."],
  ["su-kp", "kp", "progression-free-survival", "su",
    "During immunotherapy for KRAS-mutant lung adenocarcinoma, patients with an STK11 alteration had shorter progression-free survival than those with a TP53 alteration and intact STK11 (hazard ratio 1.77)."],
  ["su-ko", "ko", "progression-free-survival", "su",
    "During immunotherapy for KRAS-mutant lung adenocarcinoma, progression-free survival was shorter with an STK11 alteration than with intact STK11 and TP53 (hazard ratio 1.98)."],
  ["su-pfs", "stk", "progression-free-survival", "su",
    "In KRAS-mutant lung adenocarcinoma treated with immunotherapy, an STK11 alteration was associated with shorter progression-free survival than intact STK11 (hazard ratio 1.87)."],
  ["su-os", "stk", "overall-survival", "su",
    "In KRAS-mutant lung adenocarcinoma treated with immunotherapy, an STK11 alteration was associated with shorter overall survival than intact STK11 (hazard ratio 1.99)."],
  ["su-median", "profiles", "overall-survival", "profiles",
    "In the KRAS-mutant SU2C cohort, median survival from starting immunotherapy was 6.4 months with an STK11 alteration, 16.0 months with a TP53 alteration and intact STK11, and 16.1 months with neither alteration."],
  ["ihc-pfs", "ihc", "progression-free-survival", "ihc",
    "In the KRAS-mutant group with tissue available, LKB1 deficiency was associated with shorter progression-free survival during immunotherapy (hazard ratio 1.80)."],
  ["ihc-os", "ihc", "overall-survival", "ihc",
    "In the KRAS-mutant group with tissue available, LKB1 deficiency was associated with shorter survival after starting immunotherapy (hazard ratio 2.03)."],
  ["md-orr", "positive", "objective-response", "positive",
    "In the PD-L1-positive MD Anderson cohort, 0% of patients with an STK11 alteration and 34.5% with intact STK11 responded to immunotherapy."],
  ["md-pfs", "positive", "progression-free-survival", "positive",
    "In the PD-L1-positive MD Anderson cohort, an STK11 alteration was associated with shorter progression-free survival during immunotherapy (hazard ratio 4.76)."],
  ["md-pfs-interaction", "positive", "progression-free-survival", "interaction",
    "The study found no clear difference between higher and lower PD-L1-positive groups in how STK11 status related to progression-free survival during immunotherapy (interaction P = 0.48)."],
  ["md-os", "positive", "overall-survival", "positive",
    "In the PD-L1-positive MD Anderson cohort, an STK11 alteration was associated with shorter survival after starting immunotherapy, with a wide confidence interval around the hazard ratio of 14.3."],
  ["md-os-interaction", "positive", "overall-survival", "interaction",
    "The study found no clear difference between higher and lower PD-L1-positive groups in how STK11 status related to overall survival during immunotherapy (interaction P = 0.59)."],
  ["cm-nivo", "nivo", "objective-response", "cm",
    "Among sequenced KRAS-mutant tumours in the nivolumab arm, 0 of 6 with an STK11 mutation and 4 of 7 with a TP53 alteration and intact STK11 responded."],
  ["cm-doc", "doc", "objective-response", "cm",
    "Among sequenced KRAS-mutant tumours in the docetaxel arm, 0 of 3 with an STK11 mutation, 0 of 6 with a TP53 alteration and intact STK11, and 2 of 11 with neither alteration responded."],
  ["negative-kp", "negative", "objective-response", "negative",
    "In the exploratory SU2C subgroup with PD-L1-negative, KRAS-mutant lung adenocarcinoma, 30% of patients with a TP53 alteration and intact STK11 responded to immunotherapy."],
  ["alk-orr", "alk", "objective-response", "response",
    "In this early study of crizotinib for ALK-rearranged lung cancer, 57% of patients had a tumour response (95% confidence interval 46% to 68%)."],
  ["alk-cr", "alk", "complete-response", "response",
    "In this early study of crizotinib for ALK-rearranged lung cancer, 1 patient out of 82 had a complete response."],
  ["alk-pfs", "alk", "progression-free-survival", "pfs",
    "An estimated 72% of patients were alive without progression 6 months after starting crizotinib for ALK-rearranged lung cancer (95% confidence interval 61% to 83%)."],
  ["alk-stop", "alk", "treatment-discontinuation", "stop",
    "In the ALK-rearranged lung cancer cohort, 1 patient out of 82 stopped crizotinib when a grade 3 rise in the liver enzyme ALT recurred despite a dose reduction."],
  ["alk-nausea", "alk", "adverse-event", "event",
    "In this study of crizotinib for ALK-rearranged lung cancer, 44 of 82 patients had nausea."],
  ["alk-diarrhea", "alk", "adverse-event", "event",
    "In this study of crizotinib for ALK-rearranged lung cancer, 39 of 82 patients had diarrhoea."],
  ["alk-vomiting", "alk", "adverse-event", "event",
    "In this study of crizotinib for ALK-rearranged lung cancer, 36 of 82 patients had vomiting."],
  ["alk-visual-disturbance", "alk", "adverse-event", "event",
    "In this study of crizotinib for ALK-rearranged lung cancer, 34 of 82 patients had visual changes."],
  ["alk-constipation", "alk", "adverse-event", "event",
    "In this study of crizotinib for ALK-rearranged lung cancer, 20 of 82 patients had constipation."],
  ["alk-peripheral-edema", "alk", "adverse-event", "event",
    "In this study of crizotinib for ALK-rearranged lung cancer, 13 of 82 patients had swelling of the limbs."],
  ["alk-dizziness", "alk", "adverse-event", "event",
    "In this study of crizotinib for ALK-rearranged lung cancer, 12 of 82 patients had dizziness."],
  ["alk-decreased-appetite", "alk", "adverse-event", "event",
    "In this study of crizotinib for ALK-rearranged lung cancer, 11 of 82 patients had decreased appetite."],
  ["alk-fatigue", "alk", "adverse-event", "event",
    "In this study of crizotinib for ALK-rearranged lung cancer, 8 of 82 patients had fatigue."],
  ["alk-alt-elevation-g3", "alk", "adverse-event", "severe",
    "In this study of crizotinib for ALK-rearranged lung cancer, 4 of 82 patients had a grade 3 rise in the liver enzyme ALT."],
  ["alk-alt-elevation-g4", "alk", "adverse-event", "severe",
    "In this study of crizotinib for ALK-rearranged lung cancer, 1 patient out of 82 had a grade 4 rise in the liver enzyme ALT."],
  ["alk-ast-elevation-g3", "alk", "adverse-event", "severe",
    "In this study of crizotinib for ALK-rearranged lung cancer, 5 of 82 patients had a grade 3 rise in the liver enzyme AST."],
  ["alk-lymphopenia-g3", "alk", "adverse-event", "severe",
    "In this study of crizotinib for ALK-rearranged lung cancer, 2 of 82 patients had a grade 3 fall in lymphocyte count."],
  ["alk-hypophosphatemia-g3", "alk", "adverse-event", "severe",
    "In this study of crizotinib for ALK-rearranged lung cancer, 1 patient out of 82 had a grade 3 drop in blood phosphate."],
  ["alk-neutropenia-g3", "alk", "adverse-event", "severe",
    "In this study of crizotinib for ALK-rearranged lung cancer, 1 patient out of 82 had a grade 3 fall in neutrophil count."],
  ["alk-hypoxia-g3", "alk", "adverse-event", "severe",
    "In this study of crizotinib for ALK-rearranged lung cancer, 1 patient out of 82 had a grade 3 drop in oxygen levels."],
  ["alk-pneumonitis-g3", "alk", "adverse-event", "severe",
    "In this study of crizotinib for ALK-rearranged lung cancer, 1 patient out of 82 had grade 3 lung inflammation."],
  ["alk-pulmonary-embolism-g3", "alk", "adverse-event", "severe",
    "In this study of crizotinib for ALK-rearranged lung cancer, 1 patient out of 82 had a grade 3 blood clot in the lung."],
];

export const pool198 = definePool({
  pool: 198, results: batch, additions, designs, limits, prefix: "p198-", readings, complete: true,
  rules: {
    kind: r => r.groupBasis === "measured-characteristic" ? "prognosis" : r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.groupBasis === "measured-characteristic" ? "prognostic-association"
      : r.cohort === "p198-alk" ? "single-arm" : "observational-rate",
    uncontrolled: {
      when: r => r.groupBasis === "single-group",
      note: "There was no concurrent control group. ",
    },
  },
});
