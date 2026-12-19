import batch from "../paper-results-fulltext-pool539-trials-2026-12-19.json";
import { definePool, type PoolDesign, type PoolRow, type SliceAdditions } from "./ingestion-pool";

// Pool 539 (wave 2026-12-w90):
// - PMID 38329745 (PMC10853867, NCT04812509): MW032 vs reference denosumab phase 3 equivalence trial
//   in solid-tumour bone metastases. Safety and discontinuation outcomes are bound in `cup-treatment`
//   under the advanced solid tumour situation; uNTx/uCr bone-turnover biomarker rows and skeletal-related
//   event rows (which censor death and are not event-free survival) remain unbound at paper level because
//   no endpoint in ENDPOINTS matches them.
// - PMID 38358753 (PMC10870227, NCT02709512): ATOMIC-Meso phase 2/3 RCT in treatment-naive unresectable
//   non-epithelioid pleural mesothelioma. OS, PFS, phase 2 ORR and arm-level safety are bound in
//   `pleural-mesothelioma`; duration of response, 12-week disease control rate and pooled two-arm any-TEAE
//   remain unbound at paper level.
// - PMID 38377176 (PMC11067795, NCT04028050): MAURIS single-arm phase 3b interim report in untreated
//   extensive-stage SCLC. All safety, OS, PFS and ORR rows are bound in `sclc-treatment`.
// - PMID 38394384 (PMC11224990, NCT02200614): ARAMIS post hoc extended safety and AE time-course report
//   in nmCRPC. Double-blind and combined double-blind plus open-label safety, discontinuation and 24-month
//   cumulative incidence rows are bound in `metastatic-prostate`; all-cause dose modification remains unbound.

const descriptiveAnalysis = (r: PoolRow) =>
  Boolean(r.subgroup) || r.analysis === "exploratory" || r.analysis === "post-hoc" || r.analysisSet === "per-protocol";

