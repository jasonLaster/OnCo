import batch from "../paper-results-fulltext-pool674-trials-2026-12-20.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";
import type { Situation } from "@/lib/reasoning/situation";

const sqNsclc: Situation = {
  cancer: "nsclc",
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-first-line"],
  nsclcHistology: ["squamous"],
};

const quazarRemission: Situation = {
  cancer: "aml",
  amlSetting: ["first-remission"],
  amlTransplantCandidate: ["not-candidate"],
};

const m7Premeno: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
  menopausalStatus: ["premenopausal"],
};

const m7Pik3caMut: Situation = { ...m7Premeno, pi3kAktPten: ["pik3ca-mutated"] };
const m7Pik3caWt: Situation = { ...m7Premeno, pi3kAktPten: ["unaltered"] };

const alcanzaAll: Situation = {
  cancer: "cutaneous-t-cell-lymphoma",
  performanceStatus: ["0-1", "2"],
  tclSetting: ["ctcl-after-radiation-only", "ctcl-after-one-systemic", "ctcl-after-multiple-systemic"],
  tclCd30: ["positive"],
  tclAge: ["18-60", "61-67", "68-80", "over-80"],
};

const alcanzaMf: Situation = {
  ...alcanzaAll,
  cancer: "mycosis-fungoides",
  tclSetting: ["ctcl-after-one-systemic", "ctcl-after-multiple-systemic"],
};

const alcanzaCalcl: Situation = {
  ...alcanzaAll,
  cancer: "primary-cutaneous-anaplastic-large-cell-lymphoma",
};

const pcChoice = { kind: "strategy", id: "methotrexate-or-bexarotene" } as const;
const endocrine = { kind: "strategy", id: "endocrine-therapy" } as const;

