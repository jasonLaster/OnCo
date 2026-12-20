import batch from "../paper-results-fulltext-pool572-tnbc-2026-12-19.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const slice = "tnbc-residual";
const population = { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["neoadjuvant"] } as const;
const chemo = { kind: "strategy", id: "chemotherapy" } as const;
const pembrolizumab = { slice, population, intervention: ["pembrolizumab", chemo], comparator: [chemo], comparatorKind: "active" } as const;
const designs = {
  pembrolizumab,
  exposed: { ...pembrolizumab, comparator: [], comparatorKind: "none" },
  postoperative: { slice, population: { ...population, phase: ["post-neoadjuvant"] }, intervention: ["pembrolizumab"], comparator: [], comparatorKind: "none" },
  paired: { slice, population: { ...population, phase: ["post-neoadjuvant"], pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"] }, intervention: [], comparator: [] },
  schedules: { slice, population, intervention: [{ kind: "drug", id: "carboplatin", qualifier: "weekly" }, "paclitaxel"], comparator: [{ kind: "drug", id: "carboplatin", qualifier: "every three weeks" }, "paclitaxel"], comparatorKind: "active" },
  platinum: { slice, population, intervention: ["carboplatin", "paclitaxel"], comparator: ["paclitaxel"], comparatorKind: "active" },
} as const satisfies Record<string, PoolDesign>;
const additions = {
  [slice]: {
    cohorts: [
      { id: "p572-connors", description: "Connors, early triple-negative breast cancer treated before surgery", n: 240 },
      { id: "p572-connors-pembro", description: "Connors, KEYNOTE-522 regimen", n: 86, containedIn: "p572-connors" },
      { id: "p572-maunu", description: "Maunu, consecutive patients in Helsinki with and without pembrolizumab", n: 177 },
      { id: "p572-maunu-control", description: "Maunu, patients treated without pembrolizumab", n: 102, containedIn: "p572-maunu" },
      { id: "p572-dieci-paired", description: "Dieci, paired biopsy and residual disease samples", n: 80 },
      { id: "p572-maunu-pembro", description: "Maunu, pembrolizumab recipients", n: 75, containedIn: "p572-maunu" },
      { id: "p572-landry", description: "Landry, women receiving carboplatin and weekly paclitaxel", n: 76 },
      { id: "p572-dieci-clinical", description: "Dieci, clinical cohort before matching", n: 247 },
      { id: "p572-dieci", description: "Dieci, propensity score matched treatment groups", n: 158, containedIn: "p572-dieci-clinical" },
    ], bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;
const response = "pathologic-complete-response";
const distant = "distant-disease-free-survival";
const limits = {
  connors: "The team reviewed care at one centre. Treatment selection could explain some of the difference.",
  familial: "Few patients had this inherited variant. Treatment selection and chance limit the comparison.",
  events: "The follow-up was short and the confidence interval includes both lower and higher hazards.",
  helsinki: "The hospital compared unmatched groups from different periods. Patients with low oestrogen receptor expression were eligible.",
  reactions: "The team recorded reactions at one centre. Monitoring practices can affect how often clinicians detect them.",
  schedule: "The study was small. Some women on the three-weekly schedule also received bevacizumab. These results cannot establish equivalence.",
  subgroup: "The team grouped patients by disease status or by the doses they received in this small retrospective review. The schedules were not randomly assigned.",
  matched: "Matching accounted for measured differences. The order of chemotherapy drugs also varied between groups.",
  survival: "Follow-up was shorter with carboplatin. The hazard ratio interval allows both lower and higher hazards.",
  paired: "Only patients with residual disease and paired tissue samples could enter this comparison. The groups reflect changes after treatment. The comparison cannot isolate the effect of treatment.",
  toxicity: "The matched groups had incomplete toxicity records and treatment sequences varied.",
};
export const pool572 = definePool({
  pool: 572, results: batch, designs, additions, limits,
  rules: {
    kind: () => "rate",
    inference: r => r.groupBasis === "measured-characteristic" ? "prognostic-association" : r.groupBasis === "single-group" ? "observational-rate" : "observational-comparison",
    uncontrolled: { when: r => r.groupBasis === "single-group", note: "The study reports this outcome only for pembrolizumab recipients." },
  },
  readings: [
    ["39436619-pcr", "pembrolizumab", response, "connors", "In Connors’ early triple-negative breast cancer cohort, pathological complete response occurred in 59.3% of 86 patients given the KEYNOTE-522 regimen before surgery and 33.1% of 154 given control chemotherapy."],
    ["39436619-brca", "pembrolizumab", response, "familial", "Among Connors’ patients with early triple-negative breast cancer and a BRCA1 variant, 4 of 5 given the KEYNOTE-522 regimen before surgery and 9 of 12 given control chemotherapy had a pathological complete response."],
    ["39436619-efs", "pembrolizumab", "event-free-survival", "events", "In Connors’ early triple-negative breast cancer cohort, the event-free survival hazard ratio from diagnosis was 0.59 (95% CI 0.31 to 1.14) for the KEYNOTE-522 regimen versus control chemotherapy before surgery."],
    ["39436619-irae", "exposed", "adverse-event", "reactions", "In Connors’ early triple-negative breast cancer cohort, 30 of 86 patients on the KEYNOTE-522 regimen had an immune-related adverse event of grade 2 or higher before or after surgery."],
    ["41711493-pcr", "pembrolizumab", response, "helsinki", "In Maunu’s early triple-negative breast cancer cohort, 42 of 75 patients given chemotherapy with pembrolizumab before surgery and 47 of 102 given chemotherapy alone had a pathological complete response."],
    ["41711493-irae", "exposed", "adverse-event", "reactions", "In Maunu’s early triple-negative breast cancer cohort, 34 of 75 patients who started pembrolizumab with chemotherapy before surgery had an immune-related adverse event."],
    ["41711493-severe", "exposed", "adverse-event", "reactions", "In Maunu’s early triple-negative breast cancer cohort, 22 of 75 patients who started pembrolizumab with chemotherapy before surgery had a grade 3 or 4 immune-related adverse event."],
    ["41711493-heart", "exposed", "adverse-event", "reactions", "In Maunu’s early triple-negative breast cancer cohort, 11 of 75 patients who started pembrolizumab with chemotherapy before surgery developed myocarditis."],
    ["41711493-stop", "exposed", "treatment-discontinuation", "reactions", "In Maunu’s early triple-negative breast cancer cohort, 22 of 75 patients stopped pembrolizumab before surgery because of adverse events."],
    ["35313558-pcr", "schedules", response, "schedule", "In Landry’s triple-negative breast cancer cohort receiving weekly paclitaxel before surgery, 25 of 47 women given weekly carboplatin and 16 of 29 given carboplatin every three weeks had a pathological complete response."],
    ["35313558-operable", "schedules", response, "subgroup", "In Landry’s operable triple-negative breast cancer subgroup receiving weekly paclitaxel before surgery, 23 of 42 women on weekly carboplatin and 16 of 27 on three-weekly carboplatin had a pathological complete response."],
    ["35313558-inoperable", "schedules", response, "subgroup", "In Landry’s initially inoperable triple-negative breast cancer subgroup receiving weekly paclitaxel before surgery, 2 of 5 women on weekly carboplatin and 0 of 2 on three-weekly carboplatin had a pathological complete response."],
    ["36396818-pcr", "platinum", response, "matched", "In Dieci’s matched triple-negative breast cancer cohort, pathological complete response occurred in 51.9% of 79 patients given an anthracycline and paclitaxel with weekly carboplatin before surgery and 34.2% of 79 treated without carboplatin."],
    ["36396818-adjusted", "platinum", response, "matched", "In Dieci’s matched triple-negative breast cancer cohort, the adjusted odds ratio for pathological complete response was 2.40 (95% CI 1.21 to 4.78) with versus without weekly carboplatin alongside an anthracycline and paclitaxel before surgery."],
    ["36396818-ddfs", "platinum", distant, "survival", "In Dieci’s matched triple-negative breast cancer cohort, the hazard ratio for distant recurrence or death from diagnosis was 1.19 (95% CI 0.56 to 2.54) with versus without weekly carboplatin alongside an anthracycline and paclitaxel before surgery."],
    ["36396818-four", "platinum", distant, "survival", "Among 156 patients in Dieci’s matched triple-negative breast cancer cohort with survival data, distant disease-free survival at 4 years from diagnosis was 80.2% with weekly carboplatin and 81.0% without it alongside an anthracycline and paclitaxel before surgery."],
    ["36396818-neutropenia", "platinum", "adverse-event", "toxicity", "In Dieci’s matched triple-negative breast cancer cohort receiving an anthracycline and paclitaxel before surgery, 28 of 76 patients given weekly carboplatin and 21 of 75 treated without it had grade 3 or 4 neutropenia."],
    ["41711493-post", "postoperative", "treatment-discontinuation", "reactions", "In Maunu’s early triple-negative breast cancer cohort, 23.5% of the 34 patients who started pembrolizumab after surgery stopped it because of adverse events."],
    ["35313558-higher", "schedules", response, "subgroup", "Among Landry’s patients with triple-negative breast cancer who received more than 90% of planned weekly paclitaxel doses before surgery, 22 of 42 on weekly carboplatin and 10 of 19 on three-weekly carboplatin had a pathological complete response."],
    ["35313558-lower", "schedules", response, "subgroup", "Among Landry’s patients with triple-negative breast cancer who received at most 90% of planned weekly paclitaxel doses before surgery, 3 of 5 on weekly carboplatin and 1 of 2 on three-weekly carboplatin had a pathological complete response."],
    ["36396818-til-unadjusted", "paired", distant, "paired", "In Dieci’s patients with residual triple-negative breast cancer after preoperative chemotherapy, the unadjusted hazard ratio for distant recurrence or death from diagnosis was 0.35 (95% CI 0.16 to 0.76) for a rise in tumour-infiltrating lymphocytes at surgery versus no rise."],
    ["36396818-til-adjusted", "paired", distant, "paired", "In Dieci’s patients with residual triple-negative breast cancer after preoperative chemotherapy, the adjusted hazard ratio for distant recurrence or death from diagnosis was 0.43 (95% CI 0.19 to 1.00) for a rise in tumour-infiltrating lymphocytes at surgery versus no rise."],
    ["36396818-til-four", "paired", distant, "paired", "In Dieci’s patients with residual triple-negative breast cancer after preoperative chemotherapy, distant disease-free survival at 4 years from diagnosis was 77.9% with a rise in tumour-infiltrating lymphocytes at surgery and 41.7% without a rise."],
    ["36396818-leukopenia", "platinum", "adverse-event", "toxicity", "In Dieci’s matched triple-negative breast cancer cohort receiving an anthracycline and paclitaxel before surgery, 13 of 76 patients given weekly carboplatin and 12 of 75 treated without it had grade 3 or 4 leukopenia."],
    ["36396818-febrile", "platinum", "adverse-event", "toxicity", "In Dieci’s matched triple-negative breast cancer cohort receiving an anthracycline and paclitaxel before surgery, 2 of 76 patients given weekly carboplatin and 4 of 72 treated without it had febrile neutropenia."],
    ["36396818-anemia", "platinum", "adverse-event", "toxicity", "In Dieci’s matched triple-negative breast cancer cohort receiving an anthracycline and paclitaxel before surgery, 0 of 74 patients given weekly carboplatin and 1 of 75 treated without it had grade 3 or 4 anaemia."],
    ["36396818-thrombocytopenia", "platinum", "adverse-event", "toxicity", "In Dieci’s matched triple-negative breast cancer cohort receiving an anthracycline and paclitaxel before surgery, 0 of 76 patients given weekly carboplatin and 0 of 75 treated without it had grade 3 or 4 thrombocytopenia."],
  ],
});
