import batch from "../paper-results-fulltext-pool199-prostate-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { DEFAULT_RULES, definePool, type PoolDesign, type PoolReading } from "./ingestion-pool";
import { AFTER_ARPI } from "./metastatic-prostate/situations";
import { PROSTATE } from "./prostate-localised/situations";

// SHA-256 of the cached PMC JATS, before parsing.
// PMC5875180 ec9f510982a2da062e54691fd57204c6f18201f070b4c3b56d8d98144accf1a7
// PMC3671609 e77b05746d0af0b9d7e85c2bff111949dc3a3a9846ef65c9045f12c62192a5ef
const additions: Record<string, SliceAddition> = {
  "metastatic-prostate": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p199-bat", n: 30, description: "RESTORE participants given bipolar androgen therapy after progression on enzalutamide." },
    { id: "p199-itt", n: 29, containedIn: "p199-bat", description: "Everyone who finished bipolar androgen therapy, including men who did not restart enzalutamide." },
    { id: "p199-enz", n: 21, containedIn: "p199-itt", description: "Men who actually restarted enzalutamide." },
    { id: "p199-bat-scan", n: 12, containedIn: "p199-bat", description: "Men evaluable for tumour response on imaging during bipolar androgen therapy." },
    { id: "p199-enz-scan", n: 8, containedIn: ["p199-enz", "p199-bat-scan"], description: "Men also evaluable for tumour response on imaging after restarting enzalutamide." },
    { id: "p199-ctc-neg", n: 16, containedIn: "p199-bat", description: "No circulating tumour cells detected at baseline." },
    { id: "p199-v7-neg", n: 11, containedIn: "p199-bat", description: "Circulating tumour cells detected without AR-V7 at baseline." },
    { id: "p199-v7-pos", n: 3, containedIn: "p199-bat", description: "Circulating tumour cells with AR-V7 detected at baseline." },
  ] },
  "prostate-localised": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p199-surgery", n: 1180, containedIn: ["p199-pooled-bcr", "p199-pooled-lethal"],
      description: "Men treated by radical prostatectomy in the Physicians’ Health Study and Health Professionals Follow-up Study. Follow-up began at diagnosis." },
    // The main text gives totals for surgery alone, not for all specimens contributing to each pooled estimate.
    { id: "p199-pooled-bcr", overlapsWith: ["p199-pooled-lethal"], description: "Cohorts reporting biochemical recurrence in the meta-analysis across tissue types." },
    { id: "p199-pooled-lethal", description: "Cohorts reporting distant metastases or prostate cancer death in the meta-analysis across tissue types." },
    { id: "p199-pooled-turp", n: 227, containedIn: "p199-pooled-lethal", description: "Men diagnosed by transurethral resection and followed for distant metastases or prostate cancer death." },
  ] },
};

const designs = {
  bat: { slice: "metastatic-prostate", population: AFTER_ARPI, comparatorKind: "none",
    intervention: [{ kind: "strategy", id: "bipolar-androgen-therapy" }] },
  enz: { slice: "metastatic-prostate", population: AFTER_ARPI, comparatorKind: "none",
    intervention: ["enzalutamide"], regimen: "Rechallenge after bipolar androgen therapy" },
  // ERG status is a measured characteristic. Neither status is a treatment.
  erg: { slice: "prostate-localised", population: PROSTATE },
} satisfies Record<string, PoolDesign>;

const limits = {
  psa: "The study tested the response rate against a fixed benchmark. A fall in PSA alone cannot establish longer survival.",
  restart: "The analysis included men who never restarted enzalutamide. It cannot show that testosterone restored sensitivity to the drug.",
  scan: "Only men with measurable disease and follow-up scans contributed. The small sample leaves considerable uncertainty.",
  psaTime: "The clock started with this treatment. PSA can rise before symptoms or scans show progression.",
  clinical: "Investigators knew the treatment. They counted progression on examination or scans, and the upper confidence limit was still unknown.",
  chemo: "The clock began with bipolar androgen therapy. Some men had yet to start chemotherapy when follow-up ended.",
  harm: "This small study selected men with few or no symptoms. An event during treatment may have other causes.",
  sepsis: "The investigators judged the death from sepsis unrelated to treatment.",
  stop: "One man had a heart attack. The other died of sepsis that investigators judged unrelated to treatment.",
  serious: "Investigators did not consider any of these serious events probably or definitely related to treatment.",
  cells: "These small exploratory groups cannot establish whether a blood test predicts benefit. The authors reported no test of a difference in treatment effect.",
  cohort: "The study measured ERG protein in tissue removed at surgery. The interval includes no association and allows risk to differ in either direction.",
  recurrence: "The authors counted spread or prostate cancer death as recurrence when a PSA rise was missing. The interval includes no association.",
  pooled: "These unadjusted estimates include the authors’ cohort. Results varied across studies, which used different assays and tissue samples.",
  turp: "This group is part of the pooled analysis. The wide interval allows substantially lower or higher risk.",
};

