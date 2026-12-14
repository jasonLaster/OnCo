import batch from "../paper-results-fulltext-pool334-w48-2026-12.json";
import { definePool, type PoolDesign, type PoolReading } from "./ingestion-pool";

// PMC12451588 JATS (PHAROS update; the supplement is not open access, so it was not read).
// PMC12142944 JATS and DOCX supplement (sacituzumab tirumotecan, phase 1/2). Figures were not quoted.
// Neither study has a comparison group, so every claim is a rate or a safety description.
// The graph has no endpoint for response duration or pharmacokinetics; those stay on the paper. The phase 1
// dose-finding group mixes several cancers and is bound to no breast cancer claim.
const cohorts = {
  lung: [
    { id: "p334-ph", trial: "pharos", n: 98, description: "PHAROS patients who received encorafenib plus binimetinib" },
    { id: "p334-ph-naive", n: 59, containedIn: "p334-ph", description: "Treatment-naive patients in PHAROS" },
    { id: "p334-ph-prior", n: 39, containedIn: "p334-ph", description: "Previously treated patients in PHAROS" },
    { id: "p334-ph-naive-r", containedIn: "p334-ph-naive", description: "Treatment-naive patients with a response" },
    { id: "p334-ph-prior-r", containedIn: "p334-ph-prior", description: "Previously treated patients with a response" },
    { id: "p334-ph-prior-io", containedIn: "p334-ph-prior", description: "Previously treated patients who had received immunotherapy; the number is not printed in the main text" },
  ],
  tnbc: [
    { id: "p334-st-p1", trial: "nct04152499", n: 30, description: "Phase 1 dose escalation across several solid tumour types" },
    { id: "p334-st-tnbc", trial: "nct04152499", n: 59, description: "Phase 2 triple-negative breast cancer expansion cohort, both doses" },
    { id: "p334-st-tnbc4", n: 23, containedIn: "p334-st-tnbc", description: "Triple-negative cohort given 4 mg/kg" },
    { id: "p334-st-tnbc5", n: 36, containedIn: "p334-st-tnbc", description: "Triple-negative cohort given 5 mg/kg" },
    { id: "p334-st-tnbc-r", containedIn: "p334-st-tnbc", description: "Responders in the triple-negative cohort" },
    { id: "p334-st-tnbc4-r", containedIn: "p334-st-tnbc4", description: "Responders in the triple-negative cohort given 4 mg/kg" },
    { id: "p334-st-tnbc5-r", containedIn: "p334-st-tnbc5", description: "Responders in the triple-negative cohort given 5 mg/kg" },
  ],
  hrpos: [
    { id: "p334-st-hr", trial: "nct04152499", n: 41, description: "Phase 2 HR-positive, HER2-negative breast cancer expansion cohort, 5 mg/kg" },
    { id: "p334-st-hr-r", containedIn: "p334-st-hr", description: "Responders in the HR-positive, HER2-negative cohort" },
  ],
};
const additions = {
  "metastatic-nsclc": { bindings: [], claims: [], defeaters: [], cohorts: cohorts.lung },
  "metastatic-tnbc": { bindings: [], claims: [], defeaters: [], cohorts: cohorts.tnbc },
  "metastatic-hrpos": { bindings: [], claims: [], defeaters: [], cohorts: cohorts.hrpos },
};

const lung: PoolDesign = {
  slice: "metastatic-nsclc", intervention: ["encorafenib", "binimetinib"], comparator: [], comparatorKind: "none",
  population: { cancer: "nsclc", resectability: ["metastatic"], driverAlteration: ["braf-v600e"] },
};
const sacTmt = { intervention: ["sacituzumab-tirumotecan"], comparator: [], comparatorKind: "none" as const };
const tnbc: PoolDesign = {
  slice: "metastatic-tnbc", ...sacTmt,
  population: { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["metastatic-later-line"] },
};
const hrpos: PoolDesign = {
  slice: "metastatic-hrpos", ...sacTmt,
  population: { cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], phase: ["metastatic-later-line"] },
};
const designs = {
  lung,
  naive: { ...lung, population: { ...lung.population, phase: ["metastatic-first-line"] } },
  prior: { ...lung, population: { ...lung.population, phase: ["metastatic-later-line"] } },
  tnbc, hrpos,
} satisfies Record<string, PoolDesign>;

