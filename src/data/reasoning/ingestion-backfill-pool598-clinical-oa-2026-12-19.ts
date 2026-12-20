import batch from "../paper-results-fulltext-pool598-clinical-oa-2026-12-19.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const solidTumours = { cancer: "metastatic-cancer", disease: ["solid-tumours"] } as const;
const novyiPop = { ...solidTumours, performanceStatus: ["0-1"] } as const;
const tnbcWtPop = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line", "metastatic-later-line"],
  germlineBrca: ["no-variant"],
} as const;
const gedaMixedPop = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative", "hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line", "metastatic-later-line"],
} as const;
const hrposLaterPop = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
} as const;
const melanomaLaterPop = {
  cancer: "melanoma",
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
  melanomaPrimary: ["cutaneous", "uveal", "mucosal", "unknown-primary"],
} as const;

const designs = {
  novyi: {
    slice: "cup-treatment",
    population: novyiPop,
    intervention: ["pembrolizumab", { kind: "strategy", id: "intratumoral-clostridium-novyi-nt" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "Pembrolizumab 200 mg IV every 3 weeks with a single intratumoral injection of Clostridium novyi-NT spores",
  },
  gedaWt: {
    slice: "metastatic-tnbc",
    population: tnbcWtPop,
    intervention: ["gedatolisib", "talazoparib"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Weekly IV gedatolisib plus daily oral talazoparib",
  },
  gedaAll: {
    slice: "metastatic-tnbc",
    population: gedaMixedPop,
    intervention: ["gedatolisib", "talazoparib"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Weekly IV gedatolisib plus daily oral talazoparib",
  },
  braceletArms: {
    slice: "metastatic-hrpos",
    population: hrposLaterPop,
    intervention: ["paclitaxel", { kind: "strategy", id: "pelareorep-with-or-without-avelumab" }],
    comparator: ["paclitaxel"],
    comparatorKind: "active",
    regimen: "Paclitaxel alone versus paclitaxel plus pelareorep versus paclitaxel plus pelareorep and avelumab",
  },
  braceletPel: {
    slice: "metastatic-hrpos",
    population: hrposLaterPop,
    intervention: ["paclitaxel", { kind: "strategy", id: "pelareorep-with-or-without-avelumab" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "Pelareorep-containing arms (paclitaxel plus pelareorep with or without avelumab)",
  },
  braceletAve: {
    slice: "metastatic-hrpos",
    population: hrposLaterPop,
    intervention: ["paclitaxel", { kind: "strategy", id: "pelareorep-plus-avelumab" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "Paclitaxel plus pelareorep and avelumab",
  },
  ima203Basket: {
    slice: "cup-treatment",
    population: solidTumours,
    intervention: ["ima203"],
    comparator: [],
    comparatorKind: "none",
    regimen: "IMA203 autologous PRAME-directed TCR-T cell monotherapy after lymphodepletion with low-dose IL-2",
  },
  ima203Mel: {
    slice: "melanoma-io",
    population: melanomaLaterPop,
    intervention: ["ima203"],
    comparator: [],
    comparatorKind: "none",
    regimen: "IMA203 autologous PRAME-directed TCR-T cell monotherapy after lymphodepletion with low-dose IL-2",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "cup-treatment": {
    cohorts: [
      { id: "p598-novyi-all", n: 16, description: "NCT03435952 phase Ib pembrolizumab plus intratumoral C. novyi-NT across four dose levels." },
      { id: "p598-novyi-resp", n: 4, containedIn: "p598-novyi-all", description: "NCT03435952 confirmed responders." },
      { id: "p598-ima203-safety", n: 41, description: "IMA203-101 safety analysis set (started lymphodepletion)." },
      { id: "p598-ima203-all", n: 40, containedIn: "p598-ima203-safety", description: "IMA203-101 all infused patients across DL1 to DL5." },
      { id: "p598-ima203-p1a", n: 27, containedIn: "p598-ima203-all", description: "IMA203-101 phase 1a dose-escalation cohort (DL1 to DL4)." },
      { id: "p598-ima203-p1b", n: 13, containedIn: "p598-ima203-all", description: "IMA203-101 phase 1b dose-extension cohort (DL4/DL5)." },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-tnbc": {
    cohorts: [
      { id: "p598-geda-safety", n: 33, description: "BTCRC-BRE18-337 safety population (phase I and phase II)." },
      { id: "p598-geda-p1", n: 14, containedIn: "p598-geda-safety", description: "BTCRC-BRE18-337 phase I safety run-in." },
      { id: "p598-geda-p2-all", n: 19, containedIn: "p598-geda-safety", description: "BTCRC-BRE18-337 all phase II patients." },
      { id: "p598-geda-p2-wt", n: 17, containedIn: "p598-geda-p2-all", description: "BTCRC-BRE18-337 phase II BRCA1/2 wild-type or unknown mTNBC primary efficacy cohort." },
      { id: "p598-geda-p2-gis", n: 16, containedIn: "p598-geda-p2-wt", description: "BTCRC-BRE18-337 phase II BRCA1/2 wild-type patients with Myriad HRD GIS tissue available." },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-hrpos": {
    cohorts: [
      { id: "p598-bracelet-itt", n: 45, description: "BRACELET-01/PrE0113 randomised intention-to-treat population." },
      { id: "p598-bracelet-safety", n: 45, description: "BRACELET-01/PrE0113 safety population (started protocol therapy, including safety run-in)." },
      { id: "p598-bracelet-pel", n: 33, containedIn: "p598-bracelet-safety", description: "BRACELET-01/PrE0113 patients assigned to pelareorep who started therapy." },
      { id: "p598-bracelet-ave", n: 17, containedIn: "p598-bracelet-pel", description: "BRACELET-01/PrE0113 patients assigned to avelumab who started therapy." },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "melanoma-io": {
    cohorts: [
      { id: "p598-ima203-mel-all", n: 16, description: "IMA203-101 melanoma subgroup across all dose levels." },
      { id: "p598-ima203-mel-dl45", n: 10, containedIn: "p598-ima203-mel-all", description: "IMA203-101 post hoc melanoma subgroup treated at DL4/DL5." },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const novyiPre = "In Nelson’s phase Ib study of pembrolizumab plus intratumoral Clostridium novyi-NT for advanced solid tumours, ";
const gedaPre = "In Phadke’s phase I/II trial of gedatolisib plus talazoparib for advanced triple-negative or BRCA-mutated HER2-negative breast cancer, ";
const bracePre = "In the exploratory randomised phase II BRACELET-01 trial for HR-positive, HER2-negative metastatic breast cancer after endocrine and CDK4/6 inhibitor therapy, ";
const imaPre = "In Wermke’s interim phase 1 IMA203 PRAME TCR-T trial for PRAME-positive advanced solid tumours, ";

export const pool598 = definePool({
  pool: 598,
  results: batch,
  designs,
  additions,
  rules: {
    kind: (r) => (r.endpointType === "safety" ? "safety" : "rate"),
    inference: (r) => (r.groupBasis === "assigned-treatment" ? "randomized-comparison" : "single-arm"),
    uncontrolled: {
      when: (r) => r.groupBasis !== "assigned-treatment",
      note: "This single-arm cohort had no concurrent control group.",
    },
  },
  limits: {
    novyi: "Small single-centre open-label phase Ib study across mixed tumour types and four dose levels; half of patients had prior checkpoint inhibitor exposure, so the contribution of C. novyi-NT cannot be separated from pembrolizumab.",
    novyiTte: "Small single-centre open-label phase Ib study across mixed tumour types with no reported median follow-up duration and unknown survival status for some patients.",
    gedaPrimary: "Small open-label non-randomised phase II cohort; the trial missed its prespecified efficacy threshold for objective response rate.",
    gedaSecondary: "Small open-label non-randomised phase I/II study that missed its prespecified phase II primary efficacy threshold; median follow-up duration was not reported and some phase II patients had germline BRCA2 mutations or mixed receptor status in phase I.",
    gedaSafety: "Small open-label non-randomised phase I/II study across two dose levels that missed its prespecified phase II primary efficacy threshold.",
    braceletEff: "Exploratory randomised phase II trial with small arm sizes and wide confidence intervals; formal statistical comparisons between arms were not planned, and some patients randomised to paclitaxel withdrew before starting therapy.",
    braceletPfs: "Exploratory randomised phase II trial with small arm sizes and wide confidence intervals; formal statistical comparisons between arms were not planned, and the progression-free survival table misprints the paclitaxel upper confidence bound as zero rather than not reached.",
    braceletSafe: "Exploratory randomised phase II trial with small arm sizes; the safety population includes the three-patient run-in cohort and excludes patients randomised to paclitaxel who did not start treatment.",
    braceletNeu: "Exploratory randomised phase II trial with small arm sizes; the Results text and the adverse-event table disagree on the any-grade neutropenia count in the triplet arm.",
    imaSafe: "Interim analysis of an open-label non-randomised phase 1 trial across multiple dose levels and tumour types; only a minority of screened patients received lymphodepletion and infusion.",
    imaEff: "Interim analysis of an open-label non-randomised phase 1 basket trial across mixed solid tumours and dose levels; second confirmatory scans were pending for some patients at data cutoff.",
    imaP1b: "Interim analysis of a small open-label non-randomised phase 1b extension cohort; eligibility amendments led to more favourable baseline features than in phase 1a.",
    imaMel: "Small exploratory melanoma subgroup within an open-label non-randomised phase 1 basket trial combining cutaneous, uveal, mucosal and unknown-primary melanoma.",
    imaMelPostHoc: "Small post hoc melanoma subgroup at the highest dose levels within an open-label non-randomised phase 1 basket trial; outcomes are immature and unconfirmed by a randomised control.",
  },
  readings: [
    // PMID 40643985 — Nelson et al. 2025 (NCT03435952)
    ["40643985-dlt", "novyi", "adverse-event", "novyi", novyiPre + "1 of 16 evaluable patients experienced a dose-limiting toxicity (grade 3 injection-site abscess)."],
    ["40643985-trae-g12", "novyi", "adverse-event", "novyi", novyiPre + "10 of 16 patients (63%) experienced at least one grade 1 or 2 treatment-related adverse event."],
    ["40643985-sae", "novyi", "adverse-event", "novyi", novyiPre + "6 of 16 patients experienced a serious adverse event of any cause, including 1 treatment-related grade 3 injection-site abscess."],
    ["40643985-ae-disc", "novyi", "treatment-discontinuation", "novyi", novyiPre + "1 of 16 patients discontinued study treatment because of a treatment-related adverse event (grade 2 immune-related dermatitis)."],
    ["40643985-orr", "novyi", "objective-response", "novyi", novyiPre + "confirmed objective response rate by RECIST v1.1 was 25% among 16 patients (3 partial responses and 1 complete response)."],
    ["40643985-cr", "novyi", "complete-response", "novyi", novyiPre + "1 of 16 patients (6%) achieved a confirmed complete response."],
    ["40643985-injected-orr", "novyi", "objective-response", "novyi", novyiPre + "confirmed objective response rate in injected lesions was 19% among 16 patients (2 partial responses and 1 complete response)."],
    ["40643985-pfs-median", "novyi", "progression-free-survival", "novyiTte", novyiPre + "median progression-free survival among 16 patients was 3.6 months (95% CI 2.1 to 8.2)."],
    ["40643985-pfs-3m", "novyi", "progression-free-survival", "novyiTte", novyiPre + "3-month progression-free survival rate among 16 patients was 56.2%."],
    ["40643985-os-median", "novyi", "overall-survival", "novyiTte", novyiPre + "median overall survival among 16 patients was 13.0 months (95% CI 7.9 to not reached), with 9 deaths at data cutoff."],
    ["40643985-os-12m", "novyi", "overall-survival", "novyiTte", novyiPre + "12-month overall survival rate among 16 patients was 53.4%."],

    // PMID 40471518 — Phadke et al. 2025 (BTCRC-BRE18-337 / NCT03911973)
    ["40471518-dlt-dl1", "gedaAll", "adverse-event", "gedaSafety", gedaPre + "1 of 6 patients at phase I dose level 1 had a dose-limiting toxicity of grade 3 neutropenia."],
    ["40471518-dlt-dl2", "gedaAll", "adverse-event", "gedaSafety", gedaPre + "1 dose-limiting toxicity of thrombocytopenia occurred among 8 patients enrolled at phase I dose level 2 (2 were replaced for early progression)."],
    ["40471518-g4-p1", "gedaAll", "adverse-event", "gedaSafety", gedaPre + "3 of 14 phase I patients experienced grade 4 adverse events outside the DLT window (2 thrombocytopenia and 1 lymphopenia)."],
    ["40471518-pneumonitis-g3", "gedaAll", "adverse-event", "gedaSafety", gedaPre + "2 of 33 patients in the combined safety population developed grade 3 pneumonitis attributed to gedatolisib."],
    ["40471518-ae-disc", "gedaAll", "treatment-discontinuation", "gedaSafety", gedaPre + "4 of 33 patients in the combined safety population discontinued study therapy because of grade 3 adverse events."],
    ["40471518-anaemia", "gedaAll", "adverse-event", "gedaSafety", gedaPre + "23 of 33 patients (70%) experienced any-grade treatment-emergent anaemia."],
    ["40471518-fatigue", "gedaAll", "adverse-event", "gedaSafety", gedaPre + "23 of 33 patients (70%) experienced any-grade treatment-emergent fatigue."],
    ["40471518-mucositis", "gedaAll", "adverse-event", "gedaSafety", gedaPre + "21 of 33 patients (64%) experienced any-grade treatment-emergent oral mucositis."],
    ["40471518-hyperglycaemia", "gedaAll", "adverse-event", "gedaSafety", gedaPre + "9 of 33 patients (27%) experienced any-grade treatment-emergent hyperglycaemia."],
    ["40471518-orr-p2", "gedaWt", "objective-response", "gedaPrimary", gedaPre + "confirmed objective response rate in the phase II BRCA1/2 wild-type or unknown cohort was 12% (2 of 17 patients, 95% CI 0.01 to 0.36)."],
    ["40471518-pfs-p2", "gedaAll", "progression-free-survival", "gedaSecondary", gedaPre + "median progression-free survival across all 19 phase II patients was 2.5 months (95% CI 1.71 to 9.89)."],
    ["40471518-os-p2", "gedaAll", "overall-survival", "gedaSecondary", gedaPre + "median overall survival across all 19 phase II patients was 7 months (95% CI 4.3 to not estimable)."],

    // PMID 40300087 — Clark et al. 2025 (BRACELET-01 / PrE0113 / NCT04215146)
    ["40300087-orr-16w", "braceletArms", "objective-response", "braceletEff", bracePre + "16-week objective response rate was 20% (3 of 15, 95% CI 4% to 48%) with paclitaxel, 31% (5 of 16, 95% CI 11% to 59%) with paclitaxel plus pelareorep, and 14% (2 of 14, 95% CI 2% to 43%) with paclitaxel, pelareorep and avelumab."],
    ["40300087-pfs-6m", "braceletArms", "progression-free-survival", "braceletEff", bracePre + "6-month progression-free survival was 60% (95% CI 24 to 83) with paclitaxel (n = 15), 92% (95% CI 57 to 99) with paclitaxel plus pelareorep (n = 16), and 48% (95% CI 14 to 76) with paclitaxel, pelareorep and avelumab (n = 14)."],
    ["40300087-pfs-median", "braceletArms", "progression-free-survival", "braceletPfs", bracePre + "median progression-free survival was 6.4 months (95% CI 2.0 to not reached) with paclitaxel (n = 15), 12.1 months (95% CI 6.5 to 24.8) with paclitaxel plus pelareorep (n = 16), and 5.8 months (95% CI 3.5 to 9.4) with paclitaxel, pelareorep and avelumab (n = 14)."],
    ["40300087-pel-disc", "braceletPel", "treatment-discontinuation", "braceletSafe", bracePre + "11 of 33 patients (33%) assigned to pelareorep discontinued pelareorep because of adverse events."],
    ["40300087-ave-disc", "braceletAve", "treatment-discontinuation", "braceletSafe", bracePre + "5 of 17 patients (29%) assigned to avelumab discontinued avelumab because of avelumab-related adverse events."],
    ["40300087-irr", "braceletArms", "adverse-event", "braceletSafe", bracePre + "any-grade infusion-related reactions occurred in 1 of 12 (8%) patients on paclitaxel, 3 of 16 (19%) on paclitaxel plus pelareorep, and 9 of 17 (53%) on paclitaxel, pelareorep and avelumab."],
    ["40300087-pyrexia", "braceletArms", "adverse-event", "braceletSafe", bracePre + "any-grade pyrexia occurred in 0 of 12 (0%) patients on paclitaxel, 8 of 16 (50%) on paclitaxel plus pelareorep, and 11 of 17 (65%) on paclitaxel, pelareorep and avelumab."],
    ["40300087-neutropenia-g3", "braceletArms", "adverse-event", "braceletNeu", bracePre + "grade 3 or higher neutropenia occurred in 1 of 12 (8%) patients on paclitaxel, 3 of 16 (19%) on paclitaxel plus pelareorep, and 6 of 17 (35%) on paclitaxel, pelareorep and avelumab."],
    ["40300087-fatigue-g3", "braceletArms", "adverse-event", "braceletSafe", bracePre + "grade 3 or higher fatigue occurred in 0 of 12 (0%) patients on paclitaxel, 3 of 16 (19%) on paclitaxel plus pelareorep, and 1 of 17 (6%) on paclitaxel, pelareorep and avelumab."],

    // PMID 40205198 — Wermke et al. 2025 (IMA203-101 / NCT03686124)
    ["40205198-teae-g3", "ima203Basket", "adverse-event", "imaSafe", imaPre + "all 41 patients (100.0%) in the safety analysis set experienced at least one grade 3 or higher treatment-emergent adverse event."],
    ["40205198-crs-any", "ima203Basket", "adverse-event", "imaSafe", imaPre + "38 of 41 patients (92.7%) experienced any-grade cytokine release syndrome."],
    ["40205198-crs-g3", "ima203Basket", "adverse-event", "imaSafe", imaPre + "2 of 41 patients (4.9%) experienced grade 3 cytokine release syndrome, with no grade 4 or 5 events."],
    ["40205198-icans-any", "ima203Basket", "adverse-event", "imaSafe", imaPre + "5 of 41 patients (12.2%) experienced any-grade ICANS, with no grade 3 or higher neurotoxicity."],
    ["40205198-dlt", "ima203Basket", "adverse-event", "imaSafe", imaPre + "1 of 41 patients had a dose-limiting toxicity (grade 3 atrial fibrillation with hypotension at DL2), and the maximum tolerated dose was not reached."],
    ["40205198-corr-all", "ima203Basket", "objective-response", "imaEff", imaPre + "confirmed objective response rate across all indications was 28.9% (11 of 38 evaluable patients, 95% CI 15.4 to 45.9)."],
    ["40205198-ucorr-all", "ima203Basket", "objective-response", "imaEff", imaPre + "unconfirmed or confirmed objective response rate across all indications was 52.5% (21 of 40 patients, 95% CI 36.1 to 68.5)."],
    ["40205198-pfs-all", "ima203Basket", "progression-free-survival", "imaEff", imaPre + "median progression-free survival across all 40 infused patients was 2.8 months (95% CI 2.5 to 4.4)."],
    ["40205198-os-all", "ima203Basket", "overall-survival", "imaEff", imaPre + "median overall survival across all 40 infused patients was 8.6 months (95% CI 5.2 to 11.4)."],
    ["40205198-corr-p1a", "ima203Basket", "objective-response", "imaEff", imaPre + "confirmed objective response rate in the phase 1a dose-escalation cohort was 18.5% (5 of 27 patients, 95% CI 6.3 to 38.1)."],
    ["40205198-corr-p1b", "ima203Basket", "objective-response", "imaP1b", imaPre + "confirmed objective response rate in the phase 1b dose-extension cohort was 54.5% (6 of 11 evaluable patients, 95% CI 23.4 to 83.3)."],
    ["40205198-pfs-p1b", "ima203Basket", "progression-free-survival", "imaP1b", imaPre + "median progression-free survival in the phase 1b dose-extension cohort (n = 13) was 5.7 months (95% CI 2.4 to not reached)."],
    ["40205198-corr-mel-all", "ima203Mel", "objective-response", "imaMel", imaPre + "confirmed objective response rate in the melanoma subgroup across all dose levels was 37.5% (6 of 16 patients, 95% CI 15.2 to 64.6)."],
    ["40205198-pfs-mel-all", "ima203Mel", "progression-free-survival", "imaMel", imaPre + "median progression-free survival in the melanoma subgroup across all dose levels (n = 16) was 3.3 months (95% CI 2.4 to 5.8)."],
    ["40205198-os-mel-all", "ima203Mel", "overall-survival", "imaMel", imaPre + "median overall survival in the melanoma subgroup across all dose levels (n = 16) was 8.1 months (95% CI 4.0 to not reached)."],
    ["40205198-corr-mel-dl45", "ima203Mel", "objective-response", "imaMelPostHoc", imaPre + "confirmed objective response rate in the post hoc melanoma DL4/DL5 subgroup was 50.0% (5 of 10 patients, 95% CI 18.7 to 81.3)."],
    ["40205198-pfs-mel-dl45", "ima203Mel", "progression-free-survival", "imaMelPostHoc", imaPre + "median progression-free survival in the post hoc melanoma DL4/DL5 subgroup (n = 10) was 5.1 months (95% CI 1.4 to not reached)."],
  ],
});