const readings: PoolReading<keyof typeof designs, keyof typeof limits>[] = [
  ["bat-psa", "bat", "psa-response", "psa",
    "In RESTORE, PSA fell by at least half in 9 of 30 men given bipolar androgen therapy after progression on enzalutamide."],
  ["enz-psa", "enz", "psa-response", "restart",
    "Of the 29 men who finished bipolar androgen therapy, 15 had a PSA fall of at least half on restarting enzalutamide."],
  ["bat-scan", "bat", "objective-response", "scan",
    "Scans showed a partial or complete response in 6 of 12 men assessed during bipolar androgen therapy."],
  ["enz-scan", "enz", "objective-response", "scan",
    "None of the 8 men assessed by scans after restarting enzalutamide had a tumour response on imaging."],
  ["bat-psa-pfs", "bat", "progression-free-survival", "psaTime",
    "The median time from starting bipolar androgen therapy to PSA progression was 3.3 months."],
  ["enz-psa-pfs", "enz", "progression-free-survival", "psaTime",
    "Among men who restarted enzalutamide, the median time from restarting it to PSA progression was 5.5 months."],
  ["bat-pfs", "bat", "progression-free-survival", "clinical",
    "The median time from starting bipolar androgen therapy to progression on clinical assessment or scans was 8.6 months."],
  ["enz-pfs", "enz", "progression-free-survival", "clinical",
    "The median time from restarting enzalutamide to progression on clinical assessment or scans was 4.7 months."],
  ["docetaxel", "bat", "time-to-treatment", "chemo",
    "The estimated median time from starting bipolar androgen therapy to starting docetaxel was 20.4 months."],
  ["bp", "bat", "adverse-event", "harm", "During bipolar androgen therapy, 3 men had severe high blood pressure."],
  ["urine", "bat", "adverse-event", "harm", "One man had a life-threatening blockage of urine flow during bipolar androgen therapy."],
  ["gallstone", "bat", "adverse-event", "harm", "One man had a severe gallstone event during bipolar androgen therapy."],
  ["sepsis", "bat", "adverse-event", "sepsis", "One man died of sepsis during bipolar androgen therapy."],
  ["mi", "bat", "adverse-event", "harm", "One man had a heart attack during bipolar androgen therapy."],
  ["pe", "bat", "adverse-event", "harm", "One man had a blood clot in the lung during bipolar androgen therapy."],
  ["stop", "bat", "treatment-discontinuation", "stop", "Adverse events led 2 of 30 men to stop bipolar androgen therapy."],
  ["serious", "enz", "adverse-event", "serious", "Of the 21 men who restarted enzalutamide, 3 had serious adverse events."],
  ["ctc-neg", "bat", "psa-response", "cells",
    "Among men with no circulating tumour cells detected at baseline, 5 of 16 responded to bipolar androgen therapy."],
  ["v7-neg", "bat", "psa-response", "cells",
    "Among men whose circulating tumour cells tested negative for AR-V7 at baseline, 3 of 11 responded to bipolar androgen therapy."],
  ["v7-pos", "bat", "psa-response", "cells",
    "Among men whose circulating tumour cells tested positive for AR-V7 at baseline, 1 of 3 responded to bipolar androgen therapy."],
  ["lethal-m1", "erg", "distant-disease-free-survival", "cohort",
    "After prostatectomy, the hazard ratio for distant spread or prostate cancer death was 0.93 for ERG-positive versus ERG-negative tumours after adjustment for age and cohort."],
  ["lethal-m2", "erg", "distant-disease-free-survival", "cohort",
    "After prostatectomy, the hazard ratio for distant spread or prostate cancer death was 0.85 for ERG-positive versus ERG-negative tumours after adjustment for age, cohort, stage and Gleason score."],
  ["bcr-m1", "erg", "time-to-recurrence", "recurrence",
    "After prostatectomy, the hazard ratio for biochemical recurrence was 0.99 for ERG-positive versus ERG-negative tumours after adjustment for age and cohort."],
  ["bcr-m2", "erg", "time-to-recurrence", "recurrence",
    "After prostatectomy, the hazard ratio for biochemical recurrence was 0.89 for ERG-positive versus ERG-negative tumours after adjustment for age, cohort, stage and Gleason score."],
  ["mortality-m2", "erg", "overall-survival", "cohort",
    "After prostatectomy, the hazard ratio for death from any cause was 0.84 for ERG-positive versus ERG-negative tumours after adjustment for age, cohort, stage and Gleason score."],
  ["pooled-bcr", "erg", "biochemical-or-clinical-failure", "pooled",
    "Across studies using different tissue types, the risk ratio for biochemical recurrence was 1.02 for tumours with the TMPRSS2:ERG fusion versus those without it. The interval included no association."],
  ["pooled-lethal", "erg", "distant-disease-free-survival", "pooled",
    "Across tissue types, the risk ratio for distant spread or prostate cancer death was 1.12 for fusion-positive versus fusion-negative tumours. The interval included no association."],
  ["pooled-turp", "erg", "distant-disease-free-survival", "turp",
    "Among men diagnosed by transurethral resection of the prostate, the pooled risk ratio for distant spread or prostate cancer death was 1.37 for fusion-positive versus fusion-negative tumours."],
];

export const pool199 = definePool({
  pool: 199, prefix: "p199-", results: batch, additions, designs, limits, readings, complete: true,
  rules: {
    applicability(r, c) {
      const notes = DEFAULT_RULES.applicability(r, c);
      // These are prognostic associations. The limitation already describes the interval.
      delete notes.imprecise;
      return notes;
    },
    kind: r => r.groupBasis === "measured-characteristic" ? "prognosis" : r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.groupBasis === "measured-characteristic" ? "prognostic-association" : "single-arm",
    uncontrolled: {
      when: r => r.groupBasis === "single-group",
      note: "RESTORE had no concurrent control group. ",
    },
  },
});