const designs = {
  veliparib: {
    slice: "metastatic-nsclc",
    population: sqNsclc,
    intervention: ["veliparib", "carboplatin", "paclitaxel"],
    comparator: ["carboplatin", "paclitaxel"],
    comparatorKind: "placebo",
  },
  quazar: {
    slice: "aml-mds-treatment",
    population: quazarRemission,
    intervention: ["azacitidine"],
    comparator: [],
    comparatorKind: "placebo",
    regimen: "oral-azacitidine-maintenance",
  },
  m7: {
    slice: "metastatic-hrpos",
    population: m7Premeno,
    intervention: ["ribociclib", endocrine],
    comparator: [endocrine],
    comparatorKind: "placebo",
  },
  m7Pik3caMut: {
    slice: "metastatic-hrpos",
    population: m7Pik3caMut,
    intervention: ["ribociclib", endocrine],
    comparator: [endocrine],
    comparatorKind: "placebo",
  },
  m7Pik3caWt: {
    slice: "metastatic-hrpos",
    population: m7Pik3caWt,
    intervention: ["ribociclib", endocrine],
    comparator: [endocrine],
    comparatorKind: "placebo",
  },
  alcanza: {
    slice: "t-cell-lymphoma",
    population: alcanzaAll,
    intervention: ["brentuximab-vedotin"],
    comparator: [pcChoice],
    comparatorKind: "active",
  },
  alcanzaMf: {
    slice: "t-cell-lymphoma",
    population: alcanzaMf,
    intervention: ["brentuximab-vedotin"],
    comparator: [pcChoice],
    comparatorKind: "active",
  },
  alcanzaCalcl: {
    slice: "t-cell-lymphoma",
    population: alcanzaCalcl,
    intervention: ["brentuximab-vedotin"],
    comparator: [pcChoice],
    comparatorKind: "active",
  },
  alcanzaSingleBv: {
    slice: "t-cell-lymphoma",
    population: alcanzaAll,
    intervention: ["brentuximab-vedotin"],
    comparator: [],
    comparatorKind: "none",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "metastatic-nsclc": {
    bindings: [],
    claims: [],
    defeaters: [],
    cohorts: [
      { id: "p674-veliparib-itt", description: "NCT02106546 intention-to-treat population with untreated advanced squamous NSCLC", n: 970 },
      { id: "p674-veliparib-smokers", description: "NCT02106546 primary endpoint population of current smokers", containedIn: "p674-veliparib-itt" },
      { id: "p674-veliparib-safety", description: "NCT02106546 safety population receiving at least one dose of veliparib or placebo", n: 967, containedIn: "p674-veliparib-itt" },
      { id: "p674-veliparib-lp52-eval", description: "NCT02106546 patients with LP52 biomarker-evaluable archival tumour tissue", n: 360, containedIn: "p674-veliparib-itt" },
      { id: "p674-veliparib-lp52-pos", description: "NCT02106546 LP52-positive biomarker subgroup", n: 202, containedIn: "p674-veliparib-lp52-eval" },
      { id: "p674-veliparib-lp52-neg", description: "NCT02106546 LP52-negative biomarker subgroup", n: 158, containedIn: "p674-veliparib-lp52-eval" },
    ],
  },
  "aml-mds-treatment": {
    bindings: [],
    claims: [],
    defeaters: [],
    cohorts: [
      { id: "p674-quazar-safety", trial: "quazar-aml-001", description: "QUAZAR AML-001 safety-evaluable population receiving at least one dose of oral azacitidine or placebo", n: 469, containedIn: "aml-quazar" },
    ],
  },
  "metastatic-hrpos": {
    bindings: [],
    claims: [],
    defeaters: [],
    cohorts: [
      { id: "p674-m7-ctdna-seq", trial: "monaleesa-7", description: "MONALEESA-7 patients with baseline ctDNA successfully sequenced", n: 565, containedIn: "p625-m7-os" },
      { id: "p674-m7-ctdna-biomarker", trial: "monaleesa-7", description: "MONALEESA-7 baseline ctDNA biomarker population with at least one detected alteration", n: 489, containedIn: "p674-m7-ctdna-seq" },
      { id: "p674-m7-pik3ca-alt", trial: "monaleesa-7", description: "MONALEESA-7 baseline ctDNA altered PIK3CA subgroup", n: 139, containedIn: "p674-m7-ctdna-biomarker" },
      { id: "p674-m7-ccnd1-alt", trial: "monaleesa-7", description: "MONALEESA-7 baseline ctDNA altered CCND1 subgroup", n: 48, containedIn: "p674-m7-ctdna-biomarker" },
      { id: "p674-m7-gata3-alt", trial: "monaleesa-7", description: "MONALEESA-7 baseline ctDNA altered GATA3 subgroup", n: 41, containedIn: "p674-m7-ctdna-biomarker" },
      { id: "p674-m7-myc-alt", trial: "monaleesa-7", description: "MONALEESA-7 baseline ctDNA altered MYC subgroup", n: 39, containedIn: "p674-m7-ctdna-biomarker" },
      { id: "p674-m7-chr8p-alt", trial: "monaleesa-7", description: "MONALEESA-7 baseline ctDNA altered Chr8p11.23 subgroup", n: 60, containedIn: "p674-m7-ctdna-biomarker" },
    ],
  },
  "t-cell-lymphoma": {
    bindings: [],
    claims: [],
    defeaters: [],
    cohorts: [
      { id: "p674-alcanza-mf", trial: "alcanza", description: "ALCANZA intention-to-treat mycosis fungoides subgroup", n: 97, containedIn: "tcl-alcanza" },
      { id: "p674-alcanza-calcl", trial: "alcanza", description: "ALCANZA intention-to-treat primary cutaneous anaplastic large-cell lymphoma subgroup", n: 31, containedIn: "tcl-alcanza" },
      { id: "p674-alcanza-pn-bv", trial: "alcanza", description: "ALCANZA brentuximab vedotin-treated patients who experienced peripheral neuropathy", n: 44, containedIn: "tcl-alcanza-safety" },
    ],
  },
} as const satisfies SliceAdditions;

const limits = {
  velPrimary: "The primary endpoint analysis in current smokers showed a confidence interval crossing no effect; per-arm sample sizes for current smokers were not printed in the machine-readable text.",
  velMissedItt: "The trial missed its primary endpoint of overall survival in current smokers, so intention-to-treat analyses on the final locked database were descriptive without multiplicity control.",
  velLp52: "The trial missed its primary endpoint of overall survival in current smokers. LP52 biomarker analyses were exploratory in the biomarker-evaluable subset without multiplicity adjustment.",
  velSafety: "These descriptive safety figures cover patients who received at least one dose of veliparib or placebo; per-arm safety denominators were not printed in the machine-readable text.",
  quazarSafety: "Median treatment exposure was longer with oral azacitidine than with placebo, so unadjusted adverse event proportions reflect longer follow-up on active maintenance.",
  m7Biomarker: "This exploratory baseline ctDNA analysis included only patients with at least one detected alteration and had no multiplicity adjustment.",
  alcanzaFinal: "ALCANZA was an open-label trial. Following adjudication after the primary cutoff, one brentuximab vedotin patient was reclassified as not achieving ORR4.",
  alcanzaOs: "Overall survival was not a prespecified endpoint in ALCANZA, the confidence interval crosses no effect, and most physician's choice patients subsequently received brentuximab vedotin.",
  alcanzaSub: "Disease-subtype subgroup analyses in ALCANZA were descriptive without multiplicity adjustment.",
  alcanzaSafety: "These safety figures describe the treated ALCANZA safety population in an open-label trial.",
  alcanzaPnPost: "Peripheral neuropathy resolution was evaluated in the post-randomisation subset of brentuximab vedotin-treated patients who developed neuropathy.",
} as const;

export const pool674 = definePool({
  pool: 674,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    kind: (r) => (r.endpointType === "safety" ? "safety" : "rate"),
    inference: (r) => {
      if (r.groupBasis === "single-group") return "rate-description";
      if (r.endpointType === "safety") return "rate-description";
      if (r.subgroup) return "randomized-subgroup";
      return "randomized-comparison";
    },
    applicability: (r) => {
      const notes: Record<string, string> = {};
      if ("subgroup" in r && r.subgroup) {
        notes.subgroup = "Subgroup analysis without multiplicity control.";
      }
      if ("analysis" in r && r.analysis === "exploratory") {
        notes.analysis = "Exploratory analysis without prespecified alpha control.";
      }
      return notes;
    },
    uncontrolled: {
      when: (r) => r.groupBasis === "single-group",
      note: "This figure describes a single treatment group without a concurrent control comparison.",
    },
  },
  readings: [
    // 34436928: Veliparib + carboplatin/paclitaxel in first-line squamous NSCLC
    [
      "34436928-os-smokers-hr",
      "veliparib",
      "overall-survival",
      "velPrimary",
      "In Ramalingam and colleagues' phase 3 trial of first-line advanced squamous non-small-cell lung cancer, adding veliparib to carboplatin and paclitaxel did not significantly improve overall survival in current smokers (400 events; hazard ratio 0.905, 95% confidence interval 0.744 to 1.101; P = 0.266).",
    ],
    [
      "34436928-os-smokers-median",
      "veliparib",
      "overall-survival",
      "velPrimary",
      "In Ramalingam and colleagues' phase 3 trial of first-line advanced squamous non-small-cell lung cancer, median overall survival in current smokers was 11.9 months with veliparib plus carboplatin and paclitaxel versus 11.1 months with placebo plus carboplatin and paclitaxel (400 events).",
    ],
    [
      "34436928-os-itt-hr",
      "veliparib",
      "overall-survival",
      "velMissedItt",
      "In Ramalingam and colleagues' phase 3 trial of first-line advanced squamous non-small-cell lung cancer (n = 970), the descriptive intention-to-treat overall survival hazard ratio for veliparib versus placebo with carboplatin and paclitaxel was 0.853 (95% confidence interval 0.747 to 0.974; nominal P = 0.032).",
    ],
    [
      "34436928-os-itt-median",
      "veliparib",
      "overall-survival",
      "velMissedItt",
      "In Ramalingam and colleagues' phase 3 trial of first-line advanced squamous non-small-cell lung cancer, descriptive intention-to-treat median overall survival was 12.2 months with veliparib (n = 486) versus 11.2 months with placebo (n = 484) alongside carboplatin and paclitaxel.",
    ],
    [
      "34436928-pfs-itt-hr",
      "veliparib",
      "progression-free-survival",
      "velMissedItt",
      "In Ramalingam and colleagues' phase 3 trial of first-line advanced squamous non-small-cell lung cancer (n = 970), the intention-to-treat progression-free survival hazard ratio for veliparib versus placebo with carboplatin and paclitaxel was 0.897 (95% confidence interval 0.779 to 1.032; nominal P = 0.107).",
    ],
    [
      "34436928-pfs-itt-median",
      "veliparib",
      "progression-free-survival",
      "velMissedItt",
      "In Ramalingam and colleagues' phase 3 trial of first-line advanced squamous non-small-cell lung cancer, intention-to-treat median progression-free survival was 5.6 months with veliparib (n = 486) and 5.6 months with placebo (n = 484) alongside carboplatin and paclitaxel.",
    ],
    [
      "34436928-orr-itt",
      "veliparib",
      "objective-response",
      "velMissedItt",
      "In Ramalingam and colleagues' phase 3 trial of first-line advanced squamous non-small-cell lung cancer, confirmed objective response occurred in 37% (180 of 486) with veliparib and 37% (180 of 484) with placebo alongside carboplatin and paclitaxel.",
    ],
    [
      "34436928-os-lp52-pos-hr",
      "veliparib",
      "overall-survival",
      "velLp52",
      "In Ramalingam and colleagues' phase 3 squamous non-small-cell lung cancer trial, the exploratory overall survival hazard ratio for veliparib versus placebo with carboplatin and paclitaxel in the LP52-positive subgroup (n = 202) was 0.66 (95% confidence interval 0.49 to 0.89).",
    ],
    [
      "34436928-os-lp52-pos-median",
      "veliparib",
      "overall-survival",
      "velLp52",
      "In Ramalingam and colleagues' phase 3 squamous non-small-cell lung cancer trial, exploratory median overall survival in the LP52-positive subgroup was 14.0 months with veliparib (n = 94) versus 9.6 months with placebo (n = 108) alongside carboplatin and paclitaxel.",
    ],
    [
      "34436928-os-lp52-neg-hr",
      "veliparib",
      "overall-survival",
      "velLp52",
      "In Ramalingam and colleagues' phase 3 squamous non-small-cell lung cancer trial, the exploratory overall survival hazard ratio for veliparib versus placebo with carboplatin and paclitaxel in the LP52-negative subgroup (n = 158) was 1.33 (95% confidence interval 0.95 to 1.86).",
    ],
    [
      "34436928-os-lp52-neg-median",
      "veliparib",
      "overall-survival",
      "velLp52",
      "In Ramalingam and colleagues' phase 3 squamous non-small-cell lung cancer trial, exploratory median overall survival in the LP52-negative subgroup was 11.0 months with veliparib (n = 85) versus 14.4 months with placebo (n = 73) alongside carboplatin and paclitaxel.",
    ],
    [
      "34436928-pfs-lp52-pos-hr",
      "veliparib",
      "progression-free-survival",
      "velLp52",
      "In Ramalingam and colleagues' phase 3 squamous non-small-cell lung cancer trial, the exploratory progression-free survival hazard ratio for veliparib versus placebo with carboplatin and paclitaxel in the LP52-positive subgroup (n = 202) was 0.79 (95% confidence interval 0.57 to 1.08).",
    ],
    [
      "34436928-pfs-lp52-neg-hr",
      "veliparib",
      "progression-free-survival",
      "velLp52",
      "In Ramalingam and colleagues' phase 3 squamous non-small-cell lung cancer trial, the exploratory progression-free survival hazard ratio for veliparib versus placebo with carboplatin and paclitaxel in the LP52-negative subgroup (n = 158) was 1.38 (95% confidence interval 0.97 to 1.98).",
    ],
    [
      "34436928-ae-grade3plus",
      "veliparib",
      "adverse-event",
      "velSafety",
      "In Ramalingam and colleagues' phase 3 trial of first-line advanced squamous non-small-cell lung cancer (n = 967 safety population), grade 3 or higher adverse events occurred in 60% of patients on veliparib plus carboplatin and paclitaxel versus 58% on placebo plus carboplatin and paclitaxel.",
    ],
    [
      "34436928-ae-discontinuation",
      "veliparib",
      "treatment-discontinuation",
      "velSafety",
      "In Ramalingam and colleagues' phase 3 trial of first-line advanced squamous non-small-cell lung cancer (n = 967 safety population), adverse events led to discontinuation of veliparib or placebo in 21% versus 23% of patients.",
    ],
    [
      "34436928-ae-serious",
      "veliparib",
      "adverse-event",
      "velSafety",
      "In Ramalingam and colleagues' phase 3 trial of first-line advanced squamous non-small-cell lung cancer, serious adverse events occurred in 32.0% of patients on veliparib plus carboplatin and paclitaxel versus 34.0% on placebo plus carboplatin and paclitaxel.",
    ],
    [
      "34436928-ae-deaths",
      "veliparib",
      "adverse-event",
      "velSafety",
      "In Ramalingam and colleagues' phase 3 trial of first-line advanced squamous non-small-cell lung cancer, adverse-event-related deaths occurred in 38 patients (7.8%) on veliparib plus carboplatin and paclitaxel versus 44 patients (9.1%) on placebo plus carboplatin and paclitaxel.",
    ],

    // 34454540: QUAZAR AML-001 safety management
    [
      "34454540-ae-grade34-any",
      "quazar",
      "adverse-event",
      "quazarSafety",
      "In QUAZAR AML-001 for acute myeloid leukaemia in first remission, grade 3 or 4 adverse events occurred in 72% (169 of 236) of patients receiving oral azacitidine maintenance versus 63% (147 of 233) receiving placebo.",
    ],
    [
      "34454540-ae-discontinuation",
      "quazar",
      "treatment-discontinuation",
      "quazarSafety",
      "In QUAZAR AML-001 for acute myeloid leukaemia in first remission, adverse events led to permanent treatment discontinuation in 13% (31 of 236) of patients on oral azacitidine versus 4% (10 of 233) on placebo.",
    ],
    [
      "34454540-ae-interruption",
      "quazar",
      "adverse-event",
      "quazarSafety",
      "In QUAZAR AML-001 for acute myeloid leukaemia in first remission, adverse events led to temporary dosing interruptions in 43% of patients on oral azacitidine versus 17% on placebo.",
    ],
    [
      "34454540-ae-dose-reduction",
      "quazar",
      "adverse-event",
      "quazarSafety",
      "In QUAZAR AML-001 for acute myeloid leukaemia in first remission, adverse events required dose reductions in 16% of patients on oral azacitidine versus 3% on placebo.",
    ],
    [
      "34454540-ae-gi-any",
      "quazar",
      "adverse-event",
      "quazarSafety",
      "In QUAZAR AML-001 for acute myeloid leukaemia in first remission, any-grade gastrointestinal adverse events occurred in 91% of patients on oral azacitidine versus 62% on placebo.",
    ],
    [
      "34454540-ae-nausea-g34",
      "quazar",
      "adverse-event",
      "quazarSafety",
      "In QUAZAR AML-001 for acute myeloid leukaemia in first remission, grade 3 or 4 nausea occurred in 6 of 236 patients on oral azacitidine versus 1 of 233 on placebo.",
    ],
    [
      "34454540-ae-vomiting-g34",
      "quazar",
      "adverse-event",
      "quazarSafety",
      "In QUAZAR AML-001 for acute myeloid leukaemia in first remission, grade 3 or 4 vomiting occurred in 3% (7 of 236) of patients on oral azacitidine versus 0% (0 of 233) on placebo.",
    ],
    [
      "34454540-ae-diarrhea-g34",
      "quazar",
      "adverse-event",
      "quazarSafety",
      "In QUAZAR AML-001 for acute myeloid leukaemia in first remission, grade 3 or 4 diarrhoea occurred in 5% (12 of 236) of patients on oral azacitidine versus 1% (3 of 233) on placebo.",
    ],
    [
      "34454540-ae-hematologic-any",
      "quazar",
      "adverse-event",
      "quazarSafety",
      "In QUAZAR AML-001 for acute myeloid leukaemia in first remission, any-grade hematologic adverse events occurred in 66% (155 of 236) of patients on oral azacitidine versus 47% (110 of 233) on placebo.",
    ],
    [
      "34454540-ae-neutropenia-g34",
      "quazar",
      "adverse-event",
      "quazarSafety",
      "In QUAZAR AML-001 for acute myeloid leukaemia in first remission, grade 3 or 4 neutropenia occurred in 41% (97 of 236) of patients on oral azacitidine versus 24% (55 of 233) on placebo.",
    ],
    [
      "34454540-ae-febrile-neutropenia",
      "quazar",
      "adverse-event",
      "quazarSafety",
      "In QUAZAR AML-001 for acute myeloid leukaemia in first remission, febrile neutropenia occurred in 12% of patients on oral azacitidine versus 8% on placebo.",
    ],
    [
      "34454540-ae-thrombocytopenia-g34",
      "quazar",
      "adverse-event",
      "quazarSafety",
      "In QUAZAR AML-001 for acute myeloid leukaemia in first remission, grade 3 or 4 thrombocytopenia occurred in 22% (53 of 236) of patients on oral azacitidine versus 21% (50 of 233) on placebo.",
    ],
    [
      "34454540-ae-anemia-g34",
      "quazar",
      "adverse-event",
      "quazarSafety",
      "In QUAZAR AML-001 for acute myeloid leukaemia in first remission, grade 3 or 4 anaemia occurred in 14% (33 of 236) of patients on oral azacitidine versus 13% (30 of 233) on placebo.",
    ],
    [
      "34454540-ae-infections-serious",
      "quazar",
      "adverse-event",
      "quazarSafety",
      "In QUAZAR AML-001 for acute myeloid leukaemia in first remission, serious infections occurred in 17% of patients on oral azacitidine versus 8% on placebo.",
    ],
    [
      "34454540-ae-hospitalization",
      "quazar",
      "adverse-event",
      "quazarSafety",
      "In QUAZAR AML-001 for acute myeloid leukaemia in first remission, hospitalisation for any cause occurred in 46% of patients on oral azacitidine versus 51% on placebo.",
    ],

    // 34504990: MONALEESA-7 baseline ctDNA biomarker analysis
    [
      "34504990-pfs-pik3ca-wt-hr",
      "m7Pik3caWt",
      "progression-free-survival",
      "m7Biomarker",
      "In the MONALEESA-7 baseline ctDNA biomarker analysis of premenopausal HR-positive, HER2-negative advanced breast cancer, the progression-free survival hazard ratio for ribociclib versus placebo with endocrine therapy in wild-type PIK3CA was 0.45 (95% confidence interval 0.33 to 0.62).",
    ],
    [
      "34504990-pfs-pik3ca-alt-hr",
      "m7Pik3caMut",
      "progression-free-survival",
      "m7Biomarker",
      "In the MONALEESA-7 baseline ctDNA biomarker analysis of premenopausal HR-positive, HER2-negative advanced breast cancer, the progression-free survival hazard ratio for ribociclib versus placebo with endocrine therapy in altered PIK3CA (n = 139) was 0.57 (95% confidence interval 0.36 to 0.90).",
    ],
    [
      "34504990-pfs-pik3ca-alt-median",
      "m7Pik3caMut",
      "progression-free-survival",
      "m7Biomarker",
      "In the MONALEESA-7 baseline ctDNA biomarker analysis of premenopausal HR-positive, HER2-negative advanced breast cancer with altered PIK3CA (n = 139), median progression-free survival was 14.8 months (95% confidence interval 11.0 to 19.4) with ribociclib versus 12.9 months (95% confidence interval 7.4 to 15.0) with placebo alongside endocrine therapy.",
    ],
    [
      "34504990-pfs-ccnd1-alt-hr",
      "m7",
      "progression-free-survival",
      "m7Biomarker",
      "In the MONALEESA-7 baseline ctDNA biomarker analysis of premenopausal HR-positive, HER2-negative advanced breast cancer, the progression-free survival hazard ratio for ribociclib versus placebo with endocrine therapy in altered CCND1 (n = 48) was 0.21 (95% confidence interval 0.08 to 0.54).",
    ],
    [
      "34504990-pfs-ccnd1-wt-hr",
      "m7",
      "progression-free-survival",
      "m7Biomarker",
      "In the MONALEESA-7 baseline ctDNA biomarker analysis of premenopausal HR-positive, HER2-negative advanced breast cancer, the progression-free survival hazard ratio for ribociclib versus placebo with endocrine therapy in wild-type CCND1 was 0.52 (95% confidence interval 0.39 to 0.68).",
    ],
    [
      "34504990-pfs-tp53-wt-hr",
      "m7",
      "progression-free-survival",
      "m7Biomarker",
      "In the MONALEESA-7 baseline ctDNA biomarker analysis of premenopausal HR-positive, HER2-negative advanced breast cancer, the progression-free survival hazard ratio for ribociclib versus placebo with endocrine therapy in wild-type TP53 was 0.48 (95% confidence interval 0.36 to 0.65).",
    ],
    [
      "34504990-pfs-tp53-alt-hr",
      "m7",
      "progression-free-survival",
      "m7Biomarker",
      "In the MONALEESA-7 baseline ctDNA biomarker analysis of premenopausal HR-positive, HER2-negative advanced breast cancer, the progression-free survival hazard ratio for ribociclib versus placebo with endocrine therapy in altered TP53 was 0.47 (95% confidence interval 0.27 to 0.82).",
    ],
    [
      "34504990-pfs-gata3-wt-hr",
      "m7",
      "progression-free-survival",
      "m7Biomarker",
      "In the MONALEESA-7 baseline ctDNA biomarker analysis of premenopausal HR-positive, HER2-negative advanced breast cancer, the progression-free survival hazard ratio for ribociclib versus placebo with endocrine therapy in wild-type GATA3 was 0.52 (95% confidence interval 0.39 to 0.68).",
    ],
    [
      "34504990-pfs-gata3-alt-hr",
      "m7",
      "progression-free-survival",
      "m7Biomarker",
      "In the MONALEESA-7 baseline ctDNA biomarker analysis of premenopausal HR-positive, HER2-negative advanced breast cancer, the progression-free survival hazard ratio for ribociclib versus placebo with endocrine therapy in altered GATA3 (n = 41) was 0.18 (95% confidence interval 0.05 to 0.62).",
    ],
    [
      "34504990-pfs-myc-wt-hr",
      "m7",
      "progression-free-survival",
      "m7Biomarker",
      "In the MONALEESA-7 baseline ctDNA biomarker analysis of premenopausal HR-positive, HER2-negative advanced breast cancer, the progression-free survival hazard ratio for ribociclib versus placebo with endocrine therapy in wild-type MYC was 0.49 (95% confidence interval 0.37 to 0.65).",
    ],
    [
      "34504990-pfs-myc-alt-hr",
      "m7",
      "progression-free-survival",
      "m7Biomarker",
      "In the MONALEESA-7 baseline ctDNA biomarker analysis of premenopausal HR-positive, HER2-negative advanced breast cancer, the progression-free survival hazard ratio for ribociclib versus placebo with endocrine therapy in altered MYC (n = 39) was 0.57 (95% confidence interval 0.25 to 1.31).",
    ],
    [
      "34504990-pfs-rtk-wt-hr",
      "m7",
      "progression-free-survival",
      "m7Biomarker",
      "In the MONALEESA-7 baseline ctDNA biomarker analysis of premenopausal HR-positive, HER2-negative advanced breast cancer, the progression-free survival hazard ratio for ribociclib versus placebo with endocrine therapy in wild-type receptor tyrosine kinases was 0.50 (95% confidence interval 0.37 to 0.67).",
    ],
    [
      "34504990-pfs-rtk-alt-hr",
      "m7",
      "progression-free-survival",
      "m7Biomarker",
      "In the MONALEESA-7 baseline ctDNA biomarker analysis of premenopausal HR-positive, HER2-negative advanced breast cancer, the progression-free survival hazard ratio for ribociclib versus placebo with endocrine therapy in altered receptor tyrosine kinases was 0.26 (95% confidence interval 0.14 to 0.47).",
    ],
    [
      "34504990-pfs-chr8p-wt-hr",
      "m7",
      "progression-free-survival",
      "m7Biomarker",
      "In the MONALEESA-7 baseline ctDNA biomarker analysis of premenopausal HR-positive, HER2-negative advanced breast cancer, the progression-free survival hazard ratio for ribociclib versus placebo with endocrine therapy in wild-type Chr8p11.23 was 0.47 (95% confidence interval 0.36 to 0.63).",
    ],
    [
      "34504990-pfs-chr8p-alt-hr",
      "m7",
      "progression-free-survival",
      "m7Biomarker",
      "In the MONALEESA-7 baseline ctDNA biomarker analysis of premenopausal HR-positive, HER2-negative advanced breast cancer, the progression-free survival hazard ratio for ribociclib versus placebo with endocrine therapy in altered Chr8p11.23 (n = 60) was 0.51 (95% confidence interval 0.26 to 1.0).",
    ],

    // 34507350: ALCANZA final data (TTNT left unbound per endpoint rules)
    [
      "34507350-orr4-itt",
      "alcanza",
      "objective-response",
      "alcanzaFinal",
      "In the ALCANZA final analysis for previously treated CD30-positive cutaneous T-cell lymphoma (median follow-up 45.9 months), objective global response lasting at least four months occurred in 54.7% (35 of 64) with brentuximab vedotin versus 12.5% (8 of 64) with physician's choice (P < 0.001).",
    ],
    [
      "34507350-orr-itt",
      "alcanza",
      "objective-response",
      "alcanzaFinal",
      "In an exploratory analysis of overall response, which was not prespecified in ALCANZA, patients with previously treated CD30-positive cutaneous T-cell lymphoma had a median follow-up of 45.9 months. Objective response occurred in 65.6% (42 of 64) with brentuximab vedotin versus 20.3% (13 of 64) with physician's choice (P < 0.001).",
    ],
    [
      "34507350-cr-itt",
      "alcanza",
      "complete-response",
      "alcanzaFinal",
      "In the ALCANZA final analysis for previously treated CD30-positive cutaneous T-cell lymphoma (median follow-up 45.9 months), complete response occurred in 17.2% (11 of 64) with brentuximab vedotin versus 1.6% (1 of 64) with physician's choice (P = 0.002).",
    ],
    [
      "34507350-pfs-itt-hr",
      "alcanza",
      "progression-free-survival",
      "alcanzaFinal",
      "In the ALCANZA final analysis for previously treated CD30-positive cutaneous T-cell lymphoma (n = 128; median follow-up 36.8 months), brentuximab vedotin prolonged progression-free survival over physician's choice (hazard ratio 0.38, 95% confidence interval 0.25 to 0.58; P < 0.001).",
    ],
    [
      "34507350-pfs-itt-median",
      "alcanza",
      "progression-free-survival",
      "alcanzaFinal",
      "In the ALCANZA final analysis for previously treated CD30-positive cutaneous T-cell lymphoma (median follow-up 36.8 months), median progression-free survival was 16.7 months (95% confidence interval 15.4 to 21.6; n = 64) with brentuximab vedotin versus 3.5 months (95% confidence interval 2.4 to 4.6; n = 64) with physician's choice.",
    ],
    [
      "34507350-os-itt-hr",
      "alcanza",
      "overall-survival",
      "alcanzaOs",
      "In the ALCANZA final analysis for previously treated CD30-positive cutaneous T-cell lymphoma (n = 128; 23 versus 25 deaths; median follow-up 45.9 months), the overall survival hazard ratio for brentuximab vedotin versus physician's choice was 0.75 (95% confidence interval 0.42 to 1.32; P = 0.310).",
    ],
    [
      "34507350-os-itt-3yr",
      "alcanza",
      "overall-survival",
      "alcanzaOs",
      "In the ALCANZA final analysis for previously treated CD30-positive cutaneous T-cell lymphoma (median follow-up 45.9 months), three-year overall survival was 64.4% (95% confidence interval 50.7 to 75.2; n = 64) with brentuximab vedotin versus 61.9% (95% confidence interval 47.3 to 73.6; n = 64) with physician's choice.",
    ],
    [
      "34507350-pfs-mf-hr",
      "alcanzaMf",
      "progression-free-survival",
      "alcanzaSub",
      "In the ALCANZA mycosis fungoides subgroup (n = 97), the progression-free survival hazard ratio for brentuximab vedotin versus physician's choice was 0.38 (95% confidence interval 0.24 to 0.61).",
    ],
    [
      "34507350-pfs-calcl-hr",
      "alcanzaCalcl",
      "progression-free-survival",
      "alcanzaSub",
      "In the ALCANZA primary cutaneous anaplastic large-cell lymphoma subgroup (n = 31), the progression-free survival hazard ratio for brentuximab vedotin versus physician's choice was 0.35 (95% confidence interval 0.13 to 0.95).",
    ],
    [
      "34507350-orr4-mf",
      "alcanzaMf",
      "objective-response",
      "alcanzaSub",
      "In the ALCANZA mycosis fungoides subgroup, objective global response lasting at least four months occurred in 50% (24 of 48) with brentuximab vedotin versus 10% (5 of 49) with physician's choice.",
    ],
    [
      "34507350-orr4-calcl",
      "alcanzaCalcl",
      "objective-response",
      "alcanzaSub",
      "In the ALCANZA primary cutaneous anaplastic large-cell lymphoma subgroup, objective global response lasting at least four months occurred in 69% (11 of 16) with brentuximab vedotin versus 20% (3 of 15) with physician's choice.",
    ],
    [
      "34507350-pn-any",
      "alcanza",
      "adverse-event",
      "alcanzaSafety",
      "In the ALCANZA safety population for previously treated CD30-positive cutaneous T-cell lymphoma, any-grade peripheral neuropathy occurred in 67% (44 of 66) with brentuximab vedotin versus 6% (4 of 62) with physician's choice.",
    ],
    [
      "34507350-pn-resolution",
      "alcanzaSingleBv",
      "adverse-event",
      "alcanzaPnPost",
      "In the ALCANZA final analysis for previously treated CD30-positive cutaneous T-cell lymphoma, 86% (38 of 44) of brentuximab vedotin-treated patients with peripheral neuropathy had complete resolution or improvement to grade 1 or 2.",
    ],
    [
      "34507350-pn-discontinuation",
      "alcanzaSingleBv",
      "treatment-discontinuation",
      "alcanzaSafety",
      "In the ALCANZA safety population for previously treated CD30-positive cutaneous T-cell lymphoma, 14% (9 of 66) of brentuximab vedotin-treated patients permanently discontinued treatment because of peripheral neuropathy.",
    ],
  ],
});