const limits = {
  lung: "All patients in this trial received the same two drugs, so it cannot show how they compare with other treatments.",
  post: "This was a post hoc look at small groups. The paper does not print how many people were in each, or test the difference.",
  nct: "The dose groups were small, the expansion cohorts enrolled in China only, and investigators who knew the treatment judged the results.",
  hr: "Follow-up was short, the cohort enrolled in China only, and investigators who knew the treatment judged the results.",
};

type Key = keyof typeof designs;
type Limit = keyof typeof limits;
const readings: PoolReading<Key, Limit>[] = [
  ["naive-orr", "naive", "objective-response", "lung", "In PHAROS, independent reviewers found a response in 75% of people who had not been treated before and received encorafenib plus binimetinib."],
  ["prior-orr", "prior", "objective-response", "lung", "In PHAROS, independent reviewers found a response in 46% of previously treated people who received encorafenib plus binimetinib."],
  ["naive-pfs", "naive", "progression-free-survival", "lung", "Median progression-free survival on encorafenib plus binimetinib was 30.2 months in previously untreated people in PHAROS."],
  ["prior-pfs", "prior", "progression-free-survival", "lung", "Median progression-free survival on encorafenib plus binimetinib was 9.3 months in previously treated people in PHAROS."],
  ["naive-os", "naive", "overall-survival", "lung", "Median overall survival could not yet be estimated for previously untreated people on encorafenib plus binimetinib in PHAROS."],
  ["prior-os", "prior", "overall-survival", "lung", "Median overall survival was 22.7 months in previously treated people on encorafenib plus binimetinib in PHAROS."],
  ["naive-os2", "naive", "overall-survival", "lung", "An estimated 67% of previously untreated people on encorafenib plus binimetinib in PHAROS were alive at two years."],
  ["naive-os3", "naive", "overall-survival", "lung", "An estimated 53% of previously untreated people on encorafenib plus binimetinib in PHAROS were alive at three years."],
  ["prior-os3", "prior", "overall-survival", "lung", "An estimated 29% of previously treated people on encorafenib plus binimetinib in PHAROS were alive at three years."],
  ["ae-any", "lung", "adverse-event", "lung", "In PHAROS, 99% of people on encorafenib plus binimetinib had an adverse event from some cause."],
  ["ae-g34", "lung", "adverse-event", "lung", "In PHAROS, 62% of people on encorafenib plus binimetinib had a grade 3 or 4 adverse event from some cause."],
  ["trae-any", "lung", "adverse-event", "lung", "In PHAROS, 94% of people had a side effect that investigators linked to encorafenib plus binimetinib."],
  ["trae-g34", "lung", "adverse-event", "lung", "In PHAROS, 46% of people had a grade 3 or 4 side effect that investigators linked to encorafenib plus binimetinib."],
  ["nausea-any", "lung", "adverse-event", "lung", "Treatment-related nausea affected 52% of people on encorafenib plus binimetinib in PHAROS."],
  ["diarrhea-any", "lung", "adverse-event", "lung", "Treatment-related diarrhea affected 44% of people on encorafenib plus binimetinib in PHAROS."],
  ["fatigue-any", "lung", "adverse-event", "lung", "Treatment-related fatigue affected 33% of people on encorafenib plus binimetinib in PHAROS."],
  ["vomiting-any", "lung", "adverse-event", "lung", "Treatment-related vomiting affected 30% of people on encorafenib plus binimetinib in PHAROS."],
  ["pyrexia-all", "lung", "adverse-event", "lung", "Fever from any cause affected 22% of people on encorafenib plus binimetinib in PHAROS."],
  ["pyrexia-related", "lung", "adverse-event", "lung", "Treatment-related fever affected 8% of people on encorafenib plus binimetinib in PHAROS."],
  ["fatal", "lung", "adverse-event", "lung", "Investigators judged one death from bleeding in the brain in PHAROS to be related to treatment."],
  ["reduce", "lung", "adverse-event", "lung", "Side effects led to a lower dose of both encorafenib and binimetinib in 26% of people in PHAROS."],
  ["stop", "lung", "treatment-discontinuation", "lung", "Side effects led 16% of people in PHAROS to stop both encorafenib and binimetinib."],
  ["io-fatigue", "prior", "adverse-event", "post", "Among previously treated people in PHAROS, treatment-related fatigue was reported in 54% of those who had received immunotherapy and 7% of those who had not."],
  ["io-pruritus", "prior", "adverse-event", "post", "Among previously treated people in PHAROS, treatment-related itching was reported in 25% of those who had received immunotherapy and 0% of those who had not."],
  ["io-rash", "prior", "adverse-event", "post", "Among previously treated people in PHAROS, a treatment-related raised rash was reported in 17% of those who had received immunotherapy and 0% of those who had not."],
  ["io-pancreatitis", "prior", "adverse-event", "post", "In PHAROS, acute pancreatitis linked to treatment occurred in one person who had received immunotherapy before."],
  ["io-pneumonitis", "prior", "adverse-event", "post", "In PHAROS, lung inflammation linked to treatment occurred in one person who had received immunotherapy before."],
];

