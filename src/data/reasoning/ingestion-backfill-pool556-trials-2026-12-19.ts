import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool556-trials-2026-12-19.json";
import { DEFAULT_RULES, definePool, descriptiveAnalysis, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const SINDAS_POP = {
  cancer: "nsclc",
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
  driverAlteration: ["egfr-sensitizing"],
  nsclcHistology: ["non-squamous"],
  cnsMetastasisStatus: ["none"],
} as const satisfies Situation;

const ORAXOL_POP = {
  cancer: "breast-cancer",
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line", "metastatic-later-line"],
  menopausalStatus: ["postmenopausal"],
} as const satisfies Situation;

const MITSUBA_POP = {
  cancer: "biliary-tract-cancer",
  phase: ["metastatic-first-line"],
  resectability: ["locally-advanced", "metastatic"],
  performanceStatus: ["0-1", "2"],
  platinumFitness: ["cisplatin"],
} as const satisfies Situation;

const ENLIVEN_POP = {
  cancer: "tenosynovial-giant-cell-tumour",
} as const satisfies Situation;

const designs = {
  sindas: {
    slice: "metastatic-nsclc",
    population: SINDAS_POP,
    intervention: [
      { kind: "strategy", id: "first-generation-egfr-tki" },
      { kind: "radiotherapy", id: "upfront-stereotactic-radiotherapy" },
    ],
    comparator: [{ kind: "strategy", id: "first-generation-egfr-tki" }],
    comparatorKind: "active",
    regimen: "First-generation EGFR tyrosine kinase inhibitor with versus without upfront five-fraction radiotherapy",
  },
  sindasRtArm: {
    slice: "metastatic-nsclc",
    population: SINDAS_POP,
    intervention: [
      { kind: "strategy", id: "first-generation-egfr-tki" },
      { kind: "radiotherapy", id: "upfront-stereotactic-radiotherapy" },
    ],
    comparator: [],
    comparatorKind: "none",
    regimen: "Upfront five-fraction radiotherapy plus first-generation EGFR tyrosine kinase inhibitor",
  },
  oraxol: {
    slice: "metastatic-hrpos",
    population: ORAXOL_POP,
    intervention: [{ kind: "drug", id: "paclitaxel", qualifier: "oral with encequidar" }],
    comparator: [{ kind: "drug", id: "paclitaxel", qualifier: "intravenous every three weeks" }],
    comparatorKind: "active",
    regimen: "Oral paclitaxel plus encequidar three consecutive days weekly versus intravenous paclitaxel every three weeks",
  },
  oraxolIvArm: {
    slice: "metastatic-hrpos",
    population: ORAXOL_POP,
    intervention: [{ kind: "drug", id: "paclitaxel", qualifier: "intravenous every three weeks" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "Intravenous paclitaxel every three weeks",
  },
  mitsuba: {
    slice: "biliary-tract-treatment",
    population: MITSUBA_POP,
    intervention: ["gemcitabine", "cisplatin", "tegafur-gimeracil-oteracil"],
    comparator: ["gemcitabine", "cisplatin"],
    comparatorKind: "active",
    regimen: "Biweekly gemcitabine, cisplatin and tegafur-gimeracil-oteracil versus three-weekly gemcitabine and cisplatin",
  },
  enlivenRct: {
    slice: "soft-tissue-sarcoma",
    population: ENLIVEN_POP,
    intervention: ["pexidartinib"],
    comparator: [],
    comparatorKind: "placebo",
    regimen: "Pexidartinib versus placebo during the double-blind phase",
  },
  enlivenOpen: {
    slice: "soft-tissue-sarcoma",
    population: ENLIVEN_POP,
    intervention: ["pexidartinib"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Open-label pexidartinib extension",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "metastatic-nsclc": {
    bindings: [],
    claims: [],
    defeaters: [],
    cohorts: [
      {
        id: "p556-sindas",
        trial: "sindas",
        n: 133,
        description: "SINDAS, analysed patients with synchronous oligometastatic EGFR-mutated lung adenocarcinoma without brain metastases (65 TKI only, 68 TKI plus upfront radiotherapy)",
      },
    ],
  },
  "metastatic-hrpos": {
    bindings: [],
    claims: [],
    defeaters: [],
    cohorts: [
      {
        id: "p556-oraxol-itt",
        trial: "oraxol-mbc",
        n: 402,
        description: "Oraxol phase 3 trial, postmenopausal women with metastatic breast cancer across all receptor subtypes in Latin America and the Caribbean (265 oral paclitaxel plus encequidar, 137 intravenous paclitaxel)",
      },
      {
        id: "p556-oraxol-mitt",
        trial: "oraxol-mbc",
        n: 360,
        containedIn: "p556-oraxol-itt",
        description: "Oraxol phase 3 trial, modified intention-to-treat population with evaluable baseline target lesions by blinded central review who received required first-cycle doses",
      },
      {
        id: "p556-oraxol-safety",
        trial: "oraxol-mbc",
        n: 399,
        containedIn: "p556-oraxol-itt",
        description: "Oraxol phase 3 trial, safety population who received study treatment",
      },
    ],
  },
  "biliary-tract-treatment": {
    bindings: [],
    claims: [],
    defeaters: [],
    cohorts: [
      {
        id: "p556-mitsuba-itt",
        trial: "khbo1401-mitsuba",
        n: 246,
        description: "KHBO1401-MITSUBA, randomised patients with unresectable or recurrent biliary tract cancer across Japanese centres (123 GCS, 123 GC)",
      },
      {
        id: "p556-mitsuba-eval",
        trial: "khbo1401-mitsuba",
        n: 194,
        containedIn: "p556-mitsuba-itt",
        description: "KHBO1401-MITSUBA, patients with measurable lesions assessable for investigator-assessed tumour response (94 GCS, 100 GC)",
      },
      {
        id: "p556-mitsuba-safety",
        trial: "khbo1401-mitsuba",
        n: 241,
        containedIn: "p556-mitsuba-itt",
        description: "KHBO1401-MITSUBA, safety population who received assigned chemotherapy (119 GCS, 122 GC)",
      },
    ],
  },
  "soft-tissue-sarcoma": {
    bindings: [],
    claims: [],
    defeaters: [],
    cohorts: [],
  },
} as const satisfies SliceAdditions;

const limits = {
  sindasEff: "SINDAS stopped early for efficacy at a prespecified interim analysis, which can overstate treatment effects. The trial was open label, used first-generation EGFR tyrosine kinase inhibitors rather than osimertinib, excluded patients with brain metastases, and did not standardise radiotherapy doses or follow-up imaging.",
  sindasPfsRatio: "SINDAS stopped early for efficacy at a prespecified interim analysis, which can overstate treatment effects. The comparison the protocol named as primary, progression-free survival at six months, showed no statistically significant difference. The printed hazard ratio sits well off the centre of its confidence interval, so the size of the effect is unreliable. The trial was open label, used first-generation EGFR inhibitors rather than osimertinib and excluded patients with brain metastases.",
  sindasSixMonth: "SINDAS stopped early for efficacy at a prespecified interim analysis and had too few events at the early landmark; the printed confidence intervals are unusually narrow for the arm sizes. The trial was open label, used first-generation EGFR inhibitors and excluded patients with brain metastases.",
  sindasPostHoc: "This was a post hoc regression analysis from an open-label interim report stopped early for efficacy, which can overstate treatment effects. Patients with brain metastases were excluded, first-generation EGFR inhibitors were used, and univariable Cox hazard ratios in the supplement do not match the main text hazard ratios.",
  sindasSafe: "SINDAS was an open-label interim report with modest arm sizes, used first-generation EGFR inhibitors and excluded patients with brain metastases; toxicity rates cannot be extrapolated to combined lung radiotherapy with osimertinib.",
  oraxolEff: "The trial was open label, conducted only in Latin America and the Caribbean, used unstratified randomisation against three-weekly rather than weekly intravenous paclitaxel, and did not report median follow-up. Interim analyses tightened the final significance threshold, and intention-to-treat progression-free and overall survival intervals crossed no effect.",
  oraxolMitt: "The modified intention-to-treat analysis excluded participants who did not receive the required first-cycle doses, introducing post-randomisation selection in an open-label Latin American trial.",
  oraxolSafe: "The trial was open label, conducted in Latin America and the Caribbean, and amended mid-study to tighten baseline liver-enzyme limits and permit antiemetic prophylaxis. Fatal early neutropenic infections occurred mainly in patients with raised baseline liver enzymes or bilirubin.",
  mitsubaOs: "KHBO1401-MITSUBA was open label without central imaging review and enrolled only patients in Japan, where oral fluoropyrimidine pharmacology differs from Caucasian populations. The primary overall survival analysis met the protocol's one-sided significance threshold with a confidence interval upper bound just below no effect. That interval is at the ninety per cent level, which is narrower than the usual one.",
  mitsubaPfs: "KHBO1401-MITSUBA was open label without central imaging review, and all participants were enrolled in Japan where oral fluoropyrimidine pharmacology differs from Caucasian populations. The paper does not say whether the progression-free survival p value is one-sided. Its size fits a one-sided test and is about half what the printed confidence interval implies for a two-sided test.",
  mitsubaEff: "KHBO1401-MITSUBA was open label without central imaging review, responses were unconfirmed, and all participants were enrolled in Japan where oral fluoropyrimidine pharmacology differs from Caucasian populations.",
  mitsubaSafe: "KHBO1401-MITSUBA was open label and enrolled only patients in Japan; toxicity comparisons were unadjusted across multiple adverse-event categories.",
  enlivenPrim: "Worst pain was a secondary endpoint for which ENLIVEN was underpowered, and this primary pain-response comparison missed its prespecified one-sided significance threshold. Nearly half of participants lacked paired pain scores, blinding may have been compromised by hair lightening, and nonsteroidal anti-inflammatory drug use was not captured.",
  enlivenExp: "ENLIVEN missed its primary pain-response comparison against placebo, and this exploratory analysis had no multiplicity adjustment. Nearly half of participants lacked paired pain scores, blinding may have been compromised by hair lightening, and nonsteroidal anti-inflammatory drug use was not captured.",
  enlivenPart2: "ENLIVEN missed its primary pain-response comparison in the double-blind phase. The larger numbers count everyone ever given pexidartinib, although fewer entered the open-label extension, and people first assigned pexidartinib reached the earlier reading at the end of the blinded part. Only those who stayed on treatment and completed pain diaries were measured.",
};

export const pool556 = definePool({
  pool: 556,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    applicability(r, c) {
      return DEFAULT_RULES.applicability(r, c);
    },
    kind(r) {
      if (r.endpointType === "safety") return "safety";
      if (r.groupBasis === "single-group" || r.analysisSet === "modified-intention-to-treat" || descriptiveAnalysis(r)) return "rate";
      return "effect";
    },
    inference(r) {
      if (r.endpointType === "safety") return "rate-description";
      if (r.groupBasis === "single-group") return "single-arm";
      if (r.analysisSet === "modified-intention-to-treat") return "observational-comparison";
      return r.subgroup ? "randomized-subgroup" : "randomized-comparison";
    },
    uncontrolled: {
      when: (r) => r.groupBasis === "single-group" && r.endpointType !== "safety",
      note: "These readings had no concurrent control group. ",
    },
  },
  readings: [
    // SINDAS (35094066)
    ["35094066-pfs-hr", "sindas", "progression-free-survival", "sindasPfsRatio", "In SINDAS, which stopped early, for synchronous oligometastatic EGFR-mutated lung adenocarcinoma without brain metastases (133 analysed patients), adding upfront radiotherapy to a first-generation EGFR tyrosine kinase inhibitor versus inhibitor alone gave a progression-free survival hazard ratio of 0.22 (95% confidence interval 0.17 to 0.46; p < 0.001)."],
    ["35094066-pfs-median", "sindas", "progression-free-survival", "sindasPfsRatio", "In SINDAS, which stopped early, for synchronous oligometastatic EGFR-mutated lung adenocarcinoma without brain metastases, median progression-free survival was 20.2 months (95% confidence interval 17.9 to 22.5) with upfront radiotherapy plus a first-generation EGFR inhibitor (68 patients) versus 12.5 months (95% confidence interval 11.6 to 13.4) with inhibitor alone (65 patients; p < 0.001)."],
    ["35094066-pfs-6m", "sindas", "progression-free-survival", "sindasSixMonth", "In SINDAS, which stopped early, for synchronous oligometastatic EGFR-mutated lung adenocarcinoma without brain metastases, 6-month progression-free survival was 99.1% (95% confidence interval 98.7% to 99.5%) with upfront radiotherapy plus a first-generation EGFR inhibitor (68 patients) versus 95.2% (95% confidence interval 93.6% to 96.9%) with inhibitor alone (65 patients; p > 0.05)."],
    ["35094066-os-hr", "sindas", "overall-survival", "sindasEff", "In SINDAS, which stopped early, for synchronous oligometastatic EGFR-mutated lung adenocarcinoma without brain metastases (133 analysed patients, 93 deaths), adding upfront radiotherapy to a first-generation EGFR tyrosine kinase inhibitor versus inhibitor alone gave an overall survival hazard ratio of 0.44 (95% confidence interval 0.28 to 0.68; p < 0.001)."],
    ["35094066-os-median", "sindas", "overall-survival", "sindasEff", "In SINDAS, which stopped early, for synchronous oligometastatic EGFR-mutated lung adenocarcinoma without brain metastases, median overall survival in the results text was 25.5 months (95% confidence interval 23.2 to 27.8) with upfront radiotherapy plus a first-generation EGFR inhibitor (68 patients) versus 17.6 months (95% confidence interval 15.4 to 19.8) with inhibitor alone (65 patients; p < 0.001)."],
    ["35094066-local-control", "sindas", "local-treatment-success", "sindasEff", "In SINDAS, which stopped early, for synchronous oligometastatic EGFR-mutated lung adenocarcinoma without brain metastases, local control of both primary tumour and metastases at last follow-up was maintained in 62 of 68 patients (91.2%) with upfront radiotherapy plus a first-generation EGFR inhibitor versus 36 of 65 patients (55.4%) with inhibitor alone (p < 0.001)."],
    ["35094066-pfs-mv-arm", "sindas", "progression-free-survival", "sindasPostHoc", "In SINDAS post hoc multivariable Cox analysis (133 patients), first-generation EGFR inhibitor alone versus inhibitor plus upfront radiotherapy had a progression-free survival hazard ratio of 1.39 (95% confidence interval 1.07 to 1.95; p = 0.005)."],
    ["35094066-os-mv-arm", "sindas", "overall-survival", "sindasPostHoc", "In SINDAS post hoc multivariable Cox analysis (133 patients, 93 deaths), first-generation EGFR inhibitor alone versus inhibitor plus upfront radiotherapy had an overall survival hazard ratio of 2.11 (95% confidence interval 1.31 to 5.97; p = 0.004)."],
    ["35094066-pfs-uni-arm", "sindas", "progression-free-survival", "sindasPostHoc", "In SINDAS supplementary univariable Cox analysis (133 patients), first-generation EGFR inhibitor alone versus inhibitor plus upfront radiotherapy had a progression-free survival hazard ratio of 2.75 (95% confidence interval 1.42 to 3.79; p = 0.002)."],
    ["35094066-os-uni-arm", "sindas", "overall-survival", "sindasPostHoc", "In SINDAS supplementary univariable Cox analysis (133 patients, 93 deaths), first-generation EGFR inhibitor alone versus inhibitor plus upfront radiotherapy had an overall survival hazard ratio of 3.58 (95% confidence interval 1.94 to 7.62; p < 0.001)."],
    ["35094066-grade5", "sindas", "adverse-event", "sindasSafe", "In SINDAS for synchronous oligometastatic EGFR-mutated lung adenocarcinoma (133 patients), no patient experienced a grade 5 adverse event in either arm."],
    ["35094066-discontinuation", "sindas", "treatment-discontinuation", "sindasSafe", "In SINDAS for synchronous oligometastatic EGFR-mutated lung adenocarcinoma, treatment discontinuations due to adverse events occurred in 2 of 68 patients (2.9%) with upfront radiotherapy plus a first-generation EGFR inhibitor and 1 of 65 patients (1.5%) with inhibitor alone."],
    ["35094066-dose-reduction", "sindas", "adverse-event", "sindasSafe", "In SINDAS for synchronous oligometastatic EGFR-mutated lung adenocarcinoma, dose reductions due to adverse events occurred in 5 of 68 patients (7.4%) with upfront radiotherapy plus a first-generation EGFR inhibitor and 3 of 65 patients (4.6%) with inhibitor alone."],
    ["35094066-skin-g34", "sindas", "adverse-event", "sindasSafe", "In SINDAS for synchronous oligometastatic EGFR-mutated lung adenocarcinoma, grade 3 to 4 skin toxicity or rash in the results text occurred in 10 of 68 patients (14.7%) with upfront radiotherapy plus a first-generation EGFR inhibitor and 10 of 65 patients (15.4%) with inhibitor alone (Table 3 lists 5 grade 3 and 4 grade 4 events in the inhibitor-only arm)."],
    ["35094066-pneumonitis-symp-g34", "sindasRtArm", "adverse-event", "sindasSafe", "In SINDAS for synchronous oligometastatic EGFR-mutated lung adenocarcinoma, symptomatic grade 3 to 4 pneumonitis occurred in 6% of the 68 patients assigned upfront radiotherapy plus a first-generation EGFR inhibitor."],
    ["35094066-pneumonitis-g34", "sindasRtArm", "adverse-event", "sindasSafe", "In SINDAS for synchronous oligometastatic EGFR-mutated lung adenocarcinoma, combined symptomatic and asymptomatic grade 3 to 4 pneumonitis occurred in 5 of 68 patients (7.4%) assigned upfront radiotherapy plus a first-generation EGFR inhibitor."],
    ["35094066-rib-fracture", "sindasRtArm", "adverse-event", "sindasSafe", "In SINDAS for synchronous oligometastatic EGFR-mutated lung adenocarcinoma, 1 of 68 patients (1.5%) assigned upfront radiotherapy plus a first-generation EGFR inhibitor developed a rib fracture likely related to chest radiotherapy."],

    // Oraxol / Oral paclitaxel plus encequidar (35858154)
    ["35858154-orr-itt", "oraxol", "objective-response", "oraxolEff", "In the Oraxol trial for metastatic breast cancer (402 randomised patients), confirmed radiographic tumour response by blinded central review was 36% with oral paclitaxel plus encequidar (265 patients) versus 23% with intravenous paclitaxel (137 patients; p = 0.011 against a two-sided threshold of 0.045)."],
    ["35858154-orr-mitt", "oraxol", "objective-response", "oraxolMitt", "In the Oraxol modified intention-to-treat population (360 patients with metastatic breast cancer), confirmed radiographic tumour response by blinded central review was 40% with oral paclitaxel plus encequidar versus 26% with intravenous paclitaxel (p = 0.005)."],
    ["35858154-pfs-hr-itt", "oraxol", "progression-free-survival", "oraxolEff", "In the Oraxol trial for metastatic breast cancer (402 randomised patients), intention-to-treat progression-free survival with oral paclitaxel plus encequidar versus intravenous paclitaxel had a hazard ratio of 0.768 (95.5% confidence interval 0.584 to 1.01, crossing no effect; p = 0.046 against a threshold of 0.045)."],
    ["35858154-pfs-median-itt", "oraxol", "progression-free-survival", "oraxolEff", "In the Oraxol trial for metastatic breast cancer, intention-to-treat median progression-free survival was 8.4 months with oral paclitaxel plus encequidar (265 patients) versus 7.4 months with intravenous paclitaxel (137 patients; p = 0.046, which missed the trial's adjusted significance threshold)."],
    ["35858154-pfs-hr-mitt", "oraxol", "progression-free-survival", "oraxolMitt", "In the Oraxol modified intention-to-treat population (360 patients with metastatic breast cancer), progression-free survival with oral paclitaxel plus encequidar versus intravenous paclitaxel had a hazard ratio of 0.739 (95.5% confidence interval 0.561 to 0.974; p = 0.023)."],
    ["35858154-pfs-median-mitt", "oraxol", "progression-free-survival", "oraxolMitt", "In the Oraxol modified intention-to-treat population (360 patients with metastatic breast cancer), median progression-free survival was 8.4 months with oral paclitaxel plus encequidar versus 7.4 months with intravenous paclitaxel (p = 0.023)."],
    ["35858154-os-hr-itt", "oraxol", "overall-survival", "oraxolEff", "In the Oraxol trial for metastatic breast cancer (402 randomised patients), intention-to-treat overall survival with oral paclitaxel plus encequidar versus intravenous paclitaxel had a hazard ratio of 0.794 (95.5% confidence interval 0.607 to 1.037, crossing no effect; p = 0.082)."],
    ["35858154-os-median-itt", "oraxol", "overall-survival", "oraxolEff", "In the Oraxol trial for metastatic breast cancer, intention-to-treat median overall survival was 22.7 months with oral paclitaxel plus encequidar (265 patients; 154 deaths) versus 16.5 months with intravenous paclitaxel (137 patients; 89 deaths; p = 0.082)."],
    ["35858154-os-hr-mitt", "oraxol", "overall-survival", "oraxolMitt", "In the Oraxol modified intention-to-treat population (360 patients with metastatic breast cancer), overall survival with oral paclitaxel plus encequidar versus intravenous paclitaxel had a hazard ratio of 0.735 (95.5% confidence interval 0.556 to 0.972; p = 0.026)."],
    ["35858154-os-median-mitt", "oraxol", "overall-survival", "oraxolMitt", "In the Oraxol modified intention-to-treat population (360 patients with metastatic breast cancer), median overall survival was 23.3 months with oral paclitaxel plus encequidar versus 16.3 months with intravenous paclitaxel (p = 0.026)."],
    ["35858154-ae-g34", "oraxol", "adverse-event", "oraxolSafe", "In the Oraxol safety population (399 treated patients with metastatic breast cancer), grade 3 to 4 adverse events occurred in 55% with oral paclitaxel plus encequidar and 53% with intravenous paclitaxel."],
    ["35858154-neuropathy-g2plus", "oraxol", "adverse-event", "oraxolSafe", "In the Oraxol safety population (399 treated patients with metastatic breast cancer), grade 2 or higher neuropathy occurred in 8% with oral paclitaxel plus encequidar versus 31% with intravenous paclitaxel."],
    ["35858154-neuropathy-g3", "oraxol", "adverse-event", "oraxolSafe", "In the Oraxol safety population (399 treated patients with metastatic breast cancer), grade 3 neuropathy occurred in 2% with oral paclitaxel plus encequidar versus 15% with intravenous paclitaxel."],
    ["35858154-discont-neuropathy", "oraxolIvArm", "treatment-discontinuation", "oraxolSafe", "In the Oraxol safety population (399 treated patients with metastatic breast cancer), 8% of patients on intravenous paclitaxel and no patients on oral paclitaxel plus encequidar discontinued treatment because of neuropathy."],
    ["35858154-alopecia-all", "oraxol", "adverse-event", "oraxolSafe", "In the Oraxol safety population (399 treated patients with metastatic breast cancer), all-grade alopecia occurred in 49% with oral paclitaxel plus encequidar versus 62% with intravenous paclitaxel."],
    ["35858154-alopecia-g2", "oraxol", "adverse-event", "oraxolSafe", "In the Oraxol safety population (399 treated patients with metastatic breast cancer), grade 2 complete alopecia occurred in 29% with oral paclitaxel plus encequidar versus 48% with intravenous paclitaxel."],
    ["35858154-neutropenia-g3plus", "oraxol", "adverse-event", "oraxolSafe", "In the Oraxol safety population (399 treated patients with metastatic breast cancer), grade 3 or higher neutropenia occurred in 36% with oral paclitaxel plus encequidar versus 32% with intravenous paclitaxel."],
    ["35858154-neutropenia-g4", "oraxol", "adverse-event", "oraxolSafe", "In the Oraxol safety population (399 treated patients with metastatic breast cancer), grade 4 neutropenia occurred in 15% with oral paclitaxel plus encequidar versus 9% with intravenous paclitaxel."],
    ["35858154-discont-neutropenia", "oraxol", "treatment-discontinuation", "oraxolSafe", "In the Oraxol safety population (399 treated patients with metastatic breast cancer), treatment discontinuation because of neutropenia occurred in 7% with oral paclitaxel plus encequidar versus 1% with intravenous paclitaxel."],
    ["35858154-dose-reduction", "oraxol", "adverse-event", "oraxolSafe", "In the Oraxol safety population (399 treated patients with metastatic breast cancer), dose reductions for adverse events were required in 41% with oral paclitaxel plus encequidar versus 26% with intravenous paclitaxel."],
    ["35858154-on-treatment-death", "oraxol", "adverse-event", "oraxolSafe", "In the Oraxol safety population (399 treated patients with metastatic breast cancer), on-treatment deaths from any cause occurred in 8% with oral paclitaxel plus encequidar versus 9% with intravenous paclitaxel."],
    ["35858154-treatment-related-death", "oraxol", "adverse-event", "oraxolSafe", "In the Oraxol safety population (399 treated patients with metastatic breast cancer), treatment-related deaths from infectious complications occurred in 9 patients (3%) with oral paclitaxel plus encequidar versus 0 patients (0%) with intravenous paclitaxel, with six of nine occurring in the first 10 weeks and six of nine having elevated baseline liver enzymes or bilirubin."],

    // KHBO1401-MITSUBA (35900311)
    ["35900311-os-hr", "mitsuba", "overall-survival", "mitsubaOs", "In KHBO1401-MITSUBA for advanced biliary tract cancer (246 randomised patients), biweekly gemcitabine, cisplatin and tegafur-gimeracil-oteracil (GCS) versus three-weekly gemcitabine and cisplatin (GC) gave an overall survival hazard ratio of 0.791 (90% confidence interval 0.628 to 0.996; stratified log-rank one-sided p = 0.046, meeting the protocol's one-sided alpha of 0.05)."],
    ["35900311-os-median", "mitsuba", "overall-survival", "mitsubaOs", "In KHBO1401-MITSUBA for advanced biliary tract cancer, median overall survival was 13.5 months (95% confidence interval 12.6 to 18.8) with GCS (123 patients) versus 12.6 months (95% confidence interval 10.9 to 14.6) with GC (123 patients; one-sided p = 0.046 against one-sided alpha of 0.05)."],
    ["35900311-os-1yr", "mitsuba", "overall-survival", "mitsubaOs", "In KHBO1401-MITSUBA for advanced biliary tract cancer, 1-year overall survival was 59.4% (95% confidence interval 50.1% to 67.4%) with GCS (123 patients) versus 53.7% (95% confidence interval 44.5% to 62.0%) with GC (123 patients)."],
    ["35900311-pfs-hr", "mitsuba", "progression-free-survival", "mitsubaPfs", "In KHBO1401-MITSUBA for advanced biliary tract cancer (246 randomised patients, 236 events), GCS versus GC gave a progression-free survival hazard ratio of 0.748 (95% confidence interval 0.577 to 0.970; stratified log-rank p = 0.015)."],
    ["35900311-pfs-median", "mitsuba", "progression-free-survival", "mitsubaPfs", "In KHBO1401-MITSUBA for advanced biliary tract cancer (236 events), median progression-free survival was 7.4 months (95% confidence interval 6.2 to 8.9) with GCS (123 patients) versus 5.5 months (95% confidence interval 4.2 to 7.7) with GC (123 patients; p = 0.015)."],
    ["35900311-orr", "mitsuba", "objective-response", "mitsubaEff", "In KHBO1401-MITSUBA among 194 patients with measurable advanced biliary tract cancer, unconfirmed investigator-assessed objective response was 41.5% with GCS (94 patients) versus 15.0% with GC (100 patients; p < 0.001)."],
    ["35900311-cr", "mitsuba", "complete-response", "mitsubaEff", "In KHBO1401-MITSUBA among patients with measurable advanced biliary tract cancer, unconfirmed complete response occurred in 3 of 94 patients (3%) with GCS versus 1 of 100 patients (1%) with GC."],
    ["35900311-discont-ae", "mitsuba", "treatment-discontinuation", "mitsubaSafe", "In KHBO1401-MITSUBA for advanced biliary tract cancer, treatment discontinuation due to adverse events occurred in 11 of 123 patients (9%) with GCS versus 15 of 123 patients (12%) with GC."],
    ["35900311-tr-death", "mitsuba", "adverse-event", "mitsubaSafe", "In KHBO1401-MITSUBA for advanced biliary tract cancer, 1 patient in the GCS group and 1 patient in the GC group died of treatment-related causes."],
    ["35900311-neutropenia-g34", "mitsuba", "adverse-event", "mitsubaSafe", "In the KHBO1401-MITSUBA safety population for advanced biliary tract cancer, grade 3 to 4 neutropenia occurred in 47 of 119 patients (39%) with GCS versus 58 of 122 patients (48%) with GC."],
    ["35900311-thrombocytopenia-g34", "mitsuba", "adverse-event", "mitsubaSafe", "In the KHBO1401-MITSUBA safety population for advanced biliary tract cancer, grade 3 to 4 thrombocytopenia occurred in 11 of 119 patients (9%) with GCS versus 26 of 122 patients (21%) with GC."],
    ["35900311-biliary-infection-g34", "mitsuba", "adverse-event", "mitsubaSafe", "In the KHBO1401-MITSUBA safety population for advanced biliary tract cancer, grade 3 to 4 biliary tract infection occurred in 20 of 119 patients (17%) with GCS versus 20 of 122 patients (16%) with GC."],
    ["35900311-diarrhea-any", "mitsuba", "adverse-event", "mitsubaSafe", "In the KHBO1401-MITSUBA safety population for advanced biliary tract cancer, any-grade diarrhoea occurred in 29 of 119 patients (24%) with GCS versus 17 of 122 patients (14%) with GC (p = 0.037)."],
    ["35900311-stomatitis-any", "mitsuba", "adverse-event", "mitsubaSafe", "In the KHBO1401-MITSUBA safety population for advanced biliary tract cancer, any-grade stomatitis occurred in 33 of 119 patients (28%) with GCS versus 16 of 122 patients (13%) with GC (p = 0.0053)."],
    ["35900311-neuropathy-any", "mitsuba", "adverse-event", "mitsubaSafe", "In the KHBO1401-MITSUBA safety population for advanced biliary tract cancer, any-grade sensory neuropathy occurred in 4 of 119 patients (3%) with GCS versus 14 of 122 patients (11%) with GC (p = 0.019)."],
    ["35900311-rash-any", "mitsuba", "adverse-event", "mitsubaSafe", "In the KHBO1401-MITSUBA safety population for advanced biliary tract cancer, any-grade rash occurred in 27 of 119 patients (23%) with GCS versus 9 of 122 patients (7%) with GC (p = 0.0012)."],

    // ENLIVEN pain analysis (36001000)
    ["36001000-pain-response-30", "enlivenRct", "persistent-symptoms", "enlivenPrim", "In ENLIVEN for symptomatic advanced tenosynovial giant cell tumour (120 treated patients), no statistically significant difference was detected on the primary pain-response definition (at least 30% decrease in weekly mean worst-pain score with less than 30% increase in narcotic use): 19 of 61 patients (31%, 95% confidence interval 21% to 44%) with pexidartinib versus 9 of 59 patients (15%, 95% confidence interval 8% to 27%) with placebo (difference 16 percentage points, 95% confidence interval 1% to 30%; one-sided Fisher exact p = 0.03 against a prespecified threshold of 0.025)."],
    ["36001000-pain-response-50", "enlivenRct", "persistent-symptoms", "enlivenExp", "In ENLIVEN exploratory pain analysis (120 treated patients with tenosynovial giant cell tumour), at least 50% decrease in weekly mean worst-pain score with less than 30% increase in narcotic use occurred in 16 of 61 patients (26%, 95% confidence interval 17% to 38%) with pexidartinib versus 6 of 59 patients (10%, 95% confidence interval 5% to 20%) with placebo (difference 16 percentage points, 95% confidence interval 2% to 29%; one-sided p = 0.02)."],
    ["36001000-pain-response-mcid", "enlivenRct", "persistent-symptoms", "enlivenExp", "In ENLIVEN exploratory pain analysis (120 treated patients with tenosynovial giant cell tumour), at least a 2-point decrease in weekly mean worst-pain score with less than 30% increase in narcotic use occurred in 19 of 61 patients (31%, 95% confidence interval 21% to 44%) with pexidartinib versus 8 of 59 patients (14%, 95% confidence interval 7% to 25%) with placebo (difference 18 percentage points, 95% confidence interval 3% to 32%; one-sided p = 0.02)."],
    ["36001000-pain-nrs-mmrm", "enlivenRct", "persistent-symptoms", "enlivenExp", "In ENLIVEN exploratory repeated-measures analysis for symptomatic advanced tenosynovial giant cell tumour (61 pexidartinib, 59 placebo), least-squares mean change in weekly mean worst-pain score on a 0 to 10 scale was -2.5 (95% confidence interval -3.0 to -1.9) with pexidartinib versus -0.3 (95% confidence interval -0.9 to 0.3) with placebo, a mean difference of -2.2 points (95% confidence interval -3.0 to -1.4; p < 0.001, just above the 2-point minimum clinically important difference)."],
    ["36001000-pain-nrs-j2r", "enlivenRct", "persistent-symptoms", "enlivenExp", "In ENLIVEN post hoc jump-to-reference sensitivity analysis for symptomatic advanced tenosynovial giant cell tumour, least-squares mean change in weekly mean worst-pain score was -2.3 (95% confidence interval -2.9 to -1.6) with pexidartinib versus -0.5 (95% confidence interval -1.2 to 0.2) with placebo (p < 0.0001)."],
    ["36001000-pain-part2-all-25w", "enlivenOpen", "persistent-symptoms", "enlivenPart2", "In ENLIVEN, among 51 of 91 pexidartinib-treated patients with tenosynovial giant cell tumour assessed at 25 weeks on pexidartinib, mean change from baseline in weekly mean worst-pain score was -2.7 (standard deviation 2.5)."],
    ["36001000-pain-part2-all-50w", "enlivenOpen", "persistent-symptoms", "enlivenPart2", "In ENLIVEN, among 32 of 91 pexidartinib-treated patients with tenosynovial giant cell tumour assessed at 50 weeks on pexidartinib, mean change from baseline in weekly mean worst-pain score was -3.2 (standard deviation 2.3)."],
    ["36001000-pain-part2-initial-25w", "enlivenOpen", "persistent-symptoms", "enlivenPart2", "In ENLIVEN, among 33 of 61 patients initially assigned pexidartinib and assessed at 25 weeks on pexidartinib, mean change from baseline in weekly mean worst-pain score was -2.7 (standard deviation 2.2)."],
    ["36001000-pain-part2-initial-50w", "enlivenOpen", "persistent-symptoms", "enlivenPart2", "In ENLIVEN, among 22 of 61 patients initially assigned pexidartinib and assessed at 50 weeks on pexidartinib, mean change from baseline in weekly mean worst-pain score was -3.3 (standard deviation 1.7)."],
    ["36001000-pain-part2-switch-25w", "enlivenOpen", "persistent-symptoms", "enlivenPart2", "In the ENLIVEN open-label extension among 18 of 30 patients who crossed over from placebo and were assessed at 25 weeks on pexidartinib, mean change from baseline in weekly mean worst-pain score was -2.6 (standard deviation 3.1)."],
    ["36001000-pain-part2-switch-50w", "enlivenOpen", "persistent-symptoms", "enlivenPart2", "In the ENLIVEN open-label extension among 10 of 30 patients who crossed over from placebo and were assessed at 50 weeks on pexidartinib, mean change from baseline in weekly mean worst-pain score was -2.8 (standard deviation 3.4)."],
  ],
});
