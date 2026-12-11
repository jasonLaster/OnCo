import type { ModelInputInput } from "@/lib/reasoning/argument";

/**
 * The numbers a planning model for melanoma immunotherapy and BRAF/MEK sequencing needs, each traced to the claim
 * that carries it, declared a judgment, or named as unsourced. No decision tool in src/data/decision-tools covers this
 * decision, so every input is for the named planning model rather than a card.
 *
 * A model built from these runs two stages: treatment around surgery for resectable stage III (NADINA, S1801, the
 * adjuvant trials), then a first and second treatment for advanced disease (CheckMate 067, RELATIVITY-047, DREAMseq).
 * Each stage borrows from trials that did not enrol the people the other stage produces; the judgment inputs say where.
 */
const MODEL = "melanoma-io-sequencing-plan";

export const inputs: ModelInputInput[] = [
  // Around surgery, macroscopic stage III
  { id: "mel-nadina-efs-hr", use: MODEL, label: "Event-free survival hazard ratio, neoadjuvant ipilimumab plus nivolumab against adjuvant nivolumab (NADINA, 99.9% CI)",
    values: [0.32, 0.15, 0.66], basis: "claim", claim: "mel-nadina-efs" },
  { id: "mel-nadina-efs-12m", use: MODEL, label: "12-month event-free survival, neoadjuvant against adjuvant (NADINA, %)",
    values: [83.7, 57.2], basis: "claim", claim: "mel-nadina-efs" },
  { id: "mel-nadina-mpr", use: MODEL, label: "Major pathological response after neoadjuvant ipilimumab plus nivolumab (NADINA, %)",
    values: [59.0], basis: "claim", claim: "mel-nadina-response-adapted" },
  { id: "mel-nadina-rfs-12m-by-response", use: MODEL, label: "12-month recurrence-free survival by pathological response: major, partial, none (NADINA, %)",
    values: [95.1, 76.1, 57.0], basis: "claim", claim: "mel-nadina-response-adapted" },
  { id: "mel-s1801-efs-2y", use: MODEL, label: "2-year event-free survival, perioperative against adjuvant pembrolizumab (S1801, %)",
    values: [72, 49], basis: "claim", claim: "mel-s1801-efs" },
  { id: "mel-s1801-efs-hr", use: MODEL, label: "Event-free survival hazard ratio, perioperative against adjuvant pembrolizumab (S1801)",
    basis: "unsourced", note: "The S1801 abstract gives a log-rank P value and landmark rates but no hazard ratio; OnCo has not read one from the full text." },
  { id: "mel-neoadjuvant-os", use: MODEL, label: "Overall survival effect of treatment before surgery against after it",
    basis: "unsourced", note: "No phase 3 trial has reported it (claim mel-no-phase3-os-neoadjuvant); OpACIN's 20 randomized patients are too few to carry a model." },
  { id: "mel-neoadjuvant-ipi-nivo-vs-pembro", use: MODEL, label: "Neoadjuvant ipilimumab plus nivolumab against neoadjuvant pembrolizumab",
    basis: "judgment", note: "No trial has compared them (claim mel-no-rct-nadina-vs-s1801). A model that ranks them sets NADINA's and S1801's results side by side across different control arms, follow-up and stage IV eligibility (claim mel-neoadjuvant-choice-cross-trial)." },
  // Adjuvant after resection
  { id: "mel-keynote054-rfs-hr", use: MODEL, label: "Recurrence-free survival hazard ratio, adjuvant pembrolizumab against placebo (KEYNOTE-054, 7 years)",
    values: [0.63, 0.53, 0.74], basis: "claim", claim: "mel-adjuvant-pembrolizumab-rfs" },
  { id: "mel-keynote054-rfs-7y", use: MODEL, label: "7-year recurrence-free survival, pembrolizumab against placebo (%)",
    values: [50, 36], basis: "claim", claim: "mel-adjuvant-pembrolizumab-rfs" },
  { id: "mel-adjuvant-pd1-os", use: MODEL, label: "Overall survival effect of adjuvant PD-1 antibody against no adjuvant treatment",
    basis: "unsourced", note: "KEYNOTE-054's 7-year report gives no overall survival, and CheckMate-238 compared nivolumab with ipilimumab (defeater checkmate-238-comparator-was-active)." },
  { id: "mel-checkmate238-os-hr", use: MODEL, label: "Overall survival hazard ratio, adjuvant nivolumab against ipilimumab (CheckMate-238, 9 years, 95.03% CI)",
    values: [0.88, 0.69, 1.11], basis: "claim", claim: "mel-adjuvant-nivolumab-vs-ipilimumab-os" },
  { id: "mel-combi-ad-rfs-hr", use: MODEL, label: "Relapse-free survival hazard ratio, adjuvant dabrafenib plus trametinib against placebo (COMBI-AD final)",
    values: [0.52, 0.43, 0.63], basis: "claim", claim: "mel-adjuvant-dabrafenib-trametinib-rfs" },
  { id: "mel-combi-ad-os-hr", use: MODEL, label: "Overall survival hazard ratio, adjuvant dabrafenib plus trametinib against placebo (COMBI-AD final)",
    values: [0.80, 0.62, 1.01], basis: "claim", claim: "mel-adjuvant-dabrafenib-trametinib-os" },
  { id: "mel-adjuvant-dt-vs-pd1", use: MODEL, label: "Adjuvant dabrafenib plus trametinib against adjuvant PD-1 antibody for BRAF-mutant disease",
    basis: "judgment", note: "No randomized comparison exists (claim mel-no-rct-adjuvant-dt-vs-pd1); each was tested against placebo, and COMBI-AD enrolled cutaneous primaries only." },
  // Advanced disease, first treatment
  { id: "mel-nivo-ipi-vs-ipi-os-hr", use: MODEL, label: "Overall survival hazard ratio, nivolumab plus ipilimumab against ipilimumab (CheckMate-067, 10 years)",
    values: [0.53, 0.44, 0.65], basis: "claim", claim: "mel-nivo-ipi-os-vs-ipi" },
  { id: "mel-checkmate067-os-10y", use: MODEL, label: "10-year overall survival: nivolumab plus ipilimumab, nivolumab, ipilimumab (CheckMate-067, %)",
    values: [43, 37, 19], basis: "claim", claim: "mel-nivo-ipi-os-vs-ipi" },
  { id: "mel-nivo-ipi-vs-nivo-os-hr", use: MODEL, label: "Overall survival hazard ratio, nivolumab plus ipilimumab against nivolumab (CheckMate-067, descriptive)",
    values: [0.85, 0.69, 1.05], basis: "claim", claim: "mel-nivo-ipi-vs-nivo" },
  { id: "mel-nivo-ipi-grade3-4", use: MODEL, label: "Grade 3 or 4 treatment-related adverse events: nivolumab plus ipilimumab, nivolumab (CheckMate-067, %)",
    values: [55.0, 16.3], basis: "claim", claim: "mel-nivo-ipi-toxicity" },
  { id: "mel-relatlimab-os-hr", use: MODEL, label: "Overall survival hazard ratio, nivolumab plus relatlimab against nivolumab (RELATIVITY-047, 5 years, descriptive)",
    values: [0.78, 0.64, 0.95], basis: "claim", claim: "mel-relatlimab-os" },
  { id: "mel-relatlimab-pfs-hr", use: MODEL, label: "Progression-free survival hazard ratio, nivolumab plus relatlimab against nivolumab (RELATIVITY-047, 5 years)",
    values: [0.77, 0.65, 0.92], basis: "claim", claim: "mel-relatlimab-pfs" },
  { id: "mel-relatlimab-grade3-4", use: MODEL, label: "Grade 3 or 4 treatment-related adverse events, nivolumab plus relatlimab against nivolumab (%)",
    values: [21.1, 11.1], basis: "claim", claim: "mel-relatlimab-toxicity" },
  { id: "mel-relatlimab-vs-ipi-nivo", use: MODEL, label: "Nivolumab plus relatlimab against nivolumab plus ipilimumab",
    basis: "judgment", note: "Never randomized (claim mel-no-rct-relatlimab-vs-ipi-nivo). A model that compares them assumes the nivolumab arms of CheckMate 067 and RELATIVITY-047 are interchangeable (claim mel-relatlimab-vs-ipi-nivo-cross-trial)." },
  // BRAF-mutant advanced disease, order
  { id: "mel-dreamseq-os-2y", use: MODEL, label: "2-year overall survival, immunotherapy first against dabrafenib plus trametinib first (DREAMseq, %)",
    values: [71.8, 51.5], basis: "claim", claim: "mel-dreamseq-io-first" },
  { id: "mel-dreamseq-os-hr", use: MODEL, label: "Overall survival hazard ratio for the order of treatment (DREAMseq)",
    basis: "unsourced", note: "DREAMseq reports landmark rates and describes its hazard ratios as changing over time (a biphasic pattern); OnCo has read no single hazard ratio fit for a model." },
  { id: "mel-dreamseq-crossover", use: MODEL, label: "Crossover to the second regimen among those whose disease progressed (DREAMseq, %)",
    values: [52], basis: "claim", claim: "mel-dreamseq-crossover" },
  { id: "mel-sequence-after-adjuvant-pd1", use: MODEL, label: "Best order for BRAF-mutant melanoma that recurs after adjuvant PD-1 antibody",
    basis: "judgment", note: "DREAMseq excluded prior adjuvant PD-1, CTLA-4 or BRAF/MEK treatment (defeater dreamseq-excluded-adjuvant-pd1). A model that links the adjuvant stage to the metastatic one carries DREAMseq's result into people it did not enrol." },
  { id: "mel-encorafenib-order", use: MODEL, label: "Immunotherapy-first order applied to encorafenib plus binimetinib",
    values: [65, 73, 69], basis: "claim", claim: "mel-secombit-sequences",
    derivation: "SECOMBIT's 2-year overall survival by arm (targeted first, immunotherapy first, short targeted induction), noncomparative; the order itself is borrowed from DREAMseq under claim mel-io-first-with-encorafenib." },
];