const groups = [
  ["tnbc4", "tnbc", "nct", "the triple-negative breast cancer group given 4 mg/kg", "34.8%", "5.8", "12.1"],
  ["tnbc5", "tnbc", "nct", "the triple-negative breast cancer group given 5 mg/kg", "38.9%", "5.5", "17.1"],
  ["tnbc", "tnbc", "nct", "the triple-negative breast cancer cohort", "37.3%", "5.7", "15.7"],
  ["hr", "hrpos", "hr", "the HR-positive, HER2-negative breast cancer cohort", "31.7%", "8.0", "13.9"],
] as const;
for (const [key, design, limit, who, orr, pfs, os] of groups) {
  readings.push(
    [`st-${key}-orr`, design, "objective-response", limit, `Investigators found a response to sacituzumab tirumotecan in ${orr} of ${who}.`],
    [`st-${key}-pfs`, design, "progression-free-survival", limit, `Median progression-free survival on sacituzumab tirumotecan was ${pfs} months in ${who}.`],
    [`st-${key}-os`, design, "overall-survival", limit, `Median overall survival on sacituzumab tirumotecan was ${os} months in ${who}.`],
  );
}
const harms = [
  ["tnbc4", "tnbc", "nct", "the triple-negative group given 4 mg/kg", "100%", "52%", "39%", "9%", "4%"],
  ["tnbc5", "tnbc", "nct", "the triple-negative group given 5 mg/kg", "100%", "67%", "58%", "17%", "6%"],
  ["tnbc", "tnbc", "nct", "the triple-negative cohort", "100%", "61%", "51%", "14%", "5%"],
  ["hr", "hrpos", "hr", "the HR-positive, HER2-negative cohort", "100%", "54%", "32%", "17%", "2%"],
] as const;
for (const [key, design, limit, who, any, severe, pause, reduce, stop] of harms) {
  readings.push(
    [`st-${key}-trae`, design, "adverse-event", limit, `A side effect linked to sacituzumab tirumotecan was recorded in ${any} of ${who}.`],
    [`st-${key}-g34`, design, "adverse-event", limit, `A grade 3 or 4 side effect linked to sacituzumab tirumotecan was recorded in ${severe} of ${who}.`],
    [`st-${key}-interrupt`, design, "adverse-event", limit, `Side effects interrupted sacituzumab tirumotecan in ${pause} of ${who}.`],
    [`st-${key}-reduce`, design, "adverse-event", limit, `Side effects led to a lower dose of sacituzumab tirumotecan in ${reduce} of ${who}.`],
    [`st-${key}-stop`, design, "treatment-discontinuation", limit, `Side effects stopped sacituzumab tirumotecan in ${stop} of ${who}.`],
    [`st-${key}-g5`, design, "adverse-event", limit, `No grade 5 side effect linked to sacituzumab tirumotecan was recorded in ${who}.`],
  );
}

export const pool334 = definePool({
  pool: 334, prefix: "p334-", results: batch, additions, designs, limits, readings,
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.endpointType === "safety" ? "rate-description" : "single-arm",
    uncontrolled: { when: () => true, note: "The study had no comparison group. " },
  },
});
