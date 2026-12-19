import batch from "../paper-results-fulltext-pool543-trials-2026-12-19.json";
import { definePool, descriptiveAnalysis, type PoolDesign, type SliceAdditions } from "./ingestion-pool";
import { all, cis, unresponsive } from "./nmibc-treatment/situations";

// Pool 543 (wave 2026-12-w90):
// - PMID 38648575 (PMC11210946, NCT03088813): RESILIENT Part 2 RCT of liposomal irinotecan vs topotecan
//   in relapsed SCLC. OS, PFS, ORR, CR, safety and discontinuations are bound in `sclc-treatment`;
//   duration of response and all-cause dose reductions remain unbound at paper level.
// - PMID 38678093 (PMC11147755, NCT01449344): European MCL Network RCT of R-HAD+B vs R-HAD in
//   relapsed/refractory MCL. Final TTF (overall, per-protocol and subgroups), PFS, OS, ORR, CR,
//   4-cycle delivery and grade >=3 toxicities are bound in `indolent-mantle-lymphoma`; pre-cutoff
//   superseded TTF, interaction tests, duration of response and time to next lymphoma treatment stay unbound.
// - PMID 38704840 (PMC12721637, NCT02773849): 5-year follow-up of single-arm CS-003 (nadofaragene
//   firadenovec) in BCG-unresponsive NMIBC. Reuses existing `nmibc-treatment` cohorts; HGRF rates/medians,
//   clinical muscle-invasive progression, 60-month OS and 60-month drug-related safety are bound in
//   `nmibc-treatment`. Conditional responder durability, cystectomy incidence and cystectomy-free survival
//   remain unbound at paper level (matching pool 245); exact-estimand rows supersede p245-cis-duration,
//   p245-pap-duration, p245-cfs and p245-cs-related.
// - PMID 38705885 (PMC11070414, NCT03719534): Multicentre RCT of haplo-cord HCT vs haplo-HCT in adult AML.
//   OS, PFS, DFS, CIR, month-1 MRD response and 2-year non-haematological safety/haemorrhagic cystitis are
//   bound in `aml-mds-treatment`; NRM, post-response MRD relapse and neutrophil recovery stay unbound.

