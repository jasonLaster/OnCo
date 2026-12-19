import type { ClaimInput, Endpoint, EvidenceLine } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool568-trials-2026-12-19.json";
import {
  definePool,
  descriptiveAnalysis,
  intervalSpansOne,
  type PoolDesign,
  type PoolReading,
  type PoolRow,
  type SliceAdditions,
} from "./ingestion-pool";

// Wave 90 Pool 568 (full-text, compact-spec pilot):
// - PMID 36753281 (PMC9909498, NCT01951469): GAP BRAIN — gefitinib + chemotherapy vs gefitinib in untreated EGFR-mutant NSCLC with brain metastases
// - PMID 36756959 (PMC12721655, NCT02003924): PROSPER post hoc 12-month landmark PSA nadir analysis in nmCRPC
// - PMID 36759720 (PMC10070417, NCT01379989): INOVATYON/ENGOT-ov5 — trabectedin/PLD then platinum vs carboplatin/PLD in recurrent ovarian cancer (TFIp 6-12 mo)
// - PMID 36802320 (PMC9971153, NCT04550949): QL1206 denosumab biosimilar vs reference denosumab in solid-tumour bone metastases

const additions = {
  "metastatic-nsclc": {
    cohorts: [
      { id: "p568-gapbrain-itt", trial: "gap-brain", description: "GAP BRAIN (NCT01951469) intention-to-treat and safety population with untreated EGFR-mutant NSCLC and asymptomatic brain metastases", n: 161 },
      { id: "p568-gapbrain-t790m", trial: "gap-brain", description: "GAP BRAIN patients tested for EGFR T790M mutation at disease progression", n: 77, containedIn: ["p568-gapbrain-itt"] },
      { id: "p568-gapbrain-2l-tki", trial: "gap-brain", description: "GAP BRAIN patients receiving a subsequent third-generation EGFR-TKI as second-line treatment", n: 63, containedIn: ["p568-gapbrain-itt"] },
      { id: "p568-gapbrain-postprog-os", trial: "gap-brain", description: "GAP BRAIN patients grouped by postprogression third-generation EGFR-TKI and brain radiotherapy", containedIn: ["p568-gapbrain-itt"] },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-prostate": {
    cohorts: [
      { id: "p568-prosper-psa", trial: "prosper", description: "PROSPER (NCT02003924) post hoc PSA-evaluable population with non-metastatic castration-resistant prostate cancer", n: 1362 },
      { id: "p568-prosper-enza-psa", trial: "prosper", description: "PROSPER enzalutamide-treated men with post-baseline PSA assessment", n: 905, containedIn: ["p568-prosper-psa"] },
      { id: "p568-prosper-enza-mfs-lm12", trial: "prosper", description: "PROSPER enzalutamide-treated men event-free at the 12-month landmark for metastasis-free survival", n: 498, containedIn: ["p568-prosper-enza-psa"] },
      { id: "p568-prosper-pbo-mfs-lm12", trial: "prosper", description: "PROSPER placebo-treated men event-free at the 12-month landmark for metastasis-free survival", n: 153, containedIn: ["p568-prosper-psa"] },
      { id: "p568-prosper-enza-os-lm12", trial: "prosper", description: "PROSPER enzalutamide-treated men alive at the 12-month landmark for overall survival", n: 827, containedIn: ["p568-prosper-enza-psa"] },
      { id: "p568-prosper-pbo-os-lm12", trial: "prosper", description: "PROSPER placebo-treated men alive at the 12-month landmark for overall survival", n: 395, containedIn: ["p568-prosper-psa"] },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "ovarian-recurrent": {
    cohorts: [
      { id: "p568-inovatyon-itt", trial: "inovatyon", description: "INOVATYON (NCT01379989) intention-to-treat population with recurrent ovarian cancer relapsing 6 to 12 months after last platinum", n: 611 },
      { id: "p568-inovatyon-st", trial: "inovatyon", description: "INOVATYON intention-to-treat patients who received subsequent therapy after study treatment", n: 452, containedIn: ["p568-inovatyon-itt"] },
      { id: "p568-inovatyon-safety", trial: "inovatyon", description: "INOVATYON safety population receiving at least one chemotherapy cycle", n: 598, containedIn: ["p568-inovatyon-itt"] },
      { id: "p568-inovatyon-qol-c30", trial: "inovatyon", description: "INOVATYON patients completing baseline and follow-up EORTC QLQ-C30 questionnaires", n: 326, containedIn: ["p568-inovatyon-safety"] },
      { id: "p568-inovatyon-qol-ov28", trial: "inovatyon", description: "INOVATYON patients completing baseline and follow-up EORTC QLQ-OV28 questionnaires", n: 327, containedIn: ["p568-inovatyon-safety"] },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "cup-treatment": {
    cohorts: [
      { id: "p568-ql1206-fas", trial: "ql1206-bone-metastases", description: "QL1206 phase 3 trial (NCT04550949) full analysis set with solid-tumour bone metastases", n: 717 },
      { id: "p568-ql1206-pps", trial: "ql1206-bone-metastases", description: "QL1206 phase 3 trial per-protocol sensitivity set", n: 646, containedIn: ["p568-ql1206-fas"] },
      { id: "p568-ql1206-safety", trial: "ql1206-bone-metastases", description: "QL1206 phase 3 trial safety set across double-blind, open-label QL1206, and safety follow-up periods", n: 717 },
      { id: "p568-ql1206-ada", trial: "ql1206-bone-metastases", description: "QL1206 phase 3 trial immunogenicity analysis set", n: 697, containedIn: ["p568-ql1206-safety"] },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const gapPop = {
  cancer: "nsclc",
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
  driverAlteration: ["egfr-sensitizing"],
  cnsMetastasisStatus: ["active-untreated"],
} as const satisfies Situation;

const nmcrpcPop = {
  cancer: "prostate",
  prostateDiseaseState: ["nmcrpc"],
} as const satisfies Situation;

const ovPop = {
  cancer: "platinum-sensitive-ovarian-cancer",
} as const satisfies Situation;

const solidBonePop = {
  cancer: "metastatic-cancer",
  disease: ["solid-tumours"],
  performanceStatus: ["0-1", "2"],
} as const satisfies Situation;

const designs = {
  gap: {
    slice: "metastatic-nsclc",
    population: gapPop,
    intervention: ["gefitinib", "pemetrexed", { kind: "strategy", id: "cisplatin-or-nedaplatin" }],
    comparator: ["gefitinib"],
    comparatorKind: "active",
    regimen: "Gefitinib plus pemetrexed and cisplatin or nedaplatin versus gefitinib alone",
  },
  gapSingle: {
    slice: "metastatic-nsclc",
    population: gapPop,
    intervention: ["gefitinib", "pemetrexed", { kind: "strategy", id: "cisplatin-or-nedaplatin" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "Gefitinib plus pemetrexed and cisplatin or nedaplatin",
  },
  gapPostProg: {
    slice: "metastatic-nsclc",
    population: gapPop,
    intervention: [{ kind: "strategy", id: "postprogression-third-generation-egfr-tki-and-brain-radiotherapy" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "Postprogression third-generation EGFR-TKI and brain radiotherapy exposure groups",
  },
  prosperEnzaPsa: {
    slice: "metastatic-prostate",
    population: nmcrpcPop,
    intervention: ["enzalutamide"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Enzalutamide plus androgen deprivation therapy (PSA response cohort)",
  },
  prosperArmsPsa: {
    slice: "metastatic-prostate",
    population: nmcrpcPop,
    intervention: ["enzalutamide"],
    comparator: [],
    comparatorKind: "placebo",
    regimen: "Enzalutamide plus androgen deprivation therapy versus placebo plus androgen deprivation therapy",
  },
  prosperEnzaNadir: {
    slice: "metastatic-prostate",
    population: nmcrpcPop,
    intervention: ["enzalutamide", { kind: "observation", id: "deeper-psa-decline-on-enzalutamide" }],
    comparator: ["enzalutamide", { kind: "observation", id: "psa-decline-below-50-percent-on-enzalutamide" }],
    comparatorKind: "active",
    regimen: "Post hoc 12-month landmark PSA decline subgroups within enzalutamide-treated PROSPER participants",
  },
  prosperPboNadir: {
    slice: "metastatic-prostate",
    population: nmcrpcPop,
    intervention: [{ kind: "observation", id: "deeper-psa-decline-on-placebo" }],
    comparator: [{ kind: "observation", id: "psa-decline-below-50-percent-on-placebo" }],
    comparatorKind: "active",
    regimen: "Post hoc 12-month landmark PSA decline subgroups within placebo-treated PROSPER participants",
  },
  inovatyon: {
    slice: "ovarian-recurrent",
    population: ovPop,
    intervention: ["trabectedin", "pegylated-liposomal-doxorubicin"],
    comparator: ["carboplatin", "pegylated-liposomal-doxorubicin"],
    comparatorKind: "active",
    regimen: "Trabectedin plus pegylated liposomal doxorubicin followed by platinum at relapse versus carboplatin plus pegylated liposomal doxorubicin",
  },
  inovatyonTpOnly: {
    slice: "ovarian-recurrent",
    population: ovPop,
    intervention: ["trabectedin", "pegylated-liposomal-doxorubicin"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Trabectedin plus pegylated liposomal doxorubicin arm receiving subsequent therapy",
  },
  ql1206: {
    slice: "cup-treatment",
    population: solidBonePop,
    intervention: [{ kind: "strategy", id: "ql1206-denosumab-biosimilar" }],
    comparator: ["denosumab"],
    comparatorKind: "active",
    regimen: "QL1206 versus reference denosumab (double-blind initially, then open-label QL1206 in both arms)",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  gapMain:
    "Open-label trial conducted at six centres in China without an independent central radiology review committee, powered on a lenient one-sided significance level; subsequent treatment after progression was not uniform and first-generation gefitinib was the comparator.",
  gapPostProg:
    "Exploratory postprogression analysis formed after randomisation in a small subset; treatment after progression was at physician discretion without random allocation.",
  gapSafety:
    "Open-label trial at six centres in China with modest arm sizes; adverse events were reported by investigators without blinded attribution.",
  prosperPsa:
    "Post hoc analysis of PROSPER excluding men without post-baseline PSA assessments; conventional imaging defined non-metastatic disease, and PSA confirmation on a consecutive visit was not required.",
  prosperLandmark:
    "Post hoc, unstratified exploratory landmark analysis with subgroups formed after treatment began; results show prognostic associations within a single arm rather than randomised treatment effects, and conventional imaging defined non-metastatic disease.",
  prosperPboLandmark:
    "Post hoc, unstratified exploratory landmark analysis in the placebo arm with very small responder numbers and wide intervals; groups were formed after treatment began and show prognostic associations rather than causal treatment effects.",
  inovPrimary:
    "Open-label European trial run largely before routine PARP inhibitor and bevacizumab maintenance, with germline BRCA status unknown in about two-fifths of participants.",
  inovSecondary:
    "INOVATYON missed its primary overall survival endpoint, so secondary and subgroup results are descriptive; the trial was open label and ran largely before routine PARP inhibitor maintenance.",
  inovPriorLines:
    "INOVATYON missed its primary overall survival endpoint. The authors chose these subgroups after seeing the results, and the test for a different effect by number of earlier lines was not significant, so neither subgroup result stands on its own. The trial was open label.",
  inovPfs:
    "INOVATYON missed its primary overall survival endpoint and proportional hazards failed for progression-free survival, making the restricted mean survival time difference more reliable than the single hazard ratio; the trial was open label.",
  inovPostRand:
    "INOVATYON missed its primary overall survival endpoint, and this secondary analysis is restricted to patients who received subsequent therapy after progression, which does not preserve randomisation.",
  inovQol:
    "INOVATYON missed its primary overall survival endpoint; quality of life was measured only at baseline and after treatment or progression in roughly half of participants, risking bias from non-random missing data in an open-label trial.",
  inovSafety:
    "INOVATYON missed its primary overall survival endpoint; safety was evaluated open label without blinded adverse-event attribution.",
  qlSafety:
    "Only the initial bone-turnover marker was tested for equivalence; after the initial double-blind period all participants received open-label QL1206, so full-study safety and immunogenicity reflect open-label switching rather than a pure comparison of the two drugs, in Chinese patients mostly with lung or breast cancer.",
} as const;

type DesignKey = keyof typeof designs;
type LimitKey = keyof typeof limits;

const readings: readonly PoolReading<DesignKey, LimitKey>[] = [
  // ===== 36753281: GAP BRAIN (NCT01951469) =====
  [
    "36753281-ipfs-hr",
    "gap",
    "progression-free-survival",
    "gapMain",
    "In GAP BRAIN (161 adults with untreated EGFR-mutant NSCLC and asymptomatic brain metastases), gefitinib plus pemetrexed-platinum lengthened investigator-assessed intracranial progression-free survival versus gefitinib alone (HR 0.36, 95% CI 0.25 to 0.53, two-sided stratified log-rank P < 0.001).",
  ],
  [
    "36753281-ipfs-median",
    "gap",
    "progression-free-survival",
    "gapMain",
    "In GAP BRAIN, median investigator-assessed intracranial progression-free survival was 15.6 months (95% CI 14.3 to 16.9; n = 80) with gefitinib plus chemotherapy versus 9.1 months (95% CI 8.0 to 10.2; n = 81) with gefitinib alone (P < 0.001).",
  ],
  [
    "36753281-pfs-hr",
    "gap",
    "progression-free-survival",
    "gapMain",
    "In GAP BRAIN (n = 161), gefitinib plus chemotherapy lengthened investigator-assessed overall progression-free survival versus gefitinib alone (HR 0.39, 95% CI 0.27 to 0.58, P < 0.001).",
  ],
  [
    "36753281-pfs-median",
    "gap",
    "progression-free-survival",
    "gapMain",
    "In GAP BRAIN, median investigator-assessed overall progression-free survival was 16.3 months (95% CI 14.4 to 18.2; n = 80) with gefitinib plus chemotherapy versus 9.5 months (95% CI 8.3 to 10.8; n = 81) with gefitinib alone (P < 0.001).",
  ],
  [
    "36753281-os-hr",
    "gap",
    "overall-survival",
    "gapMain",
    "In GAP BRAIN (n = 161), gefitinib plus chemotherapy lengthened overall survival versus gefitinib alone (HR 0.65, 95% CI 0.43 to 0.99, P = 0.04).",
  ],
  [
    "36753281-os-median",
    "gap",
    "overall-survival",
    "gapMain",
    "In GAP BRAIN, median overall survival was 35.0 months (95% CI 28.3 to 41.7; n = 80) with gefitinib plus chemotherapy versus 28.9 months (95% CI 23.2 to 34.5; n = 81) with gefitinib alone (P = 0.04).",
  ],
  [
    "36753281-os-3y",
    "gap",
    "overall-survival",
    "gapMain",
    "In GAP BRAIN, estimated 3-year overall survival was 48.8% (95% CI 37.6% to 59.9%; n = 80) with gefitinib plus chemotherapy versus 24.1% (95% CI 14.9% to 33.9%; n = 81) with gefitinib alone (P = 0.002).",
  ],
  [
    "36753281-iorr",
    "gap",
    "objective-response",
    "gapMain",
    "In GAP BRAIN, investigator-assessed intracranial objective response rate was 85.0% (68 of 80; 95% CI 77.0% to 93.0%) with gefitinib plus chemotherapy versus 63.0% (51 of 81; 95% CI 52.2% to 73.7%) with gefitinib alone (Fisher exact P = 0.002).",
  ],
  [
    "36753281-iorr-or",
    "gap",
    "objective-response",
    "gapMain",
    "In GAP BRAIN (n = 161), the odds ratio for intracranial objective response with gefitinib plus chemotherapy versus gefitinib alone was 3.33 (95% CI 1.56 to 7.14; P = 0.002).",
  ],
  [
    "36753281-icr",
    "gap",
    "complete-response",
    "gapMain",
    "In GAP BRAIN, intracranial complete response occurred in 9 of 80 patients (11.3%) with gefitinib plus chemotherapy and 9 of 81 (11.1%) with gefitinib alone.",
  ],
  [
    "36753281-eorr",
    "gap",
    "objective-response",
    "gapMain",
    "In GAP BRAIN, investigator-assessed extracranial objective response rate was 76.3% (61 of 80) with gefitinib plus chemotherapy versus 58.0% (47 of 81) with gefitinib alone (P = 0.02).",
  ],
  [
    "36753281-eorr-or",
    "gap",
    "objective-response",
    "gapMain",
    "In GAP BRAIN (n = 161), the odds ratio for extracranial objective response with gefitinib plus chemotherapy versus gefitinib alone was 2.32 (95% CI 1.18 to 4.58; P = 0.02).",
  ],
  [
    "36753281-oorr",
    "gap",
    "objective-response",
    "gapMain",
    "In GAP BRAIN, investigator-assessed overall objective response rate was 80.0% (64 of 80; 95% CI 71.0% to 89.0%) with gefitinib plus chemotherapy versus 64.2% (52 of 81; 95% CI 53.5% to 74.9%) with gefitinib alone (Results text P = 0.03; the response table prints P = 0.04).",
  ],
  [
    "36753281-oorr-or",
    "gap",
    "objective-response",
    "gapMain",
    "In GAP BRAIN (n = 161), the odds ratio for overall objective response with gefitinib plus chemotherapy versus gefitinib alone was 2.07 (95% CI 1.02 to 4.17; the response table prints P = 0.04 whereas text prints P = 0.03).",
  ],
  [
    "36753281-ae-any",
    "gap",
    "adverse-event",
    "gapSafety",
    "In GAP BRAIN, any-grade drug-related adverse events occurred in 80 of 80 patients (100.0%) with gefitinib plus chemotherapy versus 75 of 81 (92.6%) with gefitinib alone (P = 0.03).",
  ],
  [
    "36753281-ae-grade3plus",
    "gap",
    "adverse-event",
    "gapSafety",
    "In GAP BRAIN, grade 3 or worse drug-related adverse events occurred in 32 of 80 patients (40.0%) with gefitinib plus chemotherapy versus 17 of 81 (21.0%) with gefitinib alone (P = 0.01).",
  ],
  [
    "36753281-ae-interruption",
    "gap",
    "adverse-event",
    "gapSafety",
    "In GAP BRAIN, drug-related adverse events led to treatment interruption in 10 of 80 patients (12.5%) with gefitinib plus chemotherapy versus 7 of 81 (8.6%) with gefitinib alone (P = 0.45).",
  ],
  [
    "36753281-ae-tki-switch",
    "gap",
    "treatment-discontinuation",
    "gapSafety",
    "In GAP BRAIN, gefitinib was changed to another EGFR-TKI because of drug-related adverse events in 2 of 80 patients (2.5%) with gefitinib plus chemotherapy versus 6 of 81 (7.4%) with gefitinib alone (P = 0.28).",
  ],
  [
    "36753281-ae-chemo-disc",
    "gapSingle",
    "treatment-discontinuation",
    "gapSafety",
    "In GAP BRAIN, chemotherapy was discontinued because of drug-related adverse events in 3 of 80 patients (3.8%) assigned to gefitinib plus chemotherapy.",
  ],
  [
    "36753281-ae-death",
    "gap",
    "adverse-event",
    "gapSafety",
    "In GAP BRAIN, treatment-related death due to adverse events occurred in 1 of 80 patients (1.3%; pneumonitis) with gefitinib plus chemotherapy versus 0 of 81 (0%) with gefitinib alone (P = 0.50).",
  ],
  [
    "36753281-ae-alt-g3",
    "gap",
    "adverse-event",
    "gapSafety",
    "In GAP BRAIN, grade 3 or worse alanine aminotransferase elevation occurred in 9 of 80 patients (11.3%) with gefitinib plus chemotherapy and 12 of 81 (14.8%) with gefitinib alone.",
  ],
  [
    "36753281-subsequent-therapy",
    "gap",
    "treatment-received",
    "gapPostProg",
    "In GAP BRAIN, at least one subsequent therapy after progression was given to 55 of 80 patients (68.8%) in the gefitinib plus chemotherapy arm and 64 of 81 (79.0%) in the gefitinib arm.",
  ],
  [
    "36753281-subseq-3g-tki-pfs",
    "gap",
    "progression-free-survival",
    "gapPostProg",
    "In GAP BRAIN exploratory analysis of patients receiving a second-line third-generation EGFR-TKI, median progression-free survival on the third-generation TKI was 7.7 months (n = 32) after gefitinib plus chemotherapy and 8.5 months (n = 31) after gefitinib alone (P = 0.75).",
  ],
  [
    "36753281-postprog-os-by-tx",
    "gapPostProg",
    "overall-survival",
    "gapPostProg",
    "In GAP BRAIN exploratory postprogression grouping, median overall survival was 35.2 months with both third-generation EGFR-TKIs and brain radiotherapy, 28.8 months with third-generation TKIs only, 22.8 months with brain radiotherapy only, and 16.4 months with neither (P < 0.001).",
  ],

  // ===== 36756959: PROSPER PSA nadir (NCT02003924) =====
  [
    "36756959-psa-decline-ge50",
    "prosperEnzaPsa",
    "psa-response",
    "prosperPsa",
    "In the post hoc PROSPER PSA analysis, 774 of 905 enzalutamide-treated men (86%) with non-metastatic castration-resistant prostate cancer had a PSA decline of at least 50% from baseline prior to a metastasis-free survival event.",
  ],
  [
    "36756959-psa-lt50",
    "prosperArmsPsa",
    "psa-response",
    "prosperPsa",
    "In the post hoc PROSPER PSA analysis, a maximum PSA decline below 50% was observed in 131 of 905 enzalutamide-treated men (14%) and 442 of 457 placebo-treated men (97%).",
  ],
  [
    "36756959-psa-50-to-90",
    "prosperArmsPsa",
    "psa-response",
    "prosperPsa",
    "In the post hoc PROSPER PSA analysis, a maximum PSA decline of 50% to below 90% was observed in 189 of 905 enzalutamide-treated men (21%) and 12 of 457 placebo-treated men (3%).",
  ],
  [
    "36756959-psa-ge90-ge02",
    "prosperArmsPsa",
    "psa-response",
    "prosperPsa",
    "In the post hoc PROSPER PSA analysis, a PSA decline of 90% or more with nadir 0.2 ng/mL or higher was observed in 242 of 905 enzalutamide-treated men (27%) and 2 of 457 placebo-treated men (0%).",
  ],
  [
    "36756959-psa-ge90-lt02",
    "prosperArmsPsa",
    "psa-response",
    "prosperPsa",
    "In the post hoc PROSPER PSA analysis, a PSA decline of 90% or more with nadir below 0.2 ng/mL was observed in 343 of 905 enzalutamide-treated men (38%) and 1 of 457 placebo-treated men (0%).",
  ],
  [
    "36756959-mfs-median-enza-lt50",
    "prosperEnzaNadir",
    "radiographic-progression-free-survival",
    "prosperLandmark",
    "In the post hoc PROSPER 12-month landmark analysis of enzalutamide-treated men, median metastasis-free survival in the PSA decline below 50% reference group was 22.1 months (95% CI 14.8 to not reached; n = 23, 13 events).",
  ],
  [
    "36756959-mfs-median-enza-50-90",
    "prosperEnzaNadir",
    "radiographic-progression-free-survival",
    "prosperLandmark",
    "In the post hoc PROSPER 12-month landmark analysis of enzalutamide-treated men, median metastasis-free survival with PSA decline 50% to below 90% was 34.2 months (95% CI 29.4 to not reached; n = 113, 38 events).",
  ],
  [
    "36756959-mfs-median-enza-90-ge02",
    "prosperEnzaNadir",
    "radiographic-progression-free-survival",
    "prosperLandmark",
    "In the post hoc PROSPER 12-month landmark analysis of enzalutamide-treated men, median metastasis-free survival with PSA decline 90% or more and nadir 0.2 ng/mL or higher was 36.6 months (95% CI 33.4 to not reached; n = 172, 33 events).",
  ],
  [
    "36756959-mfs-median-enza-90-lt02",
    "prosperEnzaNadir",
    "radiographic-progression-free-survival",
    "prosperLandmark",
    "In the post hoc PROSPER 12-month landmark analysis of enzalutamide-treated men, median metastasis-free survival with PSA decline 90% or more and nadir below 0.2 ng/mL was not reached (n = 190, 19 events).",
  ],
  [
    "36756959-mfs-hr-enza-50-90",
    "prosperEnzaNadir",
    "radiographic-progression-free-survival",
    "prosperLandmark",
    "In the post hoc PROSPER 12-month landmark analysis of enzalutamide-treated men, PSA decline 50% to below 90% versus below 50% was associated with a metastasis-free survival hazard ratio of 0.38 (95% CI 0.20 to 0.72, nominal P = 0.003).",
  ],
  [
    "36756959-mfs-hr-enza-90-ge02",
    "prosperEnzaNadir",
    "radiographic-progression-free-survival",
    "prosperLandmark",
    "In the post hoc PROSPER 12-month landmark analysis of enzalutamide-treated men, PSA decline 90% or more with nadir 0.2 ng/mL or higher versus below 50% was associated with a metastasis-free survival hazard ratio of 0.22 (95% CI 0.12 to 0.43, nominal P < 0.001).",
  ],
  [
    "36756959-mfs-hr-enza-90-lt02",
    "prosperEnzaNadir",
    "radiographic-progression-free-survival",
    "prosperLandmark",
    "In the post hoc PROSPER 12-month landmark analysis of enzalutamide-treated men, PSA decline 90% or more with nadir below 0.2 ng/mL versus below 50% was associated with a metastasis-free survival hazard ratio of 0.10 (95% CI 0.05 to 0.21, nominal P < 0.001).",
  ],
  [
    "36756959-mfs-median-pbo-lt50",
    "prosperPboNadir",
    "radiographic-progression-free-survival",
    "prosperPboLandmark",
    "In the post hoc PROSPER 12-month landmark analysis of placebo-treated men, median metastasis-free survival with PSA decline below 50% was 29.4 months (95% CI 22.1 to 33.1; n = 148, 62 events).",
  ],
  [
    "36756959-mfs-median-pbo-50-90",
    "prosperPboNadir",
    "radiographic-progression-free-survival",
    "prosperPboLandmark",
    "In the post hoc PROSPER 12-month landmark analysis of placebo-treated men, median metastasis-free survival with PSA decline 50% to below 90% was not reached (95% CI 18.3 to not reached; n = 5, 1 event).",
  ],
  [
    "36756959-mfs-hr-pbo-50-90",
    "prosperPboNadir",
    "radiographic-progression-free-survival",
    "prosperPboLandmark",
    "In the post hoc PROSPER 12-month landmark analysis of placebo-treated men, PSA decline 50% to below 90% versus below 50% had a metastasis-free survival hazard ratio of 0.36 (95% CI 0.05 to 2.6, crossing no effect).",
  ],
  [
    "36756959-os-median-enza-lt50",
    "prosperEnzaNadir",
    "overall-survival",
    "prosperLandmark",
    "In the post hoc PROSPER twelve-month landmark analysis of enzalutamide-treated men, median overall survival in the PSA decline below 50% reference group was 40.8 months (95% CI 31.7 to 44.9; n = 78, 45 deaths).",
  ],
  [
    "36756959-os-median-enza-50-90",
    "prosperEnzaNadir",
    "overall-survival",
    "prosperLandmark",
    "In the post hoc PROSPER twelve-month landmark analysis of enzalutamide-treated men, median overall survival with PSA decline 50% to below 90% was 54.4 months (95% CI 49.0 to 67.0; n = 196, 79 deaths).",
  ],
  [
    "36756959-os-median-enza-90-ge02",
    "prosperEnzaNadir",
    "overall-survival",
    "prosperLandmark",
    "In the post hoc PROSPER twelve-month landmark analysis of enzalutamide-treated men, median overall survival with PSA decline 90% or more and nadir 0.2 ng/mL or higher was 64.3 months (95% CI 63.4 to not reached; n = 266, 69 deaths).",
  ],
  [
    "36756959-os-median-enza-90-lt02",
    "prosperEnzaNadir",
    "overall-survival",
    "prosperLandmark",
    "In the post hoc PROSPER twelve-month landmark analysis of enzalutamide-treated men, median overall survival with PSA decline 90% or more and nadir below 0.2 ng/mL was not reached (n = 287, 34 deaths).",
  ],
  [
    "36756959-os-hr-enza-50-90",
    "prosperEnzaNadir",
    "overall-survival",
    "prosperLandmark",
    "In the post hoc PROSPER twelve-month landmark analysis of enzalutamide-treated men, PSA decline 50% to below 90% versus below 50% was associated with an overall survival hazard ratio of 0.43 (95% CI 0.30 to 0.62, nominal P < 0.001).",
  ],
  [
    "36756959-os-hr-enza-90-ge02",
    "prosperEnzaNadir",
    "overall-survival",
    "prosperLandmark",
    "In the post hoc PROSPER twelve-month landmark analysis of enzalutamide-treated men, PSA decline 90% or more with nadir 0.2 ng/mL or higher versus below 50% was associated with an overall survival hazard ratio of 0.25 (95% CI 0.17 to 0.37, nominal P < 0.001).",
  ],
  [
    "36756959-os-hr-enza-90-lt02",
    "prosperEnzaNadir",
    "overall-survival",
    "prosperLandmark",
    "In the post hoc PROSPER twelve-month landmark analysis of enzalutamide-treated men, PSA decline 90% or more with nadir below 0.2 ng/mL versus below 50% was associated with an overall survival hazard ratio of 0.11 (95% CI 0.07 to 0.17, nominal P < 0.001).",
  ],
  [
    "36756959-os-median-pbo-lt50",
    "prosperPboNadir",
    "overall-survival",
    "prosperPboLandmark",
    "In the post hoc PROSPER twelve-month landmark analysis of placebo-treated men, median overall survival with PSA decline below 50% was 58.8 months (95% CI 54.7 to not reached; n = 382, 136 deaths).",
  ],
  [
    "36756959-os-median-pbo-50-90",
    "prosperPboNadir",
    "overall-survival",
    "prosperPboLandmark",
    "In the post hoc PROSPER twelve-month landmark analysis of placebo-treated men, median overall survival with PSA decline 50% to below 90% was not reached (95% CI 48.9 to not reached; n = 10, 1 death).",
  ],
  [
    "36756959-os-hr-pbo-50-90",
    "prosperPboNadir",
    "overall-survival",
    "prosperPboLandmark",
    "In the post hoc PROSPER twelve-month landmark analysis of placebo-treated men, PSA decline 50% to below 90% versus below 50% had an overall survival hazard ratio of 0.24 (95% CI 0.03 to 1.75, crossing no effect).",
  ],

  // ===== 36759720: INOVATYON (NCT01379989) =====
  [
    "36759720-os-hr",
    "inovatyon",
    "overall-survival",
    "inovPrimary",
    "In INOVATYON (611 intention-to-treat women with partially platinum-sensitive recurrent ovarian cancer), trabectedin plus pegylated liposomal doxorubicin followed by platinum showed no clear overall survival difference versus carboplatin plus pegylated liposomal doxorubicin (HR 1.13, 95% CI 0.94 to 1.35, P = 0.197; primary endpoint missed).",
  ],
  [
    "36759720-os-median",
    "inovatyon",
    "overall-survival",
    "inovPrimary",
    "In INOVATYON, median overall survival was 21.9 months (95% CI 18.1 to 24.1; n = 307) with trabectedin plus pegylated liposomal doxorubicin versus 21.4 months (95% CI 19.0 to 25.4; n = 304) with carboplatin plus pegylated liposomal doxorubicin (P = 0.197).",
  ],
  [
    "36759720-os-hr-multivariable",
    "inovatyon",
    "overall-survival",
    "inovSecondary",
    "In INOVATYON multivariable Cox analysis (n = 611), the overall survival hazard ratio for trabectedin plus pegylated liposomal doxorubicin versus carboplatin plus pegylated liposomal doxorubicin was 1.12 (95% CI 0.93 to 1.35, P = 0.2277).",
  ],
  [
    "36759720-os-hr-1prior",
    "inovatyon",
    "overall-survival",
    "inovPriorLines",
    "In INOVATYON post hoc subgroup analysis of patients with 1 prior chemotherapy line (n = 425), the overall survival hazard ratio for trabectedin plus pegylated liposomal doxorubicin versus carboplatin plus pegylated liposomal doxorubicin was 1.25 (95% CI 1.01 to 1.55), in favour of carboplatin.",
  ],
  [
    "36759720-os-hr-2prior",
    "inovatyon",
    "overall-survival",
    "inovPriorLines",
    "In INOVATYON post hoc subgroup analysis of patients with 2 prior chemotherapy lines (n = 185), the overall survival hazard ratio for trabectedin plus pegylated liposomal doxorubicin versus carboplatin plus pegylated liposomal doxorubicin was 0.87 (95% CI 0.62 to 1.22, crossing no effect).",
  ],
  [
    "36759720-pfs-hr",
    "inovatyon",
    "progression-free-survival",
    "inovPfs",
    "In INOVATYON (n = 611), the progression-free survival hazard ratio for trabectedin plus pegylated liposomal doxorubicin versus carboplatin plus pegylated liposomal doxorubicin was 1.29 (95% CI 1.09 to 1.53, P = 0.003; non-proportional hazards), so disease progressed sooner with trabectedin.",
  ],
  [
    "36759720-pfs-median",
    "inovatyon",
    "progression-free-survival",
    "inovPfs",
    "In INOVATYON, median progression-free survival was 7.5 months (95% CI 6.2 to 8.2; n = 307) with trabectedin plus pegylated liposomal doxorubicin versus 9.0 months (95% CI 8.6 to 9.6; n = 304) with carboplatin plus pegylated liposomal doxorubicin (P = 0.003).",
  ],
  [
    "36759720-pfs-rmst-diff",
    "inovatyon",
    "progression-free-survival",
    "inovPfs",
    "In INOVATYON (n = 611), the 24-month restricted mean progression-free survival time difference for trabectedin plus pegylated liposomal doxorubicin minus carboplatin plus pegylated liposomal doxorubicin was -1.58 months (95% CI -2.52 to -0.65, P = 0.0009).",
  ],
  [
    "36759720-pfs-st-hr",
    "inovatyon",
    "progression-free-survival",
    "inovPostRand",
    "In INOVATYON among 452 patients who received subsequent therapy (424 events), the hazard ratio for progression-free survival after subsequent therapy for trabectedin plus pegylated liposomal doxorubicin versus carboplatin plus pegylated liposomal doxorubicin was 0.87 (95% CI 0.72 to 1.06, P = 0.161).",
  ],
  [
    "36759720-pfs2-hr",
    "inovatyon",
    "progression-free-survival",
    "inovSecondary",
    "In INOVATYON exploratory PFS2 analysis (n = 611), the hazard ratio for time from randomisation to second progression or death for trabectedin plus pegylated liposomal doxorubicin versus carboplatin plus pegylated liposomal doxorubicin was 1.13 (95% CI 0.96 to 1.34, P = 0.139).",
  ],
  [
    "36759720-discontinued-before-6cycles",
    "inovatyon",
    "treatment-discontinuation",
    "inovSecondary",
    "In INOVATYON, study treatment was discontinued in fewer than 6 cycles in 140 of 307 patients (45.6%) assigned to trabectedin plus pegylated liposomal doxorubicin versus 86 of 304 (28.3%) assigned to carboplatin plus pegylated liposomal doxorubicin.",
  ],
  [
    "36759720-subsequent-therapy",
    "inovatyon",
    "treatment-received",
    "inovSecondary",
    "In INOVATYON, subsequent chemotherapy at progression was given to 227 of 307 patients (73.9%) in the trabectedin plus pegylated liposomal doxorubicin arm and 225 of 304 (74.0%) in the carboplatin plus pegylated liposomal doxorubicin arm.",
  ],
  [
    "36759720-tp-platinum-rechallenge",
    "inovatyonTpOnly",
    "treatment-received",
    "inovSecondary",
    "In INOVATYON, among 227 trabectedin plus pegylated liposomal doxorubicin patients who received subsequent therapy, 198 (87.2%) received platinum rechallenge as specified by the protocol.",
  ],
  [
    "36759720-ae-discontinuation",
    "inovatyon",
    "treatment-discontinuation",
    "inovSafety",
    "In INOVATYON, adverse events led to treatment discontinuation in 38 of 307 intention-to-treat patients (12.4%) with trabectedin plus pegylated liposomal doxorubicin versus 20 of 304 (6.6%) with carboplatin plus pegylated liposomal doxorubicin.",
  ],
  [
    "36759720-ae-any",
    "inovatyon",
    "adverse-event",
    "inovSafety",
    "In INOVATYON safety analysis, any-grade adverse events occurred in 287 of 304 patients (94.4%) with trabectedin plus pegylated liposomal doxorubicin versus 260 of 294 (88.4%) with carboplatin plus pegylated liposomal doxorubicin.",
  ],
  [
    "36759720-ae-grade3plus",
    "inovatyon",
    "adverse-event",
    "inovSafety",
    "In INOVATYON safety analysis, grade 3 or higher adverse events occurred in 239 of 304 patients (78.6%) with trabectedin plus pegylated liposomal doxorubicin versus 140 of 294 (47.6%) with carboplatin plus pegylated liposomal doxorubicin (P < 0.001).",
  ],
  [
    "36759720-ae-drug-related-g35",
    "inovatyon",
    "adverse-event",
    "inovSafety",
    "In INOVATYON safety analysis, grade 3 to 5 drug-related adverse events occurred in 212 of 304 patients (69.7%) with trabectedin plus pegylated liposomal doxorubicin versus 109 of 294 (37.1%) with carboplatin plus pegylated liposomal doxorubicin.",
  ],
  [
    "36759720-ae-sae",
    "inovatyon",
    "adverse-event",
    "inovSafety",
    "In INOVATYON safety analysis, serious adverse events occurred in 130 of 304 patients (42.8%) with trabectedin plus pegylated liposomal doxorubicin versus 66 of 294 (22.4%) with carboplatin plus pegylated liposomal doxorubicin.",
  ],
  [
    "36759720-ae-fatal-sadr",
    "inovatyon",
    "adverse-event",
    "inovSafety",
    "In INOVATYON safety analysis, fatal serious adverse drug reactions occurred in 3 of 304 patients with trabectedin plus pegylated liposomal doxorubicin versus 1 of 294 with carboplatin plus pegylated liposomal doxorubicin.",
  ],
  [
    "36759720-ae-neutropenia-g35",
    "inovatyon",
    "adverse-event",
    "inovSafety",
    "In INOVATYON safety analysis, grade 3 to 5 drug-related neutropenia occurred in 120 of 304 patients (39.5%) with trabectedin plus pegylated liposomal doxorubicin versus 67 of 294 (22.8%) with carboplatin plus pegylated liposomal doxorubicin. The printed P value (below 0.001) tests for a trend across all grades, not for this comparison.",
  ],
  [
    "36759720-ae-febrile-neutropenia-g35",
    "inovatyon",
    "adverse-event",
    "inovSafety",
    "In INOVATYON safety analysis, grade 3 to 5 drug-related febrile neutropenia occurred in 15 of 304 patients (4.9%) with trabectedin plus pegylated liposomal doxorubicin versus 2 of 294 (0.7%) with carboplatin plus pegylated liposomal doxorubicin. The printed P value (0.005) tests for a trend across all grades, not for this comparison.",
  ],
  [
    "36759720-ae-hepatotoxicity-g35",
    "inovatyon",
    "adverse-event",
    "inovSafety",
    "In INOVATYON safety analysis, grade 3 to 5 drug-related hepatotoxicity occurred in 58 of 304 patients (19.1%) with trabectedin plus pegylated liposomal doxorubicin versus 2 of 294 (0.7%) with carboplatin plus pegylated liposomal doxorubicin. The printed P value (below 0.001) tests for a trend across all grades, not for this comparison.",
  ],
  [
    "36759720-ae-thrombocytopenia-g35",
    "inovatyon",
    "adverse-event",
    "inovSafety",
    "In INOVATYON safety analysis, grade 3 to 5 drug-related thrombocytopenia occurred in 24 of 304 patients (7.9%) with trabectedin plus pegylated liposomal doxorubicin versus 32 of 294 (10.9%) with carboplatin plus pegylated liposomal doxorubicin. The printed P value (0.012) tests for a trend across all grades, not for this comparison.",
  ],
  [
    "36759720-ae-nausea-g35",
    "inovatyon",
    "adverse-event",
    "inovSafety",
    "In INOVATYON safety analysis, grade 3 to 5 drug-related nausea occurred in 28 of 304 patients (9.2%) with trabectedin plus pegylated liposomal doxorubicin versus 7 of 294 (2.4%) with carboplatin plus pegylated liposomal doxorubicin. The printed P value (below 0.001) tests for a trend across all grades, not for this comparison.",
  ],
  [
    "36759720-ae-vomiting-g35",
    "inovatyon",
    "adverse-event",
    "inovSafety",
    "In INOVATYON safety analysis, grade 3 to 5 drug-related vomiting occurred in 20 of 304 patients (6.6%) with trabectedin plus pegylated liposomal doxorubicin versus 5 of 294 (1.7%) with carboplatin plus pegylated liposomal doxorubicin. The printed P value (0.001) tests for a trend across all grades, not for this comparison.",
  ],
  [
    "36759720-ae-leukopenia-g35",
    "inovatyon",
    "adverse-event",
    "inovSafety",
    "In INOVATYON safety analysis, grade 3 to 5 drug-related leukopenia occurred in 23 of 304 patients (7.6%) with trabectedin plus pegylated liposomal doxorubicin versus 15 of 294 (5.1%) with carboplatin plus pegylated liposomal doxorubicin. The printed P value (0.267) tests for a trend across all grades, not for this comparison.",
  ],
  [
    "36759720-ae-stomatitis-g35",
    "inovatyon",
    "adverse-event",
    "inovSafety",
    "In INOVATYON safety analysis, grade 3 to 5 drug-related stomatitis occurred in 8 of 304 patients (2.6%) with trabectedin plus pegylated liposomal doxorubicin versus 2 of 294 (0.7%) with carboplatin plus pegylated liposomal doxorubicin. The printed P value (0.025) tests for a trend across all grades, not for this comparison.",
  ],
  [
    "36759720-ae-sepsis-g35",
    "inovatyon",
    "adverse-event",
    "inovSafety",
    "In INOVATYON safety analysis, grade 3 to 5 drug-related sepsis occurred in 2 of 304 patients (0.7%) with trabectedin plus pegylated liposomal doxorubicin versus 1 of 294 (0.3%) with carboplatin plus pegylated liposomal doxorubicin. The printed P value (0.696) tests for a trend across all grades, not for this comparison.",
  ],
  [
    "36759720-qol-global",
    "inovatyon",
    "quality-of-life",
    "inovQol",
    "In INOVATYON EORTC QLQ-C30 assessment (170 trabectedin/PLD vs 156 carboplatin/PLD), the between-arm difference in global health status change was -7.3 points (95% CI -12.4 to -2.2), favouring carboplatin plus pegylated liposomal doxorubicin.",
  ],
  [
    "36759720-qol-fatigue",
    "inovatyon",
    "quality-of-life",
    "inovQol",
    "In INOVATYON EORTC QLQ-C30 assessment (170 vs 156 patients), the between-arm difference in fatigue symptom change was 8.1 points (95% CI 2.8 to 13.4), with worse fatigue on trabectedin plus pegylated liposomal doxorubicin.",
  ],
  [
    "36759720-qol-nausea-vomiting",
    "inovatyon",
    "quality-of-life",
    "inovQol",
    "In INOVATYON EORTC QLQ-C30 assessment (170 vs 156 patients), the between-arm difference in nausea and vomiting symptom change was 7.8 points (95% CI 2.5 to 13.1), with worse symptoms on trabectedin plus pegylated liposomal doxorubicin.",
  ],
  [
    "36759720-qol-appetite-loss",
    "inovatyon",
    "quality-of-life",
    "inovQol",
    "In INOVATYON EORTC QLQ-C30 assessment (170 vs 156 patients), the between-arm difference in appetite loss symptom change was 12.6 points (95% CI 5.9 to 19.3; exceeding the 10-point clinical threshold), with worse appetite loss on trabectedin plus pegylated liposomal doxorubicin.",
  ],
  [
    "36759720-qol-physical",
    "inovatyon",
    "quality-of-life",
    "inovQol",
    "In INOVATYON EORTC QLQ-C30 assessment (170 vs 156 patients), the between-arm difference in physical functioning change was -4.3 points (95% CI -9.0 to 0.4, crossing no difference).",
  ],
  [
    "36759720-qol-role",
    "inovatyon",
    "quality-of-life",
    "inovQol",
    "In INOVATYON EORTC QLQ-C30 assessment (170 vs 156 patients), the between-arm difference in role functioning change was -4.5 points (95% CI -10.8 to 1.8, crossing no difference).",
  ],
  [
    "36759720-qol-ov28-attitude",
    "inovatyon",
    "quality-of-life",
    "inovQol",
    "In INOVATYON EORTC QLQ-OV28 assessment (168 vs 159 patients), the between-arm difference in attitude to disease and treatment change was -8.4 points (95% CI -14.3 to -2.5), favouring carboplatin plus pegylated liposomal doxorubicin.",
  ],
  [
    "36759720-qol-ov28-hormonal",
    "inovatyon",
    "quality-of-life",
    "inovQol",
    "In INOVATYON EORTC QLQ-OV28 assessment (168 vs 159 patients), the between-arm difference in hormonal and menopausal symptom change was 5.4 points (95% CI 0.1 to 10.7), favouring carboplatin plus pegylated liposomal doxorubicin.",
  ],
  [
    "36759720-qol-ov28-chemo-se",
    "inovatyon",
    "quality-of-life",
    "inovQol",
    "In INOVATYON EORTC QLQ-OV28 assessment (168 vs 159 patients), the between-arm difference in other chemotherapy side effects change was 4.0 points (95% CI 0.3 to 7.7), favouring carboplatin plus pegylated liposomal doxorubicin.",
  ],

  // ===== 36802320: QL1206 vs Denosumab (NCT04550949) =====
  // Note: uNTX/uCr, s-BALP, skeletal-related events, and popPK remain unbound at paper level because
  // ENDPOINTS has no exact bone-turnover marker, skeletal-related event, or pharmacokinetics endpoint.
  [
    "36802320-ae-any",
    "ql1206",
    "adverse-event",
    "qlSafety",
    "Over the whole QL1206 phase 3 trial in solid-tumour bone metastases, in which both groups received QL1206 after the double-blind period, any treatment-emergent adverse event occurred in 351 of 356 patients (98.6%) in the QL1206 group and 356 of 361 (98.6%) in the denosumab-then-QL1206 group.",
  ],
  [
    "36802320-ae-tr",
    "ql1206",
    "adverse-event",
    "qlSafety",
    "Over the whole QL1206 phase 3 trial in solid-tumour bone metastases, in which both groups received QL1206 after the double-blind period, treatment-related adverse events occurred in 254 of 356 patients (71.3%) in the QL1206 group and 270 of 361 (74.8%) in the denosumab-then-QL1206 group.",
  ],
  [
    "36802320-ae-g3plus",
    "ql1206",
    "adverse-event",
    "qlSafety",
    "Over the whole QL1206 phase 3 trial in solid-tumour bone metastases, in which both groups received QL1206 after the double-blind period, grade 3 or higher treatment-emergent adverse events occurred in 174 of 356 patients (48.9%) in the QL1206 group and 184 of 361 (51.0%) in the denosumab-then-QL1206 group.",
  ],
  [
    "36802320-ae-tr-g3plus",
    "ql1206",
    "adverse-event",
    "qlSafety",
    "Over the whole QL1206 phase 3 trial in solid-tumour bone metastases, in which both groups received QL1206 after the double-blind period, grade 3 or higher treatment-related adverse events occurred in 33 of 356 patients (9.3%) in the QL1206 group and 41 of 361 (11.4%) in the denosumab-then-QL1206 group.",
  ],
  [
    "36802320-ae-susp",
    "ql1206",
    "adverse-event",
    "qlSafety",
    "Over the whole QL1206 phase 3 trial in solid-tumour bone metastases, in which both groups received QL1206 after the double-blind period, treatment-emergent adverse events led to study drug suspension in 16 of 356 patients (4.5%) in the QL1206 group and 23 of 361 (6.4%) in the denosumab-then-QL1206 group.",
  ],
  [
    "36802320-ae-tr-susp",
    "ql1206",
    "adverse-event",
    "qlSafety",
    "Over the whole QL1206 phase 3 trial in solid-tumour bone metastases, in which both groups received QL1206 after the double-blind period, treatment-related adverse events led to study drug suspension in 8 of 356 patients (2.2%) in the QL1206 group and 7 of 361 (1.9%) in the denosumab-then-QL1206 group.",
  ],
  [
    "36802320-ae-disc",
    "ql1206",
    "treatment-discontinuation",
    "qlSafety",
    "Over the whole QL1206 phase 3 trial in solid-tumour bone metastases, in which both groups received QL1206 after the double-blind period, treatment-emergent adverse events led to study drug discontinuation in 8 of 356 patients (2.2%) in the QL1206 group and 11 of 361 (3.0%) in the denosumab-then-QL1206 group.",
  ],
  [
    "36802320-ae-tr-disc",
    "ql1206",
    "treatment-discontinuation",
    "qlSafety",
    "Over the whole QL1206 phase 3 trial in solid-tumour bone metastases, in which both groups received QL1206 after the double-blind period, treatment-related adverse events led to study drug discontinuation in 4 of 356 patients (1.1%) in the QL1206 group and 3 of 361 (0.8%) in the denosumab-then-QL1206 group.",
  ],
  [
    "36802320-ae-sae",
    "ql1206",
    "adverse-event",
    "qlSafety",
    "Over the whole QL1206 phase 3 trial in solid-tumour bone metastases, in which both groups received QL1206 after the double-blind period, treatment-emergent serious adverse events occurred in 70 of 356 patients (19.7%) in the QL1206 group and 74 of 361 (20.5%) in the denosumab-then-QL1206 group.",
  ],
  [
    "36802320-ae-tr-sae",
    "ql1206",
    "adverse-event",
    "qlSafety",
    "Over the whole QL1206 phase 3 trial in solid-tumour bone metastases, in which both groups received QL1206 after the double-blind period, treatment-related serious adverse events occurred in 1 of 356 patients (0.3%) in the QL1206 group and 3 of 361 (0.8%) in the denosumab-then-QL1206 group.",
  ],
  [
    "36802320-ae-death",
    "ql1206",
    "adverse-event",
    "qlSafety",
    "Over the whole QL1206 phase 3 trial in solid-tumour bone metastases, in which both groups received QL1206 after the double-blind period, treatment-emergent adverse events leading to death occurred in 18 of 356 patients (5.1%) in the QL1206 group and 22 of 361 (6.1%) in the denosumab-then-QL1206 group.",
  ],
  [
    "36802320-ae-tr-death",
    "ql1206",
    "adverse-event",
    "qlSafety",
    "Over the whole QL1206 phase 3 trial in solid-tumour bone metastases, in which both groups received QL1206 after the double-blind period, no treatment-related deaths occurred in either group (0 of 356 with QL1206 and 0 of 361 with denosumab-then-QL1206).",
  ],
  [
    "36802320-ae-hypocalcemia-any",
    "ql1206",
    "adverse-event",
    "qlSafety",
    "Over the whole QL1206 phase 3 trial in solid-tumour bone metastases, in which both groups received QL1206 after the double-blind period, any-grade treatment-emergent hypocalcaemia occurred in 99 of 356 patients (27.8%) in the QL1206 group and 116 of 361 (32.1%) in the denosumab-then-QL1206 group.",
  ],
  [
    "36802320-ae-hypophosphatemia-any",
    "ql1206",
    "adverse-event",
    "qlSafety",
    "Over the whole QL1206 phase 3 trial in solid-tumour bone metastases, in which both groups received QL1206 after the double-blind period, any-grade treatment-emergent hypophosphataemia occurred in 82 of 356 patients (23.0%) in the QL1206 group and 95 of 361 (26.3%) in the denosumab-then-QL1206 group.",
  ],
  [
    "36802320-ae-neutropenia-g3",
    "ql1206",
    "adverse-event",
    "qlSafety",
    "Over the whole QL1206 phase 3 trial in solid-tumour bone metastases, in which both groups received QL1206 after the double-blind period, grade 3 or higher neutrophil count decrease occurred in 55 of 356 patients (15.4%) in the QL1206 group and 54 of 361 (15.0%) in the denosumab-then-QL1206 group.",
  ],
  [
    "36802320-ae-wbc-g3",
    "ql1206",
    "adverse-event",
    "qlSafety",
    "Over the whole QL1206 phase 3 trial in solid-tumour bone metastases, in which both groups received QL1206 after the double-blind period, grade 3 or higher white blood cell count decrease occurred in 27 of 356 patients (7.6%) in the QL1206 group and 33 of 361 (9.1%) in the denosumab-then-QL1206 group.",
  ],
  [
    "36802320-ae-anemia-g3",
    "ql1206",
    "adverse-event",
    "qlSafety",
    "Over the whole QL1206 phase 3 trial in solid-tumour bone metastases, in which both groups received QL1206 after the double-blind period, grade 3 or higher anaemia occurred in 24 of 356 patients (6.7%) in the QL1206 group and 25 of 361 (6.9%) in the denosumab-then-QL1206 group.",
  ],
  [
    "36802320-ae-hypophosphatemia-g3",
    "ql1206",
    "adverse-event",
    "qlSafety",
    "Over the whole QL1206 phase 3 trial in solid-tumour bone metastases, in which both groups received QL1206 after the double-blind period, grade 3 or higher hypophosphataemia occurred in 20 of 356 patients (5.6%) in the QL1206 group and 26 of 361 (7.2%) in the denosumab-then-QL1206 group.",
  ],
  [
    "36802320-ae-platelet-g3",
    "ql1206",
    "adverse-event",
    "qlSafety",
    "Over the whole QL1206 phase 3 trial in solid-tumour bone metastases, in which both groups received QL1206 after the double-blind period, grade 3 or higher platelet count decrease occurred in 16 of 356 patients (4.5%) in the QL1206 group and 20 of 361 (5.5%) in the denosumab-then-QL1206 group.",
  ],
  [
    "36802320-ada-w53",
    "ql1206",
    "adverse-event",
    "qlSafety",
    "In the QL1206 phase 3 trial immunogenicity set at Week 53, by when both groups had received QL1206, anti-drug antibodies were detected in 15 of 345 patients (4.3%) in the QL1206 group and 18 of 352 (5.1%) in the denosumab-then-QL1206 group.",
  ],
  [
    "36802320-nab-w53",
    "ql1206",
    "adverse-event",
    "qlSafety",
    "In the QL1206 phase 3 trial immunogenicity set at Week 53, by when both groups had received QL1206, neutralising antibodies were detected in 3 of 345 patients (0.9%) in the QL1206 group and 3 of 352 (0.9%) in the denosumab-then-QL1206 group.",
  ],
];

const isSingleArm = (r: PoolRow, design: PoolDesign) =>
  r.groupBasis === "single-group" || design.comparatorKind === "none";

const kindRule = (r: PoolRow, { design }: { design: PoolDesign; endpoint: Endpoint }): ClaimInput["kind"] => {
  if (r.endpointType === "safety") return "safety";
  if (isSingleArm(r, design) || r.groupBasis === "received-treatment") return "rate";
  if (r.groupBasis === "observed-outcome") return "prognosis";
  if (descriptiveAnalysis(r)) return "rate";
  if (r.id.startsWith("36759720-") && r.id !== "36759720-os-hr" && r.id !== "36759720-os-median") return "rate";
  return "effect";
};

const inferenceRule = (r: PoolRow, { design }: { design: PoolDesign }): EvidenceLine["inference"] => {
  if (r.endpointType === "safety") return "rate-description";
  if (r.groupBasis === "observed-outcome") return "prognostic-association";
  if (r.groupBasis === "received-treatment") return "observational-comparison";
  if (isSingleArm(r, design)) return "single-arm";
  if (r.subgroup) return r.subgroup.formedAt === "after-randomization" ? "observational-comparison" : "randomized-subgroup";
  return "randomized-comparison";
};

export const pool568 = definePool({
  pool: 568,
  results: batch,
  additions,
  designs,
  limits,
  readings,
  rules: {
    applicability(r, c) {
      const notes: Record<string, string> = {};
      if (r.subgroup && !r.subgroup.prespecified && r.subgroup.formedAt !== "after-randomization") notes.subgroup = c.limit;
      if (r.analysis === "exploratory" || r.analysis === "post-hoc") notes.analysis = c.limit;
      if (intervalSpansOne(r)) notes.imprecise = c.limit;
      return notes;
    },
    kind: kindRule,
    inference: inferenceRule,
    uncontrolled: {
      when: (r, { design }) => isSingleArm(r, design),
      note: "No concurrent control arm.",
    },
  },
});