const additions = {
  "cup-treatment": {
    cohorts: [
      { id: "p539-mw032-rand", trial: "mw032-bone-metastases", description: "MW032 phase 3 randomised population with solid-tumour bone metastases", n: 708 },
      { id: "p539-mw032-fas", description: "Full analysis set", containedIn: "p539-mw032-rand", n: 701 },
      { id: "p539-mw032-pps", description: "Per-protocol set (printed as PPS)", containedIn: "p539-mw032-fas", n: 600 },
      { id: "p539-mw032-safety", description: "Safety analysis set (at least one dose)", containedIn: "p539-mw032-rand", n: 705 },
      { id: "p539-mw032-breast", description: "Breast cancer subgroup (FAS)", containedIn: "p539-mw032-fas", n: 331 },
      { id: "p539-mw032-lung", description: "Lung cancer subgroup (FAS)", containedIn: "p539-mw032-fas", n: 199 },
      { id: "p539-mw032-other", description: "Other solid tumour subgroup (FAS)", containedIn: "p539-mw032-fas", n: 171 },
      { id: "p539-mw032-prev-sre", description: "Previous skeletal-related event subgroup (FAS)", containedIn: "p539-mw032-fas", n: 473 },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "pleural-mesothelioma": {
    cohorts: [
      { id: "p539-atomic-itt", trial: "atomic-meso", description: "ATOMIC-Meso phase 3 intention-to-treat population", n: 249 },
      { id: "p539-atomic-ph2", description: "ATOMIC-Meso phase 2 intention-to-treat population", containedIn: "p539-atomic-itt", n: 176 },
      { id: "p539-atomic-ph2-resp", description: "ATOMIC-Meso phase 2 objective responders", containedIn: "p539-atomic-ph2", n: 24 },
      { id: "p539-atomic-io-post", description: "Post hoc subgroup receiving post-study ipilimumab plus nivolumab", containedIn: "p539-atomic-itt", n: 32 },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "sclc-treatment": {
    cohorts: [
      { id: "p539-mauris-itt", trial: "mauris", description: "MAURIS intention-to-treat enrolled population", n: 155 },
      { id: "p539-mauris-safety", description: "MAURIS safety set (at least one dose)", containedIn: "p539-mauris-itt", n: 154 },
      { id: "p539-mauris-maint", description: "MAURIS patients entering maintenance phase", containedIn: "p539-mauris-safety", n: 119 },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "metastatic-prostate": {
    cohorts: [
      { id: "p539-aramis-rand", trial: "aramis", description: "ARAMIS randomised population", n: 1509 },
      { id: "p539-aramis-safety", description: "ARAMIS safety population (double-blind period)", containedIn: "p539-aramis-rand", n: 1508 },
      { id: "p539-aramis-daro-dbol", description: "ARAMIS darolutamide double-blind plus open-label safety cohort", containedIn: "p539-aramis-safety", n: 954 },
    ],
    bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const designs = {
  mw032: {
    slice: "cup-treatment",
    population: { cancer: "metastatic-cancer", disease: ["solid-tumours"], performanceStatus: ["0-1", "2"] },
    intervention: [{ kind: "strategy", id: "mw032-denosumab-biosimilar" }],
    comparator: ["denosumab"],
    comparatorKind: "active",
  },
  atomic: {
    slice: "pleural-mesothelioma",
    population: { cancer: "pleural-mesothelioma", mesoSetting: ["unresectable-first-line"], mesoHistology: ["non-epithelioid"], performanceStatus: ["0-1"] },
    intervention: ["adi-peg20", { kind: "strategy", id: "cisplatin-or-carboplatin" }, "pemetrexed"],
    comparator: [{ kind: "strategy", id: "cisplatin-or-carboplatin" }, "pemetrexed"],
    comparatorKind: "placebo",
  },
  mauris: {
    slice: "sclc-treatment",
    population: { cancer: "extensive-stage-sclc", phase: ["metastatic-first-line"], performanceStatus: ["0-1", "2"] },
    intervention: ["atezolizumab", "carboplatin", "etoposide"],
    comparator: [],
    comparatorKind: "none",
  },
  aramisDb: {
    slice: "metastatic-prostate",
    population: { cancer: "prostate", prostateDiseaseState: ["nmcrpc"] },
    intervention: ["darolutamide"],
    comparator: [],
    comparatorKind: "placebo",
    regimen: "continued-androgen-deprivation",
  },
  aramisDbol: {
    slice: "metastatic-prostate",
    population: { cancer: "prostate", prostateDiseaseState: ["nmcrpc"] },
    intervention: ["darolutamide"],
    comparator: [],
    comparatorKind: "none",
    regimen: "continued-androgen-deprivation-double-blind-plus-open-label",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  mw032Safety: "These descriptive safety counts come from a Chinese trial across mixed solid tumours powered for biochemical equivalence rather than rare harms.",
  mw032Fatal: "All-cause fatal adverse events were numerically higher with MW032, driven largely by tumour progression; investigators judged none treatment-related.",
  atomicOs: "Enrolment stopped early after the second interim analysis on monitoring board recommendation, and more pegargiminase patients received post-study dual immunotherapy. Main text and the supplementary survival table differ slightly in pegargiminase event counts after post-withdrawal death ascertainment.",
  atomicPfs: "Progression-free survival was a secondary endpoint in a trial stopped early for overall survival benefit, with chemotherapy alone as control rather than first-line dual immunotherapy.",
  atomicOrr: "Objective response rate was the earlier-stage primary endpoint for accelerated approval only and showed no clear advantage over placebo plus chemotherapy.",
  atomicPostIo: "This post hoc sensitivity subgroup is defined by post-study ipilimumab plus nivolumab receipt, which was not randomised and had small arm sizes.",
  atomicRelatedAe: "These counts include only high-grade adverse events judged related to pegargiminase or placebo rather than all-cause chemotherapy toxicities.",
  atomicSafety: "Safety events were secondary outcomes in a trial stopped early, and attribution of serious or fatal events in advanced mesothelioma can be confounded by disease progression.",
  maurisSafety: "This interim analysis reports induction-phase safety only, without formal hypothesis testing or a randomised comparator.",
  maurisCycleSafety: "Grouping patients by received induction cycles reflects post-baseline tolerability and early progression, introducing strong selection bias.",
  maurisEfficacy: "Interim efficacy comes from a single-arm open-label study with relatively short follow-up and no concurrent control group.",
  maurisCycleEfficacy: "Subgroups defined by received induction cycles or entry into maintenance are determined after treatment starts and are subject to immortal-time and selection bias.",
  aramisDbSafety: "This post hoc descriptive safety analysis included no formal statistical comparisons, and median treatment duration was longer with darolutamide than with placebo.",
  aramisDbolSafety: "Extended combined double-blind and open-label safety reflects longer darolutamide exposure after unblinding with no concurrent placebo group.",
  aramisCi24: "Kaplan-Meier cumulative incidence estimates over 24 months come from a post hoc descriptive analysis with no formal hypothesis testing between groups.",
};

export const pool539 = definePool({
  pool: 539,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    kind: (r, c) => r.endpointType === "safety" ? "safety" : (c.design.comparatorKind === "none" || descriptiveAnalysis(r)) ? "rate" : "effect",
    inference: (r, c) =>
      c.design.comparatorKind === "none" ? (r.groupBasis === "received-treatment" ? "observational-rate" : "single-arm")
        : r.endpointType === "safety" ? "rate-description"
        : r.subgroup?.formedAt === "after-randomization" ? "observational-comparison"
        : r.subgroup ? "randomized-subgroup"
        : "randomized-comparison",
    uncontrolled: {
      when: (_r, c) => c.design.comparatorKind === "none",
      note: "This analysis had no concurrent control group.",
    },
  },
  readings: [
    // 38329745 — MW032 vs Denosumab (safety & discontinuation bound in cup-treatment)
    ["38329745-ae-any", "mw032", "adverse-event", "mw032Safety", "In the MW032 trial (Zhang and colleagues) in adults with solid-tumour bone metastases, any treatment-emergent adverse event occurred in 341 of 351 patients (97.2%) with MW032 and 342 of 354 (96.6%) with reference denosumab."],
    ["38329745-ae-tr", "mw032", "adverse-event", "mw032Safety", "In the MW032 trial (Zhang and colleagues) in adults with solid-tumour bone metastases, a treatment-related adverse event occurred in 226 of 351 patients (64.4%) with MW032 and 243 of 354 (68.6%) with reference denosumab."],
    ["38329745-ae-grade3plus", "mw032", "adverse-event", "mw032Safety", "In the MW032 trial (Zhang and colleagues) in adults with solid-tumour bone metastases, a grade 3 or higher treatment-emergent adverse event occurred in 189 of 351 patients (53.8%) with MW032 and 204 of 354 (57.6%) with reference denosumab."],
    ["38329745-ae-sae", "mw032", "adverse-event", "mw032Safety", "In the MW032 trial (Zhang and colleagues) in adults with solid-tumour bone metastases, a treatment-emergent serious adverse event occurred in 130 of 351 patients (37.0%) with MW032 and 122 of 354 (34.5%) with reference denosumab."],
    ["38329745-ae-tr-sae", "mw032", "adverse-event", "mw032Safety", "In the MW032 trial (Zhang and colleagues) in adults with solid-tumour bone metastases, a treatment-related serious adverse event occurred in 4 of 351 patients (1.1%) with MW032 and 5 of 354 (1.4%) with reference denosumab."],
    ["38329745-ae-discontinuation", "mw032", "treatment-discontinuation", "mw032Safety", "In the MW032 trial (Zhang and colleagues) in adults with solid-tumour bone metastases, treatment-emergent adverse events led to discontinuation in 31 of 351 patients (8.8%) with MW032 and 34 of 354 (9.6%) with reference denosumab."],
    ["38329745-ae-fatal", "mw032", "adverse-event", "mw032Fatal", "In the MW032 trial (Zhang and colleagues) in adults with solid-tumour bone metastases, treatment-emergent adverse events leading to death occurred in 41 of 351 patients (11.7%) with MW032 and 27 of 354 (7.6%) with reference denosumab."],
    ["38329745-ae-tr-fatal", "mw032", "adverse-event", "mw032Safety", "In the MW032 trial (Zhang and colleagues) in adults with solid-tumour bone metastases, treatment-related deaths occurred in 0 of 351 patients with MW032 and 0 of 354 with reference denosumab."],
    ["38329745-ae-hypocalcemia", "mw032", "adverse-event", "mw032Safety", "In the MW032 trial (Zhang and colleagues) in adults with solid-tumour bone metastases, hypocalcaemia occurred in 141 of 351 patients (40.2%) with MW032 and 169 of 354 (47.7%) with reference denosumab."],
    ["38329745-ae-tr-hypocalcemia", "mw032", "adverse-event", "mw032Safety", "In the MW032 trial (Zhang and colleagues) in adults with solid-tumour bone metastases, treatment-related hypocalcaemia occurred in 125 of 351 patients (35.6%) with MW032 and 146 of 354 (41.2%) with reference denosumab."],
    ["38329745-ae-onj", "mw032", "adverse-event", "mw032Safety", "In the MW032 trial (Zhang and colleagues) in adults with solid-tumour bone metastases, adjudicated positive osteonecrosis of the jaw occurred in 1 of 351 patients (0.3%) with MW032 and 0 of 354 with reference denosumab."],
    ["38329745-ae-tr-hypophosphatemia", "mw032", "adverse-event", "mw032Safety", "In the MW032 trial (Zhang and colleagues) in adults with solid-tumour bone metastases, treatment-related hypophosphataemia occurred in 55 of 351 patients (15.7%) with MW032 and 38 of 354 (10.7%) with reference denosumab."],
    ["38329745-ae-infectious", "mw032", "adverse-event", "mw032Safety", "In the MW032 trial (Zhang and colleagues) in adults with solid-tumour bone metastases, infectious adverse events occurred in 148 of 351 patients (42.2%) with MW032 and 164 of 354 (46.3%) with reference denosumab."],
    ["38329745-ae-kidney-failure", "mw032", "adverse-event", "mw032Safety", "In the MW032 trial (Zhang and colleagues) in adults with solid-tumour bone metastases, kidney failure occurred in 3 of 351 patients (0.9%) with MW032 and 6 of 354 (1.7%) with reference denosumab."],
    ["38329745-ae-creatinine", "mw032", "adverse-event", "mw032Safety", "In the MW032 trial (Zhang and colleagues) in adults with solid-tumour bone metastases, increased blood creatinine occurred in 19 of 351 patients (5.4%) with MW032 and 29 of 354 (8.2%) with reference denosumab."],

    // 38358753 — ATOMIC-Meso (pleural-mesothelioma)
    ["38358753-os-hr", "atomic", "overall-survival", "atomicOs", "In ATOMIC-Meso, among 249 patients with treatment-naive unresectable non-epithelioid pleural mesothelioma, adding pegargiminase to pemetrexed and platinum chemotherapy versus placebo gave a stratified hazard ratio for death of 0.71 (95% CI 0.55 to 0.93; P = 0.02)."],
    ["38358753-os-median", "atomic", "overall-survival", "atomicOs", "In ATOMIC-Meso, median overall survival in treatment-naive unresectable non-epithelioid pleural mesothelioma was 9.3 months (95% CI 7.9 to 11.8) with pegargiminase plus chemotherapy (125 patients) versus 7.7 months (95% CI 6.1 to 9.5) with placebo plus chemotherapy (124 patients)."],
    ["38358753-os-1y", "atomic", "overall-survival", "atomicOs", "In ATOMIC-Meso, 1-year overall survival in treatment-naive unresectable non-epithelioid pleural mesothelioma was 41.4% (95% CI 32.7% to 49.9%) with pegargiminase plus chemotherapy (125 patients) versus 31.4% (95% CI 23.5% to 39.7%) with placebo plus chemotherapy (124 patients)."],
    ["38358753-os-3y", "atomic", "overall-survival", "atomicOs", "In ATOMIC-Meso, 36-month overall survival in treatment-naive unresectable non-epithelioid pleural mesothelioma was 11.9% with pegargiminase plus chemotherapy (125 patients) versus 3.3% with placebo plus chemotherapy (124 patients)."],
    ["38358753-pfs-hr", "atomic", "progression-free-survival", "atomicPfs", "In ATOMIC-Meso, among 249 patients with treatment-naive unresectable non-epithelioid pleural mesothelioma, adding pegargiminase to pemetrexed and platinum chemotherapy versus placebo gave a stratified hazard ratio for progression or death of 0.65 (95% CI 0.46 to 0.90; P = 0.02)."],
    ["38358753-pfs-median", "atomic", "progression-free-survival", "atomicPfs", "In ATOMIC-Meso, median progression-free survival in treatment-naive unresectable non-epithelioid pleural mesothelioma was 6.2 months (95% CI 5.8 to 7.4) with pegargiminase plus chemotherapy (125 patients) versus 5.6 months (95% CI 4.1 to 5.9) with placebo plus chemotherapy (124 patients)."],
    ["38358753-orr-ph2", "atomic", "objective-response", "atomicOrr", "In the response-rate portion of ATOMIC-Meso in non-epithelioid pleural mesothelioma, an objective response occurred in 12 of 87 patients (13.8%) with pegargiminase plus chemotherapy versus 12 of 89 (13.5%) with placebo plus chemotherapy (P = 0.9489)."],
    ["38358753-orr-ph2-rr", "atomic", "objective-response", "atomicOrr", "In the response-rate portion of ATOMIC-Meso in non-epithelioid pleural mesothelioma, the stratified relative risk ratio for objective response with pegargiminase versus placebo added to chemotherapy was 1.02 (95% CI 0.50 to 2.11; P = 0.9489), which crosses no effect."],
    ["38358753-os-post-io", "atomic", "overall-survival", "atomicPostIo", "In a post hoc ATOMIC-Meso sensitivity subgroup of patients who received post-study ipilimumab plus nivolumab, median overall survival was 19.3 months in the pegargiminase arm (21 patients) versus 25.3 months in the placebo arm (11 patients; P = 0.77)."],
    ["38358753-ae-grade3plus-related", "atomic", "adverse-event", "atomicRelatedAe", "In ATOMIC-Meso, grade 3 or higher adverse events related to pegargiminase or placebo occurred in 36 of 125 patients (28.8%) with pegargiminase plus chemotherapy versus 21 of 124 (16.9%) with placebo plus chemotherapy (P = 0.03)."],
    ["38358753-ae-discontinuation", "atomic", "treatment-discontinuation", "atomicSafety", "In ATOMIC-Meso, treatment-emergent adverse events led to discontinuation in 25 of 125 patients (20.0%) receiving pegargiminase plus chemotherapy versus 17 of 124 (13.7%) receiving placebo plus chemotherapy."],
    ["38358753-ae-fatal", "atomic", "adverse-event", "atomicSafety", "In ATOMIC-Meso, fatal treatment-emergent adverse events occurred in 7 of 125 patients (5.6%) with pegargiminase plus chemotherapy versus 12 of 124 (9.7%) with placebo plus chemotherapy, with 2 and 1 respectively possibly related to study drug."],
    ["38358753-ae-anaphylaxis", "atomic", "adverse-event", "atomicRelatedAe", "In ATOMIC-Meso, high-grade related anaphylactic reaction occurred in 3 of 125 patients (2.4%) with pegargiminase plus chemotherapy versus 0 of 124 with placebo plus chemotherapy (P = 0.25)."],
    ["38358753-ae-neutropenia", "atomic", "adverse-event", "atomicRelatedAe", "In ATOMIC-Meso, high-grade related neutropenia occurred in 6 of 125 patients (4.8%) with pegargiminase plus chemotherapy versus 2 of 124 (1.6%) with placebo plus chemotherapy (P = 0.28)."],
    ["38358753-ae-neutrophil-dec", "atomic", "adverse-event", "atomicRelatedAe", "In ATOMIC-Meso, high-grade related decreased neutrophil count occurred in 7 of 125 patients (5.6%) with pegargiminase plus chemotherapy versus 2 of 124 (1.6%) with placebo plus chemotherapy (P = 0.17)."],
    ["38358753-ae-anemia", "atomic", "adverse-event", "atomicRelatedAe", "In ATOMIC-Meso, high-grade related anaemia occurred in 6 of 125 patients (4.8%) with pegargiminase plus chemotherapy versus 3 of 124 (2.4%) with placebo plus chemotherapy (P = 0.50)."],
    ["38358753-ae-skin", "atomic", "adverse-event", "atomicRelatedAe", "In ATOMIC-Meso, high-grade related maculopapular skin rash occurred in 2 of 125 patients (1.6%) with pegargiminase plus chemotherapy versus 0 of 124 with placebo plus chemotherapy (P = 0.50)."],
    ["38358753-ae-neutropenic-sepsis", "atomic", "adverse-event", "atomicRelatedAe", "In ATOMIC-Meso, high-grade related neutropenic sepsis occurred in 2 of 125 patients (1.6%) with pegargiminase plus chemotherapy versus 1 of 124 (0.8%) with placebo plus chemotherapy (P > 0.99)."],

    // 38377176 — MAURIS (sclc-treatment)
    ["38377176-ae-sae", "mauris", "adverse-event", "maurisSafety", "In MAURIS, among 154 treated adults with untreated extensive-stage small-cell lung cancer receiving atezolizumab plus carboplatin and etoposide, serious adverse events during induction occurred in 46 of 154 patients (29.9%)."],
    ["38377176-ae-tr-sae", "mauris", "adverse-event", "maurisSafety", "In MAURIS, treatment-related serious adverse events during induction with atezolizumab plus carboplatin and etoposide occurred in 28 of 154 patients (18.2%)."],
    ["38377176-ae-imae", "mauris", "adverse-event", "maurisSafety", "In MAURIS, immune-mediated adverse events during induction with atezolizumab plus carboplatin and etoposide occurred in 23 of 154 patients (14.9%)."],
    ["38377176-ae-serious-imae", "mauris", "adverse-event", "maurisSafety", "In MAURIS, serious immune-mediated adverse events during induction with atezolizumab plus carboplatin and etoposide occurred in 4 of 154 patients (2.6%)."],
    ["38377176-ae-any", "mauris", "adverse-event", "maurisSafety", "In MAURIS, any treatment-emergent adverse event during induction with atezolizumab plus carboplatin and etoposide occurred in 139 of 154 patients (90.3%)."],
    ["38377176-ae-tr", "mauris", "adverse-event", "maurisSafety", "In MAURIS, any treatment-related adverse event during induction with atezolizumab plus carboplatin and etoposide occurred in 117 of 154 patients (76.0%)."],
    ["38377176-ae-grade34", "mauris", "adverse-event", "maurisSafety", "In MAURIS, grade 3 or 4 adverse events during induction with atezolizumab plus carboplatin and etoposide occurred in 80 of 154 patients (51.9%)."],
    ["38377176-ae-tr-grade34", "mauris", "adverse-event", "maurisSafety", "In MAURIS, grade 3 or 4 treatment-related adverse events during induction with atezolizumab plus carboplatin and etoposide occurred in 73 of 154 patients (47.4%)."],
    ["38377176-ae-discontinuation", "mauris", "treatment-discontinuation", "maurisSafety", "In MAURIS, treatment discontinuations due to adverse events during induction with atezolizumab plus carboplatin and etoposide occurred in 9 of 154 patients (5.8%)."],
    ["38377176-ae-fatal", "mauris", "adverse-event", "maurisSafety", "In MAURIS, fatal treatment-emergent adverse events during induction with atezolizumab plus carboplatin and etoposide occurred in 7 of 154 patients (4.5%)."],
    ["38377176-ae-tr-fatal", "mauris", "adverse-event", "maurisSafety", "In MAURIS, a treatment-related fatal adverse event during induction with atezolizumab plus carboplatin and etoposide occurred in 1 of 154 patients (0.6%)."],
    ["38377176-ae-dili", "mauris", "adverse-event", "maurisSafety", "In MAURIS, drug-induced liver injury during induction with atezolizumab plus carboplatin and etoposide occurred in 6 of 154 patients (3.9%)."],
    ["38377176-ae-sae-cycles", "mauris", "adverse-event", "maurisCycleSafety", "In MAURIS, induction-phase serious adverse events occurred in 14 of 22 patients (63.6%) receiving 3 or fewer cycles, 15 of 43 (34.9%) receiving 4 cycles and 17 of 89 (19.1%) receiving 5 to 6 cycles."],
    ["38377176-ae-imae-cycles", "mauris", "adverse-event", "maurisCycleSafety", "In MAURIS, induction-phase immune-mediated adverse events occurred in 4 of 22 patients (18.2%) receiving 3 or fewer cycles, 5 of 43 (11.6%) receiving 4 cycles and 14 of 89 (15.7%) receiving 5 to 6 cycles."],
    ["38377176-os-median", "mauris", "overall-survival", "maurisEfficacy", "In MAURIS, among 155 enrolled patients with untreated extensive-stage small-cell lung cancer treated with atezolizumab plus carboplatin and etoposide, median overall survival was 10.7 months (95% CI 9.9 to 13.7) with 101 deaths at a median follow-up of 10.5 months."],
    ["38377176-os-1y", "mauris", "overall-survival", "maurisEfficacy", "In MAURIS, among 155 enrolled patients with untreated extensive-stage small-cell lung cancer treated with atezolizumab plus carboplatin and etoposide, 1-year overall survival was 41.9% (95% CI 34.5% to 49.8%; 65 patients alive at 1 year)."],
    ["38377176-os-median-cycles", "mauris", "overall-survival", "maurisCycleEfficacy", "In MAURIS, median overall survival by received induction cycles was 2.7 months (95% CI 1.0 to 7.6) for 3 or fewer cycles (23 patients), 10.4 months (95% CI 8.6 to 14.2) for 4 cycles (43 patients) and 13.8 months (95% CI 10.7 to 18.2) for 5 to 6 cycles (89 patients)."],
    ["38377176-os-median-maint", "mauris", "overall-survival", "maurisCycleEfficacy", "In MAURIS, among 119 patients with extensive-stage small-cell lung cancer who entered the atezolizumab maintenance phase, median overall survival was 13.8 months (95% CI 11.2 to 17.6)."],
    ["38377176-pfs-median", "mauris", "progression-free-survival", "maurisEfficacy", "In MAURIS, among 155 enrolled patients with untreated extensive-stage small-cell lung cancer treated with atezolizumab plus carboplatin and etoposide, median progression-free survival was 5.5 months (95% CI 5.3 to 5.8) with 132 progressions."],
    ["38377176-pfs-median-cycles", "mauris", "progression-free-survival", "maurisCycleEfficacy", "In MAURIS, median progression-free survival by received induction cycles was 1.8 months (95% CI 1.0 to 3.9) for 3 or fewer cycles (23 patients), 4.5 months (95% CI 4.1 to 5.5) for 4 cycles (43 patients) and 5.8 months (95% CI 5.5 to 6.5) for 5 to 6 cycles (89 patients)."],
    ["38377176-pfs-median-maint", "mauris", "progression-free-survival", "maurisCycleEfficacy", "In MAURIS, among 119 patients with extensive-stage small-cell lung cancer who entered the atezolizumab maintenance phase, median progression-free survival was 5.8 months (95% CI 5.5 to 6.4)."],
    ["38377176-orr", "mauris", "objective-response", "maurisEfficacy", "In MAURIS, among 155 enrolled patients with untreated extensive-stage small-cell lung cancer treated with atezolizumab plus carboplatin and etoposide, an objective response occurred in 111 patients (71.6%, 95% CI 64.1% to 78.1%)."],
    ["38377176-orr-cycles", "mauris", "objective-response", "maurisCycleEfficacy", "In MAURIS, objective response by received induction cycles occurred in 5 of 23 patients (21.7%) with 3 or fewer cycles, 31 of 43 (72.1%) with 4 cycles and 75 of 89 (84.3%) with 5 to 6 cycles."],

    // 38394384 — ARAMIS extended safety (metastatic-prostate)
    ["38394384-ae-any-db", "aramisDb", "adverse-event", "aramisDbSafety", "In ARAMIS, during the double-blind period in men with non-metastatic castration-resistant prostate cancer continuing hormone therapy, any treatment-emergent adverse event occurred in 818 of 954 patients (85.7%) with darolutamide versus 439 of 554 (79.2%) with placebo."],
    ["38394384-ae-sae-db", "aramisDb", "adverse-event", "aramisDbSafety", "In ARAMIS, during the double-blind period in men with non-metastatic castration-resistant prostate cancer continuing hormone therapy, a serious adverse event occurred in 249 of 954 patients (26.1%) with darolutamide versus 121 of 554 (21.8%) with placebo."],
    ["38394384-ae-grade34-db", "aramisDb", "adverse-event", "aramisDbSafety", "In ARAMIS, during the double-blind period in men with non-metastatic castration-resistant prostate cancer continuing hormone therapy, a grade 3 or 4 adverse event occurred in 251 of 954 patients (26.3%) with darolutamide versus 120 of 554 (21.7%) with placebo."],
    ["38394384-ae-discontinuation-db", "aramisDb", "treatment-discontinuation", "aramisDbSafety", "In ARAMIS, during the double-blind period in men with non-metastatic castration-resistant prostate cancer continuing hormone therapy, treatment-emergent adverse events led to permanent discontinuation in 85 of 954 patients (8.9%) with darolutamide versus 48 of 554 (8.7%) with placebo."],
    ["38394384-ae-tr-discontinuation-db", "aramisDb", "treatment-discontinuation", "aramisDbSafety", "In ARAMIS, during the double-blind period in men with non-metastatic castration-resistant prostate cancer continuing hormone therapy, drug-related adverse events led to permanent discontinuation in 16 of 954 patients (1.7%) with darolutamide versus 13 of 554 (2.3%) with placebo."],
    ["38394384-ae-any-dbol", "aramisDbol", "adverse-event", "aramisDbolSafety", "In ARAMIS, across the combined double-blind and open-label periods in men with non-metastatic castration-resistant prostate cancer continuing hormone therapy, any treatment-emergent adverse event occurred in 857 of 954 patients (89.8%) on darolutamide."],
    ["38394384-ae-sae-dbol", "aramisDbol", "adverse-event", "aramisDbolSafety", "In ARAMIS, across the combined double-blind and open-label periods in men with non-metastatic castration-resistant prostate cancer continuing hormone therapy, a serious adverse event occurred in 306 of 954 patients (32.1%) on darolutamide."],
    ["38394384-ae-grade34-dbol", "aramisDbol", "adverse-event", "aramisDbolSafety", "In ARAMIS, across the combined double-blind and open-label periods in men with non-metastatic castration-resistant prostate cancer continuing hormone therapy, a grade 3 or 4 adverse event occurred in 303 of 954 patients (31.8%) on darolutamide."],
    ["38394384-ae-discontinuation-dbol", "aramisDbol", "treatment-discontinuation", "aramisDbolSafety", "In ARAMIS, across the combined double-blind and open-label periods in men with non-metastatic castration-resistant prostate cancer continuing hormone therapy, treatment-emergent adverse events led to permanent discontinuation in 100 of 954 patients (10.5%) on darolutamide."],
    ["38394384-ae-tr-discontinuation-dbol", "aramisDbol", "treatment-discontinuation", "aramisDbolSafety", "In ARAMIS, across the combined double-blind and open-label periods in men with non-metastatic castration-resistant prostate cancer continuing hormone therapy, drug-related adverse events led to permanent discontinuation in 17 of 954 patients (1.8%) on darolutamide."],
    ["38394384-ci24-fatigue", "aramisDb", "adverse-event", "aramisCi24", "In ARAMIS, during the first 24 months of the double-blind period in men with non-metastatic castration-resistant prostate cancer, cumulative incidence of fatigue was 12.6% with darolutamide (954 patients) versus 8.3% with placebo (554 patients)."],
    ["38394384-ci24-memory", "aramisDb", "adverse-event", "aramisCi24", "In ARAMIS, during the first 24 months of the double-blind period in men with non-metastatic castration-resistant prostate cancer, cumulative incidence of memory impairment was 0.7% with darolutamide (954 patients) versus 1.6% with placebo (554 patients)."],
    ["38394384-ci24-diabetes", "aramisDb", "adverse-event", "aramisCi24", "In ARAMIS, during the first 24 months of the double-blind period in men with non-metastatic castration-resistant prostate cancer, cumulative incidence of diabetes was 0.9% with darolutamide (954 patients) versus 1.1% with placebo (554 patients)."],
    ["38394384-ci24-dyslipidemia", "aramisDb", "adverse-event", "aramisCi24", "In ARAMIS, during the first 24 months of the double-blind period in men with non-metastatic castration-resistant prostate cancer, cumulative incidence of dyslipidaemia was 0.3% with darolutamide (954 patients) versus 0.2% with placebo (554 patients)."],
    ["38394384-ci24-erectile", "aramisDb", "adverse-event", "aramisCi24", "In ARAMIS, during the first 24 months of the double-blind period in men with non-metastatic castration-resistant prostate cancer, cumulative incidence of erectile dysfunction was 0.1% with darolutamide (954 patients) versus 0.2% with placebo (554 patients)."],
  ],
});