const additions = {
  "sclc-treatment": {
    cohorts: [
      { id: "p543-resilient-itt", trial: "resilient-part-2", description: "RESILIENT Part 2 randomised intention-to-treat population with relapsed SCLC", n: 461 },
      { id: "p543-resilient-safety", description: "RESILIENT Part 2 safety population (at least one dose)", containedIn: "p543-resilient-itt", n: 449 },
      { id: "p543-resilient-resp", description: "RESILIENT Part 2 responders by BICR (CR or PR)", containedIn: "p543-resilient-itt", n: 151 },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "indolent-mantle-lymphoma": {
    cohorts: [
      { id: "p543-rhad-rand", trial: "mcl-r-had-bortezomib", description: "European MCL Network R-HAD plus bortezomib randomised population", n: 128 },
      { id: "p543-rhad-mitt", description: "Modified intention-to-treat population (confirmed mantle cell lymphoma)", containedIn: "p543-rhad-rand", n: 127 },
      { id: "p543-rhad-pp", description: "Per-protocol population", containedIn: "p543-rhad-mitt" },
      { id: "p543-rhad-resp-eval", description: "Response-evaluable mITT population at end of induction", containedIn: "p543-rhad-mitt", n: 124 },
      { id: "p543-rhad-responders", description: "Patients achieving overall response (CR, CRu or PR)", containedIn: "p543-rhad-resp-eval", n: 67 },
      { id: "p543-rhad-safety", description: "As-treated safety population", containedIn: "p543-rhad-rand", n: 126 },
      { id: "p543-rhad-age65", description: "mITT subgroup older than 65 years", containedIn: "p543-rhad-mitt", n: 89 },
      { id: "p543-rhad-no-hdac", description: "mITT subgroup without previous high-dose cytarabine", containedIn: "p543-rhad-mitt", n: 81 },
      { id: "p543-rhad-no-asct", description: "mITT subgroup without previous autologous stem cell transplant", containedIn: "p543-rhad-mitt", n: 77 },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "nmibc-treatment": {
    cohorts: [],
    bindings: [], claims: [], defeaters: [],
  },
  "aml-mds-treatment": {
    cohorts: [
      { id: "p543-haplocord-itt", trial: "haplo-cord-aml", description: "NCT03719534 randomised intention-to-treat adults aged 18 to 60 years with AML", n: 268 },
      { id: "p543-haplocord-safety", description: "Transplanted mITT and safety population (received graft infusion)", containedIn: "p543-haplocord-itt", n: 267 },
      { id: "p543-haplocord-cr-mrdpos", description: "Post hoc subgroup in complete remission without MRD-response at randomization", containedIn: "p543-haplocord-itt" },
      { id: "p543-haplocord-mrdpos-base", description: "Patients with advanced disease or without MRD-response at randomization", containedIn: "p543-haplocord-safety", n: 144 },
      { id: "p543-haplocord-mrdresp-m1", description: "Patients attaining MRD-response at month 1 post-transplantation", containedIn: "p543-haplocord-safety", n: 201 },
    ],
    bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const nadoTreatment = {
  slice: "nmibc-treatment",
  intervention: ["nadofaragene-firadenovec"],
  comparator: [],
  comparatorKind: "none",
  regimen: "Intravesical nadofaragene firadenovec with repeat doses only in the absence of high-grade recurrence",
} as const;

const designs = {
  resilient: {
    slice: "sclc-treatment",
    population: { cancer: "sclc", phase: ["metastatic-later-line"], performanceStatus: ["0-1"], platinumResponse: ["progressed"] },
    intervention: ["liposomal-irinotecan"],
    comparator: ["topotecan"],
    comparatorKind: "active",
  },
  rhad: {
    slice: "indolent-mantle-lymphoma",
    population: { cancer: "mantle-cell-lymphoma", performanceStatus: ["0-1", "2"], mclLine: ["relapsed-refractory"] },
    intervention: ["bortezomib", "rituximab", "cytarabine", "dexamethasone"],
    comparator: ["rituximab", "cytarabine", "dexamethasone"],
    comparatorKind: "active",
  },
  nadoCis: { ...nadoTreatment, population: cis },
  nadoPap: { ...nadoTreatment, population: { ...unresponsive, nmibcBcgStatus: ["unresponsive-papillary"] } },
  nadoBoth: { ...nadoTreatment, population: unresponsive },
  nadoTreated: { ...nadoTreatment, population: all },
  haploCord: {
    slice: "aml-mds-treatment",
    population: { cancer: "aml", amlTransplantCandidate: ["candidate"] },
    intervention: [{ kind: "procedure", id: "stem-cell-transplant", qualifier: "Haploidentical plus unrelated cord blood coinfusion" }],
    comparator: [{ kind: "procedure", id: "stem-cell-transplant", qualifier: "Haploidentical alone" }],
    comparatorKind: "active",
    regimen: "Myeloablative busulfan-cyclophosphamide plus anti-thymocyte globulin conditioning",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  resilientOs: "The trial did not meet this primary endpoint. It was open label, with slightly more baseline CNS metastases and more post-study anticancer therapy in the topotecan arm.",
  resilientSec: "Because the primary overall survival endpoint was not statistically significant, secondary progression-free survival and objective response p-values are nominal only under the hierarchical testing procedure. Response was assessed at an earlier interim cutoff.",
  resilientSafety: "Prophylactic G-CSF was recommended for all topotecan patients and left to investigator discretion for liposomal irinotecan; the Discussion contradicts Table 3 by claiming fewer TEAE-related discontinuations with liposomal irinotecan.",
  rhadPrimary: "Trial stopped early, well short of planned enrolment, due to slow accrual (post hoc power 51.3%), conducted without rituximab maintenance and before BTK inhibitors became standard; one post-cutoff event moved underrunning log-rank P from 0.045 to 0.089.",
  rhadPp: "Per-protocol analyses exclude patients who stopped therapy early or deviated from protocol and censor unplanned pre-progression therapy, introducing selection bias. The main analysis of all assigned patients did not show a clear benefit.",
  rhadSec: "Secondary endpoint in an open-label trial terminated early with limited statistical power.",
  rhadSubgroup: "Subgroup analyses from an underpowered trial whose main analysis did not show a clear benefit; complementary subgroup estimates are presented only in an image-only forest plot.",
  rhadSafety: "More patients in the bortezomib arm completed all four cycles of chemotherapy, increasing treatment exposure, and Table 3 lists only events occurring in more than 10% of patients at any grade.",
  nadoVisits: "Patients with missing assessments were counted as nonresponders, treatment stopped upon high-grade recurrence, and follow-up beyond 12 months depended on ongoing monitoring. Pathology was not centrally reviewed, and cystoscopy and cytology can be subjective.",
  nadoKm: "This time-to-event estimate treats patients with missing assessments as censored, so it runs higher than the share observed free of recurrence. Pathology was not centrally reviewed, and cystoscopy and cytology can be subjective.",
  nadoProgression: "The earlier report of this trial counted more progressions, and final pathology after bladder removal was not collected, so this count may be too low.",
  nadoPooled: "This analysis combined the carcinoma in situ and high-grade papillary-only cohorts, which had different starting disease states. Pathology was not centrally reviewed, and cystoscopy and cytology can be subjective.",
  nadoOs: "Overall survival was a secondary endpoint with no control group; the 5-year report does not print death counts or numbers at risk in the text.",
  nadoSafety: "After 24 months only study-drug-related adverse events were collected, so long-term all-cause adverse events are not captured.",
  haploMain: "Open-label trial limited to East Asian adults aged 18 to 60 years receiving myeloablative busulfan-cyclophosphamide plus ATG conditioning; generalisability to older patients or post-transplant cyclophosphamide regimens is untested.",
  haploSec: "Secondary endpoint in an open-label trial; univariable PFS/DFS and CIR hazard ratios differ slightly between Results text and Table 2, and printed competing-risk 95% CIs are too narrow to be credible for a trial of this size, so they should not be relied on.",
  haploMv: "This model also adjusts for infections and graft-versus-host disease that arose after randomisation, which the treatment can affect. The unadjusted ratio is the randomised comparison.",
  haploSubgroup: "Post hoc subgroup analysis with no sample size printed in the text. The paper says outcomes were similar between arms in partial or no remission and did not differ significantly in complete remission with MRD response, without printing those figures.",
  haploMrd: "Post hoc surrogate analysis; the printed month-1 MRD response P = 0.551 does not reproduce from the printed counts (recomputed Fisher exact P = 0.854).",
  haploSafety: "Table 3 excludes haematological adverse events and CMV or EBV viremia; haemorrhagic cystitis was a post hoc competing-risk analysis.",
  haploCystitis: "This was a post hoc competing-risk analysis. The printed interval around each incidence is too narrow to be credible for a trial of this size, so it should not be relied on.",
};

export const pool543 = definePool({
  pool: 543,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    kind: (r, c) =>
      r.endpointType === "safety" ? "safety"
        // How many cycles people received is not an outcome of treatment, and a model adjusted for later events is not the randomised effect.
        : (c.design.comparatorKind === "none" || c.endpoint === "treatment-received" || c.limit === limits.haploMv || descriptiveAnalysis(r)) ? "rate"
        : "effect",
    inference: (r, c) =>
      c.design.comparatorKind === "none" ? (r.groupBasis === "received-treatment" ? "observational-rate" : "single-arm")
        : r.endpointType === "safety" || c.endpoint === "treatment-received" ? "rate-description"
        : r.subgroup ? "randomized-subgroup"
        : "randomized-comparison",
    uncontrolled: {
      when: (_r, c) => c.design.comparatorKind === "none",
      note: "This trial had no concurrent control group. ",
    },
  },
  readings: [
    // 38648575 — RESILIENT Part 2 (sclc-treatment)
    ["38648575-os-hr", "resilient", "overall-survival", "resilientOs", "In RESILIENT (Spigel and colleagues), among 461 adults with relapsed small-cell lung cancer after first-line platinum chemotherapy, liposomal irinotecan (229 patients) versus topotecan (232 patients) gave an overall survival hazard ratio of 1.11 (95% CI 0.90 to 1.37; P = 0.3094), which crosses no effect."],
    ["38648575-os-median", "resilient", "overall-survival", "resilientOs", "In RESILIENT (Spigel and colleagues) for relapsed small-cell lung cancer, median overall survival was 7.9 months with liposomal irinotecan (229 patients) versus 8.3 months with topotecan (232 patients) at a median follow-up of 18.4 months."],
    ["38648575-os-12m", "resilient", "overall-survival", "resilientOs", "In RESILIENT (Spigel and colleagues) for relapsed small-cell lung cancer, 12-month overall survival was 31.1% with liposomal irinotecan (229 patients) versus 32.5% with topotecan (232 patients)."],
    ["38648575-os-18m", "resilient", "overall-survival", "resilientOs", "In RESILIENT (Spigel and colleagues) for relapsed small-cell lung cancer, 18-month overall survival was 16.1% with liposomal irinotecan (229 patients) versus 20.9% with topotecan (232 patients)."],
    ["38648575-pfs-hr", "resilient", "progression-free-survival", "resilientSec", "In RESILIENT (Spigel and colleagues), among 461 adults with relapsed small-cell lung cancer, blinded central review progression-free survival with liposomal irinotecan versus topotecan gave a hazard ratio of 0.96 (95% CI 0.77 to 1.20; nominal P = 0.7053), which crosses no effect."],
    ["38648575-pfs-median", "resilient", "progression-free-survival", "resilientSec", "In RESILIENT (Spigel and colleagues) for relapsed small-cell lung cancer, median progression-free survival by blinded central review was 4.0 months with liposomal irinotecan (229 patients) versus 3.3 months with topotecan (232 patients)."],
    ["38648575-orr", "resilient", "objective-response", "resilientSec", "In RESILIENT (Spigel and colleagues) for relapsed small-cell lung cancer, objective response rate by blinded central review was 44.1% (95% CI 37.6 to 50.8) with liposomal irinotecan (229 patients) versus 21.6% (95% CI 16.4 to 27.4) with topotecan (232 patients; nominal P < 0.0001)."],
    ["38648575-orr-diff", "resilient", "objective-response", "resilientSec", "In RESILIENT (Spigel and colleagues) for relapsed small-cell lung cancer, the stratified difference in objective response rate with liposomal irinotecan (229 patients) versus topotecan (232 patients) was 22.3 percentage points (95% CI 14.0 to 30.6; nominal P < 0.0001)."],
    ["38648575-cr", "resilient", "complete-response", "resilientSec", "In RESILIENT (Spigel and colleagues) for relapsed small-cell lung cancer, complete response by blinded central review occurred in 12 of 229 patients (5.2%) with liposomal irinotecan versus 7 of 232 (3.0%) with topotecan."],
    ["38648575-ae-any", "resilient", "adverse-event", "resilientSafety", "In RESILIENT (Spigel and colleagues) for relapsed small-cell lung cancer, any treatment-emergent adverse event occurred in 217 of 226 treated patients (96.0%) with liposomal irinotecan versus 221 of 223 (99.1%) with topotecan."],
    ["38648575-ae-tr-any", "resilient", "adverse-event", "resilientSafety", "In RESILIENT (Spigel and colleagues) for relapsed small-cell lung cancer, any treatment-related adverse event occurred in 195 of 226 treated patients (86.3%) with liposomal irinotecan versus 214 of 223 (96.0%) with topotecan."],
    ["38648575-ae-grade3plus", "resilient", "adverse-event", "resilientSafety", "In RESILIENT (Spigel and colleagues) for relapsed small-cell lung cancer, grade 3 or higher treatment-emergent adverse events occurred in 141 of 226 treated patients (62.4%) with liposomal irinotecan versus 196 of 223 (87.9%) with topotecan."],
    ["38648575-ae-tr-grade3plus", "resilient", "adverse-event", "resilientSafety", "In RESILIENT (Spigel and colleagues) for relapsed small-cell lung cancer, grade 3 or higher treatment-related adverse events occurred in 42.0% of 226 treated patients with liposomal irinotecan versus 83.4% of 223 with topotecan."],
    ["38648575-ae-discontinuation", "resilient", "treatment-discontinuation", "resilientSafety", "In RESILIENT (Spigel and colleagues) for relapsed small-cell lung cancer, treatment-emergent adverse events led to discontinuation in 24 of 226 treated patients (10.6%) with liposomal irinotecan versus 23 of 223 (10.3%) with topotecan."],
    ["38648575-ae-tr-discontinuation", "resilient", "treatment-discontinuation", "resilientSafety", "In RESILIENT (Spigel and colleagues) for relapsed small-cell lung cancer, treatment-related adverse events led to discontinuation in 4.9% of 226 treated patients with liposomal irinotecan versus 4.0% of 223 with topotecan."],
    ["38648575-ae-sae", "resilient", "adverse-event", "resilientSafety", "In RESILIENT (Spigel and colleagues) for relapsed small-cell lung cancer, serious treatment-emergent adverse events occurred in 105 of 226 treated patients (46.5%) with liposomal irinotecan versus 88 of 223 (39.5%) with topotecan."],
    ["38648575-ae-fatal", "resilient", "adverse-event", "resilientSafety", "In RESILIENT (Spigel and colleagues) for relapsed small-cell lung cancer, treatment-emergent adverse events leading to death occurred in 19 of 226 treated patients (8.4%) with liposomal irinotecan versus 9 of 223 (4.0%) with topotecan."],
    ["38648575-ae-tr-fatal", "resilient", "adverse-event", "resilientSafety", "In RESILIENT (Spigel and colleagues) for relapsed small-cell lung cancer, treatment-related adverse events leading to death occurred in 1.3% of 226 treated patients with liposomal irinotecan versus 0.9% of 223 with topotecan."],
    ["38648575-ae-diarrhea", "resilient", "adverse-event", "resilientSafety", "In RESILIENT (Spigel and colleagues) for relapsed small-cell lung cancer, grade 3 or higher treatment-related diarrhoea occurred in 31 of 226 treated patients (13.7%) with liposomal irinotecan versus 3 of 223 (1.3%) with topotecan."],
    ["38648575-ae-neutropenia", "resilient", "adverse-event", "resilientSafety", "In RESILIENT (Spigel and colleagues) for relapsed small-cell lung cancer, grade 3 or higher treatment-related neutropenia occurred in 18 of 226 treated patients (8.0%) with liposomal irinotecan versus 115 of 223 (51.6%) with topotecan."],
    ["38648575-ae-anemia", "resilient", "adverse-event", "resilientSafety", "In RESILIENT (Spigel and colleagues) for relapsed small-cell lung cancer, grade 3 or higher treatment-related anaemia occurred in 6 of 226 treated patients (2.7%) with liposomal irinotecan versus 69 of 223 (30.9%) with topotecan."],
    ["38648575-ae-leukopenia", "resilient", "adverse-event", "resilientSafety", "In RESILIENT (Spigel and colleagues) for relapsed small-cell lung cancer, grade 3 or higher treatment-related leukopenia occurred in 9 of 226 treated patients (4.0%) with liposomal irinotecan versus 65 of 223 (29.1%) with topotecan."],
    ["38648575-ae-thrombocytopenia", "resilient", "adverse-event", "resilientSafety", "In RESILIENT (Spigel and colleagues) for relapsed small-cell lung cancer, grade 3 or higher treatment-related thrombocytopenia occurred in 1 of 226 treated patients (0.4%) with liposomal irinotecan versus 65 of 223 (29.1%) with topotecan."],
    ["38648575-ae-febrile-neutropenia", "resilient", "adverse-event", "resilientSafety", "In RESILIENT (Spigel and colleagues) for relapsed small-cell lung cancer, grade 3 or higher treatment-related febrile neutropenia occurred in 3 of 226 treated patients (1.3%) with liposomal irinotecan versus 13 of 223 (5.8%) with topotecan."],

    // 38678093 — European MCL Network R-HAD+B vs R-HAD (indolent-mantle-lymphoma)
    ["38678093-ttf-hr-final", "rhad", "disease-related-treatment-failure", "rhadPrimary", "In the European MCL Network R-HAD trial (Fischer and colleagues) for relapsed or refractory mantle cell lymphoma, adding bortezomib to R-HAD (63 patients) versus R-HAD alone (64 patients) gave a final MIPI-adjusted time-to-treatment-failure hazard ratio of 0.69 (95% CI 0.47 to 1.02; underrunning log-rank P = 0.089), which crosses no effect."],
    ["38678093-ttf-median", "rhad", "disease-related-treatment-failure", "rhadPrimary", "In the European MCL Network R-HAD trial (Fischer and colleagues) for relapsed or refractory mantle cell lymphoma, median time to treatment failure was 12.0 months with R-HAD plus bortezomib (63 patients) versus 2.6 months with R-HAD alone (64 patients) at a median follow-up of 41 months."],
    ["38678093-ttf-hr-pp", "rhad", "disease-related-treatment-failure", "rhadPp", "In the per-protocol analysis of the European MCL Network R-HAD trial (Fischer and colleagues) for relapsed or refractory mantle cell lymphoma, adding bortezomib to R-HAD gave a MIPI-adjusted time-to-treatment-failure hazard ratio of 0.61 (95% CI 0.40 to 0.93)."],
    ["38678093-ttf-median-pp", "rhad", "disease-related-treatment-failure", "rhadPp", "In the per-protocol analysis of the European MCL Network R-HAD trial (Fischer and colleagues) for relapsed or refractory mantle cell lymphoma, median time to treatment failure was 13.0 months with R-HAD plus bortezomib versus 2.6 months with R-HAD alone."],
    ["38678093-pfs-hr", "rhad", "progression-free-survival", "rhadSec", "In the European MCL Network R-HAD trial (Fischer and colleagues) for relapsed or refractory mantle cell lymphoma, R-HAD plus bortezomib (63 patients) versus R-HAD alone (64 patients) gave a MIPI-adjusted progression-free survival hazard ratio of 0.75 (95% CI 0.51 to 1.10), which crosses no effect."],
    ["38678093-pfs-median", "rhad", "progression-free-survival", "rhadSec", "In the European MCL Network R-HAD trial (Fischer and colleagues) for relapsed or refractory mantle cell lymphoma, median progression-free survival was 15.4 months with R-HAD plus bortezomib (63 patients) versus 9.2 months with R-HAD alone (64 patients)."],
    ["38678093-pfs-hr-pp", "rhad", "progression-free-survival", "rhadPp", "In the per-protocol analysis of the European MCL Network R-HAD trial (Fischer and colleagues) for relapsed or refractory mantle cell lymphoma, adding bortezomib to R-HAD gave a MIPI-adjusted progression-free survival hazard ratio of 0.56 (95% CI 0.34 to 0.91)."],
    ["38678093-pfs-median-pp", "rhad", "progression-free-survival", "rhadPp", "In the per-protocol analysis of the European MCL Network R-HAD trial (Fischer and colleagues) for relapsed or refractory mantle cell lymphoma, median progression-free survival was 16.3 months with R-HAD plus bortezomib versus 7.4 months with R-HAD alone."],
    ["38678093-os-hr", "rhad", "overall-survival", "rhadSec", "In the European MCL Network R-HAD trial (Fischer and colleagues) for relapsed or refractory mantle cell lymphoma, R-HAD plus bortezomib (63 patients) versus R-HAD alone (64 patients) gave a MIPI-adjusted overall survival hazard ratio of 1.04 (95% CI 0.64 to 1.70), which crosses no effect."],
    ["38678093-os-median", "rhad", "overall-survival", "rhadSec", "In the European MCL Network R-HAD trial (Fischer and colleagues) for relapsed or refractory mantle cell lymphoma, median overall survival was 30.7 months with R-HAD plus bortezomib (63 patients) versus 35.0 months with R-HAD alone (64 patients)."],
    ["38678093-orr", "rhad", "objective-response", "rhadSec", "In the European MCL Network R-HAD trial (Fischer and colleagues) for relapsed or refractory mantle cell lymphoma, end-of-induction overall response occurred in 38 of 60 evaluable patients (63%) with R-HAD plus bortezomib versus 29 of 64 (45%) with R-HAD alone (P = 0.049)."],
    ["38678093-cr-cru", "rhad", "complete-response", "rhadSec", "In the European MCL Network R-HAD trial (Fischer and colleagues) for relapsed or refractory mantle cell lymphoma, complete remission (CR or CRu) occurred in 25 of 60 evaluable patients (42%) with R-HAD plus bortezomib versus 12 of 64 (19%) with R-HAD alone (P = 0.0062)."],
    ["38678093-cr", "rhad", "complete-response", "rhadSec", "In the European MCL Network R-HAD trial (Fischer and colleagues) for relapsed or refractory mantle cell lymphoma, confirmed complete remission (CR excluding CRu) occurred in 17 of 60 evaluable patients (28%) with R-HAD plus bortezomib versus 8 of 64 (12%) with R-HAD alone (P = 0.043)."],
    ["38678093-ttf-hr-age65", "rhad", "disease-related-treatment-failure", "rhadSubgroup", "In the European MCL Network R-HAD trial (Fischer and colleagues) subgroup of relapsed or refractory mantle cell lymphoma patients older than 65 years, R-HAD plus bortezomib (41 patients) versus R-HAD alone (48 patients) gave a MIPI-adjusted time-to-treatment-failure hazard ratio of 0.48 (95% CI 0.29 to 0.79; median 12.8 vs 2.5 months; age interaction P = 0.0097)."],
    ["38678093-ttf-hr-no-hdac", "rhad", "disease-related-treatment-failure", "rhadSubgroup", "In the European MCL Network R-HAD trial (Fischer and colleagues) subgroup without previous high-dose cytarabine, R-HAD plus bortezomib versus R-HAD alone gave a MIPI-adjusted time-to-treatment-failure hazard ratio of 0.64 (95% CI 0.36 to 1.17; median 16.0 vs 2.2 months; interaction P = 0.20), which crosses no effect."],
    ["38678093-ttf-hr-no-asct", "rhad", "disease-related-treatment-failure", "rhadSubgroup", "In the European MCL Network R-HAD trial (Fischer and colleagues) subgroup without previous autologous stem cell transplant, R-HAD plus bortezomib versus R-HAD alone gave a MIPI-adjusted time-to-treatment-failure hazard ratio of 0.52 (95% CI 0.28 to 0.96; median 12.7 vs 2.2 months; interaction P = 0.026)."],
    ["38678093-four-cycles", "rhad", "treatment-received", "rhadSec", "In the European MCL Network R-HAD trial (Fischer and colleagues) for relapsed or refractory mantle cell lymphoma, 68% of 63 patients in the R-HAD plus bortezomib arm and 55% of 64 patients in the R-HAD arm received all 4 planned cycles."],
    ["38678093-ae-any", "rhad", "adverse-event", "rhadSafety", "In the European MCL Network R-HAD trial (Fischer and colleagues) for relapsed or refractory mantle cell lymphoma, any adverse event occurred in 63 of 63 treated patients (100%) with R-HAD plus bortezomib versus 62 of 63 (98%) with R-HAD alone (P > 0.99)."],
    ["38678093-ae-thrombocytopenia", "rhad", "adverse-event", "rhadSafety", "In the European MCL Network R-HAD trial (Fischer and colleagues) for relapsed or refractory mantle cell lymphoma, grade 3 or higher thrombocytopenia occurred in 48 of 63 treated patients (76%) with R-HAD plus bortezomib versus 39 of 63 (62%) with R-HAD alone (P = 0.12)."],
    ["38678093-ae-neutropenia", "rhad", "adverse-event", "rhadSafety", "In the European MCL Network R-HAD trial (Fischer and colleagues) for relapsed or refractory mantle cell lymphoma, grade 3 or higher neutropenia occurred in 41 of 63 treated patients (65%) with R-HAD plus bortezomib versus 31 of 63 (49%) with R-HAD alone (P = 0.10)."],
    ["38678093-ae-leucocytopenia", "rhad", "adverse-event", "rhadSafety", "In the European MCL Network R-HAD trial (Fischer and colleagues) for relapsed or refractory mantle cell lymphoma, grade 3 or higher leucocytopenia occurred in 36 of 63 treated patients (57%) with R-HAD plus bortezomib versus 24 of 63 (38%) with R-HAD alone (P = 0.049)."],
    ["38678093-ae-lymphocytopenia", "rhad", "adverse-event", "rhadSafety", "In the European MCL Network R-HAD trial (Fischer and colleagues) for relapsed or refractory mantle cell lymphoma, grade 3 or higher lymphocytopenia occurred in 35 of 63 treated patients (56%) with R-HAD plus bortezomib versus 23 of 63 (37%) with R-HAD alone (P = 0.049)."],
    ["38678093-ae-anemia", "rhad", "adverse-event", "rhadSafety", "In the European MCL Network R-HAD trial (Fischer and colleagues) for relapsed or refractory mantle cell lymphoma, grade 3 or higher anaemia occurred in 13 of 63 treated patients (21%) with R-HAD plus bortezomib versus 17 of 63 (27%) with R-HAD alone (P = 0.53)."],
    ["38678093-ae-infection", "rhad", "adverse-event", "rhadSafety", "In the European MCL Network R-HAD trial (Fischer and colleagues) for relapsed or refractory mantle cell lymphoma, grade 3 or higher infection occurred in 10 of 63 treated patients (16%) with R-HAD plus bortezomib versus 14 of 63 (22%) with R-HAD alone (P = 0.50)."],
    ["38678093-ae-neuropathy", "rhad", "adverse-event", "rhadSafety", "In the European MCL Network R-HAD trial (Fischer and colleagues) for relapsed or refractory mantle cell lymphoma, grade 3 or higher peripheral neuropathy occurred in 1 of 63 treated patients (2%) with R-HAD plus bortezomib versus 0 of 63 (0%) with R-HAD alone (P > 0.99)."],

    // 38704840 — Nadofaragene firadenovec 5-year follow-up (nmibc-treatment)
    ["38704840-cis-hgrf-24m", "nadoCis", "recurrence-free-survival", "nadoVisits", "In the nadofaragene firadenovec trial (Narayan and colleagues) for BCG-unresponsive carcinoma in situ, 20 of 103 patients (19%, 95% CI 12.3 to 28.4) were free of high-grade recurrence at 24 months."],
    ["38704840-cis-hgrf-36m", "nadoCis", "recurrence-free-survival", "nadoVisits", "In the nadofaragene firadenovec trial (Narayan and colleagues) for BCG-unresponsive carcinoma in situ, 14 of 103 patients (14%, 95% CI 7.6 to 21.8) were free of high-grade recurrence at 36 months."],
    ["38704840-cis-hgrf-48m", "nadoCis", "recurrence-free-survival", "nadoVisits", "In the nadofaragene firadenovec trial (Narayan and colleagues) for BCG-unresponsive carcinoma in situ, 11 of 103 patients (11%, 95% CI 5.5 to 18.3) were free of high-grade recurrence at 48 months."],
    ["38704840-cis-hgrf-57m", "nadoCis", "recurrence-free-survival", "nadoVisits", "In the nadofaragene firadenovec trial (Narayan and colleagues) for BCG-unresponsive carcinoma in situ, 6 of 103 patients (5.8%, 95% CI 2.2 to 12.2) were free of high-grade recurrence at 57 months."],
    ["38704840-pap-hgrf-24m", "nadoPap", "recurrence-free-survival", "nadoVisits", "In the nadofaragene firadenovec trial (Narayan and colleagues) for BCG-unresponsive high-grade Ta or T1 bladder cancer alone, 16 of 48 patients (33%, 95% CI 20.4 to 48.4) were free of high-grade recurrence at 24 months."],
    ["38704840-pap-hgrf-36m", "nadoPap", "recurrence-free-survival", "nadoVisits", "In the nadofaragene firadenovec trial (Narayan and colleagues) for BCG-unresponsive high-grade Ta or T1 bladder cancer alone, 11 of 48 patients (23%, 95% CI 12.0 to 37.3) were free of high-grade recurrence at 36 months."],
    ["38704840-pap-hgrf-48m", "nadoPap", "recurrence-free-survival", "nadoVisits", "In the nadofaragene firadenovec trial (Narayan and colleagues) for BCG-unresponsive high-grade Ta or T1 bladder cancer alone, 7 of 48 patients (15%, 95% CI 6.1 to 27.8) were free of high-grade recurrence at 48 months."],
    ["38704840-pap-hgrf-57m", "nadoPap", "recurrence-free-survival", "nadoVisits", "In the nadofaragene firadenovec trial (Narayan and colleagues) for BCG-unresponsive high-grade Ta or T1 bladder cancer alone, 7 of 48 patients (15%, 95% CI 6.1 to 27.8) were free of high-grade recurrence at 57 months."],
    ["38704840-both-hgrf-24m", "nadoBoth", "recurrence-free-survival", "nadoPooled", "In the nadofaragene firadenovec trial (Narayan and colleagues) across both BCG-unresponsive cohorts, 36 of 151 patients (24%, 95% CI 17.3 to 31.4) were free of high-grade recurrence at 24 months."],
    ["38704840-both-hgrf-36m", "nadoBoth", "recurrence-free-survival", "nadoPooled", "In the nadofaragene firadenovec trial (Narayan and colleagues) across both BCG-unresponsive cohorts, 25 of 151 patients (17%, 95% CI 11.0 to 23.5) were free of high-grade recurrence at 36 months."],
    ["38704840-both-hgrf-48m", "nadoBoth", "recurrence-free-survival", "nadoPooled", "In the nadofaragene firadenovec trial (Narayan and colleagues) across both BCG-unresponsive cohorts, 18 of 151 patients (12%, 95% CI 7.2 to 18.2) were free of high-grade recurrence at 48 months."],
    ["38704840-both-hgrf-57m", "nadoBoth", "recurrence-free-survival", "nadoPooled", "In the nadofaragene firadenovec trial (Narayan and colleagues) across both BCG-unresponsive cohorts, 13 of 151 patients (8.6%, 95% CI 4.7 to 14.3) were free of high-grade recurrence at 57 months."],
    ["38704840-cis-hgrfs-km-57m", "nadoCis", "recurrence-free-survival", "nadoKm", "In the nadofaragene firadenovec trial (Narayan and colleagues) for BCG-unresponsive carcinoma in situ (103 patients), Kaplan-Meier estimated high-grade recurrence-free survival at 57 months was 13% (95% CI 6.9 to 21.5)."],
    ["38704840-pap-hgrfs-km-57m", "nadoPap", "recurrence-free-survival", "nadoKm", "In the nadofaragene firadenovec trial (Narayan and colleagues) for BCG-unresponsive high-grade Ta or T1 bladder cancer alone (48 patients), Kaplan-Meier estimated high-grade recurrence-free survival at 57 months was 33% (95% CI 19.5 to 46.6)."],
    ["38704840-cis-hgrfs-median", "nadoCis", "recurrence-free-survival", "nadoKm", "In the nadofaragene firadenovec trial (Narayan and colleagues) for BCG-unresponsive carcinoma in situ (103 patients), median high-grade recurrence-free survival was 5.9 months (95% CI 3.4 to 8.3)."],
    ["38704840-pap-hgrfs-median", "nadoPap", "recurrence-free-survival", "nadoKm", "In the nadofaragene firadenovec trial (Narayan and colleagues) for BCG-unresponsive high-grade Ta or T1 bladder cancer alone (48 patients), median high-grade recurrence-free survival was 12.4 months (95% CI 6.7 to 20.3)."],
    ["38704840-both-hgrfs-median", "nadoBoth", "recurrence-free-survival", "nadoPooled", "In the nadofaragene firadenovec trial (Narayan and colleagues) across both BCG-unresponsive cohorts (151 patients), median high-grade recurrence-free survival was 7.3 months (95% CI 5.7 to 11.9)."],
    ["38704840-both-mibc-prog", "nadoBoth", "clinical-progression", "nadoProgression", "In the nadofaragene firadenovec trial (Narayan and colleagues) across 151 efficacy-evaluable patients with BCG-unresponsive bladder cancer, 5 patients (3.3%) had documented clinical progression to muscle-invasive disease over follow-up."],
    ["38704840-both-os-60m", "nadoBoth", "overall-survival", "nadoOs", "In the nadofaragene firadenovec trial (Narayan and colleagues) across 151 efficacy-evaluable patients with BCG-unresponsive bladder cancer, Kaplan-Meier estimated 60-month overall survival was 80% (95% CI 71.0 to 86.0)."],
    ["38704840-cis-os-60m", "nadoCis", "overall-survival", "nadoOs", "In the nadofaragene firadenovec trial (Narayan and colleagues) for BCG-unresponsive carcinoma in situ (103 patients), Kaplan-Meier estimated 60-month overall survival was 76% (95% CI 64.6 to 84.5)."],
    ["38704840-pap-os-60m", "nadoPap", "overall-survival", "nadoOs", "In the nadofaragene firadenovec trial (Narayan and colleagues) for BCG-unresponsive high-grade Ta or T1 bladder cancer alone (48 patients), Kaplan-Meier estimated 60-month overall survival was 86% (95% CI 70.9 to 93.5)."],
    ["38704840-ae-related-g12", "nadoTreated", "adverse-event", "nadoSafety", "In the nadofaragene firadenovec trial (Narayan and colleagues) during long-term follow-up, grade 1 or 2 study-drug-related adverse events occurred in 104 of 157 treated patients (66%)."],
    ["38704840-ae-related-g3", "nadoTreated", "adverse-event", "nadoSafety", "In the nadofaragene firadenovec trial (Narayan and colleagues) during long-term follow-up, grade 3 study-drug-related adverse events occurred in 6 of 157 treated patients (3.8%), with no grade 4 or 5 events."],
    ["38704840-ae-related-g45", "nadoTreated", "adverse-event", "nadoSafety", "In the nadofaragene firadenovec trial (Narayan and colleagues) during long-term follow-up, 0 of 157 treated patients had a grade 4 or 5 study-drug-related adverse event."],
    ["38704840-ae-discharge", "nadoTreated", "adverse-event", "nadoSafety", "In the nadofaragene firadenovec trial (Narayan and colleagues) during long-term follow-up, grade 1 or 2 study-drug-related discharge around the catheter occurred in 39 of 157 treated patients (25%), with 0 grade 3 to 5 events."],
    ["38704840-ae-micturition-g3", "nadoTreated", "adverse-event", "nadoSafety", "In the nadofaragene firadenovec trial (Narayan and colleagues) during long-term follow-up, grade 3 study-drug-related micturition urgency occurred in 2 of 157 treated patients (1.3%)."],

    // 38705885 — Haplo-cord HCT vs Haplo-HCT in adult AML (aml-mds-treatment)
    ["38705885-os-3y", "haploCord", "overall-survival", "haploMain", "In the haplo-cord HCT trial (Zhou and colleagues) among 268 adults with acute myeloid leukaemia, 3-year overall survival was 80.5% (95% CI 73.7 to 87.9) with haplo-cord HCT (134 patients) versus 67.8% (95% CI 60.0 to 76.5) with haplo-HCT alone (134 patients; log-rank P = 0.013)."],
    ["38705885-os-hr", "haploCord", "overall-survival", "haploMain", "In the haplo-cord HCT trial (Zhou and colleagues) among 268 adults with acute myeloid leukaemia, adding an unrelated cord blood unit to haploidentical transplantation gave an overall survival hazard ratio of 0.54 (95% CI 0.33 to 0.89; log-rank P = 0.013)."],
    ["38705885-os-hr-mv", "haploCord", "overall-survival", "haploMv", "In the multivariable Cox model of the haplo-cord HCT trial (Zhou and colleagues, 268 adults with acute myeloid leukaemia), unrelated cord blood coinfusion gave an adjusted overall survival hazard ratio of 0.43 (95% CI 0.25 to 0.76; P = 0.004)."],
    ["38705885-os-3y-mitt", "haploCord", "overall-survival", "haploMain", "In the transplanted mITT population of the haplo-cord HCT trial (Zhou and colleagues) for adult acute myeloid leukaemia, 3-year overall survival was 81.1% (95% CI 74.4 to 88.5) with haplo-cord HCT (133 patients) versus 67.8% (95% CI 60.0 to 76.5) with haplo-HCT (134 patients; log-rank P = 0.009)."],
    ["38705885-os-hr-mitt", "haploCord", "overall-survival", "haploMain", "In the transplanted mITT population of the haplo-cord HCT trial (Zhou and colleagues) for adult acute myeloid leukaemia, haplo-cord HCT (133 patients) versus haplo-HCT (134 patients) gave an overall survival hazard ratio of 0.52 (95% CI 0.31 to 0.86; log-rank P = 0.009)."],
    ["38705885-pfs-3y", "haploCord", "progression-free-survival", "haploSec", "In the haplo-cord HCT trial (Zhou and colleagues) among 268 adults with acute myeloid leukaemia, 3-year progression-free survival was 70.3% (95% CI 62.6 to 78.8) with haplo-cord HCT (134 patients) versus 57.6% (95% CI 49.6 to 67.0) with haplo-HCT alone (134 patients; log-rank P = 0.012)."],
    ["38705885-pfs-hr", "haploCord", "progression-free-survival", "haploSec", "In the haplo-cord HCT trial (Zhou and colleagues) among 268 adults with acute myeloid leukaemia, haplo-cord HCT versus haplo-HCT gave a progression-free survival hazard ratio of 0.59 (95% CI 0.39 to 0.89; log-rank P = 0.012)."],
    ["38705885-dfs-hr-mv", "haploCord", "disease-free-survival", "haploMv", "In the multivariable Cox model of the haplo-cord HCT trial (Zhou and colleagues, 268 adults with acute myeloid leukaemia), unrelated cord blood coinfusion gave an adjusted disease-free survival hazard ratio of 0.49 (95% CI 0.32 to 0.75; P = 0.001)."],
    ["38705885-cir-3y", "haploCord", "time-to-recurrence", "haploSec", "In the haplo-cord HCT trial (Zhou and colleagues) among 268 adults with acute myeloid leukaemia, 3-year cumulative incidence of relapse was 12.1% (95% CI 12.0 to 12.2) with haplo-cord HCT (134 patients) versus 30.3% (95% CI 30.1 to 30.4) with haplo-HCT alone (134 patients; Gray's P = 0.024)."],
    ["38705885-cir-hr", "haploCord", "time-to-recurrence", "haploSec", "In the haplo-cord HCT trial (Zhou and colleagues) among 268 adults with acute myeloid leukaemia (64 total relapses), haplo-cord HCT versus haplo-HCT gave a relapse hazard ratio of 0.56 (95% CI 0.34 to 0.93; Gray's P = 0.024)."],
    ["38705885-cr-mrdpos-os-hr", "haploCord", "overall-survival", "haploSubgroup", "In the post hoc subgroup of the haplo-cord HCT trial (Zhou and colleagues) in complete remission without MRD-response at randomization, haplo-cord HCT versus haplo-HCT gave an overall survival hazard ratio of 0.44 (95% CI 0.21 to 0.94; 3-year OS 82.2% vs 61.1%; log-rank P = 0.029)."],
    ["38705885-cr-mrdpos-pfs-hr", "haploCord", "progression-free-survival", "haploSubgroup", "In the post hoc subgroup of the haplo-cord HCT trial (Zhou and colleagues) in complete remission without MRD-response at randomization, haplo-cord HCT versus haplo-HCT gave a progression-free survival hazard ratio of 0.42 (95% CI 0.22 to 0.79; 3-year PFS 74.2% vs 47.2%; log-rank P = 0.004)."],
    ["38705885-cr-mrdpos-cir-hr", "haploCord", "time-to-recurrence", "haploSubgroup", "In the post hoc subgroup of the haplo-cord HCT trial (Zhou and colleagues) in complete remission without MRD-response at randomization, haplo-cord HCT versus haplo-HCT gave a relapse hazard ratio of 0.36 (95% CI 0.16 to 0.81; 3-year CIR 17.1% vs 35.7%; Gray's P = 0.011)."],
    ["38705885-mrd-resp-m1", "haploCord", "mrd-negativity", "haploMrd", "In the haplo-cord HCT trial (Zhou and colleagues) among patients with advanced disease or without MRD-response at randomization, first-month post-transplant MRD response occurred in 59 of 81 patients (72.8%) with haplo-cord HCT versus 45 of 63 (71.4%) with haplo-HCT (printed P = 0.551)."],
    ["38705885-ae-grade34", "haploCord", "adverse-event", "haploSafety", "In the haplo-cord HCT trial (Zhou and colleagues) for adult acute myeloid leukaemia, grade 3 or 4 non-haematological adverse events within two years occurred in sixty-seven of 133 patients (50.4%) with haplo-cord HCT versus 63 of 134 (47.0%) with haplo-HCT."],
    ["38705885-ae-fatal", "haploCord", "adverse-event", "haploSafety", "In the haplo-cord HCT trial (Zhou and colleagues) for adult acute myeloid leukaemia, fatal adverse events within two years occurred in eleven of 133 patients (8.3%) with haplo-cord HCT versus 20 of 134 (14.9%) with haplo-HCT."],
    ["38705885-ae-infection-g34", "haploCord", "adverse-event", "haploSafety", "In the haplo-cord HCT trial (Zhou and colleagues) for adult acute myeloid leukaemia, grade 3 or 4 infections occurred in 45 of 133 patients (33.8%) with haplo-cord HCT versus 39 of 134 (29.1%) with haplo-HCT."],
    ["38705885-ae-agvhd-g34", "haploCord", "adverse-event", "haploSafety", "In the haplo-cord HCT trial (Zhou and colleagues) for adult acute myeloid leukaemia, grade 3 or 4 acute graft-versus-host disease occurred in 27 of 133 patients (20.3%) with haplo-cord HCT versus 17 of 134 (12.7%) with haplo-HCT."],
    ["38705885-ae-cgvhd-g34", "haploCord", "adverse-event", "haploSafety", "In the haplo-cord HCT trial (Zhou and colleagues) for adult acute myeloid leukaemia, grade 3 or 4 chronic graft-versus-host disease occurred in 16 of 133 patients (12.0%) with haplo-cord HCT versus 22 of 134 (16.4%) with haplo-HCT."],
    ["38705885-ae-general-g12", "haploCord", "adverse-event", "haploSafety", "In the haplo-cord HCT trial (Zhou and colleagues) for adult acute myeloid leukaemia, grade 1 or 2 general disorders and administration site conditions occurred in 64 of 133 patients (48.1%) with haplo-cord HCT versus 24 of 134 (17.9%) with haplo-HCT."],
    ["38705885-ae-hc-2y", "haploCord", "adverse-event", "haploCystitis", "In the haplo-cord HCT trial (Zhou and colleagues) for adult acute myeloid leukaemia, 2-year cumulative incidence of haemorrhagic cystitis was 25.8% (95% CI 25.7 to 26.0) with haplo-cord HCT (133 patients) versus 9.7% (95% CI 9.7 to 9.8) with haplo-HCT (134 patients; Gray's P = 0.011)."],
    ["38705885-ae-hc-hr", "haploCord", "adverse-event", "haploSafety", "In the haplo-cord HCT trial (Zhou and colleagues) for adult acute myeloid leukaemia, haplo-cord HCT (133 patients) versus haplo-HCT (134 patients) gave a haemorrhagic cystitis hazard ratio of 2.27 (95% CI 1.19 to 4.36; Gray's P = 0.011)."],
  ],
});
